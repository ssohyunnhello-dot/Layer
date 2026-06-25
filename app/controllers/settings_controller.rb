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

  # 본인 확인 (비밀번호 검증)
  def verify_identity
    password = params[:password]

    if password.blank?
      return render json: { success: false, error: "비밀번호를 입력하세요" }, status: :unprocessable_entity
    end

    if current_user.authenticate(password)
      session[:identity_verified_at] = Time.current.to_i
      render json: { success: true, message: "본인 확인이 완료되었습니다" }
    else
      render json: { success: false, error: "비밀번호가 일치하지 않습니다" }, status: :unauthorized
    end
  end

  # 비밀번호 변경
  def change_password
    unless identity_recently_verified?
      return render json: { success: false, error: "본인 확인이 필요합니다", require_verification: true }, status: :unauthorized
    end

    current_password = params[:current_password]
    new_password = params[:new_password]
    new_password_confirmation = params[:new_password_confirmation]

    # 현재 비밀번호 확인
    unless current_user.authenticate(current_password)
      return render json: { success: false, error: "현재 비밀번호가 일치하지 않습니다" }, status: :unauthorized
    end

    # 새 비밀번호 확인 (모델 정책과 동일하게 최소 길이 통일)
    if new_password.blank? || new_password.length < User::PASSWORD_MIN_LENGTH
      return render json: { success: false, error: "새 비밀번호는 #{User::PASSWORD_MIN_LENGTH}자 이상이어야 하며 영문과 숫자를 포함해야 합니다" }, status: :unprocessable_entity
    end

    if new_password != new_password_confirmation
      return render json: { success: false, error: "새 비밀번호가 일치하지 않습니다" }, status: :unprocessable_entity
    end

    if current_user.update(password: new_password)
      # 비밀번호 변경 후 본인 확인 세션 무효화
      session.delete(:identity_verified_at)
      render json: { success: true, message: "비밀번호가 변경되었습니다" }
    else
      render json: { success: false, error: current_user.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  # 이메일 변경
  def change_email
    unless identity_recently_verified?
      return render json: { success: false, error: "본인 확인이 필요합니다", require_verification: true }, status: :unauthorized
    end

    new_email = params[:new_email]

    if new_email.blank? || !new_email.match?(/\A[\w+\-.]+@[a-z\d\-.]+\.[a-z]+\z/i)
      return render json: { success: false, error: "올바른 이메일 주소를 입력하세요" }, status: :unprocessable_entity
    end

    if User.exists?(email: new_email)
      return render json: { success: false, error: "이미 사용 중인 이메일입니다" }, status: :unprocessable_entity
    end

    if current_user.update(email: new_email)
      render json: { success: true, message: "이메일이 변경되었습니다", new_email: new_email }
    else
      render json: { success: false, error: current_user.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  # 계정 삭제
  def delete_account
    unless identity_recently_verified?
      return render json: { success: false, error: "본인 확인이 필요합니다", require_verification: true }, status: :unauthorized
    end

    password = params[:password]

    unless current_user.authenticate(password)
      return render json: { success: false, error: "비밀번호가 일치하지 않습니다" }, status: :unauthorized
    end

    if current_user.destroy
      session.clear
      render json: { success: true, message: "계정이 삭제되었습니다", redirect_url: login_path }
    else
      render json: { success: false, error: "계정 삭제에 실패했습니다" }, status: :unprocessable_entity
    end
  end

  # 본인 확인 상태 확인
  def check_verification_status
    render json: { verified: identity_recently_verified? }
  end

  private

  def require_login
    unless current_user
      redirect_to login_path, alert: "로그인이 필요합니다"
    end
  end

  # 본인 확인이 최근 10분 내에 되었는지 확인
  def identity_recently_verified?
    verified_at = session[:identity_verified_at]
    return false unless verified_at

    Time.at(verified_at) > 10.minutes.ago
  end

  def profile_params
    params.permit(:name, :email, :status_message, :nickname)
  end

  def notification_params
    params.permit(:email_notifications, :push_notifications, :message_notifications, :call_notifications)
  end

  def privacy_params
    params.permit(:show_online_status, :allow_friend_requests, :profile_visibility)
  end
end
