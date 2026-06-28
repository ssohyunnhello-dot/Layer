require "test_helper"

# DM 안전 — 친구 전용 + 차단 방어 검증 (#22)
class MessageBlockTest < ActiveSupport::TestCase
  setup do
    @a = User.create!(name: "User A1", email: "mb_a_#{Time.now.to_i}_#{rand(10000)}@test.com",
                      password: "password123", nickname: "mba#{Time.now.to_i}#{rand(1000)}")
    @b = User.create!(name: "User B1", email: "mb_b_#{Time.now.to_i}_#{rand(10000)}@test.com",
                      password: "password123", nickname: "mbb#{Time.now.to_i}#{rand(1000)}")
  end

  test "friends can message each other" do
    Friendship.create!(requester: @a, receiver: @b, status: :accepted)
    msg = Message.new(sender: @a, receiver: @b, content: "안녕")
    assert msg.valid?
  end

  test "non-friends cannot message" do
    msg = Message.new(sender: @a, receiver: @b, content: "안녕")
    assert_not msg.valid?
  end

  test "blocked relationship prevents DM even if a friendship row exists" do
    # 정상 흐름에선 block!이 친구관계를 지우지만, 불일치 대비 방어 검증을 확인
    Friendship.create!(requester: @a, receiver: @b, status: :accepted)
    UserBlock.create!(blocker: @a, blocked: @b)

    msg = Message.new(sender: @b, receiver: @a, content: "막혀야 함")
    assert_not msg.valid?
    assert_includes msg.errors.full_messages.join, "차단"
  end

  test "block! removes friendship so DM is rejected" do
    Friendship.create!(requester: @a, receiver: @b, status: :accepted)
    @a.block!(@b)
    msg = Message.new(sender: @b, receiver: @a, content: "막혀야 함")
    assert_not msg.valid?
  end
end
