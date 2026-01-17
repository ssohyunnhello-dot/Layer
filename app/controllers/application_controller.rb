class ApplicationController < ActionController::Base
  # Only allow modern browsers supporting webp images, web push, badges, import maps, CSS nesting, and CSS :has.
  allow_browser versions: :modern

  before_action :track_user_activity

  helper_method :current_user, :logged_in?

  private

  def current_user
    @current_user ||= User.find_by(id: session[:user_id]) if session[:user_id]
  end

  # 로그인 사용자의 활동 추적 (온라인 상태 자동 유지)
  def track_user_activity
    current_user&.touch_last_seen!
  end

  def logged_in?
    current_user.present?
  end

  def require_login
    unless logged_in?
      flash[:alert] = "로그인이 필요합니다."
      redirect_to login_path
    end
  end
end
