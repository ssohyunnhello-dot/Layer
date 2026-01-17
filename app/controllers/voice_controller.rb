class VoiceController < ApplicationController
  before_action :require_login

  def index
    @users = User.where.not(id: current_user.id)
  end

  # 음성 연결 요청 전송
  def request_call
    callee = User.find(params[:callee_id])
    channel_name = params[:channel_name]

    # 기존 pending 요청이 있으면 만료 처리
    VoiceCallRequest.where(caller: current_user, callee: callee, status: "pending").update_all(status: "expired")

    # 새 요청 생성
    voice_request = VoiceCallRequest.create!(
      caller: current_user,
      callee: callee,
      channel_name: channel_name
    )

    # 상대방에게 실시간 알림 전송
    ActionCable.server.broadcast(
      "voice_notifications_#{callee.id}",
      {
        type: "incoming_call",
        request_id: voice_request.id,
        caller_id: current_user.id,
        caller_name: current_user.name,
        channel_name: channel_name,
        expires_at: voice_request.expires_at.iso8601
      }
    )

    render json: { success: true, request_id: voice_request.id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  # 연결 요청 응답 (수락/거절)
  def respond_call
    voice_request = VoiceCallRequest.find(params[:request_id])

    unless voice_request.callee == current_user
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    if voice_request.expired?
      return render json: { success: false, error: "요청이 만료되었습니다" }, status: :gone
    end

    accepted = params[:accepted] == true || params[:accepted] == "true"

    if accepted
      voice_request.accept!
      # 요청자에게 수락 알림
      ActionCable.server.broadcast(
        "voice_notifications_#{voice_request.caller_id}",
        {
          type: "request_accepted",
          request_id: voice_request.id,
          callee_id: current_user.id,
          callee_name: current_user.name,
          channel_name: voice_request.channel_name
        }
      )
    else
      voice_request.reject!
      # 요청자에게 거절 알림
      ActionCable.server.broadcast(
        "voice_notifications_#{voice_request.caller_id}",
        {
          type: "request_rejected",
          request_id: voice_request.id,
          callee_id: current_user.id,
          callee_name: current_user.name
        }
      )
    end

    render json: { success: true, status: voice_request.status }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # 온라인 사용자 목록
  def online_users
    users = User.where.not(id: current_user.id).select(:id, :name, :email)
    render json: { users: users }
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
