class Webhook < ApplicationRecord
  belongs_to :server_channel, foreign_key: :channel_id
  belongs_to :creator, class_name: 'User'

  before_create :generate_token

  validates :name, presence: true, length: { maximum: 80 }
  validates :token, uniqueness: true

  def webhook_url
    "/api/v1/webhooks/#{id}/#{token}"
  end

  def execute(content:, username: nil, avatar_url: nil, embeds: nil)
    ServerMessage.create!(
      channel_id: channel_id,
      author_id: creator_id,
      content: content,
      webhook_id: id
    )
  end

  def regenerate_token!
    update!(token: SecureRandom.urlsafe_base64(32))
  end

  private

  def generate_token
    self.token ||= SecureRandom.urlsafe_base64(32)
  end
end
