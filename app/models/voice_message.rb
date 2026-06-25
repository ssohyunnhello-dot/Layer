class VoiceMessage < ApplicationRecord
  belongs_to :sender, class_name: "User"
  belongs_to :receiver, class_name: "User"

  validates :audio_url, presence: true
  validates :duration, numericality: { greater_than_or_equal_to: 0 }

  scope :unread, -> { where(read_at: nil) }
  scope :between, ->(user1, user2) {
    where("(sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)",
          user1.id, user2.id, user2.id, user1.id)
  }

  def read?
    read_at.present?
  end

  def mark_as_read!
    update(read_at: Time.current) unless read?
  end

  def duration_formatted
    minutes = duration / 60
    seconds = duration % 60
    format("%d:%02d", minutes, seconds)
  end
end
