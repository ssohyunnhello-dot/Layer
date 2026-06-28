class VerificationMailer < ApplicationMailer
  def verify(user, token)
    @user = user
    @verify_url = verify_email_url(token: token)
    mail(to: user.email, subject: "[Layer] 이메일 인증을 완료해 주세요")
  end
end
