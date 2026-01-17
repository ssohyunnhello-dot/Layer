class User < ApplicationRecord
  has_secure_password

  # 온라인 상태
  enum :online_status, { offline: 0, online: 1, away: 2, busy: 3 }

  # 친구 관계
  has_many :sent_friend_requests, class_name: "Friendship", foreign_key: :requester_id, dependent: :destroy
  has_many :received_friend_requests, class_name: "Friendship", foreign_key: :receiver_id, dependent: :destroy

  # 메시지
  has_many :sent_messages, class_name: "Message", foreign_key: :sender_id, dependent: :destroy
  has_many :received_messages, class_name: "Message", foreign_key: :receiver_id, dependent: :destroy

  # Validations
  validates :email, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :name, presence: true, length: { minimum: 2, maximum: 50 }
  validates :password, presence: true, length: { minimum: 6 }, on: :create
  validates :status_message, length: { maximum: 100 }, allow_blank: true
  validates :bio, length: { maximum: 500 }, allow_blank: true

  # 온라인 상태 업데이트
  def update_online_status(status)
    update(online_status: status, last_seen_at: Time.current)
  end

  # 온라인으로 변경
  def go_online!
    update(online_status: :online, last_seen_at: Time.current)
  end

  # 오프라인으로 변경
  def go_offline!
    update(online_status: :offline, last_seen_at: Time.current)
  end

  # 마지막 접속 시간 업데이트 (페이지 방문 시)
  def touch_last_seen!
    # 1분 이내 업데이트는 스킵 (성능 최적화)
    return if last_seen_at && last_seen_at > 1.minute.ago
    update_columns(last_seen_at: Time.current, online_status: User.online_statuses[:online])
  end

  # 실제 온라인 여부 (2분 이내 활동)
  def currently_online?
    online? && last_seen_at && last_seen_at > 2.minutes.ago
  end

  # 마지막 접속 시간 업데이트 (구버전 호환)
  def touch_last_seen
    touch_last_seen!
  end

  # 프로필 사진 URL (기본 아바타 또는 업로드된 이미지)
  def avatar_url
    avatar.presence || default_avatar_url
  end

  # 기본 아바타 (간단한 사람 실루엣)
  def default_avatar_url
    # 사용자 이름 기반 배경색 생성
    colors = %w[6366f1 8b5cf6 ec4899 f43f5e f97316 eab308 22c55e 14b8a6 06b6d4 3b82f6]
    color = colors[name.bytes.sum % colors.length]

    # 간단한 사람 실루엣 SVG (전화/안내판 스타일)
    svg = <<~SVG
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
        <rect width="100" height="100" fill="##{color}"/>
        <circle cx="50" cy="35" r="18" fill="white"/>
        <ellipse cx="50" cy="85" rx="30" ry="25" fill="white"/>
      </svg>
    SVG

    "data:image/svg+xml;base64,#{Base64.strict_encode64(svg)}"
  end

  # 상태 표시 텍스트
  def status_display
    case online_status
    when "online" then "온라인"
    when "away" then "자리비움"
    when "busy" then "바쁨"
    else "오프라인"
    end
  end

  # 상태 색상 (CSS 클래스용)
  def status_color
    case online_status
    when "online" then "bg-emerald-500"
    when "away" then "bg-yellow-500"
    when "busy" then "bg-red-500"
    else "bg-gray-500"
    end
  end

  # 아바타 테두리 색상 (온라인: 초록, 오프라인: 빨강)
  def avatar_border_color
    offline? ? "border-red-500" : "border-emerald-500"
  end

  # 수락된 친구 목록
  def friends
    friend_ids = Friendship.accepted
      .where("requester_id = ? OR receiver_id = ?", id, id)
      .pluck(:requester_id, :receiver_id)
      .flatten
      .uniq
      .reject { |uid| uid == id }
    User.where(id: friend_ids)
  end

  # 특정 사용자와 친구인지 확인
  def friend_with?(user)
    return false if user.nil? || user.id == id
    Friendship.accepted
      .where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
             id, user.id, user.id, id)
      .exists?
  end

  # 특정 사용자와의 친구 관계 상태 확인
  def friendship_status_with(user)
    return nil if user.nil? || user.id == id

    friendship = Friendship
      .where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
             id, user.id, user.id, id)
      .first

    return nil unless friendship

    if friendship.accepted?
      :friends
    elsif friendship.pending?
      friendship.requester_id == id ? :pending_sent : :pending_received
    elsif friendship.rejected?
      :rejected
    end
  end

  # 받은 친구 요청 (대기 중)
  def pending_friend_requests
    received_friend_requests.pending
  end

  # 친구 요청 수
  def pending_friend_request_count
    pending_friend_requests.count
  end

  # 읽지 않은 메시지 수
  def unread_message_count
    received_messages.unread.count
  end

  # 특정 사용자와의 대화
  def conversation_with(user)
    Message.between(self, user).order(created_at: :asc)
  end

  # 특정 사용자로부터 온 읽지 않은 메시지 수
  def unread_from(user)
    received_messages.where(sender: user).unread.count
  end
end
