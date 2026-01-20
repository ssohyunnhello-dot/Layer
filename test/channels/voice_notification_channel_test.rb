require "test_helper"

class VoiceNotificationChannelTest < ActionCable::Channel::TestCase
  setup do
    @user = User.find_or_create_by!(email: "channel_test@test.com") do |u|
      u.name = "ChannelTest"
      u.password = "password123"
      u.nickname = "channeltest"
    end
  end

  test "subscribes successfully" do
    stub_connection current_user: @user

    subscribe
    assert subscription.confirmed?
    assert_has_stream "voice_notifications_#{@user.id}"
  end

  test "rejects when not logged in" do
    stub_connection current_user: nil

    subscribe
    assert subscription.rejected?
  end
end
