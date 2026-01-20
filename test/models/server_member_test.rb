require "test_helper"

class ServerMemberTest < ActiveSupport::TestCase
  setup do
    @owner = User.create!(
      name: "ServerOwner",
      email: "owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "serverowner#{Time.now.to_i}"
    )
    @server = Server.create!(name: "Test Server", owner: @owner)
    @user = User.create!(
      name: "TestMember",
      email: "member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "testmember#{Time.now.to_i}"
    )
  end

  # Validation 테스트
  test "should be valid with valid attributes" do
    member = ServerMember.new(server: @server, user: @user)
    assert member.valid?
  end

  test "should not allow duplicate membership" do
    ServerMember.create!(server: @server, user: @user)
    duplicate = ServerMember.new(server: @server, user: @user)
    assert_not duplicate.valid?
  end

  # 권한 테스트
  test "should return default permissions from everyone role" do
    member = ServerMember.create!(server: @server, user: @user)
    assert member.permissions > 0
  end

  test "should have administrator access return all permissions" do
    member = ServerMember.create!(server: @server, user: @user)

    admin_role = @server.roles.create!(
      name: "Admin",
      color: "#ff0000",
      position: 10,
      permissions: Server::PERMISSIONS[:administrator]
    )
    member.roles << admin_role

    assert_equal 0xFFFFFFFF, member.permissions
  end

  test "owner should have all permissions" do
    owner_member = @server.server_members.find_by(user: @owner)
    assert owner_member.has_permission?(:administrator)
    assert owner_member.has_permission?(:manage_server)
    assert owner_member.has_permission?(:ban_members)
  end

  test "should combine permissions from multiple roles" do
    member = ServerMember.create!(server: @server, user: @user)

    role1 = @server.roles.create!(
      name: "Role1",
      color: "#ff0000",
      position: 1,
      permissions: Server::PERMISSIONS[:manage_messages]
    )

    role2 = @server.roles.create!(
      name: "Role2",
      color: "#00ff00",
      position: 2,
      permissions: Server::PERMISSIONS[:kick_members]
    )

    member.roles << role1
    member.roles << role2

    assert member.has_permission?(:manage_messages)
    assert member.has_permission?(:kick_members)
  end

  test "should check permission correctly" do
    member = ServerMember.create!(server: @server, user: @user)
    # 기본 @everyone 권한
    assert member.has_permission?(:view_channels)
    assert member.has_permission?(:send_messages)
    # 기본적으로 없는 권한
    assert_not member.has_permission?(:manage_server)
    assert_not member.has_permission?(:ban_members)
  end

  test "should return false for invalid permission name" do
    member = ServerMember.create!(server: @server, user: @user)
    assert_not member.has_permission?(:invalid_permission)
  end

  # 표시 이름 테스트
  test "should display nickname when set" do
    member = ServerMember.create!(server: @server, user: @user, nickname: "TestNick")
    assert_equal "TestNick", member.display_name
  end

  test "should display user name when nickname not set" do
    member = ServerMember.create!(server: @server, user: @user)
    assert_equal @user.name, member.display_name
  end

  # 역할 테스트
  test "should return highest role" do
    member = ServerMember.create!(server: @server, user: @user)

    low_role = @server.roles.create!(
      name: "LowRole",
      color: "#ff0000",
      position: 1,
      permissions: 0
    )

    high_role = @server.roles.create!(
      name: "HighRole",
      color: "#00ff00",
      position: 10,
      permissions: 0
    )

    member.roles << low_role
    member.roles << high_role

    assert_equal high_role, member.highest_role
  end

  test "should return everyone role when no other roles" do
    member = ServerMember.create!(server: @server, user: @user)
    everyone = @server.roles.find_by(name: "@everyone")
    assert_equal everyone, member.highest_role
  end

  test "should return role color" do
    member = ServerMember.create!(server: @server, user: @user)

    colored_role = @server.roles.create!(
      name: "ColoredRole",
      color: "#ff5500",
      position: 5,
      permissions: 0
    )
    member.roles << colored_role

    assert_equal "#ff5500", member.role_color
  end

  test "should return default color when no roles" do
    member = ServerMember.create!(server: @server, user: @user)
    assert_equal "#99aab5", member.role_color
  end
end
