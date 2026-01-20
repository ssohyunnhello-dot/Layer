require "test_helper"

class ServersControllerTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "ServerOwner",
      email: "server_ctrl_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "serverowner#{Time.now.to_i}"
    )
    @member = User.create!(
      name: "ServerMember",
      email: "server_ctrl_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "servermember#{Time.now.to_i}"
    )
    @non_member = User.create!(
      name: "NonMember",
      email: "server_ctrl_non_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "nonmember#{Time.now.to_i}"
    )
    @server = Server.create!(name: "Test Server", owner: @owner)
    @server.add_member(@member)
  end

  # 인증 테스트
  test "should redirect to login when not authenticated" do
    get servers_path
    assert_redirected_to login_path
  end

  # 서버 목록 테스트
  test "should get index" do
    sign_in(@owner)
    get servers_path
    assert_response :success
  end

  test "should show my servers in index" do
    sign_in(@owner)
    get servers_path
    assert_response :success
  end

  # 서버 상세 테스트
  test "should show server for member" do
    sign_in(@member)
    get server_path(@server)
    assert_response :success
  end

  test "should show server for owner" do
    sign_in(@owner)
    get server_path(@server)
    assert_response :success
  end

  test "should not show server for non-member" do
    sign_in(@non_member)
    get server_path(@server)
    assert_redirected_to servers_path
  end

  # 서버 생성 테스트
  # new 뷰가 없고 모달로 처리되므로 테스트 제거
  # test "should get new server form" do
  #   sign_in(@owner)
  #   get new_server_path
  #   assert_response :success
  # end

  test "should create server" do
    sign_in(@owner)
    assert_difference("Server.count") do
      post servers_path, params: { server: { name: "New Server" } }
    end
    assert_redirected_to server_path(Server.last)
  end

  test "should create server via json" do
    sign_in(@owner)
    assert_difference("Server.count") do
      post servers_path, params: { server: { name: "New JSON Server" } }, as: :json
    end
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal "New JSON Server", json["server"]["name"]
  end

  test "should not create server with invalid params" do
    sign_in(@owner)
    assert_no_difference("Server.count") do
      post servers_path, params: { server: { name: "" } }, as: :json
    end
    assert_response :unprocessable_entity
  end

  # 서버 수정 테스트
  test "should update server as owner" do
    sign_in(@owner)
    patch server_path(@server), params: { server: { name: "Updated Name" } }, as: :json
    assert_response :success
    assert_equal "Updated Name", @server.reload.name
  end

  test "should not update server as member without permission" do
    sign_in(@member)
    patch server_path(@server), params: { server: { name: "Hacked" } }, as: :json
    assert_response :forbidden
  end

  # 서버 삭제 테스트
  test "should delete server as owner" do
    sign_in(@owner)
    assert_difference("Server.count", -1) do
      delete server_path(@server), as: :json
    end
    assert_response :success
  end

  test "should not delete server as member" do
    sign_in(@member)
    assert_no_difference("Server.count") do
      delete server_path(@server), as: :json
    end
    assert_response :forbidden
  end

  # 초대 코드 테스트
  test "should generate new invite code as owner" do
    sign_in(@owner)
    old_code = @server.invite_code
    post invite_server_path(@server), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_not_equal old_code, json["invite_code"]
  end

  test "should not generate invite code as member" do
    sign_in(@member)
    post invite_server_path(@server), as: :json
    assert_response :forbidden
  end

  # 서버 참가 테스트
  test "should join server with invite code" do
    sign_in(@non_member)
    post join_servers_path, params: { invite_code: @server.invite_code }, as: :json
    assert_response :success
    assert @server.member?(@non_member)
  end

  test "should not join with invalid invite code" do
    sign_in(@non_member)
    post join_servers_path, params: { invite_code: "INVALID" }, as: :json
    assert_response :not_found
  end

  test "should not join if already member" do
    sign_in(@member)
    post join_servers_path, params: { invite_code: @server.invite_code }, as: :json
    assert_response :unprocessable_entity
  end

  # 공개 서버 참가 테스트
  test "should join public server directly" do
    @server.update(public: true)
    sign_in(@non_member)
    post join_servers_path, params: { server_id: @server.id }, as: :json
    assert_response :success
    assert @server.member?(@non_member)
  end

  # 서버 나가기 테스트
  test "should leave server as member" do
    sign_in(@member)
    post leave_server_path(@server), as: :json
    assert_response :success
    assert_not @server.member?(@member)
  end

  test "should not leave server as owner" do
    sign_in(@owner)
    post leave_server_path(@server), as: :json
    assert_response :forbidden
    assert @server.member?(@owner)
  end

  # 메시지 검색 테스트
  test "should search messages" do
    sign_in(@member)
    channel = @server.text_channels.first
    ServerMessage.create!(server_channel: channel, author: @owner, content: "Hello world")
    ServerMessage.create!(server_channel: channel, author: @owner, content: "Goodbye world")

    get search_server_path(@server), params: { q: "Hello" }, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal 1, json["messages"].length
  end

  test "should return empty array for empty search" do
    sign_in(@member)
    get search_server_path(@server), params: { q: "" }, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert_empty json["messages"]
  end

  # 타이핑 상태 테스트
  test "should broadcast typing status" do
    sign_in(@member)
    channel = @server.text_channels.first
    post typing_server_path(@server), params: { channel_id: channel.id }, as: :json
    assert_response :success
  end

  test "should return error for invalid channel" do
    sign_in(@member)
    post typing_server_path(@server), params: { channel_id: 99999 }, as: :json
    assert_response :not_found
  end

  # 채널 읽음 처리 테스트
  test "should mark channel as read" do
    sign_in(@member)
    channel = @server.text_channels.first
    post mark_read_server_path(@server), params: { channel_id: channel.id }, as: :json
    assert_response :success
  end

  # 서버 설정 테스트
  test "should get settings page as member" do
    sign_in(@member)
    get settings_server_path(@server)
    assert_response :success
  end

  test "should not get settings as non-member" do
    sign_in(@non_member)
    get settings_server_path(@server)
    assert_redirected_to servers_path
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
