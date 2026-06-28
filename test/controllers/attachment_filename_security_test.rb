require "test_helper"

# 첨부 업로드 시 사용자 원본 파일명이 디스크 경로에 쓰이지 않아야 한다 (경로조작 차단).
class AttachmentFilenameSecurityTest < ActionDispatch::IntegrationTest
  setup do
    @owner = User.create!(name: "AttOwner", email: "att_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "attowner#{Time.now.to_i}#{rand(1000)}")
    @server = Server.create!(name: "Att Server", owner: @owner)
    @channel = @server.server_channels.find_by(channel_type: :text)
    @created = []
  end

  teardown do
    @created.each { |p| File.delete(p) if File.exist?(p) }
  end

  test "malicious original filename does not escape the upload directory" do
    sign_in(@owner)
    malicious = Rack::Test::UploadedFile.new(
      Rails.root.join("test/fixtures/files/avatar.png"),
      "image/png",
      original_filename: "../../../../etc/passwd.png"
    )

    post upload_attachment_server_channel_messages_path(@server, @channel), params: { file: malicious }
    assert_response :success
    json = JSON.parse(response.body)
    url = json["attachment"]["url"]

    # 서버가 생성한 안전한 파일명만 경로에 사용
    assert_match %r{\A/uploads/attachments/[0-9a-f-]+\.png\z}, url
    assert_not_includes url, ".."
    assert_not_includes url, "etc/passwd"

    # 실제 저장 위치가 attachments 디렉토리 안인지 확인
    saved = Rails.root.join("public", url.sub(%r{\A/}, ""))
    @created << saved
    assert saved.to_s.start_with?(Rails.root.join("public", "uploads", "attachments").to_s)
    assert File.exist?(saved)

    # 표시용 파일명에도 경로 구분자가 없어야 함 (Rack 기본 정화 + 우리 방어 심화)
    display = json["attachment"]["filename"]
    assert_not_includes display, "/"
    assert_not_includes display, ".."
  end

  test "filename without extension still gets a safe server name" do
    sign_in(@owner)
    f = Rack::Test::UploadedFile.new(
      Rails.root.join("test/fixtures/files/avatar.png"),
      "application/octet-stream",
      original_filename: "noext"
    )
    post upload_attachment_server_channel_messages_path(@server, @channel), params: { file: f }
    assert_response :success
    url = JSON.parse(response.body)["attachment"]["url"]
    assert_match %r{\A/uploads/attachments/[0-9a-f-]+\z}, url
    @created << Rails.root.join("public", url.sub(%r{\A/}, ""))
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
