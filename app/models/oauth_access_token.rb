class OauthAccessToken < ApplicationRecord
  belongs_to :api_application
  belongs_to :user

  before_create :generate_tokens

  validates :token, uniqueness: true
  validates :refresh_token, uniqueness: true, allow_nil: true

  scope :active, -> { where('expires_at > ? AND revoked_at IS NULL', Time.current) }

  def expired?
    expires_at < Time.current
  end

  def revoked?
    revoked_at.present?
  end

  def valid_token?
    !expired? && !revoked?
  end

  def revoke!
    update!(revoked_at: Time.current)
  end

  def refresh!
    return nil if revoked? || refresh_token.blank?

    self.class.create!(
      api_application: api_application,
      user: user,
      scopes: scopes,
      expires_at: 7.days.from_now
    ).tap { revoke! }
  end

  def has_scope?(scope)
    scopes.to_s.split(' ').include?(scope.to_s)
  end

  private

  def generate_tokens
    self.token ||= SecureRandom.urlsafe_base64(32)
    self.refresh_token ||= SecureRandom.urlsafe_base64(32)
    self.expires_at ||= 7.days.from_now
  end
end
