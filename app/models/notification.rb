class Notification < ApplicationRecord
  belongs_to :user                                   # 수신자
  belongs_to :actor, class_name: "User", optional: true
  belongs_to :notifiable, polymorphic: true, optional: true

  TYPES = %w[friend_request friend_accepted mention].freeze

  validates :notification_type, presence: true

  scope :unread, -> { where(read_at: nil) }
  scope :recent, -> { order(created_at: :desc) }

  # 알림 생성 헬퍼. 자기 자신에게는 알림을 만들지 않는다.
  def self.notify(user:, type:, actor: nil, notifiable: nil, data: {})
    return nil if user.nil?
    return nil if actor && actor.id == user.id

    create(
      user: user,
      actor: actor,
      notification_type: type,
      notifiable: notifiable,
      data: data.to_json
    )
  end

  def read?
    read_at.present?
  end

  def mark_read!
    update_column(:read_at, Time.current) unless read?
  end

  def parsed_data
    JSON.parse(data.presence || "{}")
  rescue JSON::ParserError
    {}
  end

  # 표시용 메시지 텍스트
  def message
    name = actor&.nickname.presence || actor&.name || "알 수 없음"
    case notification_type
    when "friend_request"  then "#{name}님이 친구 요청을 보냈어요"
    when "friend_accepted" then "#{name}님이 친구 요청을 수락했어요"
    when "mention"         then "#{name}님이 회원님을 멘션했어요"
    else "새로운 알림"
    end
  end
end
