class ProfilesController < ApplicationController
  before_action :require_login
  before_action :set_user, only: [:show]

  # 내 프로필 보기
  def show
    @user = current_user if @user.nil?
  end

  # 프로필 수정 페이지
  def edit
    @user = current_user
  end

  # 프로필 업데이트
  def update
    @user = current_user
    if @user.update(profile_params)
      redirect_to profile_path, notice: "프로필이 업데이트되었습니다"
    else
      render :edit, status: :unprocessable_entity
    end
  end

  # 온라인 상태 변경 (AJAX)
  def update_status
    current_user.update_online_status(params[:status])
    render json: { success: true, status: current_user.status_display }
  end

  private

  def set_user
    @user = User.find_by(id: params[:id])
  end

  def profile_params
    params.require(:user).permit(:name, :status_message, :bio, :avatar, :online_status)
  end

  def require_login
    unless current_user
      redirect_to login_path, alert: "로그인이 필요합니다"
    end
  end
end
