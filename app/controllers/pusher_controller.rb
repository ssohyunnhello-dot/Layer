# frozen_string_literal: true

class PusherController < ApplicationController
  skip_before_action :verify_authenticity_token, only: [:auth]

  # Pusher Private/Presence 채널 인증
  # POST /pusher/auth
  def auth
    unless current_user
      return render json: { error: "Unauthorized" }, status: :unauthorized
    end

    channel_name = params[:channel_name]
    socket_id = params[:socket_id]

    # 채널 접근 권한 확인
    unless authorized_for_channel?(channel_name)
      return render json: { error: "Forbidden" }, status: :forbidden
    end

    begin
      # Presence 채널인 경우 사용자 정보 포함
      if channel_name.start_with?("presence-")
        channel_data = {
          user_id: current_user.id,
          user_info: {
            name: current_user.name,
            avatar_url: current_user.avatar_url
          }
        }
        response = Pusher.authenticate(channel_name, socket_id, channel_data)
      else
        # Private 채널
        response = Pusher.authenticate(channel_name, socket_id)
      end

      render json: response
    rescue => e
      Rails.logger.error "[Pusher Auth] Error: #{e.message}"
      render json: { error: "Authentication failed" }, status: :internal_server_error
    end
  end

  private

  # 채널 접근 권한 확인
  def authorized_for_channel?(channel_name)
    return false if channel_name.blank?

    # Private 채널 패턴 매칭
    case channel_name
    # 개인 알림 채널 (자신의 채널만 접근 가능)
    when /^private-voice-notifications-(\d+)$/,
         /^private-video-notifications-(\d+)$/,
         /^private-screen-share-notifications-(\d+)$/,
         /^private-friend-notifications-(\d+)$/,
         /^private-messages-(\d+)$/
      user_id = $1.to_i
      current_user.id == user_id

    # 그룹 화면 공유 채널 (참여자만 접근 가능)
    when /^private-group-screen-share-([A-Z0-9]+)$/
      room_code = $1
      room = GroupScreenShareRoom.find_by(room_code: room_code)
      room && room.active? && room.participants.exists?(user_id: current_user.id, left_at: nil)

    # 그룹 화면 공유 개인 시그널링 채널
    when /^private-group-screen-share-user-(\d+)$/
      user_id = $1.to_i
      current_user.id == user_id

    # 그룹 음성 채널
    when /^private-group-voice-([A-Z0-9]+)$/
      room_code = $1
      room = GroupVoiceRoom.find_by(room_code: room_code)
      room && room.active? && room.participants.exists?(user_id: current_user.id, left_at: nil)

    # 그룹 음성 개인 시그널링 채널
    when /^private-group-voice-user-(\d+)$/
      user_id = $1.to_i
      current_user.id == user_id

    # 함께보기 채널
    when /^private-watch-together-([A-Z0-9]+)$/
      room_code = $1
      room = WatchTogetherRoom.find_by(room_code: room_code)
      room && room.active? && room.participants.exists?(user_id: current_user.id, left_at: nil)

    # 음성 채널 (공개/임시 채널은 로그인 사용자 허용, 비공개 방은 호스트만)
    when /^private-voice-channel-(.+)$/
      voice_channel_accessible?($1)

    # Presence 채널 (로그인한 사용자 모두 접근 가능)
    when /^presence-/
      true

    else
      # 알 수 없는 채널은 거부
      Rails.logger.warn "[Pusher Auth] Unknown channel pattern: #{channel_name}"
      false
    end
  end

  # 음성 채널 접근 권한 판단
  # - 채널 식별자는 영숫자/하이픈만 허용 (채널명 인젝션 방지)
  # - 숫자형 식별자는 VoiceRoom을 가리키며, 비공개 방은 호스트만 접근 가능
  # - 그 외(공개 방·임시 로비 채널)는 로그인 사용자 모두 허용
  def voice_channel_accessible?(channel_id)
    return false unless channel_id.match?(/\A[a-z0-9\-]+\z/i)

    if channel_id.match?(/\A\d+\z/)
      room = VoiceRoom.find_by(id: channel_id)
      return room.host_id == current_user.id if room&.is_private?
    end

    true
  end
end
