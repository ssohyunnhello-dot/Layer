class ApiApplication < ApplicationRecord
  belongs_to :owner, class_name: "User"
  has_one :bot, dependent: :destroy
  has_many :oauth_access_tokens, dependent: :destroy

  validates :name, presence: true, length: { maximum: 100 }
  validates :client_id, presence: true, uniqueness: true
  validates :client_secret, presence: true

  before_validation :generate_credentials, on: :create

  serialize :redirect_uris, coder: JSON

  # OAuth 스코프
  SCOPES = %w[
    identify
    email
    guilds
    guilds.join
    messages.read
    messages.write
    bot
    webhook.incoming
  ].freeze

  def regenerate_secret!
    update!(client_secret: SecureRandom.hex(32))
  end

  def valid_redirect_uri?(uri)
    return false if redirect_uris.blank?
    redirect_uris.include?(uri)
  end

  private

  def generate_credentials
    self.client_id ||= SecureRandom.hex(16)
    self.client_secret ||= SecureRandom.hex(32)
  end
end
