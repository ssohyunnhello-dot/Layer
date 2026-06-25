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
  end
end
