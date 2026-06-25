class DrawingParticipant < ApplicationRecord
  belongs_to :drawing_room
  belongs_to :user

  scope :active, -> { where(left_at: nil) }
end
