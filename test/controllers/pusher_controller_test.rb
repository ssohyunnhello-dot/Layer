require "test_helper"

class PusherControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "pusher_test@test.com") do |u|
      u.name = "PusherTest"
      u.password = "password123"
      u.nickname = "pushertest"
    end
    @other_user = User.find_or_create_by!(email: "pusher_other@test.com") do |u|
      u.name = "PusherOther"
      u.password = "password123"
      u.nickname = "pusherother"
    end
  end

  # 인증 테스트
  test "should reject auth when not logged in" do
    post pusher_auth_path, params: {
      channel_name: "private-voice-notifications-#{@user.id}",
      socket_id: "123.456"
    }, as: :json

    assert_response :unauthorized
  end

  test "should reject auth for other user channel" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-notifications-#{@other_user.id}",
      socket_id: "123.456"
    }, as: :json

    assert_response :forbidden
  end

  test "should allow auth for own voice notification channel" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-notifications-#{@user.id}",
      socket_id: "123.456"
    }, as: :json

    # Pusher 설정이 없으면 실패할 수 있지만 forbidden은 아님
    assert_not_equal 403, response.status
  end

  test "should allow auth for own video notification channel" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-video-notifications-#{@user.id}",
      socket_id: "123.456"
    }, as: :json

    assert_not_equal 403, response.status
  end

  test "should allow auth for own message channel" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-messages-#{@user.id}",
      socket_id: "123.456"
    }, as: :json

    assert_not_equal 403, response.status
  end

  test "should reject auth for unknown channel pattern" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-unknown-channel-123",
      socket_id: "123.456"
    }, as: :json

    assert_response :forbidden
  end

  test "should allow auth for voice channel (public)" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-channel-general",
      socket_id: "123.456"
    }, as: :json

    assert_not_equal 403, response.status
  end

  test "should reject auth for voice channel with malformed id" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-channel-../etc",
      socket_id: "123.456"
    }, as: :json

    assert_response :forbidden
  end

  test "should allow host to auth for own private voice room" do
    room = VoiceRoom.create!(name: "비공개", host: @user, is_private: true)
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-channel-#{room.id}",
      socket_id: "123.456"
    }, as: :json

    assert_not_equal 403, response.status
  end

  test "should reject non-host auth for private voice room" do
    room = VoiceRoom.create!(name: "비공개", host: @user, is_private: true)
    post login_path, params: { email: @other_user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-channel-#{room.id}",
      socket_id: "123.456"
    }, as: :json

    assert_response :forbidden
  end

  test "should allow any user to auth for public voice room" do
    room = VoiceRoom.create!(name: "공개", host: @user, is_private: false)
    post login_path, params: { email: @other_user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "private-voice-channel-#{room.id}",
      socket_id: "123.456"
    }, as: :json

    assert_not_equal 403, response.status
  end

  test "should reject auth with blank channel name" do
    post login_path, params: { email: @user.email, password: "password123" }

    post pusher_auth_path, params: {
      channel_name: "",
      socket_id: "123.456"
    }, as: :json

    assert_response :forbidden
  end
end
