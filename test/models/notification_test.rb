require "test_helper"

class NotificationTest < ActiveSupport::TestCase
  setup do
    @user = User.create!(name: "Recipient", email: "ntf_u_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "ntfu#{Time.now.to_i}#{rand(1000)}")
    @actor = User.create!(name: "Actor", email: "ntf_a_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "ntfa#{Time.now.to_i}#{rand(1000)}")
  end

  test "notify creates a notification" do
    assert_difference("Notification.count", 1) do
      Notification.notify(user: @user, actor: @actor, type: "friend_request")
    end
    assert_equal 1, @user.notifications.unread.count
  end

  test "notify does not notify yourself" do
    assert_no_difference("Notification.count") do
      Notification.notify(user: @actor, actor: @actor, type: "friend_request")
    end
  end

  test "notify with nil user returns nil" do
    assert_nil Notification.notify(user: nil, actor: @actor, type: "mention")
  end

  test "mark_read! sets read_at" do
    n = Notification.notify(user: @user, actor: @actor, type: "friend_accepted")
    assert_not n.read?
    n.mark_read!
    assert n.reload.read?
  end

  test "message text varies by type" do
    n = Notification.notify(user: @user, actor: @actor, type: "friend_request")
    assert_match "친구 요청을 보냈어요", n.message
  end

  test "unread count helper" do
    Notification.notify(user: @user, actor: @actor, type: "friend_request")
    Notification.notify(user: @user, actor: @actor, type: "mention")
    assert_equal 2, @user.unread_notification_count
  end
end
