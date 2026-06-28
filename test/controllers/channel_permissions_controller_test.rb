require "test_helper"

class ChannelPermissionsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "CPOwner",
      email: "cp_owner_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "cpowner#{Time.now.to_i}#{rand(1000)}"
    )
    @member = User.create!(
      name: "CPMember",
      email: "cp_member_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "cpmember#{Time.now.to_i}#{rand(1000)}"
    )
    @server = Server.create!(name: "CP Server", owner: @owner)
    @server.add_member(@member)

    @channel = @server.text_channels.first
    @everyone = @server.roles.find_by(name: "@everyone")
  end

  # ===== 관리 API 인가 =====
  test "regular member cannot view channel permissions" do
    sign_in(@member)
    get server_channel_permissions_path(@server, @channel), as: :json
    assert_response :forbidden
  end

  test "owner can view channel permissions" do
    sign_in(@owner)
    get server_channel_permissions_path(@server, @channel), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert json["available"].present?
  end

  test "owner can create role override" do
    sign_in(@owner)
    assert_difference("ChannelPermission.count", 1) do
      post server_channel_permissions_path(@server, @channel), params: {
        role_id: @everyone.id,
        deny: ChannelPermission::PERMISSIONS[:send_messages]
      }, as: :json
    end
    assert_response :created
  end

  test "zero allow and deny removes existing override" do
    perm = ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    sign_in(@owner)
    assert_difference("ChannelPermission.count", -1) do
      post server_channel_permissions_path(@server, @channel), params: {
        role_id: @everyone.id, allow: 0, deny: 0
      }, as: :json
    end
    assert_response :success
    assert_not ChannelPermission.exists?(perm.id)
  end

  test "invalid bits are masked out" do
    sign_in(@owner)
    post server_channel_permissions_path(@server, @channel), params: {
      role_id: @everyone.id, allow: 0xFFFFFFFF, deny: 0
    }, as: :json
    assert_response :created
    perm = ChannelPermission.find_by(server_channel: @channel, role: @everyone)
    assert_equal ChannelPermission::ALL, perm.allow
  end

  test "create requires role or user" do
    sign_in(@owner)
    post server_channel_permissions_path(@server, @channel), params: {
      allow: 1
    }, as: :json
    assert_response :unprocessable_entity
  end

  # ===== 메시지 전송 게이트 (enforcement) =====
  test "member cannot send when send_messages denied" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    sign_in(@member)
    assert_no_difference("ServerMessage.count") do
      post server_channel_messages_path(@server, @channel), params: { content: "hi" }, as: :json
    end
    assert_response :forbidden
  end

  test "owner can still send when send_messages denied for everyone" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    sign_in(@owner)
    assert_difference("ServerMessage.count", 1) do
      post server_channel_messages_path(@server, @channel), params: { content: "hi" }, as: :json
    end
    assert_response :created
  end

  # ===== 채널 가시성 게이트 =====
  test "member cannot view messages when view_channel denied" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@member)
    get server_channel_messages_path(@server, @channel), as: :json
    assert_response :forbidden
  end

  test "denied channel is hidden from channel list for member" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@member)
    get server_channels_path(@server), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    ids = json["channels"].map { |c| c["id"] }
    assert_not_includes ids, @channel.id
  end

  test "denied channel still visible to owner" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@owner)
    get server_channels_path(@server), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    ids = json["channels"].map { |c| c["id"] }
    assert_includes ids, @channel.id
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
