class ChannelReadState < ApplicationRecord
  belongs_to :user
  belongs_to :server_channel

  validates :user_id, uniqueness: { scope: :server_channel_id }

  # 채널의 읽지 않은 메시지 수 계산
  def unread_count
    return 0 unless last_read_message_id

    server_channel.messages.where('id > ?', last_read_message_id).count
  end

  # 읽음 처리
  def mark_as_read!(message_id = nil)
    latest_message = message_id || server_channel.messages.maximum(:id)
    update!(
      last_read_message_id: latest_message,
      last_read_at: Time.current
    )
  end

  # 특정 사용자의 특정 채널 읽지 않은 메시지 수
  def self.unread_count_for(user, channel)
    state = find_by(user: user, server_channel: channel)
    return channel.messages.count unless state&.last_read_message_id

    channel.messages.where('id > ?', state.last_read_message_id).count
  end

  # 읽음 상태 가져오거나 생성
  def self.for_user_channel(user, channel)
    find_or_create_by(user: user, server_channel: channel)
  end
end
