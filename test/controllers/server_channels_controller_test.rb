require "test_helper"

class ServerChannelsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "ChannelOwner",
      email: "channel_ctrl_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "channelowner#{Time.now.to_i}"
    )
    @member = User.create!(
      name: "ChannelMember",
      email: "channel_ctrl_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "channelmember#{Time.now.to_i}"
    )
    @non_member = User.create!(
      name: "NonMember",
      email: "channel_ctrl_non_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "nonmember#{Time.now.to_i}"
    )
    @server = Server.create!(name: "Test Server", owner: @owner)
    @server.add_member(@member)
    @channel = @server.text_channels.first
  end

  # 인증 테스트
  test "should require login" do
    get server_channels_path(@server), as: :json
    assert_response :unauthorized
  end

  # 채널 목록 테스트
  test "should get channel index" do
    sign_in(@member)
    get server_channels_path(@server), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert json["channels"].is_a?(Array)
  end

  test "should not get channels as non-member" do
    sign_in(@non_member)
    get server_channels_path(@server), as: :json
    assert_response :forbidden
  end

  # 채널 상세 테스트
  test "should show channel with messages" do
    sign_in(@member)
    ServerMessage.create!(server_channel: @channel, author: @owner, content: "Test message")

    get server_channel_path(@server, @channel), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal @channel.id, json["channel"]["id"]
    assert json["messages"].is_a?(Array)
  end

  test "should redirect to server for html format" do
    sign_in(@member)
    get server_channel_path(@server, @channel)
    assert_redirected_to server_path(@server, channel_id: @channel.id)
  end

  # 채널 생성 테스트
  test "should create channel as owner" do
    sign_in(@owner)
    assert_difference("ServerChannel.count") do
      post server_channels_path(@server), params: {
        name: "new-channel",
        channel_type: "text"
      }, as: :json
    end
    assert_response :created
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal "new-channel", json["channel"]["name"]
  end

  test "should create voice channel" do
    sign_in(@owner)
    assert_difference("ServerChannel.count") do
      post server_channels_path(@server), params: {
        name: "voice-channel",
        channel_type: "voice",
        bitrate: 96000
      }, as: :json
    end
    assert_response :created
    json = JSON.parse(response.body)
    assert_equal "voice", json["channel"]["channel_type"]
  end

  test "should not create channel as regular member" do
    sign_in(@member)
    assert_no_difference("ServerChannel.count") do
      post server_channels_path(@server), params: {
        name: "hacked-channel",
        channel_type: "text"
      }, as: :json
    end
    assert_response :forbidden
  end

  test "should create channel with manage_channels permission" do
    # 멤버에게 채널 관리 권한 부여
    member_record = @server.server_members.find_by(user: @member)
    mod_role = @server.roles.create!(
      name: "Moderator",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:manage_channels]
    )
    MemberRole.create!(server_member: member_record, role: mod_role)

    sign_in(@member)
    assert_difference("ServerChannel.count") do
      post server_channels_path(@server), params: {
        name: "mod-channel",
        channel_type: "text"
      }, as: :json
    end
    assert_response :created
  end

  test "should not create channel with invalid params" do
    sign_in(@owner)
    assert_no_difference("ServerChannel.count") do
      post server_channels_path(@server), params: {
        name: "",
        channel_type: "text"
      }, as: :json
    end
    assert_response :unprocessable_entity
  end

  # 채널 수정 테스트
  test "should update channel as owner" do
    sign_in(@owner)
    patch server_channel_path(@server, @channel), params: {
      name: "updated-channel",
      topic: "New topic"
    }, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal "updated-channel", json["channel"]["name"]
    assert_equal "updated-channel", @channel.reload.name
  end

  test "should not update channel as member" do
    sign_in(@member)
    patch server_channel_path(@server, @channel), params: {
      name: "hacked"
    }, as: :json
    assert_response :forbidden
  end

  # 채널 삭제 테스트
  test "should delete channel as owner" do
    sign_in(@owner)
    channel_to_delete = @server.server_channels.create!(
      name: "delete-me",
      channel_type: :text,
      position: 99
    )

    assert_difference("ServerChannel.count", -1) do
      delete server_channel_path(@server, channel_to_delete), as: :json
    end
    assert_response :success
  end

  test "should not delete channel as member" do
    sign_in(@member)
    assert_no_difference("ServerChannel.count") do
      delete server_channel_path(@server, @channel), as: :json
    end
    assert_response :forbidden
  end

  test "should redirect after html delete" do
    sign_in(@owner)
    channel_to_delete = @server.server_channels.create!(
      name: "delete-me",
      channel_type: :text,
      position: 99
    )

    delete server_channel_path(@server, channel_to_delete)
    assert_redirected_to server_path(@server)
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
