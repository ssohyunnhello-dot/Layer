class WatchTogetherParticipant < ApplicationRecord
  belongs_to :room, class_name: "WatchTogetherRoom"
  belongs_to :user

  scope :active, -> { where(left_at: nil) }

  def leave!
    update(left_at: Time.current)
  end
end
