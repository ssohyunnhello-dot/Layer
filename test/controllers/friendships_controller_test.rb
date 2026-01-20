require "test_helper"

class FriendshipsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "friend_test@test.com") do |u|
      u.name = "FriendTest"
      u.password = "password123"
      u.nickname = "friendtest"
    end
    @other_user = User.find_or_create_by!(email: "other_friend@test.com") do |u|
      u.name = "OtherFriend"
      u.password = "password123"
      u.nickname = "otherfriend"
    end
    @third_user = User.find_or_create_by!(email: "third_friend@test.com") do |u|
      u.name = "ThirdFriend"
      u.password = "password123"
      u.nickname = "thirdfriend"
    end
    # 기존 친구 관계 정리
    Friendship.where("requester_id IN (?) OR receiver_id IN (?)",
                     [@user.id, @other_user.id, @third_user.id],
                     [@user.id, @other_user.id, @third_user.id]).destroy_all
  end

  # 친구 목록 테스트
  test "should get friends list when logged in" do
    post login_path, params: { email: @user.email, password: "password123" }
    get friends_path
    assert_response :success
  end

  test "should redirect to login when not logged in" do
    get friends_path
    assert_redirected_to login_path
  end

  # 친구 요청 보내기 테스트
  test "should create friend request" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_difference "Friendship.count", 1 do
      post friendships_path, params: { receiver_id: @other_user.id }, as: :json
    end
    assert_response :success

    json = JSON.parse(response.body)
    assert json["success"]
  end

  test "should not create duplicate friend request" do
    post login_path, params: { email: @user.email, password: "password123" }

    # 첫 번째 요청
    post friendships_path, params: { receiver_id: @other_user.id }, as: :json

    # 두 번째 요청 (중복)
    assert_no_difference "Friendship.count" do
      post friendships_path, params: { receiver_id: @other_user.id }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "should not send friend request to self" do
    post login_path, params: { email: @user.email, password: "password123" }

    assert_no_difference "Friendship.count" do
      post friendships_path, params: { receiver_id: @user.id }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "should return 404 for non-existent user" do
    post login_path, params: { email: @user.email, password: "password123" }

    post friendships_path, params: { receiver_id: 999999 }, as: :json
    assert_response :not_found
  end

  # 친구 요청 수락 테스트
  test "should accept friend request" do
    # 친구 요청 생성
    friendship = Friendship.create!(requester: @other_user, receiver: @user, status: "pending")

    post login_path, params: { email: @user.email, password: "password123" }
    post accept_friendship_path(friendship), as: :json

    assert_response :success
    friendship.reload
    assert friendship.accepted?
  end

  test "should not accept request by non-receiver" do
    friendship = Friendship.create!(requester: @other_user, receiver: @third_user, status: "pending")

    post login_path, params: { email: @user.email, password: "password123" }
    post accept_friendship_path(friendship), as: :json

    assert_response :forbidden
  end

  test "should not accept already processed request" do
    friendship = Friendship.create!(requester: @other_user, receiver: @user, status: "accepted")

    post login_path, params: { email: @user.email, password: "password123" }
    post accept_friendship_path(friendship), as: :json

    assert_response :unprocessable_entity
  end

  # 친구 요청 거절 테스트
  test "should reject friend request" do
    friendship = Friendship.create!(requester: @other_user, receiver: @user, status: "pending")

    post login_path, params: { email: @user.email, password: "password123" }
    post reject_friendship_path(friendship), as: :json

    assert_response :success
    friendship.reload
    assert friendship.rejected?
  end

  # 친구 삭제 테스트
  test "should delete friend" do
    friendship = Friendship.create!(requester: @user, receiver: @other_user, status: "accepted")

    post login_path, params: { email: @user.email, password: "password123" }

    assert_difference "Friendship.count", -1 do
      delete friendship_path(@other_user.id), as: :json
    end
    assert_response :success
  end

  test "should not delete non-friend" do
    post login_path, params: { email: @user.email, password: "password123" }

    delete friendship_path(@other_user.id), as: :json
    assert_response :not_found
  end

  # 사용자 검색 테스트
  test "should search users" do
    post login_path, params: { email: @user.email, password: "password123" }

    get friends_search_path, params: { q: "Other" }, as: :json
    assert_response :success

    json = JSON.parse(response.body)
    assert json["users"].is_a?(Array)
    # display_name returns nickname if set, so check for nickname "otherfriend"
    assert json["users"].any? { |u| u["nickname"] == "otherfriend" }
  end

  test "should not search with short query" do
    post login_path, params: { email: @user.email, password: "password123" }

    get friends_search_path, params: { q: "O" }, as: :json
    assert_response :success

    json = JSON.parse(response.body)
    assert_empty json["users"]
  end

  test "should not include self in search results" do
    post login_path, params: { email: @user.email, password: "password123" }

    get friends_search_path, params: { q: "FriendTest" }, as: :json
    assert_response :success

    json = JSON.parse(response.body)
    assert_not json["users"].any? { |u| u["id"] == @user.id }
  end
end
