class NotificationsController < ApplicationController
  before_action :require_login

  def index
    @notifications = current_user.notifications.includes(:actor).recent.limit(50)

    respond_to do |format|
      format.html
      format.json do
        render json: {
          unread: current_user.unread_notification_count,
          notifications: @notifications.map { |n| notification_json(n) }
        }
      end
    end
  end

  def mark_read
    notification = current_user.notifications.find(params[:id])
    notification.mark_read!
    render json: { success: true, unread: current_user.unread_notification_count }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "알림을 찾을 수 없습니다" }, status: :not_found
  end

  def mark_all_read
    current_user.notifications.unread.update_all(read_at: Time.current)
    render json: { success: true, unread: 0 }
  end

  private

  def notification_json(n)
    {
      id: n.id,
      type: n.notification_type,
      message: n.message,
      actor_id: n.actor_id,
      read: n.read?,
      created_at: n.created_at.iso8601
    }
  end

  def require_login
    unless logged_in?
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
