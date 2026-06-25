module Admin
  class BaseController < ApplicationController
    before_action :require_admin

    private

    def require_admin
      unless current_user&.admin?
        respond_to do |format|
          format.html { redirect_to main_path, alert: "관리자만 접근할 수 있습니다." }
          format.json { render json: { error: "관리자 권한이 필요합니다" }, status: :forbidden }
        end
      end
    end

    # 관리자 위험 작업 감사 로그. 로깅 실패가 본 작업을 막지 않도록 예외를 흡수한다.
    # details 는 문자열 또는 Hash(자동 JSON 직렬화)를 받는다.
    def log_admin_action(action, target: nil, details: nil)
      AdminAuditLog.create(
        admin_id: current_user&.id,
        action: action.to_s,
        target_type: target&.class&.name,
        target_id: target&.id,
        details: details.is_a?(String) ? details : details&.to_json,
        ip_address: request.remote_ip,
        created_at: Time.current
      )
    rescue => e
      Rails.logger.error("[AdminAudit] '#{action}' 기록 실패: #{e.message}")
    end
  end
end
