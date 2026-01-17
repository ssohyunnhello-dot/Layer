class Friendship < ApplicationRecord
  belongs_to :requester, class_name: "User"
  belongs_to :receiver, class_name: "User"

  validates :requester_id, uniqueness: { scope: :receiver_id, message: "이미 친구 요청을 보냈습니다" }
  validate :cannot_friend_self
  validate :no_reverse_request, on: :create

  scope :pending, -> { where(status: "pending") }
  scope :accepted, -> { where(status: "accepted") }
  scope :rejected, -> { where(status: "rejected") }

  def pending?
    status == "pending"
  end

  def accepted?
    status == "accepted"
  end

  def rejected?
    status == "rejected"
  end

  def accept!
    update!(status: "accepted")
  end

  def reject!
    update!(status: "rejected")
  end

  private

  def cannot_friend_self
    if requester_id == receiver_id
      errors.add(:receiver_id, "자기 자신에게 친구 요청을 보낼 수 없습니다")
    end
  end

  def no_reverse_request
    if Friendship.exists?(requester_id: receiver_id, receiver_id: requester_id)
      errors.add(:base, "이미 상대방으로부터 친구 요청을 받았습니다")
    end
  end
end
