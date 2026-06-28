class PasswordMailer < ApplicationMailer
  def reset(user, token)
    @user = user
    @reset_url = edit_password_reset_url(token: token)
    mail(to: user.email, subject: "[Layer] 비밀번호 재설정 안내")
  end
end
