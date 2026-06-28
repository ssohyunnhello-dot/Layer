class Message < ApplicationRecord
  belongs_to :sender, class_name: "User"
  belongs_to :receiver, class_name: "User"

  validates :content, presence: true, length: { maximum: 2000 }
  validates :attachment_url, length: { maximum: 500 }, allow_blank: true
  validates :attachment_type, inclusion: { in: %w[image file audio], allow_blank: true }
  validate :must_be_friends
  validate :not_blocked

  scope :unread, -> { where(read_at: nil) }
  scope :between, ->(user1, user2) {
    where("(sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)",
          user1.id, user2.id, user2.id, user1.id)
  }

  def read?
    read_at.present?
  end

  def mark_as_read!
    update(read_at: Time.current) unless read?
  end

  private

  def must_be_friends
    unless sender&.friend_with?(receiver)
      errors.add(:base, "친구에게만 메시지를 보낼 수 있습니다")
    end
  end

  # 방어적 차단 검증 — 차단(어느 방향이든)이 존재하면 메시지를 거부한다.
  # 정상 흐름에선 block!이 친구 관계를 지워 must_be_friends가 이미 막지만,
  # 데이터 불일치 상황에 대비한 belt-and-suspenders 검증.
  def not_blocked
    if sender && receiver && sender.blocked?(receiver)
      errors.add(:base, "차단된 사용자에게는 메시지를 보낼 수 없습니다")
    end
  end
end
