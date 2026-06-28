require "test_helper"

class ReportsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @reporter = User.create!(
      name: "Reporter", email: "rep_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "reporter#{Time.now.to_i}#{rand(1000)}"
    )
    @target = User.create!(
      name: "Target", email: "tgt_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "target#{Time.now.to_i}#{rand(1000)}"
    )
  end

  test "requires login" do
    post reports_path, params: { reportable_type: "User", reportable_id: @target.id, reason: "spam" }, as: :json
    assert_response :unauthorized
  end

  test "creates a user report" do
    sign_in(@reporter)
    assert_difference("Report.count", 1) do
      post reports_path, params: {
        reportable_type: "User", reportable_id: @target.id, reason: "harassment", details: "욕설"
      }, as: :json
    end
    assert_response :success
    report = Report.last
    assert_equal @reporter.id, report.reporter_id
    assert_equal "User", report.reportable_type
    assert report.pending?
  end

  test "rejects invalid reportable type" do
    sign_in(@reporter)
    assert_no_difference("Report.count") do
      post reports_path, params: { reportable_type: "Server", reportable_id: 1, reason: "spam" }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "rejects invalid reason" do
    sign_in(@reporter)
    assert_no_difference("Report.count") do
      post reports_path, params: { reportable_type: "User", reportable_id: @target.id, reason: "nonsense" }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "rejects self report" do
    sign_in(@reporter)
    assert_no_difference("Report.count") do
      post reports_path, params: { reportable_type: "User", reportable_id: @reporter.id, reason: "spam" }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "rejects duplicate report of same target" do
    Report.create!(reporter: @reporter, reportable: @target, reason: "spam")
    sign_in(@reporter)
    assert_no_difference("Report.count") do
      post reports_path, params: { reportable_type: "User", reportable_id: @target.id, reason: "harassment" }, as: :json
    end
    assert_response :unprocessable_entity
  end

  test "returns not found for missing target" do
    sign_in(@reporter)
    post reports_path, params: { reportable_type: "User", reportable_id: 999999, reason: "spam" }, as: :json
    assert_response :not_found
  end

  test "can report a server message" do
    owner = User.create!(
      name: "SOwner", email: "sown_#{Time.now.to_i}_#{rand(10000)}@test.com",
      password: "password123", nickname: "sowner#{Time.now.to_i}#{rand(1000)}"
    )
    server = Server.create!(name: "RServer", owner: owner)
    server.add_member(@reporter)
    channel = server.server_channels.find_by(channel_type: :text)
    message = ServerMessage.create!(server_channel: channel, author: owner, content: "spammy")

    sign_in(@reporter)
    assert_difference("Report.count", 1) do
      post reports_path, params: {
        reportable_type: "ServerMessage", reportable_id: message.id, reason: "spam"
      }, as: :json
    end
    assert_response :success
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
