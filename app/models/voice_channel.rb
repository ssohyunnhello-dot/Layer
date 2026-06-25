class VoiceChannel < ApplicationRecord
  belongs_to :owner, class_name: "User"
  has_many :participants, class_name: "VoiceChannelParticipant", foreign_key: :channel_id, dependent: :destroy

  validates :name, presence: true, length: { maximum: 50 }

  scope :public_channels, -> { where(is_public: true) }

  def active_participants
    participants.joins(:user).where(users: { online_status: [:online, :away, :busy] })
  end

  def participant_count
    active_participants.count
  end

  def user_in_channel?(user)
    participants.exists?(user: user)
  end
end
