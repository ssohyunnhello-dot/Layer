class GroupVoiceController < ApplicationController
  before_action :require_login
  before_action :set_room_for_actions, only: [:signal, :reaction, :toggle_mute, :toggle_video]
  before_action :verify_participant, only: [:signal, :reaction, :toggle_mute, :toggle_video]

  # WebRTC 시그널링으로 중계 가능한 타입 화이트리스트
  ALLOWED_SIGNAL_TYPES = %w[offer answer ice-candidate].freeze

  def index
    @rooms = GroupVoiceRoom.active.includes(:host, :participants).order(created_at: :desc)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def create
    room = GroupVoiceRoom.new(
      host: current_user,
      name: params[:name] || "#{current_user.name}의 통화방",
      max_participants: [params[:max_participants].to_i, 4].max.clamp(2, 8),
      video_enabled: params[:video_enabled] == true || params[:video_enabled] == "true"
    )

    if room.save
      # 호스트를 참여자로 추가
      room.participants.create!(user: current_user, joined_at: Time.current)

      render json: { success: true, room_code: room.room_code, room: room_json(room) }
    else
      render json: { success: false, errors: room.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def join
    room = GroupVoiceRoom.find_by(room_code: params[:room_code]&.upcase)

    unless room
      return render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end

    unless room.can_join?
      error = room.active? ? "방이 가득 찼습니다" : "종료된 방입니다"
      return render json: { success: false, error: error }, status: :unprocessable_entity
    end

    # 이미 참여 중인지 확인
    existing = room.participants.find_by(user: current_user, left_at: nil)
    if existing
      return render json: { success: true, room_code: room.room_code, already_joined: true }
    end

    # 이전 참여 기록이 있으면 재활성화, 아니면 새로 생성
    participant = room.participants.find_or_initialize_by(user: current_user)
    participant.assign_attributes(joined_at: Time.current, left_at: nil, is_muted: false, is_video_on: false)
    participant.save!

    # 다른 참여자들에게 알림
    Pusher.trigger(
      "private-group-voice-#{room.room_code}",
      "participant-joined",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        avatar_url: current_user.avatar_url
      }
    )

    render json: { success: true, room_code: room.room_code, room: room_json(room) }
  end

  def room
    @room = GroupVoiceRoom.find_by(room_code: params[:room_code]&.upcase)

    unless @room&.active?
      redirect_to group_voice_path, alert: "방을 찾을 수 없거나 종료되었습니다"
      return
    end

    @participant = @room.participants.find_by(user: current_user, left_at: nil)
    unless @participant
      redirect_to group_voice_path, alert: "먼저 방에 참여해주세요"
      return
    end

    @participants = @room.active_participants.includes(:user)
    @is_host = @room.host_id == current_user.id
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def leave
    room = GroupVoiceRoom.find_by(room_code: params[:room_code]&.upcase)
    return render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found unless room

    participant = room.participants.find_by(user: current_user, left_at: nil)
    participant&.leave!

    # 다른 참여자들에게 알림
    Pusher.trigger(
      "private-group-voice-#{room.room_code}",
      "participant-left",
      { user_id: current_user.id, user_name: current_user.name }
    )

    # 호스트가 나가면 방 종료
    if room.host_id == current_user.id
      room.end!
      Pusher.trigger(
        "private-group-voice-#{room.room_code}",
        "room-ended",
        { reason: "호스트가 방을 나갔습니다" }
      )
    end

    render json: { success: true }
  end

  def signal
    signal_type = params[:signal_type].to_s
    unless ALLOWED_SIGNAL_TYPES.include?(signal_type)
      return render json: { success: false, error: "허용되지 않은 시그널 타입입니다" }, status: :bad_request
    end

    target_user_id = params[:target_user_id]
    data = params[:data]

    Pusher.trigger(
      "private-group-voice-user-#{target_user_id}",
      "webrtc-#{signal_type}",
      {
        sender_id: current_user.id,
        sender_name: current_user.name,
        room_code: @room.room_code,
        data: data
      }
    )

    render json: { success: true }
  end

  def participants
    room = GroupVoiceRoom.find_by(room_code: params[:room_code]&.upcase)
    return render json: { success: false }, status: :not_found unless room

    participants = room.active_participants.includes(:user).map do |p|
      {
        user_id: p.user_id,
        user_name: p.user.name,
        avatar_url: p.user.avatar_url,
        is_muted: p.is_muted,
        is_video_on: p.is_video_on,
        is_host: p.user_id == room.host_id
      }
    end

    render json: { success: true, participants: participants }
  end

  def reaction
    Pusher.trigger(
      "private-group-voice-#{@room.room_code}",
      "reaction",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        emoji: params[:emoji]
      }
    )

    render json: { success: true }
  end

  def toggle_mute
    @participant.toggle_mute!

    Pusher.trigger(
      "private-group-voice-#{@room.room_code}",
      "participant-updated",
      { user_id: current_user.id, is_muted: @participant.is_muted }
    )

    render json: { success: true, is_muted: @participant.is_muted }
  end

  def toggle_video
    @participant.toggle_video!

    Pusher.trigger(
      "private-group-voice-#{@room.room_code}",
      "participant-updated",
      { user_id: current_user.id, is_video_on: @participant.is_video_on }
    )

    render json: { success: true, is_video_on: @participant.is_video_on }
  end

  private

  def set_room_for_actions
    @room = GroupVoiceRoom.find_by(room_code: params[:room_code]&.upcase)
    unless @room
      render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end
  end

  def verify_participant
    return unless @room
    @participant = @room.participants.find_by(user: current_user, left_at: nil)
    unless @participant
      render json: { success: false, error: "참여자가 아닙니다" }, status: :forbidden
    end
  end

  def room_json(room)
    {
      room_code: room.room_code,
      name: room.name,
      host_id: room.host_id,
      host_name: room.host.name,
      max_participants: room.max_participants,
      video_enabled: room.video_enabled,
      participant_count: room.participant_count
    }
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
