class ScreenShareController < ApplicationController
  before_action :require_login
  before_action :authorize_signal_peer, only: [:signal]

  # WebRTC 시그널링으로 중계 가능한 타입 화이트리스트
  ALLOWED_SIGNAL_TYPES = %w[offer answer ice-candidate end].freeze

  def index
    @rooms = ScreenShareRoom.public_rooms.recent.limit(20)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def room
    @room = ScreenShareRoom.find_by(id: params[:room_id])
    if @room
      @room_id = @room.id.to_s
      @room_name = @room.name
    else
      @room_id = params[:room_id]
      @room_name = params[:room_id].titleize
    end
    @is_sharer = params[:role] == "sharer"
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 방 생성
  def create_room
    room = ScreenShareRoom.new(
      name: params[:name],
      description: params[:description],
      icon: params[:icon] || 'screen',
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
    room = ScreenShareRoom.find(params[:id])
    if room.host_id == current_user.id
      room.destroy
      render json: { success: true }
    else
      render json: { success: false, error: "방 소유자만 삭제할 수 있습니다" }, status: :forbidden
    end
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
  end

  # 화면 공유 요청 전송
  def request_share
    viewer = User.find(params[:viewer_id])

    # 친구 여부 확인
    unless current_user.friend_with?(viewer)
      return render json: { success: false, error: "친구에게만 화면 공유를 요청할 수 있습니다" }, status: :forbidden
    end

    # 고유 room_id 생성
    room_id = SecureRandom.hex(8)

    # 기존 pending 요청이 있으면 만료 처리
    ScreenShareRequest.where(sharer: current_user, viewer: viewer, status: "pending").update_all(status: "expired")

    # 새 요청 생성
    share_request = ScreenShareRequest.create!(
      sharer: current_user,
      viewer: viewer,
      room_id: room_id
    )

    # Pusher로 상대방에게 실시간 알림 전송
    Pusher.trigger(
      "private-screen-share-notifications-#{viewer.id}",
      "incoming-screen-share",
      {
        type: "incoming_screen_share",
        request_id: share_request.id,
        sharer_id: current_user.id,
        sharer_name: current_user.display_name(viewer),
        sharer_avatar: current_user.avatar_url,
        room_id: room_id,
        expires_at: share_request.expires_at.iso8601
      }
    )

    # 백그라운드 푸시 알림 전송 (비동기)
    begin
      PushNotificationService.send_screen_share_notification(viewer, current_user, share_request.id, room_id)
    rescue => e
      Rails.logger.error "[ScreenShare] Push notification failed: #{e.message}"
    end

    render json: { success: true, request_id: share_request.id, room_id: room_id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  # 연결 요청 응답 (수락/거절)
  def respond_share
    share_request = ScreenShareRequest.find(params[:request_id])

    unless share_request.viewer == current_user
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    if share_request.expired?
      return render json: { success: false, error: "요청이 만료되었습니다" }, status: :gone
    end

    accepted = params[:accepted] == true || params[:accepted] == "true"

    if accepted
      share_request.accept!
      # Pusher로 요청자에게 수락 알림
      Pusher.trigger(
        "private-screen-share-notifications-#{share_request.sharer_id}",
        "screen-share-accepted",
        {
          type: "screen_share_accepted",
          request_id: share_request.id,
          viewer_id: current_user.id,
          viewer_name: current_user.display_name(share_request.sharer),
          room_id: share_request.room_id
        }
      )
    else
      share_request.reject!
      # Pusher로 요청자에게 거절 알림
      Pusher.trigger(
        "private-screen-share-notifications-#{share_request.sharer_id}",
        "screen-share-rejected",
        {
          type: "screen_share_rejected",
          request_id: share_request.id,
          viewer_id: current_user.id,
          viewer_name: current_user.display_name(share_request.sharer)
        }
      )
    end

    render json: { success: true, status: share_request.status, room_id: share_request.room_id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # WebRTC 시그널링 (offer/answer/ice-candidate/end)
  def signal
    Pusher.trigger(
      "private-screen-share-notifications-#{@signal_target.id}",
      "webrtc-screen-#{@signal_type}",
      {
        type: "webrtc_screen_#{@signal_type}",
        sender_id: current_user.id,
        sender_name: current_user.name,
        data: params[:data]
      }
    )

    render json: { success: true }
  rescue => e
    Rails.logger.error "[ScreenShare] Signal relay failed: #{e.message}"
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
      return render json: { success: false, error: "화면 공유 권한이 없습니다" }, status: :forbidden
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
