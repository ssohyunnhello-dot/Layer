class PasswordResetsController < ApplicationController
  # 비밀번호 재설정 — 로그인 불필요.

  def new
  end

  # 이메일로 재설정 링크 발송. 계정 열거 방지를 위해 존재 여부와 무관하게 동일 응답.
  def create
    user = User.find_by(email: params[:email].to_s.downcase.strip)
    if user
      token = user.generate_token_for(:password_reset)
      PasswordMailer.reset(user, token).deliver_later
    end
    redirect_to login_path, notice: "비밀번호 재설정 안내를 이메일로 보냈습니다. 메일함을 확인해 주세요."
  end

  def edit
    @token = params[:token]
    @user = User.find_by_token_for(:password_reset, @token)
    redirect_to new_password_reset_path, alert: "링크가 만료되었거나 유효하지 않습니다." unless @user
  end

  def update
    @token = params[:token]
    @user = User.find_by_token_for(:password_reset, @token)
    unless @user
      return redirect_to new_password_reset_path, alert: "링크가 만료되었거나 유효하지 않습니다."
    end

    if @user.update(password_params)
      redirect_to login_path, notice: "비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요."
    else
      flash.now[:alert] = @user.errors.full_messages.first
      render :edit, status: :unprocessable_entity
    end
  end

  private

  def password_params
    params.require(:user).permit(:password, :password_confirmation)
  end
end
