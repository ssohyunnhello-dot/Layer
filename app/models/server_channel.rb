class ServerChannel < ApplicationRecord
  belongs_to :server
  belongs_to :category, class_name: "ChannelCategory", optional: true
  has_many :server_messages, dependent: :destroy
  has_many :messages, class_name: 'ServerMessage', foreign_key: :server_channel_id, dependent: :destroy
  has_many :channel_permissions, dependent: :destroy
  has_many :webhooks, dependent: :destroy
  has_many :server_invites, foreign_key: :channel_id, dependent: :destroy
  has_many :channel_read_states, dependent: :destroy

  enum :channel_type, { text: 0, voice: 1, announcement: 2 }

  validates :name, presence: true, length: { maximum: 100 }
  validates :bitrate, inclusion: { in: 8000..384000 }, if: :voice?
  validates :user_limit, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 99 }

  default_scope { order(position: :asc) }

  # 채널 멘션 형식
  def mention
    "<##{id}>"
  end

  # 해당 멤버가 이 채널을 볼 수 있는지 (채널 단위 권한 반영)
  def visible_to?(member)
    return false unless member
    member.can_in?(self, :view_channel)
  end

  # 현재 음성 채널에 있는 사용자들
  def voice_participants
    return [] unless voice?
    # VoiceChannelParticipant와 연동 필요
    []
  end

  # 특정 사용자의 읽지 않은 메시지 수
  def unread_count_for(user)
    ChannelReadState.unread_count_for(user, self)
  end

  # 읽음 처리
  def mark_as_read_for(user, message_id = nil)
    state = ChannelReadState.for_user_channel(user, self)
    state.mark_as_read!(message_id)
  end

  # 마지막 메시지
  def last_message
    messages.unscoped.where(server_channel_id: id).order(created_at: :desc).first
  end
end
