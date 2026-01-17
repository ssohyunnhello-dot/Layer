class User < ApplicationRecord
  has_secure_password

  # 온라인 상태
  enum :online_status, { offline: 0, online: 1, away: 2, busy: 3 }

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

  # 마지막 접속 시간 업데이트
  def touch_last_seen
    update_column(:last_seen_at, Time.current)
  end

  # 프로필 사진 URL (기본 아바타 또는 업로드된 이미지)
  def avatar_url
    avatar.presence || default_avatar_url
  end

  # 기본 아바타 (이름 이니셜 기반 색상)
  def default_avatar_url
    # Dicebear API 사용 (무료 아바타 생성)
    "https://api.dicebear.com/7.x/initials/svg?seed=#{CGI.escape(name)}&backgroundColor=random"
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
end
