module Admin
  class ReportsController < BaseController
    # 신고 검토 화면 — 접수된 신고 목록 조회 및 상태 처리.

    VALID_STATUSES = Report.statuses.keys.freeze # pending/reviewing/resolved/dismissed

    def index
      @status = params[:status].presence_in(VALID_STATUSES) || "open"

      scope = Report.includes(:reporter, :reportable).order(created_at: :desc)
      @reports = @status == "open" ? scope.open : scope.where(status: @status)

      @counts = {
        open:      Report.open.count,
        pending:   Report.pending.count,
        reviewing: Report.reviewing.count,
        resolved:  Report.resolved.count,
        dismissed: Report.dismissed.count,
        all:       Report.count
      }
    end

    # 신고 상태 변경 (검토중/해결/기각)
    def update
      report = Report.find(params[:id])
      new_status = params[:status].to_s

      unless VALID_STATUSES.include?(new_status)
        return render json: { success: false, error: "잘못된 상태입니다" }, status: :unprocessable_entity
      end

      report.update!(status: new_status)
      log_admin_action("report.update_status", target: report,
                       details: { status: new_status, reportable: "#{report.reportable_type}##{report.reportable_id}" })

      render json: { success: true, status: report.status }
    rescue ActiveRecord::RecordNotFound
      render json: { success: false, error: "신고를 찾을 수 없습니다" }, status: :not_found
    end
  end
end
