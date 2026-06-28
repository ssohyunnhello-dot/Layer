class Report < ApplicationRecord
  belongs_to :reporter, class_name: "User"
  belongs_to :reportable, polymorphic: true

  # 신고 가능한 대상 타입 화이트리스트 (constantize 안전성)
  REPORTABLE_TYPES = %w[User ServerMessage Message].freeze

  # 신고 사유 (코드 → 표시 라벨)
  REASONS = {
    "harassment"    => "괴롭힘·혐오 표현",
    "spam"          => "스팸·광고·도배",
    "inappropriate" => "부적절한 콘텐츠",
    "impersonation" => "사칭",
    "other"         => "기타"
  }.freeze

  enum :status, { pending: 0, reviewing: 1, resolved: 2, dismissed: 3 }

  validates :reportable_type, inclusion: { in: REPORTABLE_TYPES }
  validates :reason, inclusion: { in: REASONS.keys, message: "올바른 신고 사유를 선택하세요" }
  validates :details, length: { maximum: 1000 }
  validates :reporter_id, uniqueness: {
    scope: [:reportable_type, :reportable_id],
    message: "이미 신고한 대상입니다"
  }
  validate :not_self_report

  scope :open, -> { where(status: [:pending, :reviewing]) }

  def reason_label
    REASONS[reason]
  end

  private

  def not_self_report
    if reportable_type == "User" && reportable_id == reporter_id
      errors.add(:base, "자기 자신은 신고할 수 없습니다")
    end
  end
end
