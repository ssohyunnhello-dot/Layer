class VerificationsController < ApplicationController
  # 이메일 인증 링크 처리 및 재발송.

  def show
    user = User.find_by_token_for(:email_verification, params[:token])
    target = logged_in? ? main_path : login_path
    if user
      user.verify_email!
      redirect_to target, notice: "이메일 인증이 완료되었습니다."
    else
      redirect_to target, alert: "인증 링크가 만료되었거나 유효하지 않습니다."
    end
  end

  def resend
    return redirect_to login_path, alert: "로그인이 필요합니다." unless logged_in?

    if current_user.verified?
      redirect_to main_path, notice: "이미 인증된 계정입니다."
    else
      token = current_user.generate_token_for(:email_verification)
      VerificationMailer.verify(current_user, token).deliver_later
      redirect_to main_path, notice: "인증 메일을 다시 보냈습니다. 메일함을 확인해 주세요."
    end
  end
end
