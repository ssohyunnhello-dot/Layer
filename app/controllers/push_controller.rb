class PushController < ApplicationController
  before_action :require_login, except: [:vapid_public_key]

  # VAPID 공개 키 반환
  def vapid_public_key
    public_key = ENV.fetch("VAPID_PUBLIC_KEY", "")

    if public_key.blank?
      # VAPID 키가 설정되지 않은 경우 임시 메시지 반환
      render json: { public_key: nil, message: "VAPID key not configured" }
    else
      render json: { public_key: public_key }
    end
  end

  # 푸시 구독 저장
  def subscribe
    subscription_data = params[:subscription]

    return render json: { success: false, error: "구독 데이터가 없습니다" }, status: :bad_request unless subscription_data

    push_subscription = current_user.push_subscriptions.find_or_initialize_by(
      endpoint: subscription_data[:endpoint]
    )

    push_subscription.p256dh = subscription_data.dig(:keys, :p256dh)
    push_subscription.auth = subscription_data.dig(:keys, :auth)
    push_subscription.user_agent = request.user_agent

    if push_subscription.save
      render json: { success: true, message: "푸시 알림이 등록되었습니다" }
    else
      render json: { success: false, error: push_subscription.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  # 푸시 구독 해제
  def unsubscribe
    endpoint = params[:endpoint]

    return render json: { success: false, error: "엔드포인트가 없습니다" }, status: :bad_request unless endpoint

    push_subscription = current_user.push_subscriptions.find_by(endpoint: endpoint)

    if push_subscription&.destroy
      render json: { success: true, message: "푸시 알림이 해제되었습니다" }
    else
      render json: { success: false, error: "구독을 찾을 수 없습니다" }, status: :not_found
    end
  end

  # 푸시 알림 전송 (내부 사용 또는 테스트용)
  def send_notification
    return render json: { success: false, error: "관리자 권한이 필요합니다" }, status: :forbidden unless current_user.admin?

    user_id = params[:user_id]
    title = params[:title] || "알림"
    body = params[:body] || ""
    data = params[:data] || {}

    user = User.find_by(id: user_id)
    return render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found unless user

    sent_count = PushNotificationService.send_to_user(user, title, body, data)

    render json: { success: true, sent_count: sent_count }
  rescue => e
    render json: { success: false, error: e.message }, status: :internal_server_error
  end

  private

  def require_login
    unless current_user
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
