require "test_helper"

class HomeOnboardingTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(
      name: "OnbUser",
      email: "onb_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "onbuser#{Time.now.to_i}#{rand(1000)}"
    )
  end

  test "new user sees onboarding checklist with 0 of 3" do
    sign_in(@user)
    get main_path
    assert_response :success
    assert_match "시작하기", response.body
    assert_match "0/3", response.body
  end

  test "onboarding progress reflects completed steps" do
    # 서버를 만들면 servers 단계 완료 → 1/3
    Server.create!(name: "Onb Server", owner: @user)
    sign_in(@user)
    get main_path
    assert_response :success
    assert_match "1/3", response.body
  end

  test "fully onboarded user does not see the checklist" do
    @user.update!(avatar: "https://example.com/a.png")
    Server.create!(name: "Onb Server 2", owner: @user)
    friend = User.create!(
      name: "Friend", email: "onbfriend_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "onbfriend#{Time.now.to_i}#{rand(1000)}"
    )
    Friendship.create!(requester: @user, receiver: friend, status: :accepted)

    sign_in(@user)
    get main_path
    assert_response :success
    assert_no_match "시작하기", response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
