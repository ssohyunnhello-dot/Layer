require "test_helper"

class NotificationsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(name: "NotifUser", email: "nc_u_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "ncu#{Time.now.to_i}#{rand(1000)}")
    @actor = User.create!(name: "NotifActor", email: "nc_a_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "nca#{Time.now.to_i}#{rand(1000)}")
    @n1 = Notification.notify(user: @user, actor: @actor, type: "friend_request")
    @n2 = Notification.notify(user: @user, actor: @actor, type: "mention")
  end

  test "requires login" do
    get notifications_path, as: :json
    assert_response :unauthorized
  end

  test "index returns notifications and unread count" do
    sign_in(@user)
    get notifications_path, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert_equal 2, json["unread"]
    assert_equal 2, json["notifications"].size
  end

  test "mark_read marks a single notification" do
    sign_in(@user)
    post mark_read_notification_path(@n1), as: :json
    assert_response :success
    assert @n1.reload.read?
    assert_equal 1, JSON.parse(response.body)["unread"]
  end

  test "mark_all_read clears unread" do
    sign_in(@user)
    post mark_all_read_notifications_path, as: :json
    assert_response :success
    assert_equal 0, @user.notifications.unread.count
  end

  test "cannot mark another user's notification" do
    sign_in(@actor)
    post mark_read_notification_path(@n1), as: :json
    assert_response :not_found
    assert_not @n1.reload.read?
  end

  test "friend request creates a notification for receiver" do
    sign_in(@actor)
    assert_difference("Notification.count", 1) do
      post friendships_path, params: { receiver_id: @user.id }, as: :json
    end
    assert_equal "friend_request", Notification.last.notification_type
    assert_equal @user.id, Notification.last.user_id
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
