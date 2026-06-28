class GroupVoiceRoom < ApplicationRecord
  belongs_to :host, class_name: "User"
  # 서버 음성 채널과 연결된 상시 방인 경우 (1:1 그룹통화방은 nil)
  belongs_to :server_channel, optional: true
  has_many :participants, class_name: "GroupVoiceParticipant", foreign_key: :room_id, dependent: :destroy

  validates :room_code, presence: true, uniqueness: true
  validates :max_participants, numericality: { greater_than: 0, less_than_or_equal_to: 8 }

  before_validation :generate_room_code, on: :create

  scope :active, -> { where(ended_at: nil) }

  def active?
    ended_at.nil?
  end

  def end!
    update(ended_at: Time.current)
    participants.update_all(left_at: Time.current)
  end

  def active_participants
    participants.where(left_at: nil)
  end

  def participant_count
    active_participants.count
  end

  def full?
    participant_count >= max_participants
  end

  def can_join?
    active? && !full?
  end

  private

  def generate_room_code
    self.room_code ||= SecureRandom.alphanumeric(8).upcase
  end
end
