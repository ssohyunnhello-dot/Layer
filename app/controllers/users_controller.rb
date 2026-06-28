class UsersController < ApplicationController
  def create
    @user = User.new(user_params)

    if @user.save
      # Session Fixation 방지: 회원가입 후 세션 초기화
      reset_session

      session[:user_id] = @user.id
      cookies.signed[:user_id] = @user.id  # ActionCable 인증용
      @user.go_online!  # 온라인 상태로 변경

      # 이메일 인증 메일 발송 (가입 자체는 막지 않는 소프트 인증)
      token = @user.generate_token_for(:email_verification)
      VerificationMailer.verify(@user, token).deliver_later

      redirect_to main_path, notice: "회원가입이 완료되었습니다. 환영합니다!"
    else
      flash[:alert] = @user.errors.full_messages.join(", ")
      redirect_to login_path
    end
  end

  private

  def user_params
    params.require(:user).permit(:name, :nickname, :email, :password, :password_confirmation)
  end
end
