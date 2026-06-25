class DrawingRoom < ApplicationRecord
  belongs_to :host, class_name: "User"
  has_many :participants, class_name: "DrawingParticipant", dependent: :destroy
  has_one :drawing_relay, dependent: :destroy
  has_one :catch_mind, dependent: :destroy

  before_create :generate_room_code

  scope :active, -> { where(ended_at: nil) }

  validates :name, presence: true, length: { maximum: 100 }

  def active?
    ended_at.nil?
  end

  def active_participants
    participants.where(left_at: nil)
  end

  def participant_count
    active_participants.count
  end

  private

  def generate_room_code
    loop do
      self.room_code = SecureRandom.alphanumeric(6).upcase
      break unless DrawingRoom.exists?(room_code: room_code)
    end
  end
end
