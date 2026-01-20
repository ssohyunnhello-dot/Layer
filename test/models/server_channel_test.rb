require "test_helper"

class ServerChannelTest < ActiveSupport::TestCase
  setup do
    @owner = User.create!(
      name: "ChannelOwner",
      email: "channel_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "channelowner#{Time.now.to_i}"
    )
    @server = Server.create!(name: "Test Server", owner: @owner)
    @category = @server.channel_categories.first
  end

  # Validation 테스트
  test "should be valid with valid attributes" do
    channel = ServerChannel.new(
      server: @server,
      category: @category,
      name: "test-channel",
      channel_type: :text,
      position: 0
    )
    assert channel.valid?
  end

  test "should require name" do
    channel = ServerChannel.new(server: @server, channel_type: :text)
    assert_not channel.valid?
    assert_includes channel.errors[:name], "can't be blank"
  end

  test "should require name maximum length" do
    channel = ServerChannel.new(
      server: @server,
      name: "A" * 101,
      channel_type: :text
    )
    assert_not channel.valid?
  end

  # 채널 타입 테스트
  test "should support text channel type" do
    channel = ServerChannel.create!(
      server: @server,
      name: "text-channel",
      channel_type: :text,
      position: 10
    )
    assert channel.text?
  end

  test "should support voice channel type" do
    channel = ServerChannel.create!(
      server: @server,
      name: "voice-channel",
      channel_type: :voice,
      position: 10,
      bitrate: 64000
    )
    assert channel.voice?
  end

  test "should support announcement channel type" do
    channel = ServerChannel.create!(
      server: @server,
      name: "announcements",
      channel_type: :announcement,
      position: 10
    )
    assert channel.announcement?
  end

  # 음성 채널 bitrate 테스트
  test "should validate bitrate for voice channels" do
    channel = ServerChannel.new(
      server: @server,
      name: "voice",
      channel_type: :voice,
      bitrate: 5000  # 8000 미만
    )
    assert_not channel.valid?
  end

  test "should accept valid bitrate" do
    channel = ServerChannel.new(
      server: @server,
      name: "voice",
      channel_type: :voice,
      bitrate: 128000,
      position: 10
    )
    assert channel.valid?
  end

  test "should validate user_limit range" do
    channel = ServerChannel.new(
      server: @server,
      name: "voice",
      channel_type: :voice,
      bitrate: 64000,
      user_limit: 100  # 99 초과
    )
    assert_not channel.valid?
  end

  # 멘션 테스트
  test "should return correct mention format" do
    channel = ServerChannel.create!(
      server: @server,
      name: "general",
      channel_type: :text,
      position: 10
    )
    assert_equal "<##{channel.id}>", channel.mention
  end

  # 음성 참여자 테스트
  test "should return empty array for voice participants on text channel" do
    channel = @server.text_channels.first
    assert_equal [], channel.voice_participants
  end

  test "should return empty array for voice participants on voice channel" do
    channel = @server.voice_channels.first
    assert_equal [], channel.voice_participants
  end

  # 마지막 메시지 테스트
  test "should return last message" do
    channel = @server.text_channels.first

    message1 = ServerMessage.create!(
      server_channel_id: channel.id,
      author: @owner,
      content: "First message"
    )

    message2 = ServerMessage.create!(
      server_channel_id: channel.id,
      author: @owner,
      content: "Last message"
    )

    assert_equal message2, channel.last_message
  end

  test "should return nil when no messages" do
    channel = ServerChannel.create!(
      server: @server,
      name: "empty-channel",
      channel_type: :text,
      position: 99
    )
    assert_nil channel.last_message
  end

  # 기본 정렬 테스트
  test "should order by position ascending" do
    channel1 = ServerChannel.create!(
      server: @server,
      name: "channel-z",
      channel_type: :text,
      position: 20
    )

    channel2 = ServerChannel.create!(
      server: @server,
      name: "channel-a",
      channel_type: :text,
      position: 10
    )

    channels = @server.server_channels.where(name: ["channel-z", "channel-a"])
    assert_equal channel2, channels.first
    assert_equal channel1, channels.last
  end
end
