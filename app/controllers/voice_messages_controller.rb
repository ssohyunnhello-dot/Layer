class VoiceMessagesController < ApplicationController
  before_action :require_login

  def index
    respond_to do |format|
      format.html do
        # HTML 뷰용
        @friends = current_user.friends.order(:name)
      end
      format.json do
        # JSON API용
        @friend = User.find(params[:friend_id])
        unless current_user.friend_with?(@friend)
          return render json: { success: false, error: "친구만 음성 메시지를 주고받을 수 있습니다" }, status: :forbidden
        end

        messages = VoiceMessage.between(current_user, @friend).order(created_at: :desc).limit(50)
        render json: {
          success: true,
          messages: messages.map { |m| message_json(m) }
        }
      end
    end
  end

  def create
    receiver = User.find(params[:receiver_id])

    unless current_user.friend_with?(receiver)
      return render json: { success: false, error: "친구만 음성 메시지를 보낼 수 있습니다" }, status: :forbidden
    end

    message = VoiceMessage.new(
      sender: current_user,
      receiver: receiver,
      audio_url: params[:audio_url],
      duration: params[:duration].to_i
    )

    if message.save
      # 실시간 알림
      Pusher.trigger(
        "private-voice-messages-#{receiver.id}",
        "new-voice-message",
        {
          message_id: message.id,
          sender_id: current_user.id,
          sender_name: current_user.name,
          sender_avatar: current_user.avatar_url,
          audio_url: message.audio_url,
          duration: message.duration,
          sent_at: message.created_at.iso8601
        }
      )

      render json: { success: true, message: message_json(message) }
    else
      render json: { success: false, errors: message.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def mark_as_read
    message = VoiceMessage.find(params[:id])

    unless message.receiver_id == current_user.id
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    message.mark_as_read!

    # 발신자에게 읽음 알림
    Pusher.trigger(
      "private-voice-messages-#{message.sender_id}",
      "message-read",
      { message_id: message.id, read_at: message.read_at.iso8601 }
    )

    render json: { success: true }
  end

  def upload
    # Base64 오디오 데이터를 파일로 저장
    audio_data = params[:audio_data]

    unless audio_data.present?
      return render json: { success: false, error: "오디오 데이터가 없습니다" }, status: :unprocessable_entity
    end

    # Base64 디코딩
    begin
      # data:audio/webm;base64,.... 형식 처리
      if audio_data.include?("base64,")
        audio_data = audio_data.split("base64,").last
      end

      decoded = Base64.decode64(audio_data)

      # 파일 저장
      filename = "voice_#{current_user.id}_#{Time.current.to_i}_#{SecureRandom.hex(4)}.webm"
      filepath = Rails.root.join("public", "uploads", "voice_messages", filename)

      FileUtils.mkdir_p(File.dirname(filepath))
      File.open(filepath, "wb") { |f| f.write(decoded) }

      audio_url = "/uploads/voice_messages/#{filename}"
      render json: { success: true, audio_url: audio_url }
    rescue => e
      Rails.logger.error "[VoiceMessage] Upload failed: #{e.message}"
      render json: { success: false, error: "업로드에 실패했습니다" }, status: :unprocessable_entity
    end
  end

  private

  def message_json(message)
    {
      id: message.id,
      sender_id: message.sender_id,
      sender_name: message.sender.name,
      sender_avatar: message.sender.avatar_url,
      receiver_id: message.receiver_id,
      audio_url: message.audio_url,
      duration: message.duration,
      duration_formatted: message.duration_formatted,
      read_at: message.read_at&.iso8601,
      sent_at: message.created_at.iso8601,
      is_own: message.sender_id == current_user.id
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
