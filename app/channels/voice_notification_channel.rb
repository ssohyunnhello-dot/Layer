class VoiceNotificationChannel < ApplicationCable::Channel
  def subscribed
    if current_user
      stream_from "voice_notifications_#{current_user.id}"
    else
      reject
    end
  end

  def unsubscribed
    # 연결 해제 시 정리 작업
  end

  # 음성 연결 요청에 응답
  def respond_to_request(data)
    request_id = data["request_id"]
    accepted = data["accepted"]

    voice_request = VoiceCallRequest.find_by(id: request_id)
    return unless voice_request

    if accepted
      voice_request.update(status: "accepted")
      # 요청자에게 수락 알림 전송
      ActionCable.server.broadcast(
        "voice_notifications_#{voice_request.caller_id}",
        {
          type: "request_accepted",
          request_id: request_id,
          callee_name: current_user.name,
          channel_name: voice_request.channel_name
        }
      )
    else
      voice_request.update(status: "rejected")
      # 요청자에게 거절 알림 전송
      ActionCable.server.broadcast(
        "voice_notifications_#{voice_request.caller_id}",
        {
          type: "request_rejected",
          request_id: request_id,
          callee_name: current_user.name
        }
      )
    end
  end
end
