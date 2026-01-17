class VoiceController < ApplicationController
  before_action :require_login

  CHANNELS = {
    "general" => "일반 대화방",
    "gaming" => "게임 채널",
    "music" => "음악 채널",
    "study" => "스터디룸"
  }.freeze

  def index
    @channels = CHANNELS
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def show
    @channel_id = params[:channel_id]
    @channel_name = CHANNELS[@channel_id] || @channel_id.titleize
    @users = User.where.not(id: current_user.id)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 음성 연결 요청 전송
  def request_call
    callee = User.find(params[:callee_id])
    channel_name = params[:channel_name]

    # 친구 여부 확인
    unless current_user.friend_with?(callee)
      return render json: { success: false, error: "친구만 음성 통화를 요청할 수 있습니다" }, status: :forbidden
    end

    # 기존 pending 요청이 있으면 만료 처리
    VoiceCallRequest.where(caller: current_user, callee: callee, status: "pending").update_all(status: "expired")

    # 새 요청 생성
    voice_request = VoiceCallRequest.create!(
      caller: current_user,
      callee: callee,
      channel_name: channel_name
    )

    # Pusher로 상대방에게 실시간 알림 전송
    Pusher.trigger(
      "voice-notifications-#{callee.id}",
      "incoming-call",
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
      # Pusher로 요청자에게 수락 알림
      Pusher.trigger(
        "voice-notifications-#{voice_request.caller_id}",
        "request-accepted",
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
      # Pusher로 요청자에게 거절 알림
      Pusher.trigger(
        "voice-notifications-#{voice_request.caller_id}",
        "request-rejected",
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

  # WebRTC 시그널링 (offer/answer/ice-candidate/hangup)
  def signal
    target_user_id = params[:target_user_id]
    signal_type = params[:signal_type]
    data = params[:data]

    Pusher.trigger(
      "voice-notifications-#{target_user_id}",
      "webrtc-#{signal_type}",
      {
        type: "webrtc_#{signal_type}",
        sender_id: current_user.id,
        sender_name: current_user.name,
        data: data
      }
    )

    render json: { success: true }
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  # 온라인 친구 목록
  def online_users
    friends = current_user.friends
    users = friends.map do |friend|
      {
        id: friend.id,
        name: friend.name,
        email: friend.email,
        online: friend.currently_online?,
        avatar_url: friend.avatar_url
      }
    end
    render json: { users: users }
  end

  # 채팅 메시지 전송
  def send_message
    channel_id = params[:channel_id].to_s.gsub(/[^a-z0-9-]/i, '')
    channel_id = 'general' if channel_id.blank?
    message = params[:message]

    if message.blank?
      return render json: { success: false, error: "메시지를 입력하세요" }, status: :unprocessable_entity
    end

    pusher_channel = "voice-channel-#{channel_id}"
    Rails.logger.info "[Chat] Broadcasting to channel: #{pusher_channel}"

    # 채널의 모든 사용자에게 메시지 브로드캐스트
    Pusher.trigger(
      pusher_channel,
      "chat-message",
      {
        type: "chat_message",
        sender_id: current_user.id,
        sender_name: current_user.name,
        message: message,
        sent_at: Time.current.iso8601
      }
    )

    render json: { success: true, channel: pusher_channel }
  rescue => e
    Rails.logger.error "[Chat] Error: #{e.message}"
    render json: { success: false, error: e.message }, status: :unprocessable_entity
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
