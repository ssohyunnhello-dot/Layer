require "test_helper"

class Admin::ReportsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @admin = User.create!(name: "AdminR", email: "admin_rep_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "adminrep#{Time.now.to_i}#{rand(1000)}", admin: true)
    @user = User.create!(name: "RegularR", email: "reg_rep_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "regrep#{Time.now.to_i}#{rand(1000)}")
    @reporter = User.create!(name: "ReporterR", email: "rprt_#{Time.now.to_i}_#{rand(10000)}@test.com",
                             password: "password123", nickname: "rprt#{Time.now.to_i}#{rand(1000)}")
    @target = User.create!(name: "TargetR", email: "tgt_rep_#{Time.now.to_i}_#{rand(10000)}@test.com",
                           password: "password123", nickname: "tgtrep#{Time.now.to_i}#{rand(1000)}")
    @report = Report.create!(reporter: @reporter, reportable: @target, reason: "harassment", details: "심한 욕설")
  end

  # ---- 인가 ----
  test "non-logged-in cannot access reports" do
    get admin_reports_path
    assert_response :redirect
  end

  test "non-admin cannot access reports" do
    sign_in(@user)
    get admin_reports_path
    assert_redirected_to main_path
  end

  test "admin can view reports list" do
    sign_in(@admin)
    get admin_reports_path
    assert_response :success
    assert_match "신고 검토", response.body
    assert_match "심한 욕설", response.body
  end

  # ---- 상태 처리 ----
  test "admin can mark report resolved" do
    sign_in(@admin)
    patch admin_report_path(@report), params: { status: "resolved" }, as: :json
    assert_response :success
    assert @report.reload.resolved?
  end

  test "status change writes an admin audit log" do
    sign_in(@admin)
    assert_difference("AdminAuditLog.count", 1) do
      patch admin_report_path(@report), params: { status: "dismissed" }, as: :json
    end
  end

  test "invalid status is rejected" do
    sign_in(@admin)
    patch admin_report_path(@report), params: { status: "bogus" }, as: :json
    assert_response :unprocessable_entity
    assert @report.reload.pending?
  end

  test "non-admin cannot change report status" do
    sign_in(@user)
    patch admin_report_path(@report), params: { status: "resolved" }, as: :json
    assert_response :forbidden
    assert @report.reload.pending?
  end

  test "open filter shows pending reports" do
    sign_in(@admin)
    get admin_reports_path(status: "open")
    assert_response :success
    assert_match "심한 욕설", response.body
  end

  test "resolved filter hides pending reports" do
    sign_in(@admin)
    get admin_reports_path(status: "resolved")
    assert_response :success
    assert_no_match "심한 욕설", response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
