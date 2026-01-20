require "test_helper"

class ServerTest < ActiveSupport::TestCase
  setup do
    @owner = User.create!(
      name: "ServerOwner",
      email: "server_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "serverowner#{Time.now.to_i}"
    )
  end

  # Validation 테스트
  test "should be valid with valid attributes" do
    server = Server.new(name: "Test Server", owner: @owner)
    assert server.valid?
  end

  test "should require name" do
    server = Server.new(owner: @owner)
    assert_not server.valid?
    assert_includes server.errors[:name], "can't be blank"
  end

  test "should require name minimum length" do
    server = Server.new(name: "A", owner: @owner)
    assert_not server.valid?
  end

  test "should require name maximum length" do
    server = Server.new(name: "A" * 101, owner: @owner)
    assert_not server.valid?
  end

  test "should require owner" do
    server = Server.new(name: "Test Server")
    assert_not server.valid?
  end

  # 생성 시 자동 설정 테스트
  test "should generate invite code on create" do
    server = Server.create!(name: "Test Server", owner: @owner)
    assert_not_nil server.invite_code
    assert_equal 8, server.invite_code.length
  end

  test "should create default role on create" do
    server = Server.create!(name: "Test Server", owner: @owner)
    everyone_role = server.roles.find_by(name: "@everyone")
    assert_not_nil everyone_role
    assert_equal 0, everyone_role.position
  end

  test "should create default channels on create" do
    server = Server.create!(name: "Test Server", owner: @owner)
    assert server.server_channels.exists?(name: "일반", channel_type: "text")
    assert server.server_channels.exists?(name: "음성", channel_type: "voice")
  end

  test "should create default categories on create" do
    server = Server.create!(name: "Test Server", owner: @owner)
    assert server.channel_categories.exists?(name: "일반")
    assert server.channel_categories.exists?(name: "음성 채널")
  end

  test "should add owner as member on create" do
    server = Server.create!(name: "Test Server", owner: @owner)
    assert server.member?(@owner)
    assert_equal 1, server.member_count
  end

  # 멤버 관리 테스트
  test "should add member" do
    server = Server.create!(name: "Test Server", owner: @owner)
    new_user = User.create!(
      name: "NewMember",
      email: "new_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "newmember#{Time.now.to_i}"
    )

    assert server.add_member(new_user)
    assert server.member?(new_user)
    assert_equal 2, server.reload.member_count
  end

  test "should not add duplicate member" do
    server = Server.create!(name: "Test Server", owner: @owner)
    new_user = User.create!(
      name: "NewMember",
      email: "new_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "newmember#{Time.now.to_i}"
    )

    server.add_member(new_user)
    assert_not server.add_member(new_user)
  end

  test "should remove member" do
    server = Server.create!(name: "Test Server", owner: @owner)
    new_user = User.create!(
      name: "NewMember",
      email: "new_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "newmember#{Time.now.to_i}"
    )

    server.add_member(new_user)
    assert server.remove_member(new_user)
    assert_not server.member?(new_user)
    assert_equal 1, server.reload.member_count
  end

  test "should not remove non-member" do
    server = Server.create!(name: "Test Server", owner: @owner)
    non_member = User.create!(
      name: "NonMember",
      email: "non_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "nonmember#{Time.now.to_i}"
    )

    assert_not server.remove_member(non_member)
  end

  # 초대 코드 테스트
  test "should generate new invite code" do
    server = Server.create!(name: "Test Server", owner: @owner)
    old_code = server.invite_code
    server.generate_new_invite_code
    assert_not_equal old_code, server.invite_code
  end

  test "should enforce unique invite codes" do
    server1 = Server.create!(name: "Server 1", owner: @owner)
    server2 = Server.create!(name: "Server 2", owner: @owner)

    server2.invite_code = server1.invite_code
    assert_not server2.valid?
  end

  # 채널 조회 테스트
  test "should return text channels" do
    server = Server.create!(name: "Test Server", owner: @owner)
    text_channels = server.text_channels
    assert text_channels.all? { |c| c.text? }
  end

  test "should return voice channels" do
    server = Server.create!(name: "Test Server", owner: @owner)
    voice_channels = server.voice_channels
    assert voice_channels.all? { |c| c.voice? }
  end

  # 권한 상수 테스트
  test "should have correct permission bits" do
    assert_equal 1, Server::PERMISSIONS[:view_channels]
    assert_equal 2, Server::PERMISSIONS[:send_messages]
    assert_equal 1 << 31, Server::PERMISSIONS[:administrator]
  end

  test "should have correct default permissions" do
    expected = Server::PERMISSIONS[:view_channels] |
               Server::PERMISSIONS[:send_messages] |
               Server::PERMISSIONS[:embed_links] |
               Server::PERMISSIONS[:attach_files] |
               Server::PERMISSIONS[:add_reactions] |
               Server::PERMISSIONS[:connect] |
               Server::PERMISSIONS[:speak]
    assert_equal expected, Server::DEFAULT_PERMISSIONS
  end
end
