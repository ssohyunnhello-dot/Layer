# 관리자 행위 감사 로그 (append-only).
# 관리자 권한 변경, 계정 잠금/해제, 사용자 삭제 등 위험 작업을 기록한다.
class AdminAuditLog < ApplicationRecord
  # admin_id 컬럼은 FK 가 없어 관리자가 삭제돼도 로그가 남는다.
  belongs_to :admin, class_name: "User", optional: true

  validates :action, presence: true

  scope :recent, -> { order(created_at: :desc) }

  # 생성 후에는 수정 불가(불변 로그). 삭제는 보존 정책에 따라 허용.
  def readonly?
    !new_record?
  end
end
