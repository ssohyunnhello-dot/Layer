class BotServer < ApplicationRecord
  belongs_to :bot
  belongs_to :server

  validates :bot_id, uniqueness: { scope: :server_id }

  # 봇 권한 (서버별)
  def permissions
    self[:permissions] || 0
  end

  def has_permission?(permission)
    bit = Role::PERMISSIONS[permission.to_sym]
    return false unless bit
    (permissions & bit) != 0
  end
end
