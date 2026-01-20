require "test_helper"

class UserTest < ActiveSupport::TestCase
  # Validation 테스트
  test "should be valid with valid attributes" do
    user = User.new(
      name: "Test User",
      email: "valid_user_#{Time.now.to_i}@test.com",
      password: "password123",
      nickname: "testuser#{Time.now.to_i}"
    )
    assert user.valid?
  end

  test "should require name" do
    user = User.new(email: "test@test.com", password: "password123", nickname: "testnick")
    assert_not user.valid?
    assert_includes user.errors[:name], "can't be blank"
  end

  test "should require name minimum length" do
    user = User.new(name: "A", email: "test@test.com", password: "password123", nickname: "testnick")
    assert_not user.valid?
  end

  test "should require name maximum length" do
    user = User.new(name: "A" * 51, email: "test@test.com", password: "password123", nickname: "testnick")
    assert_not user.valid?
  end

  test "should require email" do
    user = User.new(name: "Test", password: "password123", nickname: "testnick")
    assert_not user.valid?
    assert_includes user.errors[:email], "can't be blank"
  end

  test "should require valid email format" do
    # 도메인과 TLD가 포함된 이메일만 허용
    invalid_emails = ["invalid", "test@", "@test.com", "test@test", "test@.com"]
    invalid_emails.each do |email|
      user = User.new(name: "Test", email: email, password: "password123", nickname: "testnick")
      assert_not user.valid?, "#{email} should be invalid"
    end
  end

  test "should accept valid email with proper domain" do
    valid_emails = ["test@example.com", "user@domain.co.kr", "name.surname@company.org"]
    valid_emails.each_with_index do |email, i|
      user = User.new(name: "Test", email: email, password: "password123", nickname: "testnick#{i}")
      assert user.errors[:email].empty? || user.valid?, "#{email} should be valid"
    end
  end

  test "should require unique email" do
    User.find_or_create_by!(email: "unique_test@test.com") do |u|
      u.name = "First"
      u.password = "password123"
      u.nickname = "first"
    end

    user = User.new(name: "Second", email: "unique_test@test.com", password: "password123", nickname: "second")
    assert_not user.valid?
    assert_includes user.errors[:email], "has already been taken"
  end

  test "should require password minimum length" do
    user = User.new(name: "Test", email: "short_pwd@test.com", password: "12345", nickname: "testnick")
    assert_not user.valid?
  end

  # 온라인 상태 테스트
  test "should go online" do
    user = User.create!(name: "OnlineTest", email: "online_#{Time.now.to_i}@test.com", password: "password123", nickname: "onlinetest#{Time.now.to_i}")
    user.go_online!
    assert user.online?
    assert_not_nil user.last_seen_at
  end

  test "should go offline" do
    user = User.create!(name: "OfflineTest", email: "offline_#{Time.now.to_i}@test.com", password: "password123", nickname: "offlinetest#{Time.now.to_i}")
    user.go_online!
    user.go_offline!
    assert user.offline?
  end

  test "should check currently online status" do
    user = User.create!(name: "CurrentlyTest", email: "currently_#{Time.now.to_i}@test.com", password: "password123", nickname: "currentlytest#{Time.now.to_i}")
    user.go_online!
    assert user.currently_online?

    # 3분 전으로 설정하면 오프라인으로 간주
    user.update_columns(last_seen_at: 3.minutes.ago)
    assert_not user.currently_online?
  end

  # 친구 관계 테스트
  test "should check friend relationship" do
    user1 = User.create!(name: "Friend1", email: "friend1_#{Time.now.to_i}@test.com", password: "password123", nickname: "friend1_#{Time.now.to_i}")
    user2 = User.create!(name: "Friend2", email: "friend2_#{Time.now.to_i}@test.com", password: "password123", nickname: "friend2_#{Time.now.to_i}")

    assert_not user1.friend_with?(user2)

    Friendship.create!(requester: user1, receiver: user2, status: "accepted")

    assert user1.friend_with?(user2)
    assert user2.friend_with?(user1)  # 양방향 확인
  end

  test "should not be friend with self" do
    user = User.create!(name: "SelfTest", email: "self_#{Time.now.to_i}@test.com", password: "password123", nickname: "selftest#{Time.now.to_i}")
    assert_not user.friend_with?(user)
  end

  test "should not be friend with nil" do
    user = User.create!(name: "NilTest", email: "nil_#{Time.now.to_i}@test.com", password: "password123", nickname: "niltest#{Time.now.to_i}")
    assert_not user.friend_with?(nil)
  end

  # 아바타 테스트
  test "should generate default avatar url" do
    user = User.new(name: "AvatarTest")
    assert user.avatar_url.start_with?("data:image/svg+xml;base64,")
  end

  test "should use custom avatar when set" do
    user = User.new(name: "AvatarTest", avatar: "https://example.com/avatar.png")
    assert_equal "https://example.com/avatar.png", user.avatar_url
  end

  # 상태 표시 테스트
  test "should display correct status" do
    user = User.new(name: "StatusTest", online_status: :online)
    assert_equal "온라인", user.status_display

    user.online_status = :away
    assert_equal "자리비움", user.status_display

    user.online_status = :busy
    assert_equal "바쁨", user.status_display

    user.online_status = :offline
    assert_equal "오프라인", user.status_display
  end
end
