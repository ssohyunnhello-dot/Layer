require "test_helper"

class UserSuggestionsTest < ActiveSupport::TestCase
  setup do
    @a = User.create!(name: "User AA", email: "sg_a_#{Time.now.to_i}_#{rand(10000)}@test.com", password: "password123", nickname: "sga#{Time.now.to_i}#{rand(1000)}")
    @b = User.create!(name: "User BB", email: "sg_b_#{Time.now.to_i}_#{rand(10000)}@test.com", password: "password123", nickname: "sgb#{Time.now.to_i}#{rand(1000)}")
    @c = User.create!(name: "User CC", email: "sg_c_#{Time.now.to_i}_#{rand(10000)}@test.com", password: "password123", nickname: "sgc#{Time.now.to_i}#{rand(1000)}")
  end

  # ---- 추천 친구 ----
  test "suggests co-members of shared servers" do
    server = Server.create!(name: "Shared", owner: @a)
    server.add_member(@b)
    server.add_member(@c)
    ids = @a.suggested_friends.map(&:id)
    assert_includes ids, @b.id
    assert_includes ids, @c.id
    assert_not_includes ids, @a.id
  end

  test "excludes existing friends from suggestions" do
    server = Server.create!(name: "Shared2", owner: @a)
    server.add_member(@b)
    Friendship.create!(requester: @a, receiver: @b, status: :accepted)
    assert_not_includes @a.suggested_friends.map(&:id), @b.id
  end

  test "no suggested friends when not in any server" do
    assert_empty @a.suggested_friends
  end

  # ---- 추천 서버 ----
  test "suggests public servers the user has not joined" do
    pub = Server.create!(name: "PubServer", owner: @b, public: true)
    assert_includes @a.suggested_servers.map(&:id), pub.id
  end

  test "excludes joined servers from suggestions" do
    mine = Server.create!(name: "MineServer", owner: @a, public: true)
    assert_not_includes @a.suggested_servers.map(&:id), mine.id
  end

  test "excludes private servers from suggestions" do
    priv = Server.create!(name: "PrivServer", owner: @b, public: false)
    assert_not_includes @a.suggested_servers.map(&:id), priv.id
  end
end
