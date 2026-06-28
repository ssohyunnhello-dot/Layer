class ChannelPermission < ApplicationRecord
  belongs_to :server_channel
  belongs_to :role, optional: true
  belongs_to :user, optional: true

  validate :role_or_user_present

  # 권한 비트 플래그 (채널별 오버라이드)
  PERMISSIONS = {
    view_channel: 1 << 0,
    send_messages: 1 << 1,
    read_message_history: 1 << 2,
    connect: 1 << 3,
    speak: 1 << 4,
    stream: 1 << 5,
    embed_links: 1 << 6,
    attach_files: 1 << 7,
    use_voice_activity: 1 << 8,
    priority_speaker: 1 << 9,
    mute_members: 1 << 10,
    deafen_members: 1 << 11,
    move_members: 1 << 12,
    manage_channel: 1 << 13,
    manage_messages: 1 << 14
  }.freeze

  # 모든 채널 권한 비트의 합집합 (소유자/관리자 바이패스용)
  ALL = PERMISSIONS.values.inject(0, :|)

  # 채널 권한 이름 → 동등한 서버 단위 권한(Server::PERMISSIONS) 이름.
  # 매핑이 없는 권한(read_message_history, stream 등)은 서버 단위 개념이 없어
  # 채널 오버라이드로 deny 되지 않는 한 기본 허용으로 간주한다.
  SERVER_EQUIVALENT = {
    view_channel:    :view_channels,
    send_messages:   :send_messages,
    embed_links:     :embed_links,
    attach_files:    :attach_files,
    connect:         :connect,
    speak:           :speak,
    mute_members:    :mute_members,
    deafen_members:  :deafen_members,
    move_members:    :move_members,
    manage_channel:  :manage_channels,
    manage_messages: :manage_messages
  }.freeze

  def allows?(permission)
    bit = PERMISSIONS[permission.to_sym]
    return false unless bit
    (self.allow & bit) != 0
  end

  def denies?(permission)
    bit = PERMISSIONS[permission.to_sym]
    return false unless bit
    (self.deny & bit) != 0
  end

  private

  def role_or_user_present
    if role_id.blank? && user_id.blank?
      errors.add(:base, "역할 또는 사용자 중 하나를 지정해야 합니다")
    end
    if role_id.present? && user_id.present?
      errors.add(:base, "역할과 사용자를 동시에 지정할 수 없습니다")
    end
  end
end
