class Role < ApplicationRecord
  belongs_to :server
  has_many :member_roles, dependent: :destroy
  has_many :server_members, through: :member_roles

  validates :name, presence: true, length: { maximum: 100 }
  validates :color, format: { with: /\A#[0-9a-fA-F]{6}\z/ }

  default_scope { order(position: :desc) }

  def everyone?
    name == "@everyone"
  end

  def has_permission?(permission_name)
    perm = Server::PERMISSIONS[permission_name.to_sym]
    return false unless perm
    (permissions & perm) != 0
  end

  def add_permission(permission_name)
    perm = Server::PERMISSIONS[permission_name.to_sym]
    return unless perm
    self.permissions |= perm
  end

  def remove_permission(permission_name)
    perm = Server::PERMISSIONS[permission_name.to_sym]
    return unless perm
    self.permissions &= ~perm
  end
end
