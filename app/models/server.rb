class Server < ApplicationRecord
  belongs_to :owner, class_name: "User"
  has_many :server_members, dependent: :destroy
  has_many :members, through: :server_members, source: :user
  has_many :roles, dependent: :destroy
  has_many :channel_categories, dependent: :destroy
  has_many :server_channels, dependent: :destroy
  has_many :server_invites, dependent: :destroy
  has_many :bot_servers, dependent: :destroy
  has_many :bots, through: :bot_servers

  validates :name, presence: true, length: { minimum: 2, maximum: 100 }
  validates :invite_code, uniqueness: true, allow_nil: true

  before_create :generate_invite_code
  after_create :create_default_role
  after_create :create_default_channels
  after_create :add_owner_as_member

  # 권한 비트 플래그
  PERMISSIONS = {
    view_channels: 1 << 0,
    send_messages: 1 << 1,
    manage_messages: 1 << 2,
    embed_links: 1 << 3,
    attach_files: 1 << 4,
    add_reactions: 1 << 5,
    mention_everyone: 1 << 6,
    connect: 1 << 7,
    speak: 1 << 8,
    mute_members: 1 << 9,
    deafen_members: 1 << 10,
    move_members: 1 << 11,
    manage_channels: 1 << 12,
    manage_server: 1 << 13,
    manage_roles: 1 << 14,
    manage_invites: 1 << 15,
    kick_members: 1 << 16,
    ban_members: 1 << 17,
    administrator: 1 << 31
  }.freeze

  DEFAULT_PERMISSIONS = PERMISSIONS[:view_channels] | PERMISSIONS[:send_messages] |
                        PERMISSIONS[:embed_links] | PERMISSIONS[:attach_files] |
                        PERMISSIONS[:add_reactions] | PERMISSIONS[:connect] |
                        PERMISSIONS[:speak]

  def generate_new_invite_code
    update(invite_code: SecureRandom.alphanumeric(8).upcase)
  end

  def member?(user)
    server_members.exists?(user: user)
  end

  def add_member(user, nickname: nil)
    return false if member?(user)
    return false if server_members.count >= max_members

    server_members.create!(user: user, nickname: nickname, joined_at: Time.current)
    increment!(:member_count)
    true
  end

  def remove_member(user)
    member = server_members.find_by(user: user)
    return false unless member

    member.destroy
    decrement!(:member_count)
    true
  end

  def text_channels
    server_channels.where(channel_type: 0)
  end

  def voice_channels
    server_channels.where(channel_type: 1)
  end

  private

  def generate_invite_code
    self.invite_code ||= SecureRandom.alphanumeric(8).upcase
  end

  def create_default_role
    roles.create!(
      name: "@everyone",
      color: "#99aab5",
      position: 0,
      permissions: DEFAULT_PERMISSIONS,
      hoist: false,
      mentionable: false
    )
  end

  def create_default_channels
    # 기본 카테고리
    general_category = channel_categories.create!(name: "일반", position: 0)
    voice_category = channel_categories.create!(name: "음성 채널", position: 1)

    # 기본 텍스트 채널
    server_channels.create!(
      category: general_category,
      name: "일반",
      channel_type: 0,
      position: 0
    )

    # 기본 음성 채널
    server_channels.create!(
      category: voice_category,
      name: "음성",
      channel_type: 1,
      position: 0,
      bitrate: 64000
    )
  end

  def add_owner_as_member
    server_members.create!(
      user: owner,
      joined_at: Time.current
    )
    increment!(:member_count)
  end
end
