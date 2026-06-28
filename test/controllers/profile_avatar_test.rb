require "test_helper"

class ProfileAvatarTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(name: "AvatarUser", email: "av_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "avuser#{Time.now.to_i}#{rand(1000)}")
    @created_files = []
  end

  teardown do
    @created_files.each { |p| File.delete(p) if File.exist?(p) }
  end

  test "requires login" do
    post upload_avatar_path, params: { file: fixture_file_upload("avatar.png", "image/png") }
    assert_response :redirect
  end

  test "uploads a valid image and updates avatar" do
    sign_in(@user)
    post upload_avatar_path, params: { file: fixture_file_upload("avatar.png", "image/png") }
    assert_response :success
    json = JSON.parse(response.body)
    assert json["success"]
    assert_match %r{\A/uploads/avatars/[0-9a-f-]+\.png\z}, json["url"]
    @created_files << Rails.root.join("public", json["url"].sub(%r{\A/}, ""))
    assert_equal json["url"], @user.reload.avatar
  end

  test "server generates filename and does not use the original" do
    sign_in(@user)
    post upload_avatar_path, params: { file: fixture_file_upload("avatar.png", "image/png") }
    json = JSON.parse(response.body)
    @created_files << Rails.root.join("public", json["url"].sub(%r{\A/}, ""))
    # 원본 파일명("avatar")이 그대로 노출되지 않아야 함 (경로조작/위조 방지)
    assert_no_match(/avatar\.png\z/, json["url"])
  end

  test "rejects non-image content type" do
    sign_in(@user)
    post upload_avatar_path, params: { file: fixture_file_upload("avatar.png", "text/plain") }
    assert_response :unprocessable_entity
    assert_nil @user.reload.avatar
  end

  test "rejects missing file" do
    sign_in(@user)
    post upload_avatar_path, params: {}
    assert_response :bad_request
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
