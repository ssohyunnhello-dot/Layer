require "test_helper"

class ProfilesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "profile_test@test.com") do |u|
      u.name = "ProfileTest"
      u.password = "password123"
      u.nickname = "profiletest"
    end
    @other_user = User.find_or_create_by!(email: "other_profile@test.com") do |u|
      u.name = "OtherProfile"
      u.password = "password123"
      u.nickname = "otherprofile"
    end
  end

  # 비로그인 시 리다이렉트 테스트
  test "should redirect to login when not logged in" do
    get profile_path
    assert_redirected_to login_path
  end

  # 프로필 보기 테스트
  test "should show my profile when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get profile_path
    assert_response :success
  end

  test "should show other user profile" do
    post login_path, params: { email: @user.email, password: "password123" }
    get user_profile_path(id: @other_user.id)
    assert_response :success
  end

  test "should handle non-existent user profile" do
    post login_path, params: { email: @user.email, password: "password123" }
    get user_profile_path(id: 999999)
    assert_response :success  # 자신의 프로필로 fallback
  end

  # 프로필 수정 테스트
  test "should get edit profile page" do
    post login_path, params: { email: @user.email, password: "password123" }
    get edit_profile_path
    assert_response :success
  end

  test "should update profile with valid data" do
    post login_path, params: { email: @user.email, password: "password123" }
    patch profile_path, params: {
      user: { name: "UpdatedName", status_message: "Hello World" }
    }
    assert_redirected_to profile_path
    @user.reload
    assert_equal "UpdatedName", @user.name
    assert_equal "Hello World", @user.status_message
  end

  test "should fail update with invalid name" do
    post login_path, params: { email: @user.email, password: "password123" }
    patch profile_path, params: {
      user: { name: "" }
    }
    assert_response :unprocessable_entity
  end

  # 온라인 상태 업데이트 테스트
  test "should update status via ajax" do
    post login_path, params: { email: @user.email, password: "password123" }
    post update_profile_status_path, params: { status: "away" }, as: :json
    assert_response :success
    @user.reload
    assert @user.away?
  end
end
