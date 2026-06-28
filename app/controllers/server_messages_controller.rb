class ServerMessagesController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :set_channel
  before_action :authorize_member!
  before_action :authorize_view_channel!, only: [:index, :show, :pinned]
  before_action :authorize_send_messages!, only: [:create]
  before_action :set_message, only: [:show, :update, :destroy, :pin, :unpin, :react, :unreact]

  def index
    @messages = @channel.messages
                        .includes(:author, :reactions, :attachments)
                        .order(created_at: :desc)

    # 페이지네이션
    if params[:before].present?
      @messages = @messages.where('id < ?', params[:before])
    end

    @messages = @messages.limit(params[:limit] || 50).reverse

    render json: {
      success: true,
      messages: @messages.map { |m| message_json(m) }
    }
  end

  def show
    render json: { success: true, message: message_json(@message) }
  end

  def create
    @message = @channel.messages.build(
      content: params[:content],
      author: current_user,
      reply_to_id: params[:reply_to_id]
    )

    if @message.save
      # 첨부 파일 처리
      if params[:attachments].present?
        params[:attachments].each do |attachment_data|
          @message.attachments.create!(
            filename: attachment_data[:filename],
            content_type: attachment_data[:content_type],
            file_size: attachment_data[:file_size],
            url: attachment_data[:url],
            width: attachment_data[:width],
            height: attachment_data[:height]
          )
        end
      end

      # Pusher로 실시간 메시지 전송
      begin
        Pusher.trigger(
          "server-channel-#{@channel.id}",
          "new-message",
          { message: message_json(@message.reload) }
        )
      rescue => e
        Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
      end

      # @멘션 알림 전송
      send_mention_notifications(@message)

      respond_to do |format|
        format.html { redirect_to server_path(@server, channel_id: @channel.id) }
        format.json { render json: { success: true, message: message_json(@message) }, status: :created }
      end
    else
      respond_to do |format|
        format.html { redirect_to server_path(@server, channel_id: @channel.id), alert: @message.errors.full_messages.first }
        format.json { render json: { success: false, errors: @message.errors.full_messages }, status: :unprocessable_entity }
      end
    end
  end

  def destroy
    # 본인 메시지이거나 관리 권한이 있어야 삭제 가능
    member = @server.server_members.find_by(user: current_user)
    can_delete = @message.author_id == current_user.id ||
                 member&.has_permission?(:manage_messages) ||
                 @server.owner_id == current_user.id

    unless can_delete
      return render json: { error: "권한이 없습니다" }, status: :forbidden
    end

    @message.destroy

    begin
      Pusher.trigger(
        "server-channel-#{@channel.id}",
        "message-deleted",
        { message_id: @message.id }
      )
    rescue => e
      Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
    end

    render json: { success: true }
  end

  def update
    # 본인 메시지만 수정 가능
    unless @message.author_id == current_user.id
      return render json: { error: "본인 메시지만 수정할 수 있습니다" }, status: :forbidden
    end

    if @message.update(content: params[:content], edited: true, edited_at: Time.current)
      begin
        Pusher.trigger(
          "server-channel-#{@channel.id}",
          "message-updated",
          { message: message_json(@message) }
        )
      rescue => e
        Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
      end

      render json: { success: true, message: message_json(@message) }
    else
      render json: { success: false, errors: @message.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def pin
    member = @server.server_members.find_by(user: current_user)
    can_pin = member&.has_permission?(:manage_messages) || @server.owner_id == current_user.id

    unless can_pin
      return render json: { error: "메시지를 고정할 권한이 없습니다" }, status: :forbidden
    end

    @message.update(pinned: true)

    begin
      Pusher.trigger(
        "server-channel-#{@channel.id}",
        "message-pinned",
        { message_id: @message.id }
      )
    rescue => e
      Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
    end

    render json: { success: true, message: message_json(@message) }
  end

  def unpin
    member = @server.server_members.find_by(user: current_user)
    can_unpin = member&.has_permission?(:manage_messages) || @server.owner_id == current_user.id

    unless can_unpin
      return render json: { error: "메시지 고정을 해제할 권한이 없습니다" }, status: :forbidden
    end

    @message.update(pinned: false)

    begin
      Pusher.trigger(
        "server-channel-#{@channel.id}",
        "message-unpinned",
        { message_id: @message.id }
      )
    rescue => e
      Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
    end

    render json: { success: true, message: message_json(@message) }
  end

  def pinned
    @pinned_messages = @channel.messages.where(pinned: true).includes(:author).order(created_at: :desc)
    render json: {
      success: true,
      messages: @pinned_messages.map { |m| message_json(m) }
    }
  end

  # 이모지 반응 추가
  def react
    emoji = params[:emoji]

    unless emoji.present?
      return render json: { error: "이모지를 선택하세요" }, status: :bad_request
    end

    reaction = @message.reactions.find_or_initialize_by(user: current_user, emoji: emoji)

    if reaction.new_record?
      if reaction.save
        broadcast_reaction_update
        render json: { success: true, reactions: @message.grouped_reactions }
      else
        render json: { success: false, errors: reaction.errors.full_messages }, status: :unprocessable_entity
      end
    else
      render json: { success: true, reactions: @message.grouped_reactions, message: "이미 반응했습니다" }
    end
  end

  # 이모지 반응 제거
  def unreact
    emoji = params[:emoji]

    unless emoji.present?
      return render json: { error: "이모지를 선택하세요" }, status: :bad_request
    end

    reaction = @message.reactions.find_by(user: current_user, emoji: emoji)

    if reaction
      reaction.destroy
      broadcast_reaction_update
      render json: { success: true, reactions: @message.grouped_reactions }
    else
      render json: { success: false, error: "반응을 찾을 수 없습니다" }, status: :not_found
    end
  end

  # 파일 첨부 업로드
  def upload_attachment
    unless params[:file].present?
      return render json: { error: "파일을 선택하세요" }, status: :bad_request
    end

    file = params[:file]

    # 파일 크기 검증
    if file.size > MessageAttachment::MAX_FILE_SIZE
      return render json: { error: "파일 크기는 25MB 이하여야 합니다" }, status: :unprocessable_entity
    end

    # 파일 저장 — 디스크 파일명은 서버가 생성 (사용자 파일명을 경로에 쓰지 않아 경로조작 차단)
    ext = sanitize_extension(file.original_filename)
    filename = ext ? "#{SecureRandom.uuid}.#{ext}" : SecureRandom.uuid
    upload_dir = Rails.root.join('public', 'uploads', 'attachments')
    FileUtils.mkdir_p(upload_dir) unless Dir.exist?(upload_dir)

    file_path = upload_dir.join(filename)
    File.open(file_path, 'wb') { |f| f.write(file.read) }

    # 이미지인 경우 크기 가져오기
    width, height = nil, nil
    if file.content_type&.start_with?('image/')
      begin
        # ImageMagick 또는 MiniMagick이 있으면 사용
        # 없으면 nil로 둠
      rescue
        # 무시
      end
    end

    render json: {
      success: true,
      attachment: {
        filename: file.original_filename,
        content_type: file.content_type,
        file_size: file.size,
        url: "/uploads/attachments/#{filename}",
        width: width,
        height: height
      }
    }
  end

  private

  def broadcast_reaction_update
    begin
      Pusher.trigger(
        "server-channel-#{@channel.id}",
        "reaction-updated",
        {
          message_id: @message.id,
          reactions: @message.grouped_reactions
        }
      )
    rescue => e
      Rails.logger.error "[ServerMessages] Pusher error: #{e.message}"
    end
  end

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_channel
    @channel = @server.server_channels.find(params[:channel_id])
  end

  def set_message
    @message = @channel.messages.find(params[:id])
  end

  def authorize_member!
    unless @server.member?(current_user)
      respond_to do |format|
        format.html { redirect_to servers_path, alert: "서버 멤버가 아닙니다" }
        format.json { render json: { error: "서버 멤버가 아닙니다" }, status: :forbidden }
      end
    end
  end

  def current_member
    @current_member ||= @server.server_members.find_by(user: current_user)
  end

  def authorize_view_channel!
    return if current_member&.can_in?(@channel, :view_channel)
    deny_channel_access("이 채널을 볼 권한이 없습니다")
  end

  def authorize_send_messages!
    return if current_member&.can_in?(@channel, :send_messages)
    deny_channel_access("이 채널에 메시지를 보낼 권한이 없습니다")
  end

  def deny_channel_access(message)
    respond_to do |format|
      format.html { redirect_to server_path(@server), alert: message }
      format.json { render json: { error: message }, status: :forbidden }
    end
  end

  def message_json(message)
    json = {
      id: message.id,
      content: message.content,
      author: {
        id: message.author.id,
        username: message.author.username,
        nickname: message.author.nickname,
        avatar_url: message.author.avatar_url
      },
      channel_id: message.server_channel_id,
      created_at: message.created_at.iso8601,
      updated_at: message.updated_at.iso8601,
      edited: message.edited,
      edited_at: message.edited_at&.iso8601,
      pinned: message.pinned
    }

    # 답장 대상 메시지 포함
    if message.reply_to_id.present?
      reply_to = ServerMessage.includes(:author).find_by(id: message.reply_to_id)
      if reply_to
        json[:reply_to] = {
          id: reply_to.id,
          content: reply_to.content&.truncate(100),
          author: {
            id: reply_to.author.id,
            username: reply_to.author.username,
            nickname: reply_to.author.nickname
          }
        }
      end
    end

    # 이모지 반응
    json[:reactions] = message.grouped_reactions

    # 첨부 파일
    json[:attachments] = message.attachments.map(&:as_json)

    json
  end

  def send_mention_notifications(message)
    return unless message.content.present?

    # @username 멘션 파싱
    usernames = message.content.scan(/@(\w+)/).flatten.uniq
    return if usernames.empty?

    # 멘션된 사용자들 찾기 (서버 멤버 중에서)
    mentioned_users = User.where(username: usernames).or(User.where(name: usernames))
    server_member_ids = @server.server_members.pluck(:user_id)

    mentioned_users.each do |user|
      # 자기 자신 제외, 서버 멤버만
      next if user.id == current_user.id
      next unless server_member_ids.include?(user.id)

      # Pusher로 멘션 알림 전송
      begin
        Pusher.trigger(
          "private-user-#{user.id}",
          "mention-notification",
          {
            server_id: @server.id,
            server_name: @server.name,
            channel_id: @channel.id,
            channel_name: @channel.name,
            message_id: message.id,
            author: {
              id: current_user.id,
              username: current_user.username,
              nickname: current_user.nickname
            },
            content: message.content.truncate(100),
            created_at: message.created_at.iso8601
          }
        )
      rescue => e
        Rails.logger.error "[ServerMessages] Mention notification error: #{e.message}"
      end

      # 푸시 알림도 전송 (PushSubscription이 있는 경우)
      send_push_notification(user, message) if defined?(PushSubscription)
    end
  end

  def send_push_notification(user, message)
    subscriptions = PushSubscription.where(user: user)
    return if subscriptions.empty?

    payload = {
      title: "#{@server.name} ##{@channel.name}",
      body: "#{current_user.nickname || current_user.username}: #{message.content.truncate(80)}",
      icon: '/icon-192.png',
      badge: '/badge.png',
      data: {
        url: "/servers/#{@server.id}/channels/#{@channel.id}",
        server_id: @server.id,
        channel_id: @channel.id,
        message_id: message.id
      }
    }

    subscriptions.each do |subscription|
      begin
        WebPush.payload_send(
          message: payload.to_json,
          endpoint: subscription.endpoint,
          p256dh: subscription.p256dh,
          auth: subscription.auth,
          vapid: {
            subject: ENV['VAPID_SUBJECT'] || 'mailto:admin@example.com',
            public_key: ENV['VAPID_PUBLIC_KEY'],
            private_key: ENV['VAPID_PRIVATE_KEY']
          }
        )
      rescue WebPush::ExpiredSubscription, WebPush::InvalidSubscription
        subscription.destroy
      rescue => e
        Rails.logger.error "[ServerMessages] Push notification error: #{e.message}"
      end
    end
  rescue => e
    Rails.logger.error "[ServerMessages] Push notification error: #{e.message}"
  end

  def require_login
    unless current_user
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end

  # 업로드 파일의 확장자만 안전하게 추출 (경로 구분자/이상 확장자 제거)
  def sanitize_extension(filename)
    return nil if filename.blank?
    safe_name = File.basename(filename.to_s.gsub(/[\/\\]/, ""))
    extension = File.extname(safe_name).delete_prefix(".")
    extension.match?(/\A[a-zA-Z0-9]+\z/) ? extension.downcase : nil
  end
end
