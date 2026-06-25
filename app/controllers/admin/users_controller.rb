module Admin
  class UsersController < BaseController
    def index
      @users = User.order(created_at: :desc)
      @total_count = @users.count
      @online_count = @users.where(online_status: :online).where("last_seen_at > ?", 2.minutes.ago).count
    end

    def show
      @user = User.find(params[:id])
    end

    # 관리자 권한 부여/해제
    def toggle_admin
      @user = User.find(params[:id])

      if @user == current_user
        return render json: { success: false, error: "자신의 관리자 권한은 변경할 수 없습니다" }, status: :forbidden
      end

      @user.update(admin: !@user.admin?)
      render json: { success: true, admin: @user.admin? }
    end

    # 계정 잠금/해제
    def toggle_lock
      @user = User.find(params[:id])

      if @user == current_user
        return render json: { success: false, error: "자신의 계정은 잠글 수 없습니다" }, status: :forbidden
      end

      if @user.locked?
        @user.update(locked_at: nil, failed_login_attempts: 0)
        render json: { success: true, locked: false }
      else
        @user.update(locked_at: Time.current)
        render json: { success: true, locked: true }
      end
    end

    # 사용자 삭제
    def destroy
      @user = User.find(params[:id])

      if @user == current_user
        return render json: { success: false, error: "자신의 계정은 삭제할 수 없습니다" }, status: :forbidden
      end

      if @user.destroy
        render json: { success: true }
      else
        render json: { success: false, error: "삭제에 실패했습니다" }, status: :unprocessable_entity
      end
    end
  end
end
