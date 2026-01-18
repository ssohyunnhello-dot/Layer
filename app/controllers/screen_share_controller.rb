class ScreenShareController < ApplicationController
  before_action :require_login

  def index
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def room
    @room_id = params[:room_id]
    @is_sharer = params[:role] == "sharer"
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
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
      "screen-share-notifications-#{viewer.id}",
      "incoming-screen-share",
      {
        type: "incoming_screen_share",
        request_id: share_request.id,
        sharer_id: current_user.id,
        sharer_name: current_user.name,
        sharer_avatar: current_user.avatar_url,
        room_id: room_id,
        expires_at: share_request.expires_at.iso8601
      }
    )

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
        "screen-share-notifications-#{share_request.sharer_id}",
        "screen-share-accepted",
        {
          type: "screen_share_accepted",
          request_id: share_request.id,
          viewer_id: current_user.id,
          viewer_name: current_user.name,
          room_id: share_request.room_id
        }
      )
    else
      share_request.reject!
      # Pusher로 요청자에게 거절 알림
      Pusher.trigger(
        "screen-share-notifications-#{share_request.sharer_id}",
        "screen-share-rejected",
        {
          type: "screen_share_rejected",
          request_id: share_request.id,
          viewer_id: current_user.id,
          viewer_name: current_user.name
        }
      )
    end

    render json: { success: true, status: share_request.status, room_id: share_request.room_id }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # WebRTC 시그널링 (offer/answer/ice-candidate/end)
  def signal
    target_user_id = params[:target_user_id]
    signal_type = params[:signal_type]
    data = params[:data]

    Pusher.trigger(
      "screen-share-notifications-#{target_user_id}",
      "webrtc-screen-#{signal_type}",
      {
        type: "webrtc_screen_#{signal_type}",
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
