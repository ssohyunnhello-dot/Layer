require "test_helper"

class SessionsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "session_test@test.com") do |u|
      u.name = "SessionTest"
      u.password = "password123"
      u.nickname = "sessiontest"
    end
  end

  # 로그인 페이지 테스트
  test "should get login page" do
    get login_path
    assert_response :success
  end

  test "should redirect to main if already logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get login_path
    assert_redirected_to main_path
  end

  # 로그인 성공 테스트
  test "should login with valid credentials" do
    post login_path, params: { email: @user.email, password: "password123" }
    assert_redirected_to main_path
    assert_equal @user.id, session[:user_id]
  end

  # 로그인 실패 테스트
  test "should fail login with invalid email" do
    post login_path, params: { email: "nonexistent@test.com", password: "password123" }
    assert_redirected_to login_path
    assert_nil session[:user_id]
  end

  test "should fail login with invalid password" do
    post login_path, params: { email: @user.email, password: "wrongpassword" }
    assert_redirected_to login_path
    assert_nil session[:user_id]
  end

  test "should fail login with empty credentials" do
    post login_path, params: { email: "", password: "" }
    assert_redirected_to login_path
    assert_nil session[:user_id]
  end

  # 로그아웃 테스트
  test "should logout successfully" do
    post login_path, params: { email: @user.email, password: "password123" }
    delete logout_path
    assert_redirected_to login_path
    assert_nil session[:user_id]
  end

  # 온라인 상태 테스트
  test "should set user online after login" do
    post login_path, params: { email: @user.email, password: "password123" }
    @user.reload
    assert @user.online?
  end

  test "should set user offline after logout" do
    post login_path, params: { email: @user.email, password: "password123" }
    delete logout_path
    @user.reload
    assert @user.offline?
  end
end
