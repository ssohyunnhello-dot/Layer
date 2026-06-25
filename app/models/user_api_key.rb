class UserApiKey < ApplicationRecord
  belongs_to :user

  before_create :generate_key

  validates :name, presence: true, length: { maximum: 100 }
  validates :key_hash, uniqueness: true

  attr_accessor :plain_key

  scope :active, -> { where('expires_at IS NULL OR expires_at > ?', Time.current) }

  def expired?
    expires_at.present? && expires_at < Time.current
  end

  def touch_last_used!
    touch(:last_used_at)
  end

  def revoke!
    update!(expires_at: Time.current)
  end

  private

  def generate_key
    self.plain_key = SecureRandom.urlsafe_base64(32)
    self.key_hash = Digest::SHA256.hexdigest(plain_key)
  end
end
