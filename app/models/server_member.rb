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
