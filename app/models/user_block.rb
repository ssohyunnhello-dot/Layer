class UserBlock < ApplicationRecord
  belongs_to :blocker, class_name: "User"
  belongs_to :blocked, class_name: "User"

  validates :blocker_id, uniqueness: { scope: :blocked_id, message: "이미 차단한 사용자입니다" }
  validate :cannot_block_self

  scope :between, ->(user1, user2) {
    where("(blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)",
          user1.id, user2.id, user2.id, user1.id)
  }

  private

  def cannot_block_self
    errors.add(:blocked_id, "자기 자신을 차단할 수 없습니다") if blocker_id == blocked_id
  end
end
