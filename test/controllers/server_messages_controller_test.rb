require "test_helper"

class ServerMessagesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(
      name: "MessageOwner",
      email: "msg_ctrl_owner_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "messageowner#{Time.now.to_i}"
    )
    @moderator = User.create!(
      name: "Moderator",
      email: "msg_ctrl_mod_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "moderator#{Time.now.to_i}"
    )
    @member = User.create!(
      name: "Member",
      email: "msg_ctrl_member_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "member#{Time.now.to_i}"
    )
    @non_member = User.create!(
      name: "NonMember",
      email: "msg_ctrl_non_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "nonmember#{Time.now.to_i}"
    )

    @server = Server.create!(name: "Test Server", owner: @owner)
    @server.add_member(@moderator)
    @server.add_member(@member)

    # 모더레이터에게 메시지 관리 권한 부여
    mod_role = @server.roles.create!(
      name: "Moderator",
      color: "#ff0000",
      position: 5,
      permissions: Server::PERMISSIONS[:manage_messages]
    )
    mod_member = @server.server_members.find_by(user: @moderator)
    MemberRole.create!(server_member: mod_member, role: mod_role)

    @channel = @server.text_channels.first
    @message = ServerMessage.create!(
      server_channel: @channel,
      author: @member,
      content: "Test message"
    )
  end

  # 인증 테스트
  test "should require login" do
    get server_channel_messages_path(@server, @channel), as: :json
    assert_response :unauthorized
  end

  # 메시지 목록 테스트
  test "should get messages" do
    sign_in(@member)
    get server_channel_messages_path(@server, @channel), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert json["messages"].is_a?(Array)
  end

  test "should not get messages as non-member" do
    sign_in(@non_member)
    get server_channel_messages_path(@server, @channel), as: :json
    assert_response :forbidden
  end

  test "should paginate messages with before param" do
    sign_in(@member)

    # 추가 메시지 생성
    5.times do |i|
      ServerMessage.create!(
        server_channel: @channel,
        author: @owner,
        content: "Message #{i}"
      )
    end

    last_message = @channel.messages.order(created_at: :desc).first
    get server_channel_messages_path(@server, @channel), params: {
      before: last_message.id
    }, as: :json

    assert_response :success
    json = JSON.parse(response.body)
    assert json["messages"].none? { |m| m["id"] == last_message.id }
  end

  # 메시지 상세 테스트
  test "should show message" do
    sign_in(@member)
    get server_channel_message_path(@server, @channel, @message), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert_equal @message.id, json["message"]["id"]
  end

  # 메시지 생성 테스트
  test "should create message" do
    sign_in(@member)
    assert_difference("ServerMessage.count") do
      post server_channel_messages_path(@server, @channel), params: {
        content: "New message"
      }, as: :json
    end
    assert_response :created
    json = JSON.parse(response.body)
    assert json["success"]
    assert_equal "New message", json["message"]["content"]
  end

  test "should create reply message" do
    sign_in(@member)
    post server_channel_messages_path(@server, @channel), params: {
      content: "Reply message",
      reply_to_id: @message.id
    }, as: :json
    assert_response :created
    json = JSON.parse(response.body)
    assert_equal @message.id, json["message"]["reply_to"]["id"]
  end

  test "should not create empty message" do
    sign_in(@member)
    assert_no_difference("ServerMessage.count") do
      post server_channel_messages_path(@server, @channel), params: {
        content: ""
      }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "should not create message as non-member" do
    sign_in(@non_member)
    assert_no_difference("ServerMessage.count") do
      post server_channel_messages_path(@server, @channel), params: {
        content: "Hacked"
      }, as: :json
    end
    assert_response :forbidden
  end

  # 메시지 수정 테스트
  test "should update own message" do
    sign_in(@member)
    patch server_channel_message_path(@server, @channel, @message), params: {
      content: "Updated message"
    }, as: :json
    assert_response :success
    assert_equal "Updated message", @message.reload.content
    assert @message.edited?
  end

  test "should not update other user message" do
    sign_in(@owner)
    patch server_channel_message_path(@server, @channel, @message), params: {
      content: "Hacked"
    }, as: :json
    assert_response :forbidden
  end

  # 메시지 삭제 테스트
  test "should delete own message" do
    sign_in(@member)
    assert_difference("ServerMessage.count", -1) do
      delete server_channel_message_path(@server, @channel, @message), as: :json
    end
    assert_response :success
  end

  test "should delete message as moderator" do
    sign_in(@moderator)
    assert_difference("ServerMessage.count", -1) do
      delete server_channel_message_path(@server, @channel, @message), as: :json
    end
    assert_response :success
  end

  test "should delete message as owner" do
    sign_in(@owner)
    assert_difference("ServerMessage.count", -1) do
      delete server_channel_message_path(@server, @channel, @message), as: :json
    end
    assert_response :success
  end

  test "should not delete message as regular member" do
    other_member = User.create!(
      name: "OtherMember",
      email: "msg_other_#{Time.now.to_i}_#{rand(1000)}@test.com",
      password: "password123",
      nickname: "othermember#{Time.now.to_i}"
    )
    @server.add_member(other_member)

    sign_in(other_member)
    assert_no_difference("ServerMessage.count") do
      delete server_channel_message_path(@server, @channel, @message), as: :json
    end
    assert_response :forbidden
  end

  # 메시지 핀 테스트
  test "should pin message as owner" do
    sign_in(@owner)
    post pin_server_channel_message_path(@server, @channel, @message), as: :json
    assert_response :success
    assert @message.reload.pinned?
  end

  test "should pin message as moderator" do
    sign_in(@moderator)
    post pin_server_channel_message_path(@server, @channel, @message), as: :json
    assert_response :success
    assert @message.reload.pinned?
  end

  test "should not pin message as regular member" do
    sign_in(@member)
    post pin_server_channel_message_path(@server, @channel, @message), as: :json
    assert_response :forbidden
    assert_not @message.reload.pinned?
  end

  test "should unpin message as owner" do
    @message.update(pinned: true)
    sign_in(@owner)
    post unpin_server_channel_message_path(@server, @channel, @message), as: :json
    assert_response :success
    assert_not @message.reload.pinned?
  end

  # 핀된 메시지 목록 테스트
  test "should get pinned messages" do
    @message.update(pinned: true)
    ServerMessage.create!(
      server_channel: @channel,
      author: @owner,
      content: "Pinned 2",
      pinned: true
    )

    sign_in(@member)
    get pinned_server_channel_messages_path(@server, @channel), as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert_equal 2, json["messages"].length
  end

  # 이모지 반응 테스트
  test "should add reaction" do
    sign_in(@member)
    post react_server_channel_message_path(@server, @channel, @message), params: {
      emoji: "👍"
    }, as: :json
    assert_response :success
    json = JSON.parse(response.body)
    assert json["reactions"].any? { |r| r["emoji"] == "👍" }
  end

  test "should not add reaction without emoji" do
    sign_in(@member)
    post react_server_channel_message_path(@server, @channel, @message), params: {
      emoji: ""
    }, as: :json
    assert_response :bad_request
  end

  test "should remove reaction" do
    MessageReaction.create!(server_message: @message, user: @member, emoji: "👍")

    sign_in(@member)
    delete unreact_server_channel_message_path(@server, @channel, @message), params: {
      emoji: "👍"
    }, as: :json
    assert_response :success
    assert_not MessageReaction.exists?(server_message: @message, user: @member, emoji: "👍")
  end

  test "should return error when removing non-existent reaction" do
    sign_in(@member)
    delete unreact_server_channel_message_path(@server, @channel, @message), params: {
      emoji: "❤️"
    }, as: :json
    assert_response :not_found
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
