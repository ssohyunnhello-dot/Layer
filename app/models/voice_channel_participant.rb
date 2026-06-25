class VoiceChannelParticipant < ApplicationRecord
  belongs_to :channel, class_name: "VoiceChannel"
  belongs_to :user

  def leave!
    destroy
  end

  def toggle_mute!
    update(is_muted: !is_muted)
  end

  def toggle_deafen!
    update(is_deafened: !is_deafened)
  end
end
