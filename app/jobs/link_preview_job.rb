class LinkPreviewJob < ApplicationJob
  queue_as :default

  # 메시지 내 URL(최대 3개)의 링크 미리보기를 가져와 연결하고 실시간 브로드캐스트한다.
  def perform(server_message_id)
    message = ServerMessage.find_by(id: server_message_id)
    return unless message

    message.extract_urls.first(3).each do |url|
      preview = LinkPreview.fetch_for_url(url)
      next unless preview

      message.message_link_previews.find_or_create_by(link_preview: preview)
      broadcast_preview(message, preview)
    end
  end

  private

  def broadcast_preview(message, preview)
    Pusher.trigger(
      "server-channel-#{message.channel_id}",
      "link-preview-added",
      { message_id: message.id, preview: message.preview_json(preview) }
    )
  rescue => e
    Rails.logger.error "[LinkPreviewJob] Pusher error: #{e.message}"
  end
end
