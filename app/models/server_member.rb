class ServerMember < ApplicationRecord
  belongs_to :server
  belongs_to :user
  has_many :member_roles, dependent: :destroy
  has_many :roles, through: :member_roles

  validates :server_id, uniqueness: { scope: :user_id }

  # 멤버의 최종 권한 계산
  def permissions
    base_permissions = server.roles.find_by(name: "@everyone")&.permissions || 0

    roles.each do |role|
      base_permissions |= role.permissions
    end

    # Administrator 권한이 있으면 모든 권한
    if (base_permissions & Server::PERMISSIONS[:administrator]) != 0
      return 0xFFFFFFFF
    end

    base_permissions
  end

  def has_permission?(permission_name)
    perm = Server::PERMISSIONS[permission_name.to_sym]
    return false unless perm

    # 서버 소유자는 모든 권한
    return true if server.owner_id == user_id

    (permissions & perm) != 0
  end

  # 특정 채널에서의 유효 권한 비트마스크 (ChannelPermission::PERMISSIONS 네임스페이스).
  # Discord식 해석 순서: 서버 base → @everyone 오버라이드 → 역할 오버라이드 누적 → 멤버 오버라이드.
  # (각 단계에서 deny 먼저 적용 후 allow)
  def permissions_in(channel)
    # 소유자 / administrator 는 전 권한 바이패스
    return ChannelPermission::ALL if server.owner_id == user_id

    base_server = permissions
    return ChannelPermission::ALL if (base_server & Server::PERMISSIONS[:administrator]) != 0

    # 1) 서버 단위 권한을 채널 권한 비트로 환산
    result = 0
    ChannelPermission::PERMISSIONS.each do |name, bit|
      server_perm = ChannelPermission::SERVER_EQUIVALENT[name]
      granted = if server_perm
        (base_server & Server::PERMISSIONS[server_perm]) != 0
      else
        true # 서버 단위 개념이 없는 권한은 기본 허용
      end
      result |= bit if granted
    end

    overrides = channel.channel_permissions.to_a
    return result if overrides.empty?

    everyone = server.roles.find_by(name: "@everyone")
    my_role_ids = roles.pluck(:id)

    # 2) @everyone 채널 오버라이드
    if everyone && (ov = overrides.find { |o| o.role_id == everyone.id })
      result = (result & ~ov.deny.to_i) | ov.allow.to_i
    end

    # 3) 멤버가 가진 역할들의 오버라이드 누적 (@everyone 제외)
    role_overrides = overrides.select do |o|
      o.role_id && o.role_id != everyone&.id && my_role_ids.include?(o.role_id)
    end
    if role_overrides.any?
      agg_deny  = role_overrides.inject(0) { |a, o| a | o.deny.to_i }
      agg_allow = role_overrides.inject(0) { |a, o| a | o.allow.to_i }
      result = (result & ~agg_deny) | agg_allow
    end

    # 4) 멤버 개인 오버라이드 (최우선)
    if (mo = overrides.find { |o| o.user_id == user_id })
      result = (result & ~mo.deny.to_i) | mo.allow.to_i
    end

    result
  end

  # 채널에서 특정 권한 보유 여부
  def can_in?(channel, permission_name)
    bit = ChannelPermission::PERMISSIONS[permission_name.to_sym]
    return false unless bit
    return true if server.owner_id == user_id
    (permissions_in(channel) & bit) != 0
  end

  def display_name
    nickname.presence || user.name
  end

  def highest_role
    roles.order(position: :desc).first || server.roles.find_by(name: "@everyone")
  end

  def role_color
    highest_role&.color || "#99aab5"
  end
end
