require "test_helper"

# 서버 음성 채널 실제 입장 (#18 버그 수정) — connect 권한 + 그룹 음성 방 연결
class ServerVoiceJoinTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "VJOwner", email: "vj_owner_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "vjowner#{Time.now.to_i}#{rand(1000)}"
    )
    @member = User.create!(
      name: "VJMember", email: "vj_member_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "vjmember#{Time.now.to_i}#{rand(1000)}"
    )
    @stranger = User.create!(
      name: "VJStranger", email: "vj_str_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "vjstranger#{Time.now.to_i}#{rand(1000)}"
    )
    @server = Server.create!(name: "VJ Server", owner: @owner)
    @server.add_member(@member)
    @voice = @server.server_channels.find_by(channel_type: :voice)
    @text = @server.server_channels.find_by(channel_type: :text)
    @everyone = @server.roles.find_by(name: "@everyone")
  end

  test "member with connect creates a room and joins" do
    sign_in(@member)
    assert_difference("GroupVoiceRoom.count", 1) do
      post join_voice_server_channel_path(@server, @voice)
    end
    room = GroupVoiceRoom.find_by(server_channel_id: @voice.id)
    assert_not_nil room
    assert_redirected_to group_voice_room_path(room.room_code)
    assert room.participants.exists?(user: @member, left_at: nil)
  end

  test "second joiner reuses the same room" do
    sign_in(@owner)
    post join_voice_server_channel_path(@server, @voice)
    assert_equal 1, GroupVoiceRoom.where(server_channel_id: @voice.id).count

    sign_in(@member)
    assert_no_difference("GroupVoiceRoom.count") do
      post join_voice_server_channel_path(@server, @voice)
    end
  end

  test "member without connect cannot join" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:connect]
    )
    sign_in(@member)
    assert_no_difference("GroupVoiceRoom.count") do
      post join_voice_server_channel_path(@server, @voice)
    end
    assert_redirected_to server_path(@server, channel_id: @voice.id)
  end

  test "joining a text channel is rejected" do
    sign_in(@member)
    assert_no_difference("GroupVoiceRoom.count") do
      post join_voice_server_channel_path(@server, @text)
    end
    assert_redirected_to server_path(@server)
  end

  test "non-member cannot join voice" do
    sign_in(@stranger)
    assert_no_difference("GroupVoiceRoom.count") do
      post join_voice_server_channel_path(@server, @voice)
    end
    assert_response :redirect
  end

  # ---- speak 권한 입장 시점 강제 ----
  test "member with speak joins unmuted" do
    sign_in(@member)
    post join_voice_server_channel_path(@server, @voice)
    room = GroupVoiceRoom.find_by(server_channel_id: @voice.id)
    assert_not room.participants.find_by(user: @member).is_muted
  end

  test "member without speak joins muted" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:speak]
    )
    sign_in(@member)
    post join_voice_server_channel_path(@server, @voice)
    room = GroupVoiceRoom.find_by(server_channel_id: @voice.id)
    assert room.participants.find_by(user: @member).is_muted
  end

  test "owner joins unmuted even if speak denied for everyone" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:speak]
    )
    sign_in(@owner)
    post join_voice_server_channel_path(@server, @voice)
    room = GroupVoiceRoom.find_by(server_channel_id: @voice.id)
    assert_not room.participants.find_by(user: @owner).is_muted
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
