class FriendshipsController < ApplicationController
  before_action :require_login

  # 친구 목록 페이지
  def index
    @friends = current_user.friends.order(:name)
    @pending_requests = current_user.pending_friend_requests.includes(:requester)
    @sent_requests = current_user.sent_friend_requests.pending.includes(:receiver)
    @blocked_users = current_user.blocked_users
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 친구 요청 보내기
  def create
    receiver = User.find(params[:receiver_id])

    if current_user.blocked?(receiver)
      return render json: { success: false, error: "차단된 사용자에게는 친구 요청을 보낼 수 없습니다" }, status: :forbidden
    end

    friendship = Friendship.new(requester: current_user, receiver: receiver)

    if friendship.save
      # Pusher로 상대방에게 실시간 알림 전송
      Pusher.trigger(
        "private-friend-notifications-#{receiver.id}",
        "friend-request",
        {
          type: "friend_request",
          requester_id: current_user.id,
          requester_name: current_user.display_name(receiver),
          friendship_id: friendship.id
        }
      )

      # 영구 인앱 알림 (놓친 알림 보존)
      Notification.notify(user: receiver, actor: current_user, type: "friend_request", notifiable: friendship)

      render json: { success: true, message: "친구 요청을 보냈습니다" }
    else
      render json: { success: false, error: friendship.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  end

  # 친구 요청 수락
  def accept
    friendship = Friendship.find(params[:id])

    unless friendship.receiver == current_user
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    unless friendship.pending?
      return render json: { success: false, error: "이미 처리된 요청입니다" }, status: :unprocessable_entity
    end

    friendship.accept!

    # Pusher로 요청자에게 수락 알림
    Pusher.trigger(
      "private-friend-notifications-#{friendship.requester_id}",
      "friend-accepted",
      {
        type: "friend_accepted",
        receiver_id: current_user.id,
        receiver_name: current_user.display_name(friendship.requester),
        friendship_id: friendship.id
      }
    )

    # 영구 인앱 알림 — 요청자에게 수락 알림
    Notification.notify(user: friendship.requester, actor: current_user, type: "friend_accepted", notifiable: friendship)

    render json: { success: true, message: "친구 요청을 수락했습니다" }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # 친구 요청 거절
  def reject
    friendship = Friendship.find(params[:id])

    unless friendship.receiver == current_user
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    unless friendship.pending?
      return render json: { success: false, error: "이미 처리된 요청입니다" }, status: :unprocessable_entity
    end

    friendship.reject!

    render json: { success: true, message: "친구 요청을 거절했습니다" }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "요청을 찾을 수 없습니다" }, status: :not_found
  end

  # 친구 삭제 (friend_id로 친구 관계 삭제)
  def destroy
    friend_id = params[:id]

    # 양방향으로 친구 관계 찾기
    friendship = Friendship.accepted
                           .where("(requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)",
                                  current_user.id, friend_id, friend_id, current_user.id)
                           .first

    unless friendship
      return render json: { success: false, error: "친구 관계를 찾을 수 없습니다" }, status: :not_found
    end

    friendship.destroy

    render json: { success: true, message: "친구를 삭제했습니다" }
  end

  # 사용자 차단
  def block
    user = User.find(params[:id])
    current_user.block!(user)
    Rails.cache.delete("user_#{current_user.id}_friends")
    render json: { success: true, message: "사용자를 차단했습니다" }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  end

  # 차단 해제
  def unblock
    user = User.find(params[:id])
    current_user.unblock!(user)
    render json: { success: true, message: "차단을 해제했습니다" }
  rescue ActiveRecord::RecordNotFound
    render json: { success: false, error: "사용자를 찾을 수 없습니다" }, status: :not_found
  end

  # 사용자 검색
  def search
    query = params[:q].to_s.strip
    if query.length < 2
      return render json: { users: [] }
    end

    users = User.where.not(id: current_user.id)
                .where("name LIKE ? OR nickname LIKE ? OR email LIKE ?", "%#{query}%", "%#{query}%", "%#{query}%")
                .limit(10)
                .map do |user|
      {
        id: user.id,
        name: user.display_name(current_user),
        nickname: user.nickname,
        email: user.email,
        avatar_url: user.avatar_url,
        friendship_status: current_user.friendship_status_with(user)
      }
    end

    render json: { users: users }
  end
end
