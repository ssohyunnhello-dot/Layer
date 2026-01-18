class GroupScreenShareRoom < ApplicationRecord
  belongs_to :host, class_name: "User"
  has_many :participants, class_name: "GroupScreenShareParticipant", foreign_key: :room_id, dependent: :destroy
  has_many :users, through: :participants

  validates :room_code, presence: true, uniqueness: true

  before_validation :generate_room_code, on: :create

  scope :active, -> { where(ended_at: nil) }

  def active?
    ended_at.nil?
  end

  def end!
    update!(ended_at: Time.current)
    participants.update_all(left_at: Time.current)
  end

  def active_participants
    participants.where(left_at: nil)
  end

  def sharing_participants
    active_participants.where(is_sharing: true)
  end

  def participant_count
    active_participants.count
  end

  private

  def generate_room_code
    self.room_code ||= SecureRandom.alphanumeric(8).upcase
  end
end
