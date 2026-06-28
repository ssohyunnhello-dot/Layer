require "test_helper"

# 채널 단위 권한(ChannelPermission) 해석 엔진 테스트.
# ServerMember#permissions_in / can_in? 의 Discord식 deny/allow 우선순위 검증.
class ChannelPermissionResolutionTest < ActiveSupport::TestCase
  setup do
    @owner = User.create!(
      name: "PermOwner",
      email: "perm_owner_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "permowner#{Time.now.to_i}#{rand(1000)}"
    )
    @user = User.create!(
      name: "PermUser",
      email: "perm_user_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123",
      nickname: "permuser#{Time.now.to_i}#{rand(1000)}"
    )
    @server = Server.create!(name: "Perm Server", owner: @owner)
    @server.add_member(@user)

    @channel = @server.text_channels.first
    @member = @server.server_members.find_by(user: @user)
    @owner_member = @server.server_members.find_by(user: @owner)
    @everyone = @server.roles.find_by(name: "@everyone")
  end

  # ---- 기본 (오버라이드 없음) ----
  test "default member can view and send without overrides" do
    assert @member.can_in?(@channel, :view_channel)
    assert @member.can_in?(@channel, :send_messages)
  end

  test "owner can do everything in channel" do
    assert @owner_member.can_in?(@channel, :view_channel)
    assert @owner_member.can_in?(@channel, :send_messages)
    assert @owner_member.can_in?(@channel, :manage_channel)
  end

  test "permission with no server equivalent defaults to granted" do
    assert @member.can_in?(@channel, :read_message_history)
  end

  # ---- @everyone 채널 오버라이드 ----
  test "everyone deny blocks regular member" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    assert_not @member.can_in?(@channel, :send_messages)
    assert @member.can_in?(@channel, :view_channel), "다른 권한은 영향 없어야 함"
  end

  test "owner bypasses everyone deny" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    assert @owner_member.can_in?(@channel, :send_messages)
  end

  # ---- 역할 오버라이드가 @everyone deny 를 덮어씀 ----
  test "role allow overrides everyone deny" do
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )
    speaker = @server.roles.create!(name: "Speaker", color: "#00ff00", position: 3, permissions: 0)
    ChannelPermission.create!(
      server_channel: @channel, role: speaker,
      allow: ChannelPermission::PERMISSIONS[:send_messages]
    )
    @member.roles << speaker

    assert @member.can_in?(@channel, :send_messages)
  end

  # ---- 멤버 개인 오버라이드가 역할보다 우선 ----
  test "member override beats role allow" do
    speaker = @server.roles.create!(name: "Speaker2", color: "#00ff00", position: 3, permissions: 0)
    ChannelPermission.create!(
      server_channel: @channel, role: speaker,
      allow: ChannelPermission::PERMISSIONS[:send_messages]
    )
    @member.roles << speaker
    # 개인 deny 가 역할 allow 를 이김
    ChannelPermission.create!(
      server_channel: @channel, user: @user,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )

    assert_not @member.can_in?(@channel, :send_messages)
  end

  # ---- administrator 바이패스 ----
  test "administrator bypasses channel deny" do
    admin_role = @server.roles.create!(
      name: "Admin", color: "#ff0000", position: 9,
      permissions: Server::PERMISSIONS[:administrator]
    )
    @member.roles << admin_role
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:send_messages]
    )

    assert @member.can_in?(@channel, :send_messages)
  end

  # ---- view_channel 가시성 ----
  test "visible_to reflects view_channel deny" do
    assert @channel.visible_to?(@member)
    ChannelPermission.create!(
      server_channel: @channel, role: @everyone,
      deny: ChannelPermission::PERMISSIONS[:view_channel]
    )
    @channel.channel_permissions.reload
    assert_not @channel.visible_to?(@member)
    assert @channel.visible_to?(@owner_member), "소유자는 항상 볼 수 있음"
  end

  test "can_in returns false for unknown permission" do
    assert_not @member.can_in?(@channel, :not_a_real_permission)
  end
end
