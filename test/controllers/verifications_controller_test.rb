require "test_helper"

class VerificationsControllerTest < ActionDispatch::IntegrationTest
  include ActionMailer::TestHelper

  setup do
    @user = User.create!(
      name: "VerUser", email: "ver_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "veruser#{Time.now.to_i}#{rand(1000)}"
    )
  end

  test "new user is unverified" do
    assert_not @user.verified?
  end

  test "valid token verifies the email" do
    token = @user.generate_token_for(:email_verification)
    get verify_email_path(token: token)
    assert @user.reload.verified?
  end

  test "invalid token does not verify" do
    get verify_email_path(token: "garbage")
    assert_not @user.reload.verified?
  end

  test "resend requires login" do
    post resend_verification_path
    assert_redirected_to login_path
  end

  test "resend enqueues email for unverified user" do
    sign_in(@user)
    assert_enqueued_emails 1 do
      post resend_verification_path
    end
    assert_redirected_to main_path
  end

  test "resend does not send for already verified user" do
    @user.verify_email!
    sign_in(@user)
    assert_enqueued_emails 0 do
      post resend_verification_path
    end
  end

  test "signup sends a verification email" do
    assert_enqueued_emails 1 do
      post signup_path, params: { user: {
        name: "Newbie", nickname: "newbie#{rand(100000)}",
        email: "newbie_#{rand(100000)}@test.com",
        password: "password123", password_confirmation: "password123"
      } }
    end
  end

  test "unverified user sees verification banner on main" do
    sign_in(@user)
    get main_path
    assert_match "이메일 인증을 완료해 주세요", response.body
  end

  test "verified user does not see verification banner" do
    @user.verify_email!
    sign_in(@user)
    get main_path
    assert_no_match "이메일 인증을 완료해 주세요", response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
