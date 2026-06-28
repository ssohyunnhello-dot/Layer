class ServerChannelsController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :authorize_member!
  before_action :set_channel, only: [:show, :update, :destroy, :join_voice]
  before_action :authorize_view_channel!, only: [:show]
  before_action :authorize_manage!, only: [:create, :update, :destroy]

  def index
    @channels = @server.server_channels.includes(:category, :channel_permissions).order(:position)
    @channels = @channels.select { |c| c.visible_to?(current_member) }
    render json: { success: true, channels: @channels.map { |c| channel_json(c) } }
  end

  def show
    @messages = @channel.messages.includes(:author).order(created_at: :asc).last(50)

    respond_to do |format|
      format.html do
        redirect_to server_path(@server, channel_id: @channel.id)
      end
      format.json do
        render json: {
          success: true,
          channel: channel_json(@channel),
          messages: @messages.map { |m| message_json(m) }
        }
      end
    end
  end

  def create
    @channel = @server.server_channels.build(channel_params)
    @channel.position = @server.server_channels.maximum(:position).to_i + 1

    if @channel.save
      # 기본 일반 채널 생성 시 Pusher 알림
      begin
        Pusher.trigger(
          "server-#{@server.id}",
          "channel-created",
          { channel: channel_json(@channel) }
        )
      rescue => e
        Rails.logger.error "[ServerChannels] Pusher error: #{e.message}"
      end

      respond_to do |format|
        format.html { redirect_to server_path(@server, channel_id: @channel.id), notice: "채널이 생성되었습니다" }
        format.json { render json: { success: true, channel: channel_json(@channel) }, status: :created }
      end
    else
      respond_to do |format|
        format.html { redirect_to server_path(@server), alert: @channel.errors.full_messages.first }
        format.json { render json: { success: false, errors: @channel.errors.full_messages }, status: :unprocessable_entity }
      end
    end
  end

  def update
    if @channel.update(channel_params)
      begin
        Pusher.trigger(
          "server-#{@server.id}",
          "channel-updated",
          { channel: channel_json(@channel) }
        )
      rescue => e
        Rails.logger.error "[ServerChannels] Pusher error: #{e.message}"
      end

      render json: { success: true, channel: channel_json(@channel) }
    else
      render json: { success: false, errors: @channel.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    @channel.destroy

    begin
      Pusher.trigger(
        "server-#{@server.id}",
        "channel-deleted",
        { channel_id: @channel.id }
      )
    rescue => e
      Rails.logger.error "[ServerChannels] Pusher error: #{e.message}"
    end

    respond_to do |format|
      format.html { redirect_to server_path(@server), notice: "채널이 삭제되었습니다" }
      format.json { render json: { success: true } }
    end
  end

  # 서버 음성 채널 입장 — connect 권한을 강제하고, 채널에 연결된 그룹 음성 방을
  # 찾거나 생성한 뒤 현재 사용자를 참여자로 등록하고 실제 통화방으로 이동시킨다.
  # (#18: 기존에는 서버 채널 id를 room_code로 잘못 넘겨 입장이 동작하지 않았음)
  def join_voice
    unless @channel.voice?
      return redirect_to server_path(@server), alert: "음성 채널이 아닙니다"
    end
    unless current_member&.can_in?(@channel, :connect)
      return redirect_to server_path(@server, channel_id: @channel.id), alert: "이 음성 채널에 연결할 권한이 없습니다"
    end

    room = GroupVoiceRoom.active.find_by(server_channel_id: @channel.id)
    room ||= GroupVoiceRoom.create!(
      server_channel: @channel,
      host: current_user,
      name: @channel.name,
      max_participants: voice_room_capacity(@channel)
    )

    # speak 권한이 없는 멤버는 음소거 상태로 입장 (채널 단위 권한의 입장 시점 강제).
    # P2P WebRTC 특성상 미디어 송출 자체는 클라이언트가 통제하므로, 입장(connect)이
    # 서버가 권위있게 강제할 수 있는 지점이고 speak는 초기 음소거 상태로 반영한다.
    can_speak = current_member.can_in?(@channel, :speak)

    participant = room.participants.find_or_initialize_by(user: current_user)
    participant.assign_attributes(joined_at: Time.current, left_at: nil, is_muted: !can_speak, is_video_on: false)
    participant.save!

    redirect_to group_voice_room_path(room.room_code)
  end

  private

  # 그룹 음성 방 정원은 1~8명. 서버 채널 user_limit이 범위를 벗어나면 8로.
  def voice_room_capacity(channel)
    limit = channel.user_limit.to_i
    (1..8).cover?(limit) ? limit : 8
  end

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_channel
    @channel = @server.server_channels.find(params[:id])
  end

  def authorize_member!
    unless @server.member?(current_user)
      respond_to do |format|
        format.html { redirect_to servers_path, alert: "서버 멤버가 아닙니다" }
        format.json { render json: { error: "서버 멤버가 아닙니다" }, status: :forbidden }
      end
    end
  end

  def authorize_manage!
    member = @server.server_members.find_by(user: current_user)
    unless member&.has_permission?(:manage_channels) || @server.owner_id == current_user.id
      respond_to do |format|
        format.html { redirect_to server_path(@server), alert: "권한이 없습니다" }
        format.json { render json: { error: "권한이 없습니다" }, status: :forbidden }
      end
    end
  end

  def current_member
    @current_member ||= @server.server_members.find_by(user: current_user)
  end

  def authorize_view_channel!
    return if current_member&.can_in?(@channel, :view_channel)
    respond_to do |format|
      format.html { redirect_to server_path(@server), alert: "이 채널을 볼 권한이 없습니다" }
      format.json { render json: { error: "이 채널을 볼 권한이 없습니다" }, status: :forbidden }
    end
  end

  def channel_params
    params.permit(:name, :topic, :channel_type, :category_id, :position, :slowmode_seconds, :nsfw, :bitrate, :user_limit)
  end

  def channel_json(channel)
    {
      id: channel.id,
      name: channel.name,
      topic: channel.topic,
      channel_type: channel.channel_type,
      category_id: channel.category_id,
      position: channel.position,
      nsfw: channel.nsfw,
      slowmode_seconds: channel.slowmode_seconds,
      bitrate: channel.bitrate,
      user_limit: channel.user_limit,
      created_at: channel.created_at.iso8601
    }
  end

  def message_json(message)
    {
      id: message.id,
      content: message.content,
      author: {
        id: message.author.id,
        username: message.author.username,
        nickname: message.author.nickname,
        avatar_url: message.author.avatar_url
      },
      created_at: message.created_at.iso8601,
      edited: message.edited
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
