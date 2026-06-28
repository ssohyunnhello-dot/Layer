require "test_helper"

class PagesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "PageUser",
      email: "page_user_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "pageuser#{Time.now.to_i}#{rand(1000)}"
    )
  end

  test "landing page is shown to logged-out visitors" do
    get root_path
    assert_response :success
    assert_match "함께 모이고", response.body
    assert_match "무료로 시작하기", response.body
  end

  test "landing redirects logged-in users to main" do
    sign_in(@user)
    get root_path
    assert_redirected_to main_path
  end

  test "info pages are publicly accessible" do
    [terms_path, privacy_path, guidelines_path, help_path].each do |path|
      get path
      assert_response :success, "#{path} should be accessible"
    end
  end

  test "help page explains the different voice features" do
    get help_path
    assert_response :success
    assert_match "서버 음성 채널", response.body
    assert_match "그룹 음성", response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
