require "test_helper"

class ServerMembersControllerTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "MemberOwner",
      email: "member_ctrl_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "memberowner#{Time.now.to_i}"
    )
    @moderator = User.create!(
      name: "Moderator",
      email: "member_ctrl_mod_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "moderator#{Time.now.to_i}"
    )
    @member = User.create!(
      name: "RegularMember",
      email: "member_ctrl_regular_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "regularmember#{Time.now.to_i}"
    )
    @non_member = User.create!(
      name: "NonMember",
      email: "member_ctrl_non_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "nonmember#{Time.now.to_i}"
    )

    @server = Server.create!(name: "Test Server", owner: @owner)
    @server.add_member(@moderator)
    @server.add_member(@member)

    # 모더레이터에게 kick 권한 부여
    @mod_role = @server.roles.create!(
      name: "Moderator",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:kick_members]
    )
    @mod_member = @server.server_members.find_by(user: @moderator)
    MemberRole.create!(server_member: @mod_member, role: @mod_role)

    @member_record = @server.server_members.find_by(user: @member)
  end

  # 인증 테스트
  test "should require login" do
    get server_members_path(@server), as: :json
    assert_response :unauthorized
  end

  # 멤버 목록 테스트
  test "should get member index" do
    sign_in(@member)
    get server_members_path(@server), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert json["members"].is_a?(Array)
    assert json["members"].length >= 3  # 오너 + 모더 + 멤버
  end

  test "should not get members as non-member" do
    sign_in(@non_member)
    get server_members_path(@server), as: :json
    assert_response :forbidden
  end

  test "should search members by query" do
    sign_in(@member)
    get server_members_path(@server), params: { query: "Moderator" }, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["members"].any? { |m| m["user"]["username"] == "Moderator" || m["user"]["nickname"] == "Moderator" }
  end

  # 멤버 상세 테스트
  test "should show member details" do
    sign_in(@member)
    get server_member_path(@server, @member_record), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal @member_record.id, json["member"]["id"]
  end

  # 멤버 수정 테스트
  test "should update member nickname as owner" do
    sign_in(@owner)
    patch server_member_path(@server, @member_record), params: { nickname: "NewNick" }, as: :json
    assert_response :success
    assert_equal "NewNick", @member_record.reload.nickname
  end

  test "should update member nickname as moderator with kick permission" do
    sign_in(@moderator)
    patch server_member_path(@server, @member_record), params: { nickname: "ModNick" }, as: :json
    assert_response :success
  end

  test "should not update member as regular member" do
    sign_in(@member)
    target = @server.server_members.find_by(user: @moderator)
    patch server_member_path(@server, target), params: { nickname: "Hacked" }, as: :json
    assert_response :forbidden
  end

  test "should update member roles as owner" do
    sign_in(@owner)
    new_role = @server.roles.create!(
      name: "NewRole",
      color: "#00ff00",
      position: 1,
      permissions: 0
    )

    patch server_member_path(@server, @member_record), params: {
      role_ids: [new_role.id]
    }, as: :json

    assert_response :success
    assert_includes @member_record.reload.roles, new_role
  end

  test "should not assign higher role than self" do
    sign_in(@moderator)

    high_role = @server.roles.create!(
      name: "HighRole",
      color: "#0000ff",
      position: 100,  # 모더레이터보다 높음
      permissions: 0
    )

    patch server_member_path(@server, @member_record), params: {
      role_ids: [high_role.id]
    }, as: :json

    assert_response :forbidden
  end

  # 멤버 추방 테스트
  test "should kick member as owner" do
    sign_in(@owner)
    assert_difference("ServerMember.count", -1) do
      delete server_member_path(@server, @member_record), as: :json
    end
    assert_response :success
  end

  test "should kick member as moderator" do
    sign_in(@moderator)
    assert_difference("ServerMember.count", -1) do
      delete server_member_path(@server, @member_record), as: :json
    end
    assert_response :success
  end

  test "should not kick self" do
    sign_in(@moderator)
    assert_no_difference("ServerMember.count") do
      delete server_member_path(@server, @mod_member), as: :json
    end
    assert_response :forbidden
  end

  test "should not kick server owner" do
    sign_in(@moderator)
    owner_member = @server.server_members.find_by(user: @owner)
    assert_no_difference("ServerMember.count") do
      delete server_member_path(@server, owner_member), as: :json
    end
    assert_response :forbidden
  end

  test "should not kick member with higher role" do
    # 멤버에게 높은 역할 부여
    high_role = @server.roles.create!(
      name: "HighRole",
      color: "#0000ff",
      position: 100,
      permissions: 0
    )
    MemberRole.create!(server_member: @member_record, role: high_role)

    sign_in(@moderator)
    assert_no_difference("ServerMember.count") do
      delete server_member_path(@server, @member_record), as: :json
    end
    assert_response :forbidden
  end

  test "should not kick as regular member" do
    sign_in(@member)
    assert_no_difference("ServerMember.count") do
      delete server_member_path(@server, @mod_member), as: :json
    end
    assert_response :forbidden
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
