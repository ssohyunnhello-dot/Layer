class VoiceCallRequest < ApplicationRecord
  belongs_to :caller, class_name: "User"
  belongs_to :callee, class_name: "User"

  validates :channel_name, presence: true
  validates :status, presence: true, inclusion: { in: %w[pending accepted rejected expired] }

  scope :pending, -> { where(status: "pending") }
  scope :active, -> { pending.where("expires_at > ?", Time.current) }

  before_create :set_expiration

  def expired?
    expires_at && expires_at < Time.current
  end

  def pending?
    status == "pending"
  end

  def accept!
    update!(status: "accepted")
  end

  def reject!
    update!(status: "rejected")
  end

  private

  def set_expiration
    self.expires_at ||= 30.seconds.from_now
  end
end
