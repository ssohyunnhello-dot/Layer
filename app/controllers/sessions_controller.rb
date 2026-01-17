class SessionsController < ApplicationController
  def new
    # 이미 로그인한 경우 메인으로 리다이렉트
    redirect_to main_path if logged_in?
  end

  def create
    user = User.find_by(email: params[:email])

    if user&.authenticate(params[:password])
      session[:user_id] = user.id
      cookies.signed[:user_id] = user.id  # ActionCable 인증용
      user.go_online!  # 온라인 상태로 변경
      redirect_to main_path, notice: "로그인되었습니다. 환영합니다, #{user.name}님!"
    else
      flash[:alert] = "이메일 또는 비밀번호가 올바르지 않습니다."
      redirect_to login_path
    end
  end

  def destroy
    current_user&.go_offline!  # 오프라인 상태로 변경
    session[:user_id] = nil
    cookies.delete(:user_id)  # ActionCable 쿠키도 삭제
    redirect_to login_path, notice: "로그아웃되었습니다."
  end
end
