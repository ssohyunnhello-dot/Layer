class GroupScreenShareController < ApplicationController
  before_action :require_login
  before_action :set_room, only: [:room, :leave, :signal, :toggle_sharing, :reaction, :participants]
  before_action :verify_participant, only: [:signal, :reaction, :toggle_sharing, :participants]

  # WebRTC 시그널링으로 중계 가능한 타입 화이트리스트 (1:1·그룹음성과 동일)
  ALLOWED_SIGNAL_TYPES = %w[offer answer ice-candidate end].freeze

  def index
    @rooms = GroupScreenShareRoom.active.includes(:host, :participants)
    @my_rooms = @rooms.where(host: current_user)
    @joined_rooms = @rooms.joins(:participants).where(group_screen_share_participants: { user_id: current_user.id, left_at: nil })
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def create
    room = GroupScreenShareRoom.new(
      host: current_user,
      name: params[:name].presence || "#{current_user.name}의 화면 공유"
    )

    if room.save
      # 호스트를 첫 번째 참여자로 추가
      room.participants.create!(user: current_user, joined_at: Time.current)

      render json: { success: true, room_code: room.room_code, room_id: room.id }
    else
      render json: { success: false, error: room.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  def join
    room = GroupScreenShareRoom.find_by(room_code: params[:room_code]&.upcase)

    unless room
      return render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end

    unless room.active?
      return render json: { success: false, error: "종료된 방입니다" }, status: :gone
    end

    if room.participant_count >= 9
      return render json: { success: false, error: "방이 가득 찼습니다 (최대 9명)" }, status: :unprocessable_entity
    end

    # 기존 참여자인지 확인
    existing = room.participants.find_by(user: current_user, left_at: nil)
    if existing
      return render json: { success: true, room_code: room.room_code, already_joined: true }
    end

    # 새 참여자 추가
    participant = room.participants.create!(user: current_user, joined_at: Time.current)

    # 다른 참여자들에게 알림
    Pusher.trigger(
      "private-group-screen-share-#{room.room_code}",
      "participant-joined",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        user_avatar: current_user.avatar_url,
        participant_count: room.participant_count
      }
    )

    render json: { success: true, room_code: room.room_code }
  end

  def room
    @participant = @room.participants.find_by(user: current_user, left_at: nil)

    unless @participant
      # 자동으로 참여
      @participant = @room.participants.create!(user: current_user, joined_at: Time.current)

      Pusher.trigger(
        "private-group-screen-share-#{@room.room_code}",
        "participant-joined",
        {
          user_id: current_user.id,
          user_name: current_user.name,
          user_avatar: current_user.avatar_url,
          participant_count: @room.participant_count
        }
      )
    end

    @participants = @room.active_participants.includes(:user)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def leave
    participant = @room.participants.find_by(user: current_user, left_at: nil)
    participant&.leave!

    # 다른 참여자들에게 알림
    Pusher.trigger(
      "private-group-screen-share-#{@room.room_code}",
      "participant-left",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        participant_count: @room.participant_count
      }
    )

    # 호스트가 나가면 방 종료
    if @room.host == current_user
      @room.end!
      Pusher.trigger(
        "private-group-screen-share-#{@room.room_code}",
        "room-ended",
        { message: "호스트가 방을 종료했습니다" }
      )
    end

    render json: { success: true }
  end

  def toggle_sharing
    participant = @room.participants.find_by(user: current_user, left_at: nil)
    return render json: { success: false, error: "참여자가 아닙니다" }, status: :forbidden unless participant

    is_sharing = params[:is_sharing] == true || params[:is_sharing] == "true"

    if is_sharing
      participant.start_sharing!
    else
      participant.stop_sharing!
    end

    Pusher.trigger(
      "private-group-screen-share-#{@room.room_code}",
      "sharing-changed",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        is_sharing: participant.is_sharing,
        sharing_count: @room.sharing_participants.count
      }
    )

    render json: { success: true, is_sharing: participant.is_sharing }
  end

  def signal
    signal_type = params[:signal_type].to_s

    # 허용된 시그널 타입만 중계 (이벤트명 주입 방지)
    unless ALLOWED_SIGNAL_TYPES.include?(signal_type)
      return render json: { success: false, error: "허용되지 않은 시그널 타입입니다" }, status: :bad_request
    end

    # 타깃이 같은 방의 활성 참여자일 때만 중계 (임의 사용자로의 relay 차단)
    target = @room.participants.find_by(user_id: params[:target_user_id], left_at: nil)
    unless target
      return render json: { success: false, error: "대상이 방 참여자가 아닙니다" }, status: :forbidden
    end

    Pusher.trigger(
      "private-group-screen-share-user-#{target.user_id}",
      "webrtc-#{signal_type}",
      {
        sender_id: current_user.id,
        sender_name: current_user.name,
        room_code: @room.room_code,
        data: params[:data]
      }
    )

    render json: { success: true }
  end

  def reaction
    Pusher.trigger(
      "group-screen-share-#{@room.room_code}",
      "reaction",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        emoji: params[:emoji]
      }
    )

    render json: { success: true }
  end

  # 참여자 목록 — set_room + verify_participant 로 보호 (방 참여자만 조회 가능)
  def participants
    list = @room.active_participants.includes(:user).map do |p|
      {
        id: p.user.id,
        name: p.user.name,
        avatar_url: p.user.avatar_url,
        is_sharing: p.is_sharing,
        is_host: p.user == @room.host
      }
    end

    render json: { success: true, participants: list }
  end

  private

  def set_room
    @room = GroupScreenShareRoom.find_by(room_code: params[:room_code]&.upcase)
    unless @room && @room.active?
      respond_to do |format|
        format.html { redirect_to group_screen_share_path, alert: "방을 찾을 수 없거나 종료된 방입니다" }
        format.json { render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found }
      end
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
