class VoiceController < ApplicationController
  before_action :require_login
  before_action :authorize_signal_peer, only: [:signal]

  # WebRTC 시그널링으로 중계 가능한 타입 화이트리스트
  ALLOWED_SIGNAL_TYPES = %w[offer answer ice-candidate hangup].freeze

  # 음성 채널 채팅 메시지 최대 길이 (과대 TTS/채팅 페이로드 브로드캐스트 방지)
  MAX_MESSAGE_LENGTH = 1000

  def index
    @rooms = VoiceRoom.public_rooms.recent.limit(20)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def show
    @room = VoiceRoom.find_by(id: params[:channel_id])
    if @room
      @channel_id = @room.id.to_s
      @channel_name = @room.name
    else
      @channel_id = params[:channel_id]
      @channel_name = params[:channel_id].titleize
    end
    @users = User.where.not(id: current_user.id)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 대화방 생성
  def create_room
    room = VoiceRoom.new(
      name: params[:name],
      description: params[:description],
      icon: params[:icon] || 'chat',
      host: current_user,
      max_participants: params[:max_participants] || 10,
      is_private: params[:is_private] || false
    )

    if room.save
      render json: { success: true, room: { id: room.id, name: room.name } }
    else
      render json: { success: false, errors: room.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # 대화방 삭제
  def destroy_room
    room = VoiceRoom.find(params[:id])
    if room.host_id == current_user.id
      room.destroy
      render json: { success: true }
    else
      render json: { success: false, error: "대화방 소유자만 삭제할 수 있습니다" }, status: :forbidden
    end
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "대화방을 찾을 수 없습니다" }, status: :not_found
  end

  # 음성 연결 요청 전송
  def request_call
    callee = User.find(params[:callee_id])
    channel_name = params[:channel_name]

    unless current_user.friend_with?(callee)
      return render json: { success: false, error: "친구만 음성 통화를 요청할 수 있습니다" }, status: :forbidden
    end

    VoiceCallRequest.where(caller: current_user, callee: callee, status: "pending").update_all(status: "expired")

    voice_request = VoiceCallRequest.create!(
      caller: current_user,
      callee: callee,
      channel_name: channel_name
    )

    Pusher.trigger(
      "private-voice-notifications-#{callee.id}",
      "incoming-call",
      {
        type: "incoming_call",
        request_id: voice_request.id,
        caller_id: current_user.id,
        caller_name: current_user.display_name(callee),
        caller_avatar: current_user.avatar_url,
        channel_name: channel_name,
        expires_at: voice_request.expires_at.iso8601
      }
    )

    # 백그라운드 푸시 알림 전송 (비동기)
    begin
      PushNotificationService.send_incoming_call_notification(callee, current_user, channel_name, voice_request.id)
    rescue => e
      Rails.logger.error "[Voice] Push notification failed: #{e.message}"
    end

    render json: { success: true, request_id: voice_request.id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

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
      Pusher.trigger(
        "private-voice-notifications-#{voice_request.caller_id}",
        "request-accepted",
        {
          type: "request_accepted",
          request_id: voice_request.id,
          callee_id: current_user.id,
          callee_name: current_user.display_name(voice_request.caller),
          channel_name: voice_request.channel_name
        }
      )
    else
      voice_request.reject!
      Pusher.trigger(
        "private-voice-notifications-#{voice_request.caller_id}",
        "request-rejected",
        {
          type: "request_rejected",
          request_id: voice_request.id,
          callee_id: current_user.id,
          callee_name: current_user.display_name(voice_request.caller)
        }
      )
    end

    render json: { success: true, status: voice_request.status }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  def signal
    Pusher.trigger(
      "private-voice-notifications-#{@signal_target.id}",
      "webrtc-#{@signal_type}",
      {
        type: "webrtc_#{@signal_type}",
        sender_id: current_user.id,
        sender_name: current_user.name,
        data: params[:data]
      }
    )

    render json: { success: true }
  rescue => e
    Rails.logger.error "[Voice] Signal relay failed: #{e.message}"
    render json: { success: false, error: "시그널 전송에 실패했습니다" }, status: :unprocessable_entity
  end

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

  def send_message
    channel_id = params[:channel_id].to_s.gsub(/[^a-z0-9-]/i, '')
    channel_id = 'general' if channel_id.blank?
    message = params[:message]
    use_tts = params[:use_tts] == true || params[:use_tts] == "true"
    is_reaction = params[:is_reaction] == true || params[:is_reaction] == "true"

    if message.blank?
      return render json: { success: false, error: "메시지를 입력하세요" }, status: :unprocessable_entity
    end

    if message.to_s.length > MAX_MESSAGE_LENGTH
      return render json: { success: false, error: "메시지가 너무 깁니다" }, status: :unprocessable_entity
    end

    # 비공개 방에는 호스트만 메시지를 전송할 수 있음
    if channel_id.match?(/\A\d+\z/)
      room = VoiceRoom.find_by(id: channel_id)
      if room&.is_private? && room.host_id != current_user.id
        return render json: { success: false, error: "비공개 방 접근 권한이 없습니다" }, status: :forbidden
      end
    end

    pusher_channel = "private-voice-channel-#{channel_id}"

    Pusher.trigger(
      pusher_channel,
      "chat-message",
      {
        type: "chat_message",
        sender_id: current_user.id,
        sender_name: current_user.name,
        message: message,
        sent_at: Time.current.iso8601,
        use_tts: use_tts,
        is_reaction: is_reaction
      }
    )

    render json: { success: true, channel: pusher_channel }
  rescue => e
    Rails.logger.error "[Voice] send_message failed: #{e.message}"
    render json: { success: false, error: "메시지 전송에 실패했습니다" }, status: :unprocessable_entity
  end

  private

  # 시그널링 송신측 인가: 친구 관계인 상대에게만, 허용된 타입만 중계
  def authorize_signal_peer
    @signal_type = params[:signal_type].to_s
    unless ALLOWED_SIGNAL_TYPES.include?(@signal_type)
      return render json: { success: false, error: "허용되지 않은 시그널 타입입니다" }, status: :bad_request
    end

    @signal_target = User.find_by(id: params[:target_user_id])
    unless @signal_target && current_user.friend_with?(@signal_target)
      return render json: { success: false, error: "통화 권한이 없습니다" }, status: :forbidden
    end
  end

  def require_login
    unless current_user
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
