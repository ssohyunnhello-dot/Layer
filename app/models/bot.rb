class Bot < ApplicationRecord
  belongs_to :api_application
  has_many :bot_servers, dependent: :destroy
  has_many :servers, through: :bot_servers

  validates :username, presence: true, length: { maximum: 32 }
  validates :token, presence: true, uniqueness: true

  before_validation :generate_token, on: :create
  before_validation :generate_discriminator, on: :create

  def regenerate_token!
    update!(token: generate_bot_token)
  end

  def avatar_url_or_default
    avatar_url.presence || default_avatar
  end

  def full_username
    "#{username}##{discriminator}"
  end

  def in_server?(server)
    bot_servers.exists?(server: server)
  end

  private

  def generate_token
    self.token ||= generate_bot_token
  end

  def generate_bot_token
    # Bot token format: base64(bot_id).timestamp.hmac
    base = Base64.urlsafe_encode64(id.to_s)
    timestamp = Time.current.to_i.to_s(36)
    signature = OpenSSL::HMAC.hexdigest("SHA256", Rails.application.secret_key_base, "#{base}.#{timestamp}")[0..26]
    "#{base}.#{timestamp}.#{signature}"
  end

  def generate_discriminator
    self.discriminator ||= format("%04d", rand(1..9999))
  end

  def default_avatar
    colors = %w[5865F2 57F287 FEE75C EB459E ED4245]
    color = colors[discriminator.to_i % 5]
    "https://cdn.discordapp.com/embed/avatars/#{discriminator.to_i % 5}.png"
  end
end
