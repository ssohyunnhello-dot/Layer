class ReportsController < ApplicationController
  before_action :require_login

  def create
    type = params[:reportable_type].to_s
    unless Report::REPORTABLE_TYPES.include?(type)
      return render json: { success: false, error: "잘못된 신고 대상입니다" }, status: :unprocessable_entity
    end

    # 화이트리스트로 검증된 타입만 constantize
    reportable = type.constantize.find_by(id: params[:reportable_id])
    unless reportable
      return render json: { success: false, error: "대상을 찾을 수 없습니다" }, status: :not_found
    end

    report = Report.new(
      reporter: current_user,
      reportable: reportable,
      reason: params[:reason],
      details: params[:details]
    )

    if report.save
      render json: { success: true, message: "신고가 접수되었습니다. 운영진이 검토합니다." }
    else
      render json: { success: false, error: report.errors.full_messages.first }, status: :unprocessable_entity
    end
  end

  private

  def require_login
    render json: { error: "로그인이 필요합니다" }, status: :unauthorized unless logged_in?
  end
end
