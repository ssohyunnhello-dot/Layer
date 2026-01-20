require "test_helper"

class FriendshipTest < ActiveSupport::TestCase
  setup do
    @user1 = User.find_or_create_by!(email: "fs_user1@test.com") do |u|
      u.name = "FsUser1"
      u.password = "password123"
      u.nickname = "fsuser1"
    end
    @user2 = User.find_or_create_by!(email: "fs_user2@test.com") do |u|
      u.name = "FsUser2"
      u.password = "password123"
      u.nickname = "fsuser2"
    end
    # 기존 친구 관계 정리
    Friendship.where("requester_id IN (?) OR receiver_id IN (?)",
                     [@user1.id, @user2.id], [@user1.id, @user2.id]).destroy_all
  end

  test "should be valid with valid attributes" do
    friendship = Friendship.new(requester: @user1, receiver: @user2, status: "pending")
    assert friendship.valid?
  end

  test "should not allow self friendship" do
    friendship = Friendship.new(requester: @user1, receiver: @user1, status: "pending")
    assert_not friendship.valid?
  end

  test "should not allow duplicate friendship" do
    Friendship.create!(requester: @user1, receiver: @user2, status: "pending")

    duplicate = Friendship.new(requester: @user1, receiver: @user2, status: "pending")
    assert_not duplicate.valid?
  end

  test "should not allow reverse request when one exists" do
    Friendship.create!(requester: @user1, receiver: @user2, status: "pending")

    reverse = Friendship.new(requester: @user2, receiver: @user1, status: "pending")
    assert_not reverse.valid?
  end

  test "should accept friendship" do
    friendship = Friendship.create!(requester: @user1, receiver: @user2, status: "pending")
    assert friendship.pending?

    friendship.accept!
    assert friendship.accepted?
  end

  test "should reject friendship" do
    friendship = Friendship.create!(requester: @user1, receiver: @user2, status: "pending")

    friendship.reject!
    assert friendship.rejected?
  end

  test "should scope pending friendships" do
    pending = Friendship.create!(requester: @user1, receiver: @user2, status: "pending")

    assert Friendship.pending.include?(pending)
  end

  test "should scope accepted friendships" do
    accepted = Friendship.create!(requester: @user1, receiver: @user2, status: "accepted")

    assert Friendship.accepted.include?(accepted)
  end
end
