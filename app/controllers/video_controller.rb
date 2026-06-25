class VideoController < ApplicationController
  before_action :require_login
  before_action :authorize_signal_peer, only: [:signal]

  # WebRTC 시그널링으로 중계 가능한 타입 화이트리스트
  ALLOWED_SIGNAL_TYPES = %w[offer answer ice-candidate hangup].freeze

  def index
    @rooms = VideoRoom.public_rooms.recent.limit(20)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def room
    @room = VideoRoom.find_by(id: params[:room_id])
    if @room
      @room_id = @room.id.to_s
      @room_name = @room.name
    else
      @room_id = params[:room_id]
      @room_name = nil
    end
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 방 생성
  def create_room
    room = VideoRoom.new(
      name: params[:name],
      description: params[:description],
      icon: params[:icon] || 'video',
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

  # 방 삭제
  def destroy_room
    room = VideoRoom.find(params[:id])
    if room.host_id == current_user.id
      room.destroy
      render json: { success: true }
    else
      render json: { success: false, error: "방 소유자만 삭제할 수 있습니다" }, status: :forbidden
    end
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
  end

  # 화상 연결 요청 전송
  def request_call
    callee = User.find(params[:callee_id])

    # 친구 여부 확인
    unless current_user.friend_with?(callee)
      return render json: { success: false, error: "친구만 화상 통화를 요청할 수 있습니다" }, status: :forbidden
    end

    # 고유 room_id 생성
    room_id = SecureRandom.hex(8)

    # 기존 pending 요청이 있으면 만료 처리
    VideoCallRequest.where(caller: current_user, callee: callee, status: "pending").update_all(status: "expired")

    # 새 요청 생성
    video_request = VideoCallRequest.create!(
      caller: current_user,
      callee: callee,
      room_id: room_id
    )

    # Pusher로 상대방에게 실시간 알림 전송
    Pusher.trigger(
      "private-video-notifications-#{callee.id}",
      "incoming-video-call",
      {
        type: "incoming_video_call",
        request_id: video_request.id,
        caller_id: current_user.id,
        caller_name: current_user.display_name(callee),
        caller_avatar: current_user.avatar_url,
        room_id: room_id,
        expires_at: video_request.expires_at.iso8601
      }
    )

    # 백그라운드 푸시 알림 전송 (비동기)
    begin
      PushNotificationService.send_video_call_notification(callee, current_user, video_request.id, room_id)
    rescue => e
      Rails.logger.error "[Video] Push notification failed: #{e.message}"
    end

    render json: { success: true, request_id: video_request.id, room_id: room_id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  # 연결 요청 응답 (수락/거절)
  def respond_call
    video_request = VideoCallRequest.find(params[:request_id])

    unless video_request.callee == current_user
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    if video_request.expired?
      return render json: { success: false, error: "요청이 만료되었습니다" }, status: :gone
    end

    accepted = params[:accepted] == true || params[:accepted] == "true"

    if accepted
      video_request.accept!
      # Pusher로 요청자에게 수락 알림
      Pusher.trigger(
        "private-video-notifications-#{video_request.caller_id}",
        "video-request-accepted",
        {
          type: "video_request_accepted",
          request_id: video_request.id,
          callee_id: current_user.id,
          callee_name: current_user.display_name(video_request.caller),
          room_id: video_request.room_id
        }
      )
    else
      video_request.reject!
      # Pusher로 요청자에게 거절 알림
      Pusher.trigger(
        "private-video-notifications-#{video_request.caller_id}",
        "video-request-rejected",
        {
          type: "video_request_rejected",
          request_id: video_request.id,
          callee_id: current_user.id,
          callee_name: current_user.display_name(video_request.caller)
        }
      )
    end

    render json: { success: true, status: video_request.status, room_id: video_request.room_id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # WebRTC 시그널링 (offer/answer/ice-candidate/hangup)
  def signal
    Pusher.trigger(
      "private-video-notifications-#{@signal_target.id}",
      "webrtc-video-#{@signal_type}",
      {
        type: "webrtc_video_#{@signal_type}",
        sender_id: current_user.id,
        sender_name: current_user.name,
        data: params[:data]
      }
    )

    render json: { success: true }
  rescue => e
    Rails.logger.error "[Video] Signal relay failed: #{e.message}"
    render json: { success: false, error: "시그널 전송에 실패했습니다" }, status: :unprocessable_entity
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

  private

  # 시그널링 송신측 인가: 친구 관계인 상대에게만, 허용된 타입만 중계
  def authorize_signal_peer
    @signal_type = params[:signal_type].to_s
    unless ALLOWED_SIGNAL_TYPES.include?(@signal_type)
      return render json: { success: false, error: "허용되지 않은 시그널 타입입니다" }, status: :bad_request
    end

    @signal_target = User.find_by(id: params[:target_user_id])
    unless @signal_target && current_user.friend_with?(@signal_target)
      return render json: { success: false, error: "화상 통화 권한이 없습니다" }, status: :forbidden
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
