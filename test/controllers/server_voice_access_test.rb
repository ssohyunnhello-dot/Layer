require "test_helper"

# 서버 음성 채널 입장 게이트 (ServersController#show + 뷰)
class ServerVoiceAccessTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "VAOwner",
      email: "va_owner_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "vaowner#{Time.now.to_i}#{rand(1000)}"
    )
    @member = User.create!(
      name: "VAMember",
      email: "va_member_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "vamember#{Time.now.to_i}#{rand(1000)}"
    )
    @server = Server.create!(name: "VA Server", owner: @owner)
    @server.add_member(@member)

    @voice = @server.server_channels.find_by(channel_type: :voice)
    @text = @server.server_channels.find_by(channel_type: :text)
    @everyone = @server.roles.find_by(name: "@everyone")
  end

  test "member with connect sees enabled voice join button" do
    sign_in(@member)
    get server_path(@server, channel_id: @voice.id)
    assert_response :success
    assert_match join_voice_server_channel_path(@server, @voice), response.body
    assert_no_match "음성 연결 불가", response.body
  end

  test "member without connect sees disabled voice button" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:connect]
    )
    sign_in(@member)
    get server_path(@server, channel_id: @voice.id)
    assert_response :success
    assert_match "음성 연결 불가", response.body
    assert_no_match "onclick=\"joinVoiceChannel(#{@voice.id})\"", response.body
  end

  test "owner can always connect even if everyone denied" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:connect]
    )
    sign_in(@owner)
    get server_path(@server, channel_id: @voice.id)
    assert_response :success
    assert_match join_voice_server_channel_path(@server, @voice), response.body
  end

  test "selecting a view-denied channel is blocked" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@member)
    get server_path(@server, channel_id: @voice.id)
    assert_redirected_to server_path(@server)
  end

  test "view-denied channel is hidden from sidebar" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@member)
    get server_path(@server, channel_id: @text.id)
    assert_response :success
    # 사이드바 채널 링크에 음성 채널 경로가 없어야 함
    assert_no_match server_channel_path(@server, @voice), response.body
  end

  test "owner still sees view-denied channel in sidebar" do
    ChannelPermission.create!(
      server_channel: @voice, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    sign_in(@owner)
    get server_path(@server, channel_id: @text.id)
    assert_response :success
    assert_match server_channel_path(@server, @voice), response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
