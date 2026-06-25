class WatchTogetherController < ApplicationController
  before_action :require_login
  before_action :set_room_for_actions, only: [:chat, :reaction, :sync, :update_video]
  before_action :verify_participant, only: [:chat, :reaction, :sync, :update_video]

  def index
    @rooms = WatchTogetherRoom.active.includes(:host).order(created_at: :desc)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def create
    room = WatchTogetherRoom.new(
      host: current_user,
      video_url: params[:video_url],
      video_title: params[:video_title] || "함께 보기"
    )

    if room.save
      room.participants.create!(user: current_user, joined_at: Time.current)
      render json: { success: true, room_code: room.room_code }
    else
      render json: { success: false, errors: room.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def join
    room = WatchTogetherRoom.find_by(room_code: params[:room_code]&.upcase)

    unless room&.active?
      return render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end

    existing = room.participants.find_by(user: current_user, left_at: nil)
    unless existing
      participant = room.participants.find_or_initialize_by(user: current_user)
      participant.assign_attributes(joined_at: Time.current, left_at: nil)
      participant.save!

      Pusher.trigger(
        "private-watch-together-#{room.room_code}",
        "participant-joined",
        { user_id: current_user.id, user_name: current_user.name }
      )
    end

    render json: { success: true, room_code: room.room_code }
  end

  def room
    @room = WatchTogetherRoom.find_by(room_code: params[:room_code]&.upcase)

    unless @room&.active?
      redirect_to watch_together_path, alert: "방을 찾을 수 없습니다"
      return
    end

    @participant = @room.participants.find_by(user: current_user, left_at: nil)
    unless @participant
      redirect_to watch_together_path, alert: "먼저 방에 참여해주세요"
      return
    end

    @participants = @room.active_participants.includes(:user)
    @is_host = @room.host_id == current_user.id
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def leave
    room = WatchTogetherRoom.find_by(room_code: params[:room_code]&.upcase)
    return render json: { success: false }, status: :not_found unless room

    participant = room.participants.find_by(user: current_user, left_at: nil)
    participant&.leave!

    Pusher.trigger(
      "private-watch-together-#{room.room_code}",
      "participant-left",
      { user_id: current_user.id, user_name: current_user.name }
    )

    if room.host_id == current_user.id
      room.end!
      Pusher.trigger(
        "private-watch-together-#{room.room_code}",
        "room-ended",
        { reason: "호스트가 방을 나갔습니다" }
      )
    end

    render json: { success: true }
  end

  def sync
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 조작할 수 있습니다" }, status: :forbidden
    end

    @room.update(
      current_time: params[:current_time].to_f,
      is_playing: params[:is_playing] == true || params[:is_playing] == "true"
    )

    Pusher.trigger(
      "private-watch-together-#{@room.room_code}",
      "sync",
      {
        current_time: @room.current_time,
        is_playing: @room.is_playing,
        synced_by: current_user.name
      }
    )

    render json: { success: true }
  end

  def update_video
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 영상을 변경할 수 있습니다" }, status: :forbidden
    end

    @room.update(
      video_url: params[:video_url],
      video_title: params[:video_title],
      current_time: 0,
      is_playing: false
    )

    Pusher.trigger(
      "private-watch-together-#{@room.room_code}",
      "video-changed",
      {
        video_url: @room.video_url,
        video_title: @room.video_title
      }
    )

    render json: { success: true }
  end

  def chat
    Pusher.trigger(
      "private-watch-together-#{@room.room_code}",
      "chat-message",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        message: params[:message],
        sent_at: Time.current.iso8601
      }
    )

    render json: { success: true }
  end

  def reaction
    Pusher.trigger(
      "private-watch-together-#{@room.room_code}",
      "reaction",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        emoji: params[:emoji]
      }
    )

    render json: { success: true }
  end

  private

  def set_room_for_actions
    @room = WatchTogetherRoom.find_by(room_code: params[:room_code]&.upcase)
    unless @room&.active?
      render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end
  end

  def verify_participant
    return unless @room
    participant = @room.participants.find_by(user: current_user, left_at: nil)
    unless participant
      render json: { success: false, error: "참여자가 아닙니다" }, status: :forbidden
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
