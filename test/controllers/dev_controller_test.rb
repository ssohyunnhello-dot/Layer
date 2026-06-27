require "test_helper"
class DevControllerTest < ActionDispatch::IntegrationTest
  def setup
    @user = create_test_user(email: "devc_#{SecureRandom.hex(4)}@x.com", name: "DevTester")
  end

  test "requires login" do
    get "/dev"
    assert_redirected_to login_path
  end

  test "renders page when logged in" do
    sign_in @user
    get "/dev"
    assert_response :success
    assert_match "클립보드", @response.body
  end

  test "uploads a real png and serves shareable url" do
    sign_in @user
    png = ["89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da6360000002000154a24f3d0000000049454e44ae426082"].pack("H*")
    file = Rack::Test::UploadedFile.new(StringIO.new(png), "image/png", original_filename: "shot.png")
    post "/dev/upload", params: { file: file }
    assert_response :success
    body = JSON.parse(@response.body)
    assert body["success"], body.inspect
    assert body["is_image"]
    assert_match %r{\A/uploads/clipboard/clip_}, body["url"]
    path = Rails.root.join("public", body["url"].sub(%r{\A/}, ""))
    assert File.exist?(path)
    File.delete(path)
  end

  test "rejects html disguised as png" do
    sign_in @user
    evil = Rack::Test::UploadedFile.new(StringIO.new("<script>alert(1)</script>"), "image/png", original_filename: "x.png")
    post "/dev/upload", params: { file: evil }
    assert_response :unprocessable_entity
    assert_not JSON.parse(@response.body)["success"]
  end

  test "rejects disallowed extension" do
    sign_in @user
    bad = Rack::Test::UploadedFile.new(StringIO.new("MZ"), "application/octet-stream", original_filename: "virus.exe")
    post "/dev/upload", params: { file: bad }
    assert_response :unprocessable_entity
  end
end
