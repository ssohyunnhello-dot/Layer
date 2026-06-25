require "test_helper"

class VideoControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "video_test@test.com") do |u|
      u.name = "VideoTest"
      u.password = "password123"
      u.nickname = "videotest"
    end
    @friend = User.find_or_create_by!(email: "video_friend@test.com") do |u|
      u.name = "VideoFriend"
      u.password = "password123"
      u.nickname = "videofriend"
    end
    @non_friend = User.find_or_create_by!(email: "video_stranger@test.com") do |u|
      u.name = "VideoStranger"
      u.password = "password123"
      u.nickname = "videostranger"
    end

    # 친구 관계 설정
    Friendship.find_or_create_by!(requester: @user, receiver: @friend) do |f|
      f.status = "accepted"
    end.update!(status: "accepted")

    # 비친구 관계 정리
    Friendship.where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
                     @user.id, @non_friend.id, @non_friend.id, @user.id).destroy_all
  end

  # 페이지 접근 테스트
  test "should get video index when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get video_path
    assert_response :success
  end

  test "should redirect to login when not logged in" do
    get video_path
    assert_redirected_to login_path
  end

  test "should get video room when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get video_room_path(room_id: "test123")
    assert_response :success
  end

  # 화상 통화 요청 테스트
  test "should create video request to friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_difference "VideoCallRequest.count", 1 do
      post video_request_path, params: { callee_id: @friend.id }, as: :json
    end
    assert_response :success

    json = JSON.parse(response.body)
    assert json["success"]
    assert json["request_id"]
    assert json["room_id"]
  end

  test "should not create video request to non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "VideoCallRequest.count" do
      post video_request_path, params: { callee_id: @non_friend.id }, as: :json
    end
    assert_response :forbidden
  end

  test "should return 404 for non-existent user" do
    post login_path, params: { email: @user.email, password: "password123" }

    post video_request_path, params: { callee_id: 999999 }, as: :json
    assert_response :not_found
  end

  # 화상 통화 응답 테스트
  test "should accept video request" do
    request = VideoCallRequest.create!(
      caller: @friend,
      callee: @user,
      room_id: SecureRandom.hex(8)
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post video_respond_path, params: { request_id: request.id, accepted: true }, as: :json

    assert_response :success
    request.reload
    assert_equal "accepted", request.status
  end

  test "should reject video request" do
    request = VideoCallRequest.create!(
      caller: @friend,
      callee: @user,
      room_id: SecureRandom.hex(8)
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post video_respond_path, params: { request_id: request.id, accepted: false }, as: :json

    assert_response :success
    request.reload
    assert_equal "rejected", request.status
  end

  test "should not respond to other user request" do
    request = VideoCallRequest.create!(
      caller: @friend,
      callee: @non_friend,
      room_id: SecureRandom.hex(8)
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post video_respond_path, params: { request_id: request.id, accepted: true }, as: :json

    assert_response :forbidden
  end

  test "should not respond to expired request" do
    request = VideoCallRequest.create!(
      caller: @friend,
      callee: @user,
      room_id: SecureRandom.hex(8),
      expires_at: 1.minute.ago
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post video_respond_path, params: { request_id: request.id, accepted: true }, as: :json

    assert_response :gone
  end

  # 온라인 사용자 목록 테스트
  test "should get online users" do
    post login_path, params: { email: @user.email, password: "password123" }
    get video_online_users_path, as: :json

    assert_response :success
    json = JSON.parse(response.body)
    assert json["users"].is_a?(Array)
  end

  # 시그널 타입 화이트리스트 테스트
  test "should relay allowed signal type" do
    post login_path, params: { email: @user.email, password: "password123" }

    post video_signal_path, params: {
      target_user_id: @friend.id, signal_type: "offer", data: { sdp: "..." }
    }, as: :json

    assert_response :success
  end

  test "should reject unknown signal type" do
    post login_path, params: { email: @user.email, password: "password123" }

    post video_signal_path, params: {
      target_user_id: @friend.id, signal_type: "evil-event", data: {}
    }, as: :json

    assert_response :bad_request
  end

  test "should not relay signal to a non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    post video_signal_path, params: {
      target_user_id: @non_friend.id, signal_type: "offer", data: {}
    }, as: :json

    assert_response :forbidden
  end
end
