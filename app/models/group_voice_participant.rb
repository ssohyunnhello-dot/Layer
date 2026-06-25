class GroupVoiceParticipant < ApplicationRecord
  belongs_to :room, class_name: "GroupVoiceRoom"
  belongs_to :user

  scope :active, -> { where(left_at: nil) }

  def leave!
    update(left_at: Time.current)
  end

  def toggle_mute!
    update(is_muted: !is_muted)
  end

  def toggle_video!
    update(is_video_on: !is_video_on)
  end
end
