require "test_helper"

class SettingsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "settings_test@test.com") do |u|
      u.name = "SettingsTest"
      u.password = "password123"
      u.nickname = "settingstest"
    end
  end

  # 설정 페이지 테스트
  test "should get settings page when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get settings_path
    assert_response :success
  end

  test "should redirect to login when not logged in" do
    get settings_path
    assert_redirected_to login_path
  end

  # 프로필 업데이트 테스트
  test "should update profile settings" do
    post login_path, params: { email: @user.email, password: "password123" }

    patch settings_update_profile_path, params: { name: "NewName", status_message: "New status" }
    assert_redirected_to settings_path

    @user.reload
    assert_equal "NewName", @user.name
    assert_equal "New status", @user.status_message
  end

  # 본인 확인 테스트
  test "should verify identity with correct password" do
    post login_path, params: { email: @user.email, password: "password123" }

    post settings_verify_identity_path, params: { password: "password123" }, as: :json
    assert_response :success

    json = JSON.parse(response.body)
    assert json["success"]
  end

  test "should fail verification with wrong password" do
    post login_path, params: { email: @user.email, password: "password123" }

    post settings_verify_identity_path, params: { password: "wrongpassword" }, as: :json
    assert_response :unauthorized
  end

  test "should fail verification with empty password" do
    post login_path, params: { email: @user.email, password: "password123" }

    post settings_verify_identity_path, params: { password: "" }, as: :json
    assert_response :unprocessable_entity
  end

  # 비밀번호 변경 테스트
  test "should change password after verification" do
    post login_path, params: { email: @user.email, password: "password123" }

    # 먼저 본인 확인
    post settings_verify_identity_path, params: { password: "password123" }, as: :json
    assert_response :success

    # 비밀번호 변경
    post settings_change_password_path, params: {
      current_password: "password123",
      new_password: "newpassword456",
      new_password_confirmation: "newpassword456"
    }, as: :json
    assert_response :success

    # 새 비밀번호로 로그인 확인
    delete logout_path
    post login_path, params: { email: @user.email, password: "newpassword456" }
    assert_redirected_to main_path

    # 테스트 후 비밀번호 복원
    @user.update!(password: "password123")
  end

  test "should fail password change without verification" do
    post login_path, params: { email: @user.email, password: "password123" }

    post settings_change_password_path, params: {
      current_password: "password123",
      new_password: "newpassword456",
      new_password_confirmation: "newpassword456"
    }, as: :json
    assert_response :unauthorized

    json = JSON.parse(response.body)
    assert json["require_verification"]
  end

  test "should fail password change with wrong current password" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    post settings_change_password_path, params: {
      current_password: "wrongpassword",
      new_password: "newpassword456",
      new_password_confirmation: "newpassword456"
    }, as: :json
    assert_response :unauthorized
  end

  test "should fail password change with short new password" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    post settings_change_password_path, params: {
      current_password: "password123",
      new_password: "12345",
      new_password_confirmation: "12345"
    }, as: :json
    assert_response :unprocessable_entity
  end

  test "should fail password change with mismatched confirmation" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    post settings_change_password_path, params: {
      current_password: "password123",
      new_password: "newpassword456",
      new_password_confirmation: "different789"
    }, as: :json
    assert_response :unprocessable_entity
  end

  # 이메일 변경 테스트
  test "should change email after verification" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    new_email = "new_email_#{Time.now.to_i}@test.com"
    post settings_change_email_path, params: { new_email: new_email }, as: :json
    assert_response :success

    @user.reload
    assert_equal new_email, @user.email

    # 테스트 후 이메일 복원
    @user.update!(email: "settings_test@test.com")
  end

  test "should fail email change without verification" do
    post login_path, params: { email: @user.email, password: "password123" }

    post settings_change_email_path, params: { new_email: "new@test.com" }, as: :json
    assert_response :unauthorized
  end

  test "should fail email change with invalid email format" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    post settings_change_email_path, params: { new_email: "invalid-email" }, as: :json
    assert_response :unprocessable_entity
  end

  test "should fail email change with duplicate email" do
    other_user = User.find_or_create_by!(email: "other_settings@test.com") do |u|
      u.name = "Other"
      u.password = "password123"
      u.nickname = "othersettings"
    end

    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    post settings_change_email_path, params: { new_email: other_user.email }, as: :json
    assert_response :unprocessable_entity
  end

  # 계정 삭제 테스트
  test "should delete account after verification" do
    delete_user = User.create!(
      email: "delete_me_#{Time.now.to_i}@test.com",
      name: "DeleteMe",
      password: "password123",
      nickname: "deleteme#{Time.now.to_i}"
    )

    post login_path, params: { email: delete_user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    assert_difference "User.count", -1 do
      delete settings_delete_account_path, params: { password: "password123" }, as: :json
    end
    assert_response :success
  end

  test "should fail account deletion without verification" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "User.count" do
      delete settings_delete_account_path, params: { password: "password123" }, as: :json
    end
    assert_response :unauthorized
  end

  test "should fail account deletion with wrong password" do
    post login_path, params: { email: @user.email, password: "password123" }
    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    assert_no_difference "User.count" do
      delete settings_delete_account_path, params: { password: "wrongpassword" }, as: :json
    end
    assert_response :unauthorized
  end

  # 본인 확인 상태 체크 테스트
  test "should check verification status" do
    post login_path, params: { email: @user.email, password: "password123" }

    get settings_check_verification_path, as: :json
    json = JSON.parse(response.body)
    assert_not json["verified"]

    post settings_verify_identity_path, params: { password: "password123" }, as: :json

    get settings_check_verification_path, as: :json
    json = JSON.parse(response.body)
    assert json["verified"]
  end
end
