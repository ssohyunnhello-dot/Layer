require "test_helper"
require "minitest/mock"

class LinkPreviewJobTest < ActiveJob::TestCase
  setup do
    @owner = User.create!(name: "LPOwner", email: "lp_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "lpowner#{Time.now.to_i}#{rand(1000)}")
    @server = Server.create!(name: "LP Server", owner: @owner)
    @channel = @server.server_channels.find_by(channel_type: :text)
  end

  test "message with url enqueues a link preview job" do
    assert_enqueued_with(job: LinkPreviewJob) do
      ServerMessage.create!(server_channel: @channel, author: @owner, content: "보세요 http://example.com 좋아요")
    end
  end

  test "message without url does not enqueue a job" do
    assert_no_enqueued_jobs only: LinkPreviewJob do
      ServerMessage.create!(server_channel: @channel, author: @owner, content: "그냥 텍스트입니다")
    end
  end

  test "job links fetched preview to the message" do
    message = ServerMessage.create!(server_channel: @channel, author: @owner, content: "http://example.com 확인")
    preview = LinkPreview.create!(url: "http://example.com", title: "Example", fetched_at: Time.current)

    # 외부 네트워크 호출을 스텁하고 잡을 실제 수행
    LinkPreview.stub(:fetch_for_url, preview) do
      LinkPreviewJob.perform_now(message.id)
    end

    assert_includes message.reload.link_previews.map(&:id), preview.id
  end

  test "job is a no-op for a missing message" do
    assert_nothing_raised { LinkPreviewJob.perform_now(999999) }
  end
end
