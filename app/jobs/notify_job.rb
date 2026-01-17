class NotifyJob < ApplicationJob
  queue_as :default

  def perform(post)
    Rails.logger.info "Send notification for post #{post.id} with title #{post.title}"
  end
end
