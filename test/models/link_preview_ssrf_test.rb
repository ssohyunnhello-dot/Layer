require "test_helper"

# 링크 미리보기 SSRF 방어 — 내부/사설/메타데이터 주소로의 요청을 차단해야 한다.
class LinkPreviewSsrfTest < ActiveSupport::TestCase
  test "blocks loopback host" do
    assert_not LinkPreview.safe_remote_host?("127.0.0.1")
    assert_not LinkPreview.safe_remote_host?("localhost")
  end

  test "blocks private network hosts" do
    assert_not LinkPreview.safe_remote_host?("192.168.1.1")
    assert_not LinkPreview.safe_remote_host?("10.0.0.5")
    assert_not LinkPreview.safe_remote_host?("172.16.0.1")
  end

  test "blocks link-local and cloud metadata address" do
    assert_not LinkPreview.safe_remote_host?("169.254.169.254")
  end

  test "blocks blank host" do
    assert_not LinkPreview.safe_remote_host?(nil)
    assert_not LinkPreview.safe_remote_host?("")
  end

  test "allows a public ip" do
    assert LinkPreview.safe_remote_host?("8.8.8.8")
  end

  test "fetch_for_url returns nil for internal urls without making a request" do
    assert_nil LinkPreview.fetch_for_url("http://127.0.0.1/admin")
    assert_nil LinkPreview.fetch_for_url("http://localhost:3000/secret")
    assert_nil LinkPreview.fetch_for_url("http://169.254.169.254/latest/meta-data/")
    assert_nil LinkPreview.fetch_for_url("http://192.168.0.1/")
  end

  test "fetch_for_url ignores non-http schemes" do
    assert_nil LinkPreview.fetch_for_url("ftp://example.com/file")
    assert_nil LinkPreview.fetch_for_url("file:///etc/passwd")
  end
end
