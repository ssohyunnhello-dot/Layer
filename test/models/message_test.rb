require "test_helper"

class MessageTest < ActiveSupport::TestCase
  setup do
    @sender = User.find_or_create_by!(email: "msg_sender@test.com") do |u|
      u.name = "Sender"
      u.password = "password123"
      u.nickname = "sender"
    end
    @receiver = User.find_or_create_by!(email: "msg_receiver@test.com") do |u|
      u.name = "Receiver"
      u.password = "password123"
      u.nickname = "receiver"
    end

    # 친구 관계 설정
    Friendship.find_or_create_by!(requester: @sender, receiver: @receiver) do |f|
      f.status = "accepted"
    end.update!(status: "accepted")
  end

  test "should be valid with valid attributes" do
    message = Message.new(sender: @sender, receiver: @receiver, content: "Hello!")
    assert message.valid?
  end

  test "should require content" do
    message = Message.new(sender: @sender, receiver: @receiver, content: "")
    assert_not message.valid?
    assert_includes message.errors[:content], "can't be blank"
  end

  test "should limit content length" do
    message = Message.new(sender: @sender, receiver: @receiver, content: "a" * 2001)
    assert_not message.valid?
  end

  test "should require friendship" do
    non_friend = User.create!(name: "NonFriend", email: "nonfriend_#{Time.now.to_i}@test.com", password: "password123", nickname: "nonfriend#{Time.now.to_i}")
    message = Message.new(sender: @sender, receiver: non_friend, content: "Hello!")
    assert_not message.valid?
    assert_includes message.errors[:base], "친구에게만 메시지를 보낼 수 있습니다"
  end

  test "should mark as read" do
    message = Message.create!(sender: @sender, receiver: @receiver, content: "Hello!")
    assert_nil message.read_at
    assert_not message.read?

    message.mark_as_read!
    assert_not_nil message.read_at
    assert message.read?
  end

  test "should not update read_at if already read" do
    message = Message.create!(sender: @sender, receiver: @receiver, content: "Hello!")
    message.mark_as_read!
    original_read_at = message.read_at

    sleep(0.1)
    message.mark_as_read!

    assert_equal original_read_at, message.read_at
  end

  test "should find messages between users" do
    Message.create!(sender: @sender, receiver: @receiver, content: "Hello!")
    Message.create!(sender: @receiver, receiver: @sender, content: "Hi!")

    messages = Message.between(@sender, @receiver)
    assert_equal 2, messages.count
  end

  test "should find unread messages" do
    Message.create!(sender: @sender, receiver: @receiver, content: "Hello!")
    read_message = Message.create!(sender: @sender, receiver: @receiver, content: "Read this!")
    read_message.mark_as_read!

    unread = Message.unread
    assert unread.exists?(content: "Hello!")
    assert_not unread.exists?(content: "Read this!")
  end
end
