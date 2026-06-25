class VoiceChannelsController < ApplicationController
  before_action :require_login

  def index
    @channels = VoiceChannel.public_channels.includes(:owner).order(:name)
    @my_channels = VoiceChannel.where(owner: current_user)
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def create
    channel = VoiceChannel.new(
      owner: current_user,
      name: params[:name],
      description: params[:description],
      icon: params[:icon] || 'microphone',
      max_participants: params[:max_participants] || 10,
      is_public: params[:is_public] != false && params[:is_public] != "false"
    )

    if channel.save
      render json: { success: true, channel: channel_json(channel) }
    else
      render json: { success: false, errors: channel.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    channel = VoiceChannel.find(params[:id])

    unless channel.owner_id == current_user.id
      return render json: { success: false, error: "채널 소유자만 삭제할 수 있습니다" }, status: :forbidden
    end

    # 모든 참여자에게 알림
    Pusher.trigger(
      "private-voice-channel-#{channel.id}",
      "channel-deleted",
      { reason: "채널이 삭제되었습니다" }
    )

    channel.destroy
    render json: { success: true }
  end

  def join
    channel = VoiceChannel.find(params[:id])

    existing = channel.participants.find_by(user: current_user)
    if existing
      existing.update(joined_at: Time.current)
    else
      if channel.participant_count >= channel.max_participants
        return render json: { success: false, error: "채널이 가득 찼습니다" }, status: :unprocessable_entity
      end
      channel.participants.create!(user: current_user, joined_at: Time.current)
    end

    Pusher.trigger(
      "private-voice-channel-#{channel.id}",
      "participant-joined",
      {
        user_id: current_user.id,
        user_name: current_user.name,
        avatar_url: current_user.avatar_url
      }
    )

    render json: { success: true, channel: channel_json(channel) }
  end

  def leave
    channel = VoiceChannel.find(params[:id])
    participant = channel.participants.find_by(user: current_user)
    participant&.destroy

    Pusher.trigger(
      "private-voice-channel-#{channel.id}",
      "participant-left",
      { user_id: current_user.id, user_name: current_user.name }
    )

    render json: { success: true }
  end

  def room
    @channel = VoiceChannel.find(params[:id])
    @participant = @channel.participants.find_by(user: current_user)

    unless @participant
      redirect_to voice_channels_path, alert: "먼저 채널에 참여해주세요"
      return
    end

    @participants = @channel.participants.includes(:user)
    @is_owner = @channel.owner_id == current_user.id
    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  def signal
    channel = VoiceChannel.find(params[:id])
    target_user_id = params[:target_user_id]
    signal_type = params[:signal_type]
    data = params[:data]

    Pusher.trigger(
      "private-voice-channel-user-#{target_user_id}",
      "webrtc-#{signal_type}",
      {
        sender_id: current_user.id,
        sender_name: current_user.name,
        channel_id: channel.id,
        data: data
      }
    )

    render json: { success: true }
  end

  def participants
    channel = VoiceChannel.find(params[:id])
    participants = channel.participants.includes(:user).map do |p|
      {
        user_id: p.user_id,
        user_name: p.user.name,
        avatar_url: p.user.avatar_url,
        is_muted: p.is_muted,
        is_deafened: p.is_deafened,
        is_owner: p.user_id == channel.owner_id
      }
    end

    render json: { success: true, participants: participants }
  end

  def reaction
    channel = VoiceChannel.find(params[:id])

    Pusher.trigger(
      "private-voice-channel-#{channel.id}",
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

  def channel_json(channel)
    {
      id: channel.id,
      name: channel.name,
      description: channel.description,
      icon: channel.icon,
      owner_id: channel.owner_id,
      owner_name: channel.owner.name,
      max_participants: channel.max_participants,
      participant_count: channel.participant_count,
      is_public: channel.is_public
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
