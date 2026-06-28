class User < ApplicationRecord
  has_secure_password

  # 비밀번호 재설정용 서명 토큰 (30분 만료).
  # 블록이 password_digest 일부를 포함하므로, 비밀번호가 바뀌면 기존 토큰은 자동 무효화된다.
  generates_token_for :password_reset, expires_in: 30.minutes do
    password_digest&.last(10)
  end

  # 이메일 인증용 서명 토큰 (24시간 만료).
  generates_token_for :email_verification, expires_in: 1.day

  # 이메일 인증 여부
  def verified?
    email_verified_at.present?
  end

  def verify_email!
    update_column(:email_verified_at, Time.current) unless verified?
  end

  # 상수
  MAX_FAILED_LOGIN_ATTEMPTS = 5
  ACCOUNT_LOCK_DURATION = 30.minutes
  PASSWORD_MIN_LENGTH = 8

  # 이메일 검증 정규식 (도메인 필수, TLD 포함)
  STRICT_EMAIL_REGEX = /\A[\w+\-.]+@[a-z\d\-]+(\.[a-z\d\-]+)*\.[a-z]{2,}\z/i

  # 온라인 상태
  enum :online_status, { offline: 0, online: 1, away: 2, busy: 3 }

  # 관리자 여부 확인
  def admin?
    admin == true
  end

  # 친구 관계
  has_many :sent_friend_requests, class_name: "Friendship", foreign_key: :requester_id, dependent: :destroy
  has_many :received_friend_requests, class_name: "Friendship", foreign_key: :receiver_id, dependent: :destroy

  # 메시지
  has_many :sent_messages, class_name: "Message", foreign_key: :sender_id, dependent: :destroy
  has_many :received_messages, class_name: "Message", foreign_key: :receiver_id, dependent: :destroy

  # 푸시 알림 구독
  has_many :push_subscriptions, dependent: :destroy

  # 인앱 알림 (수신자 기준)
  has_many :notifications, dependent: :destroy

  def unread_notification_count
    notifications.unread.count
  end

  # 차단
  has_many :blocks, class_name: "UserBlock", foreign_key: :blocker_id, dependent: :destroy
  has_many :blocked_users, through: :blocks, source: :blocked
  has_many :blocked_by_records, class_name: "UserBlock", foreign_key: :blocked_id, dependent: :destroy
  has_many :blocked_by_users, through: :blocked_by_records, source: :blocker

  # 서버 멤버십
  has_many :server_members, dependent: :destroy
  has_many :servers, through: :server_members
  has_many :owned_servers, class_name: "Server", foreign_key: :owner_id, dependent: :destroy
  has_many :sent_server_invites, class_name: "ServerInvite", foreign_key: :inviter_id, dependent: :destroy
  has_many :authored_server_messages, class_name: "ServerMessage", foreign_key: :author_id, dependent: :destroy

  # 채널
  has_many :channel_permissions, dependent: :destroy
  has_many :channel_read_states, dependent: :destroy

  # 메시지 반응
  has_many :message_reactions, dependent: :destroy

  # 음성 메시지
  has_many :sent_voice_messages, class_name: "VoiceMessage", foreign_key: :sender_id, dependent: :destroy
  has_many :received_voice_messages, class_name: "VoiceMessage", foreign_key: :receiver_id, dependent: :destroy

  # 통화/영상/음성 통화 요청
  has_many :caller_voice_call_requests, class_name: "VoiceCallRequest", foreign_key: :caller_id, dependent: :destroy
  has_many :callee_voice_call_requests, class_name: "VoiceCallRequest", foreign_key: :callee_id, dependent: :destroy
  has_many :caller_video_call_requests, class_name: "VideoCallRequest", foreign_key: :caller_id, dependent: :destroy
  has_many :callee_video_call_requests, class_name: "VideoCallRequest", foreign_key: :callee_id, dependent: :destroy

  # 통화 기록/품질 (callee 는 nullable 이라 보존)
  has_many :caller_call_logs, class_name: "CallLog", foreign_key: :caller_id, dependent: :destroy
  has_many :callee_call_logs, class_name: "CallLog", foreign_key: :callee_id, dependent: :nullify
  has_many :call_quality_metrics, dependent: :destroy
  has_many :user_call_settings, class_name: "UserCallSettings", dependent: :destroy

  # 화면 공유
  has_many :sent_screen_share_requests, class_name: "ScreenShareRequest", foreign_key: :sharer_id, dependent: :destroy
  has_many :received_screen_share_requests, class_name: "ScreenShareRequest", foreign_key: :viewer_id, dependent: :destroy
  has_many :hosted_screen_share_rooms, class_name: "ScreenShareRoom", foreign_key: :host_id, dependent: :destroy
  has_many :group_screen_share_participants, dependent: :destroy
  has_many :hosted_group_screen_share_rooms, class_name: "GroupScreenShareRoom", foreign_key: :host_id, dependent: :destroy

  # 음성/영상 방
  has_many :hosted_voice_rooms, class_name: "VoiceRoom", foreign_key: :host_id, dependent: :destroy
  has_many :hosted_video_rooms, class_name: "VideoRoom", foreign_key: :host_id, dependent: :destroy
  has_many :group_voice_participants, dependent: :destroy
  has_many :hosted_group_voice_rooms, class_name: "GroupVoiceRoom", foreign_key: :host_id, dependent: :destroy
  has_many :owned_voice_channels, class_name: "VoiceChannel", foreign_key: :owner_id, dependent: :destroy
  has_many :voice_channel_participants, dependent: :destroy

  # 그림(캐치마인드) 방
  has_many :hosted_drawing_rooms, class_name: "DrawingRoom", foreign_key: :host_id, dependent: :destroy
  has_many :drawing_participants, dependent: :destroy

  # 같이보기 방
  has_many :hosted_watch_together_rooms, class_name: "WatchTogetherRoom", foreign_key: :host_id, dependent: :destroy
  has_many :watch_together_participants, dependent: :destroy

  # 피드백 (user 는 nullable 이라 보존)
  has_many :feedbacks, dependent: :nullify
  has_many :feedback_comments, dependent: :destroy
  has_many :feedback_votes, dependent: :destroy

  # API / OAuth / 봇 / 웹훅
  has_many :owned_api_applications, class_name: "ApiApplication", foreign_key: :owner_id, dependent: :destroy
  has_many :oauth_access_tokens, dependent: :destroy
  has_many :user_api_keys, dependent: :destroy
  has_many :added_bot_servers, class_name: "BotServer", foreign_key: :added_by_id, dependent: :destroy
  has_many :created_webhooks, class_name: "Webhook", foreign_key: :creator_id, dependent: :destroy

  # username alias (코드 호환성을 위해)
  alias_attribute :username, :name

  # Validations
  validates :email, presence: true,
                    uniqueness: { case_sensitive: false },
                    format: { with: STRICT_EMAIL_REGEX, message: "올바른 이메일 형식이 아닙니다 (예: user@example.com)" }
  validates :name, presence: true, length: { minimum: 2, maximum: 50 }
  validates :password, presence: true,
                       length: { minimum: PASSWORD_MIN_LENGTH, message: "은(는) 최소 #{PASSWORD_MIN_LENGTH}자 이상이어야 합니다" },
                       on: :create
  validates :password, length: { minimum: PASSWORD_MIN_LENGTH, message: "은(는) 최소 #{PASSWORD_MIN_LENGTH}자 이상이어야 합니다" },
                       allow_nil: true,
                       on: :update
  validate :password_complexity, if: -> { password.present? }
  validates :status_message, length: { maximum: 100 }, allow_blank: true
  validates :bio, length: { maximum: 500 }, allow_blank: true
  validates :nickname, presence: { message: "은(는) 필수입니다" }, on: :create
  validates :nickname, length: { minimum: 2, maximum: 30, message: "은(는) 2자 이상 30자 이하이어야 합니다" },
                       uniqueness: { case_sensitive: false, message: "은(는) 이미 사용 중입니다" },
                       format: { with: /\A[a-zA-Z0-9가-힣_]+\z/, message: "은(는) 영문, 숫자, 한글, 밑줄(_)만 사용할 수 있습니다" },
                       allow_blank: true, unless: :nickname_was_set?

  # 닉네임이 이미 설정되어 있었는지 확인
  def nickname_was_set?
    nickname.present? && (new_record? || nickname_was.present?)
  end

  # 비밀번호 복잡성 검증
  def password_complexity
    return if password.blank?

    errors.add(:password, "은(는) 영문자를 포함해야 합니다") unless password.match?(/[a-zA-Z]/)
    errors.add(:password, "은(는) 숫자를 포함해야 합니다") unless password.match?(/\d/)
  end

  # 계정 잠금 여부 확인
  def locked?
    locked_at.present? && locked_at > ACCOUNT_LOCK_DURATION.ago
  end

  # 계정 잠금 남은 시간 (분)
  def lock_remaining_minutes
    return 0 unless locked?
    ((locked_at + ACCOUNT_LOCK_DURATION - Time.current) / 60).ceil
  end

  # 로그인 실패 기록
  def record_failed_login!
    increment!(:failed_login_attempts)
    update_column(:last_failed_login_at, Time.current)

    # 최대 실패 횟수 초과 시 계정 잠금
    if failed_login_attempts >= MAX_FAILED_LOGIN_ATTEMPTS
      update_column(:locked_at, Time.current)
    end
  end

  # 로그인 성공 시 실패 횟수 초기화
  def reset_failed_login_attempts!
    update_columns(failed_login_attempts: 0, locked_at: nil, last_failed_login_at: nil)
  end

  # 계정 잠금 해제 (시간 경과 후 자동 호출)
  def unlock_if_expired!
    if locked_at.present? && locked_at <= ACCOUNT_LOCK_DURATION.ago
      update_columns(failed_login_attempts: 0, locked_at: nil)
    end
  end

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

  # 표시할 이름 (다른 사용자에게는 닉네임만 보여줌)
  def display_name(viewer = nil)
    # 본인이 보는 경우 본명도 표시
    if viewer && viewer.id == id
      nickname.presence || name
    else
      # 다른 사용자가 보는 경우 닉네임만 표시
      nickname.presence || "익명"
    end
  end

  # 본명 (본인만 볼 수 있음)
  def real_name
    name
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

  # 추천 친구 — 같은 서버에 속한(공유 커뮤니티) 아직 친구가 아닌 사람들.
  # 공유 서버 수가 많은 순으로 정렬.
  def suggested_friends(limit = 5)
    my_server_ids = server_members.select(:server_id)
    return User.none unless server_members.exists?

    exclude_ids = friends.pluck(:id) + blocked_users.pluck(:id) + blocked_by_users.pluck(:id) + [id]

    User.joins(:server_members)
        .where(server_members: { server_id: my_server_ids })
        .where.not(id: exclude_ids)
        .group("users.id")
        .order(Arel.sql("COUNT(server_members.id) DESC"))
        .limit(limit)
  end

  # 추천 서버 — 아직 가입하지 않은 인기 공개 서버 (멤버 수 많은 순).
  def suggested_servers(limit = 4)
    Server.where(public: true)
          .where.not(id: server_members.select(:server_id))
          .order(member_count: :desc)
          .limit(limit)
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

  # 차단 여부 확인
  def blocked?(user)
    return false if user.nil?
    UserBlock.between(self, user).exists?
  end

  # 사용자 차단
  def block!(user)
    return false if user.nil? || user.id == id
    blocks.find_or_create_by!(blocked: user)
    # 기존 친구 관계 삭제
    Friendship.where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
                     id, user.id, user.id, id).destroy_all
    true
  end

  # 차단 해제
  def unblock!(user)
    return false if user.nil?
    blocks.where(blocked: user).destroy_all
    true
  end

  # 수락된 친구 목록 (캐싱)
  def cached_friends
    Rails.cache.fetch("user_#{id}_friends", expires_in: 1.minute) do
      friends.to_a
    end
  end

  # 감정 상태 이모지 목록
  MOOD_EMOJIS = %w[😊 😢 😡 😴 🤔 😎 🥳 😍 🤒 💪 📚 🎮 🎵 ☕ 🍕 🏃 💼 🎉 😌 🔥]

  # 감정 상태 업데이트
  def update_mood!(emoji)
    return false unless MOOD_EMOJIS.include?(emoji) || emoji.blank?
    update(mood_emoji: emoji.presence, mood_updated_at: Time.current)
  end

  # 감정 상태가 최근인지 (24시간 이내)
  def mood_recent?
    mood_emoji.present? && mood_updated_at.present? && mood_updated_at > 24.hours.ago
  end

  # 표시할 감정 상태 (24시간 이내만)
  def display_mood
    mood_recent? ? mood_emoji : nil
  end
end
