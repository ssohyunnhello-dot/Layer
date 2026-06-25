class SessionsController < ApplicationController
  def new
    # 이미 로그인한 경우 메인으로 리다이렉트
    redirect_to main_path if logged_in?
  end

  def create
    user = User.find_by(email: params[:email]&.downcase&.strip)

    # 사용자가 존재하지 않는 경우
    unless user
      flash[:alert] = "이메일 또는 비밀번호가 올바르지 않습니다."
      return redirect_to login_path
    end

    # 계정 잠금 만료 확인
    user.unlock_if_expired!

    # 계정이 잠긴 경우
    if user.locked?
      flash[:alert] = "계정이 잠겼습니다. #{user.lock_remaining_minutes}분 후에 다시 시도해주세요."
      return redirect_to login_path
    end

    # 비밀번호 인증
    password = params[:password].to_s
    if user.authenticate(password)
      # 로그인 성공 - 실패 횟수 초기화
      user.reset_failed_login_attempts!

      # Session Fixation 방지
      reset_session

      session[:user_id] = user.id
      cookies.signed[:user_id] = user.id  # ActionCable 인증용
      user.go_online!  # 온라인 상태로 변경
      redirect_to main_path, notice: "로그인되었습니다. 환영합니다, #{user.name}님!"
    else
      # 로그인 실패 - 실패 횟수 증가
      user.record_failed_login!

      remaining_attempts = User::MAX_FAILED_LOGIN_ATTEMPTS - user.failed_login_attempts

      if user.locked?
        flash[:alert] = "로그인 시도가 너무 많습니다. 계정이 #{User::ACCOUNT_LOCK_DURATION / 60}분간 잠겼습니다."
      elsif remaining_attempts <= 2
        flash[:alert] = "이메일 또는 비밀번호가 올바르지 않습니다. (#{remaining_attempts}회 남음)"
      else
        flash[:alert] = "이메일 또는 비밀번호가 올바르지 않습니다."
      end

      redirect_to login_path
    end
  end

  def destroy
    current_user&.go_offline!  # 오프라인 상태로 변경
    reset_session
    cookies.delete(:user_id)  # ActionCable 쿠키도 삭제
    redirect_to login_path, notice: "로그아웃되었습니다."
  end
end
