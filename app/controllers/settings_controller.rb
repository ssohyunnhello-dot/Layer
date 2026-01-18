class SettingsController < ApplicationController
  before_action :require_login

  def index
    @user = current_user
  end

  def update_profile
    if current_user.update(profile_params)
      redirect_to settings_path, notice: "프로필이 업데이트되었습니다"
    else
      redirect_to settings_path, alert: current_user.errors.full_messages.join(", ")
    end
  end

  def update_notifications
    # 알림 설정 업데이트 (User 모델에 필드 추가 필요 시)
    if current_user.update(notification_params)
      render json: { success: true }
    else
      render json: { success: false, error: current_user.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  def update_privacy
    # 개인정보 설정 업데이트
    if current_user.update(privacy_params)
      render json: { success: true }
    else
      render json: { success: false, error: current_user.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  private

  def require_login
    unless current_user
      redirect_to login_path, alert: "로그인이 필요합니다"
    end
  end

  def profile_params
    params.permit(:name, :email, :status_message)
  end

  def notification_params
    params.permit(:email_notifications, :push_notifications, :message_notifications, :call_notifications)
  end

  def privacy_params
    params.permit(:show_online_status, :allow_friend_requests, :profile_visibility)
  end
end
