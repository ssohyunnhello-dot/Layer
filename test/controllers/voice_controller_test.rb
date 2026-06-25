require "test_helper"

class VoiceControllerTest < ActionDispatch::IntegrationTest
  setup do
    # 테스트 사용자 생성
    @caller = User.find_or_create_by!(email: "caller@test.com") do |u|
      u.name = "Caller"
      u.password = "password123"
      u.nickname = "caller"
    end

    @callee = User.find_or_create_by!(email: "callee@test.com") do |u|
      u.name = "Callee"
      u.password = "password123"
      u.nickname = "callee"
    end

    # 친구 관계 설정
    Friendship.find_or_create_by!(requester: @caller, receiver: @callee) do |f|
      f.status = "accepted"
    end.update!(status: "accepted")
  end

  test "should get index when logged in" do
    # 로그인
    post login_path, params: { email: @caller.email, password: "password123" }
    assert_response :redirect

    get voice_path
    assert_response :success
    assert_select "h1", /음성 채널/
  end

  test "should redirect to login when not logged in" do
    get voice_path
    assert_response :redirect
    assert_redirected_to login_path
  end

  test "should get online users when logged in" do
    post login_path, params: { email: @caller.email, password: "password123" }

    get voice_online_users_path, as: :json
    assert_response :success

    json_response = JSON.parse(response.body)
    assert json_response.key?("users")
    assert_kind_of Array, json_response["users"]
  end

  test "should create voice request" do
    post login_path, params: { email: @caller.email, password: "password123" }

    assert_difference "VoiceCallRequest.count", 1 do
      post voice_request_path, params: {
        callee_id: @callee.id,
        channel_name: "테스트 채널"
      }, as: :json
    end

    assert_response :success
    json_response = JSON.parse(response.body)
    assert json_response["success"]
    assert json_response["request_id"]
  end

  test "should respond to voice request - accept" do
    # Caller가 요청 생성
    request = VoiceCallRequest.create!(
      caller: @caller,
      callee: @callee,
      channel_name: "테스트 채널"
    )

    # Callee가 로그인하고 수락
    post login_path, params: { email: @callee.email, password: "password123" }

    post voice_respond_path, params: {
      request_id: request.id,
      accepted: true
    }, as: :json

    assert_response :success
    json_response = JSON.parse(response.body)
    assert json_response["success"]
    assert_equal "accepted", json_response["status"]
    assert_equal "accepted", request.reload.status
  end

  test "should respond to voice request - reject" do
    request = VoiceCallRequest.create!(
      caller: @caller,
      callee: @callee,
      channel_name: "테스트 채널"
    )

    post login_path, params: { email: @callee.email, password: "password123" }

    post voice_respond_path, params: {
      request_id: request.id,
      accepted: false
    }, as: :json

    assert_response :success
    json_response = JSON.parse(response.body)
    assert json_response["success"]
    assert_equal "rejected", json_response["status"]
    assert_equal "rejected", request.reload.status
  end

  test "should not allow other user to respond to request" do
    request = VoiceCallRequest.create!(
      caller: @caller,
      callee: @callee,
      channel_name: "테스트 채널"
    )

    # 다른 사용자로 로그인 (caller가 아닌)
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_respond_path, params: {
      request_id: request.id,
      accepted: true
    }, as: :json

    assert_response :forbidden
  end

  test "should not respond to expired request" do
    request = VoiceCallRequest.create!(
      caller: @caller,
      callee: @callee,
      channel_name: "테스트 채널",
      expires_at: 1.minute.ago
    )

    post login_path, params: { email: @callee.email, password: "password123" }

    post voice_respond_path, params: {
      request_id: request.id,
      accepted: true
    }, as: :json

    assert_response :gone
  end

  test "should relay signal to a friend" do
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_signal_path, params: {
      target_user_id: @callee.id,
      signal_type: "offer",
      data: { type: "offer", sdp: "..." }
    }, as: :json

    assert_response :success
    assert JSON.parse(response.body)["success"]
  end

  test "should not relay signal to a non-friend" do
    stranger = User.find_or_create_by!(email: "stranger@test.com") do |u|
      u.name = "Stranger"
      u.password = "password123"
      u.nickname = "stranger"
    end

    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_signal_path, params: {
      target_user_id: stranger.id,
      signal_type: "offer",
      data: { type: "offer", sdp: "..." }
    }, as: :json

    assert_response :forbidden
  end

  test "should reject unknown signal type" do
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_signal_path, params: {
      target_user_id: @callee.id,
      signal_type: "evil-event",
      data: {}
    }, as: :json

    assert_response :bad_request
  end

  test "should not relay signal to a nonexistent user" do
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_signal_path, params: {
      target_user_id: 999_999,
      signal_type: "offer",
      data: {}
    }, as: :json

    assert_response :forbidden
  end

  test "should send message to public room" do
    room = VoiceRoom.create!(name: "공개방", host: @caller, is_private: false)
    post login_path, params: { email: @callee.email, password: "password123" }

    post voice_message_path, params: {
      channel_id: room.id, message: "안녕하세요"
    }, as: :json

    assert_response :success
    assert JSON.parse(response.body)["success"]
  end

  test "should not send message to private room as non-host" do
    room = VoiceRoom.create!(name: "비공개방", host: @caller, is_private: true)
    post login_path, params: { email: @callee.email, password: "password123" }

    post voice_message_path, params: {
      channel_id: room.id, message: "끼어들기"
    }, as: :json

    assert_response :forbidden
  end

  test "should allow host to send message to private room" do
    room = VoiceRoom.create!(name: "비공개방", host: @caller, is_private: true)
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_message_path, params: {
      channel_id: room.id, message: "호스트 메시지"
    }, as: :json

    assert_response :success
  end

  test "should reject overly long message" do
    post login_path, params: { email: @caller.email, password: "password123" }

    post voice_message_path, params: {
      channel_id: "general", message: "x" * 1001
    }, as: :json

    assert_response :unprocessable_entity
  end
end
