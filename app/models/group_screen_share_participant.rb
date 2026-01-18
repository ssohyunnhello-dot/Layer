class GroupScreenShareParticipant < ApplicationRecord
  belongs_to :room, class_name: "GroupScreenShareRoom"
  belongs_to :user

  validates :room_id, uniqueness: { scope: :user_id, conditions: -> { where(left_at: nil) } }

  scope :active, -> { where(left_at: nil) }
  scope :sharing, -> { where(is_sharing: true) }

  def active?
    left_at.nil?
  end

  def leave!
    update!(left_at: Time.current, is_sharing: false)
  end

  def start_sharing!
    update!(is_sharing: true)
  end

  def stop_sharing!
    update!(is_sharing: false)
  end
end
