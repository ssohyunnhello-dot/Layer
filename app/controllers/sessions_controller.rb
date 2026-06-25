class SessionsController < ApplicationController
  def new
    # 이미 로그인한 경우 메인으로 리다이렉트
    redirect_to main_path if logged_in?
  end

  # 사용자 열거(enumeration) 방지를 위한 공통 실패 메시지.
  # 계정 존재 여부·잔여 시도 횟수를 노출하지 않는다.
  GENERIC_LOGIN_ERROR = "이메일 또는 비밀번호가 올바르지 않습니다.".freeze
  # 잠금 상태도 분 단위 잔여시간/계정 특정 없이 일반화한다.
  LOCKED_LOGIN_ERROR = "로그인 시도가 많아 계정이 일시적으로 잠겼습니다. 잠시 후 다시 시도해 주세요.".freeze
  # 존재하지 않는 계정과 존재하는 계정의 응답 시간을 맞추기 위한 더미 비밀번호 해시.
  DUMMY_PASSWORD_DIGEST = BCrypt::Password.create("invalid-account-placeholder").to_s.freeze

  def create
    user = User.find_by(email: params[:email]&.downcase&.strip)
    password = params[:password].to_s

    # 사용자가 존재하지 않는 경우: 타이밍 공격을 통한 계정 열거를 막기 위해
    # 실제 인증과 비슷한 시간이 걸리도록 더미 해시로 비교만 수행한 뒤 공통 메시지 반환.
    unless user
      BCrypt::Password.new(DUMMY_PASSWORD_DIGEST).is_password?(password)
      flash[:alert] = GENERIC_LOGIN_ERROR
      return redirect_to login_path
    end

    # 계정 잠금 만료 확인
    user.unlock_if_expired!

    # 계정이 잠긴 경우 (잔여시간/계정 특정 노출하지 않음)
    if user.locked?
      flash[:alert] = LOCKED_LOGIN_ERROR
      return redirect_to login_path
    end

    # 비밀번호 인증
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
      # 로그인 실패 - 실패 횟수 증가 (잔여 횟수는 노출하지 않음)
      user.record_failed_login!

      # 이번 실패로 잠겼다면 일반화된 잠금 메시지, 아니면 공통 실패 메시지
      flash[:alert] = user.locked? ? LOCKED_LOGIN_ERROR : GENERIC_LOGIN_ERROR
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
