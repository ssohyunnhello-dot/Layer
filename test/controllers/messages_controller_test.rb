require "test_helper"

class MessagesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "msg_test@test.com") do |u|
      u.name = "MsgTest"
      u.password = "password123"
      u.nickname = "msgtest"
    end
    @friend = User.find_or_create_by!(email: "msg_friend@test.com") do |u|
      u.name = "MsgFriend"
      u.password = "password123"
      u.nickname = "msgfriend"
    end
    @non_friend = User.find_or_create_by!(email: "msg_stranger@test.com") do |u|
      u.name = "MsgStranger"
      u.password = "password123"
      u.nickname = "msgstranger"
    end

    # 친구 관계 설정
    Friendship.find_or_create_by!(requester: @user, receiver: @friend) do |f|
      f.status = "accepted"
    end.update!(status: "accepted")

    # 친구가 아닌 관계 정리
    Friendship.where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
                     @user.id, @non_friend.id, @non_friend.id, @user.id).destroy_all
  end

  # 메시지 목록 테스트
  test "should get messages index when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get messages_path
    assert_response :success
  end

  test "should redirect to login when not logged in" do
    get messages_path
    assert_redirected_to login_path
  end

  # 대화 보기 테스트
  test "should show conversation with friend" do
    post login_path, params: { email: @user.email, password: "password123" }
    get conversation_path(id: @friend.id)
    assert_response :success
  end

  test "should redirect when viewing conversation with non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }
    get conversation_path(id: @non_friend.id)
    assert_redirected_to messages_path
  end

  test "should redirect when viewing conversation with non-existent user" do
    post login_path, params: { email: @user.email, password: "password123" }
    get conversation_path(id: 999999)
    assert_redirected_to messages_path
  end

  # 메시지 전송 테스트
  test "should send message to friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_difference "Message.count", 1 do
      post send_message_path(friend_id: @friend.id), params: { content: "Hello!" }, as: :json
    end
    assert_response :success

    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal "Hello!", json["message"]["content"]
  end

  test "should not send message to non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "Message.count" do
      post send_message_path(friend_id: @non_friend.id), params: { content: "Hello!" }, as: :json
    end
    assert_response :forbidden
  end

  test "should not send empty message" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "Message.count" do
      post send_message_path(friend_id: @friend.id), params: { content: "" }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "should not send message exceeding max length" do
    post login_path, params: { email: @user.email, password: "password123" }

    long_content = "a" * 2001
    assert_no_difference "Message.count" do
      post send_message_path(friend_id: @friend.id), params: { content: long_content }, as: :json
    end
    assert_response :unprocessable_entity
  end

  # 읽음 처리 테스트
  test "should mark messages as read when viewing conversation" do
    # 친구가 보낸 메시지 생성
    message = Message.create!(sender: @friend, receiver: @user, content: "Test message")
    assert_nil message.read_at

    post login_path, params: { email: @user.email, password: "password123" }
    get conversation_path(id: @friend.id)

    message.reload
    assert_not_nil message.read_at
  end
end
