require "test_helper"

class Admin::UploadsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.find_or_create_by!(email: "upload_test@test.com") do |u|
      u.name = "UploadTest"
      u.password = "password123"
      u.nickname = "uploadtest"
    end
    @user.update!(admin: false)

    @admin = User.find_or_create_by!(email: "admin_upload@test.com") do |u|
      u.name = "AdminUpload"
      u.password = "password123"
      u.nickname = "adminupload"
    end
    @admin.update!(admin: true)
  end

  # 인증 테스트
  test "should reject clipboard upload when not logged in" do
    post admin_upload_clipboard_path, params: { image_data: "data:image/png;base64,iVBORw0KGgo=" }, as: :json
    # JSON 요청은 403 반환
    assert_response :forbidden
  end

  test "should reject clipboard upload for non-admin user" do
    post login_path, params: { email: @user.email, password: "password123" }

    post admin_upload_clipboard_path, params: { image_data: "data:image/png;base64,iVBORw0KGgo=" }, as: :json
    assert_response :forbidden
  end

  test "should reject file upload when not logged in" do
    post admin_upload_file_path, params: { file: nil }, as: :json
    # JSON 요청은 403 반환
    assert_response :forbidden
  end

  test "should reject file upload for non-admin user" do
    post login_path, params: { email: @user.email, password: "password123" }

    post admin_upload_file_path, params: { file: nil }, as: :json
    assert_response :forbidden
  end

  # 유효성 검사 테스트
  test "should reject empty image data" do
    post login_path, params: { email: @admin.email, password: "password123" }

    post admin_upload_clipboard_path, params: { image_data: "" }, as: :json
    assert_response :bad_request

    json = JSON.parse(response.body)
    assert_not json["success"]
  end

  test "should reject invalid image format" do
    post login_path, params: { email: @admin.email, password: "password123" }

    # exe 확장자는 허용되지 않음
    post admin_upload_clipboard_path, params: { image_data: "data:image/exe;base64,iVBORw0KGgo=" }, as: :json
    assert_response :bad_request

    json = JSON.parse(response.body)
    assert_includes json["error"], "허용되지 않는 이미지 형식"
  end

  test "should reject empty file" do
    post login_path, params: { email: @admin.email, password: "password123" }

    post admin_upload_file_path, params: { file: "" }, as: :json
    assert_response :bad_request
  end

  # Path Traversal 방지 테스트
  test "should sanitize malicious filename" do
    post login_path, params: { email: @admin.email, password: "password123" }

    # 실제 임시 파일 생성
    temp_file = Tempfile.new(["test", ".txt"])
    temp_file.write("test content")
    temp_file.rewind

    file = Rack::Test::UploadedFile.new(temp_file.path, "text/plain", original_filename: "../../../etc/passwd.txt")

    post admin_upload_file_path, params: { file: file }

    # 성공하더라도 파일명이 sanitize되어야 함
    if response.successful?
      json = JSON.parse(response.body)
      assert_not_includes json["filename"], ".."
      assert_not_includes json["filename"], "/"
      assert_not_includes json["filename"], "passwd"
    end

    temp_file.close
    temp_file.unlink
  end

  # 허용된 확장자 테스트
  test "should reject disallowed file extension" do
    post login_path, params: { email: @admin.email, password: "password123" }

    # 실제 임시 파일 생성
    temp_file = Tempfile.new(["test", ".exe"])
    temp_file.write("test content")
    temp_file.rewind

    file = Rack::Test::UploadedFile.new(temp_file.path, "application/octet-stream", original_filename: "malware.exe")

    post admin_upload_file_path, params: { file: file }
    assert_response :bad_request

    json = JSON.parse(response.body)
    assert_includes json["error"], "허용되지 않는 파일 형식"

    temp_file.close
    temp_file.unlink
  end
end
