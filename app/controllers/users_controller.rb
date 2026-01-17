class UsersController < ApplicationController
  def create
    @user = User.new(user_params)

    if @user.save
      session[:user_id] = @user.id
      redirect_to main_path, notice: "회원가입이 완료되었습니다. 환영합니다!"
    else
      flash[:alert] = @user.errors.full_messages.join(", ")
      redirect_to login_path
    end
  end

  private

  def user_params
    params.require(:user).permit(:name, :email, :password, :password_confirmation)
  end
end
