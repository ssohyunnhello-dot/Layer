require "test_helper"

class GroupScreenShareControllerTest < ActionDispatch::IntegrationTest
  setup do
    @host = User.create!(name: "GSHost", email: "gsh_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "gsh#{Time.now.to_i}#{rand(1000)}")
    @member = User.create!(name: "GSMember", email: "gsm_#{Time.now.to_i}_#{rand(10000)}@test.com",
                           password: "password123", nickname: "gsm#{Time.now.to_i}#{rand(1000)}")
    @outsider = User.create!(name: "GSOut", email: "gso_#{Time.now.to_i}_#{rand(10000)}@test.com",
                             password: "password123", nickname: "gso#{Time.now.to_i}#{rand(1000)}")

    @room = GroupScreenShareRoom.create!(host: @host, name: "Team Room")
    @room.participants.create!(user: @host, joined_at: Time.current)
    @room.participants.create!(user: @member, joined_at: Time.current)
  end

  # ---- signal: 인가 + 화이트리스트 + 타깃 검증 ----
  test "signal requires login" do
    post group_screen_share_signal_path(@room.room_code),
         params: { signal_type: "offer", target_user_id: @member.id }, as: :json
    assert_response :unauthorized
  end

  test "non-participant cannot signal" do
    sign_in(@outsider)
    post group_screen_share_signal_path(@room.room_code),
         params: { signal_type: "offer", target_user_id: @member.id }, as: :json
    assert_response :forbidden
  end

  test "invalid signal type is rejected" do
    sign_in(@host)
    post group_screen_share_signal_path(@room.room_code),
         params: { signal_type: "<img src=x>", target_user_id: @member.id }, as: :json
    assert_response :bad_request
  end

  test "cannot signal to a non-participant target" do
    sign_in(@host)
    post group_screen_share_signal_path(@room.room_code),
         params: { signal_type: "offer", target_user_id: @outsider.id }, as: :json
    assert_response :forbidden
  end

  test "participant can signal a valid type to another participant" do
    sign_in(@host)
    post group_screen_share_signal_path(@room.room_code),
         params: { signal_type: "ice-candidate", target_user_id: @member.id }, as: :json
    assert_response :success
  end

  # ---- participants: 인가 ----
  test "non-participant cannot list participants" do
    sign_in(@outsider)
    get group_screen_share_participants_path(@room.room_code), as: :json
    assert_response :forbidden
  end

  test "participant can list participants" do
    sign_in(@member)
    get group_screen_share_participants_path(@room.room_code), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal 2, json["participants"].size
  end

  test "participants returns not found for unknown room" do
    sign_in(@host)
    get group_screen_share_participants_path("NOPENOPE"), as: :json
    assert_response :not_found
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
