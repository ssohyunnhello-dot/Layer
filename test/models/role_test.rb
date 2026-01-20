require "test_helper"

class RoleTest < ActiveSupport::TestCase
  setup do
    @owner = User.create!(
      name: "RoleOwner",
      email: "role_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "roleowner#{Time.now.to_i}"
    )
    @server = Server.create!(name: "Test Server", owner: @owner)
  end

  # Validation 테스트
  test "should be valid with valid attributes" do
    role = Role.new(
      server: @server,
      name: "Moderator",
      color: "#ff0000",
      position: 5,
      permissions: 0
    )
    assert role.valid?
  end

  test "should require name" do
    role = Role.new(server: @server, color: "#ff0000")
    assert_not role.valid?
    assert_includes role.errors[:name], "can't be blank"
  end

  test "should require name maximum length" do
    role = Role.new(
      server: @server,
      name: "A" * 101,
      color: "#ff0000"
    )
    assert_not role.valid?
  end

  test "should require valid color format" do
    invalid_colors = ["red", "#fff", "ff0000", "#gggggg", "123456"]
    invalid_colors.each do |color|
      role = Role.new(server: @server, name: "Test", color: color)
      assert_not role.valid?, "#{color} should be invalid"
    end
  end

  test "should accept valid color format" do
    valid_colors = ["#ff0000", "#00FF00", "#123abc", "#ABCDEF"]
    valid_colors.each do |color|
      role = Role.new(
        server: @server,
        name: "Test_#{color}",
        color: color,
        position: 10
      )
      assert role.valid?, "#{color} should be valid"
    end
  end

  # @everyone 역할 테스트
  test "should identify everyone role" do
    everyone = @server.roles.find_by(name: "@everyone")
    assert everyone.everyone?
  end

  test "should not identify non-everyone role as everyone" do
    role = Role.create!(
      server: @server,
      name: "Admin",
      color: "#ff0000",
      position: 10,
      permissions: 0
    )
    assert_not role.everyone?
  end

  # 권한 테스트
  test "should check permission correctly" do
    role = Role.create!(
      server: @server,
      name: "Moderator",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:manage_messages] | Server::PERMISSIONS[:kick_members]
    )

    assert role.has_permission?(:manage_messages)
    assert role.has_permission?(:kick_members)
    assert_not role.has_permission?(:ban_members)
  end

  test "should return false for invalid permission" do
    role = Role.create!(
      server: @server,
      name: "Test",
      color: "#ff0000",
      position: 5,
      permissions: 0
    )
    assert_not role.has_permission?(:invalid_permission)
  end

  test "should add permission" do
    role = Role.create!(
      server: @server,
      name: "Test",
      color: "#ff0000",
      position: 5,
      permissions: 0
    )

    role.add_permission(:manage_messages)
    assert role.has_permission?(:manage_messages)
  end

  test "should not duplicate permission when adding" do
    role = Role.create!(
      server: @server,
      name: "Test",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:manage_messages]
    )

    original_permissions = role.permissions
    role.add_permission(:manage_messages)
    assert_equal original_permissions, role.permissions
  end

  test "should remove permission" do
    role = Role.create!(
      server: @server,
      name: "Test",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:manage_messages] | Server::PERMISSIONS[:kick_members]
    )

    role.remove_permission(:manage_messages)
    assert_not role.has_permission?(:manage_messages)
    assert role.has_permission?(:kick_members)
  end

  test "should handle removing non-existent permission" do
    role = Role.create!(
      server: @server,
      name: "Test",
      color: "#ff0000",
      position: 5,
      permissions: 0
    )

    original_permissions = role.permissions
    role.remove_permission(:manage_messages)
    assert_equal original_permissions, role.permissions
  end

  # 기본 정렬 테스트
  test "should order by position descending" do
    role1 = Role.create!(
      server: @server,
      name: "LowRole",
      color: "#ff0000",
      position: 1,
      permissions: 0
    )

    role2 = Role.create!(
      server: @server,
      name: "HighRole",
      color: "#00ff00",
      position: 10,
      permissions: 0
    )

    roles = @server.roles.where(name: ["LowRole", "HighRole"])
    assert_equal role2, roles.first
    assert_equal role1, roles.last
  end

  # 멤버 연관 테스트
  test "should associate with server members" do
    role = Role.create!(
      server: @server,
      name: "TestRole",
      color: "#ff0000",
      position: 5,
      permissions: 0
    )

    member = @server.server_members.find_by(user: @owner)
    MemberRole.create!(server_member: member, role: role)

    assert_includes role.server_members, member
    assert_includes member.roles, role
  end
end
