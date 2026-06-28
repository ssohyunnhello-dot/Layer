require "test_helper"

class PasswordResetsControllerTest < ActionDispatch::IntegrationTest
  include ActionMailer::TestHelper

  setup do
    @user = User.create!(
      name: "PwUser", email: "pw_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "pwuser#{Time.now.to_i}#{rand(1000)}"
    )
  end

  test "new page is accessible" do
    get new_password_reset_path
    assert_response :success
  end

  test "create enqueues email for existing user" do
    assert_enqueued_emails 1 do
      post password_resets_path, params: { email: @user.email }
    end
    assert_redirected_to login_path
  end

  test "create does not enqueue email for unknown address but responds the same" do
    assert_enqueued_emails 0 do
      post password_resets_path, params: { email: "nobody_#{rand(10000)}@nowhere.com" }
    end
    assert_redirected_to login_path
  end

  test "edit with valid token shows form" do
    token = @user.generate_token_for(:password_reset)
    get edit_password_reset_path(token: token)
    assert_response :success
  end

  test "edit with invalid token redirects" do
    get edit_password_reset_path(token: "garbage")
    assert_redirected_to new_password_reset_path
  end

  test "update with valid token changes password" do
    token = @user.generate_token_for(:password_reset)
    patch password_reset_path, params: {
      token: token, user: { password: "newpass456", password_confirmation: "newpass456" }
    }
    assert_redirected_to login_path
    assert @user.reload.authenticate("newpass456")
  end

  test "token is invalidated after password change" do
    token = @user.generate_token_for(:password_reset)
    patch password_reset_path, params: {
      token: token, user: { password: "newpass456", password_confirmation: "newpass456" }
    }
    # 같은 토큰 재사용 시도 — 비밀번호가 바뀌어 무효화되어야 함
    get edit_password_reset_path(token: token)
    assert_redirected_to new_password_reset_path
  end

  test "update with mismatched confirmation re-renders" do
    token = @user.generate_token_for(:password_reset)
    patch password_reset_path, params: {
      token: token, user: { password: "newpass456", password_confirmation: "different" }
    }
    assert_response :unprocessable_entity
    assert_not @user.reload.authenticate("newpass456")
  end

  test "update with invalid token redirects" do
    patch password_reset_path, params: {
      token: "garbage", user: { password: "newpass456", password_confirmation: "newpass456" }
    }
    assert_redirected_to new_password_reset_path
  end

  test "delivered email contains reset link" do
    perform_enqueued_jobs do
      post password_resets_path, params: { email: @user.email }
    end
    mail = ActionMailer::Base.deliveries.last
    assert_not_nil mail
    assert_equal [@user.email], mail.to
    assert_match "password/edit", mail.text_part.body.decoded
  end
end
