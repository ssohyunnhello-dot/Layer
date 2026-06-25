require "test_helper"

class ScreenShareControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "screen_test@test.com") do |u|
      u.name = "ScreenTest"
      u.password = "password123"
      u.nickname = "screentest"
    end
    @friend = User.find_or_create_by!(email: "screen_friend@test.com") do |u|
      u.name = "ScreenFriend"
      u.password = "password123"
      u.nickname = "screenfriend"
    end
    @non_friend = User.find_or_create_by!(email: "screen_stranger@test.com") do |u|
      u.name = "ScreenStranger"
      u.password = "password123"
      u.nickname = "screenstranger"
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
  test "should get screen share index when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get screen_share_path
    assert_response :success
  end

  test "should redirect to login when not logged in" do
    get screen_share_path
    assert_redirected_to login_path
  end

  # 화면 공유 요청 테스트
  test "should create screen share request to friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_difference "ScreenShareRequest.count", 1 do
      post screen_share_request_path, params: { viewer_id: @friend.id }, as: :json
    end
    assert_response :success

    json = JSON.parse(response.body)
    assert json["success"]
    assert json["request_id"]
    assert json["room_id"]
  end

  test "should not create screen share request to non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "ScreenShareRequest.count" do
      post screen_share_request_path, params: { viewer_id: @non_friend.id }, as: :json
    end
    assert_response :forbidden
  end

  # 화면 공유 응답 테스트
  test "should accept screen share request" do
    request = ScreenShareRequest.create!(
      sharer: @friend,
      viewer: @user,
      room_id: SecureRandom.hex(8)
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post screen_share_respond_path, params: { request_id: request.id, accepted: true }, as: :json

    assert_response :success
    request.reload
    assert_equal "accepted", request.status
  end

  test "should not respond to other user request" do
    request = ScreenShareRequest.create!(
      sharer: @friend,
      viewer: @non_friend,
      room_id: SecureRandom.hex(8)
    )

    post login_path, params: { email: @user.email, password: "password123" }
    post screen_share_respond_path, params: { request_id: request.id, accepted: true }, as: :json

    assert_response :forbidden
  end

  # 시그널 타입 화이트리스트 테스트
  test "should relay allowed signal type" do
    post login_path, params: { email: @user.email, password: "password123" }

    post screen_share_signal_path, params: {
      target_user_id: @friend.id, signal_type: "offer", data: { sdp: "..." }
    }, as: :json

    assert_response :success
  end

  test "should reject unknown signal type" do
    post login_path, params: { email: @user.email, password: "password123" }

    post screen_share_signal_path, params: {
      target_user_id: @friend.id, signal_type: "evil-event", data: {}
    }, as: :json

    assert_response :bad_request
  end

  test "should not relay signal to a non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    post screen_share_signal_path, params: {
      target_user_id: @non_friend.id, signal_type: "offer", data: {}
    }, as: :json

    assert_response :forbidden
  end
end
