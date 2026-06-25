class ServerInvite < ApplicationRecord
  belongs_to :server
  belongs_to :inviter, class_name: 'User'
  belongs_to :channel, class_name: 'ServerChannel', optional: true

  before_create :generate_code

  validates :code, uniqueness: true

  scope :active, -> { where('expires_at IS NULL OR expires_at > ?', Time.current) }
  scope :available, -> { where('max_uses IS NULL OR uses < max_uses') }

  def expired?
    expires_at.present? && expires_at < Time.current
  end

  def exhausted?
    max_uses.present? && uses >= max_uses
  end

  def valid_invite?
    !expired? && !exhausted?
  end

  def use!
    increment!(:uses)
  end

  def invite_url
    "/servers/join?code=#{code}"
  end

  private

  def generate_code
    self.code ||= SecureRandom.alphanumeric(8)
  end
end
