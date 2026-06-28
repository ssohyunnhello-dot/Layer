class MessagesController < ApplicationController
  before_action :require_login
  before_action :set_friend, only: [:show, :create, :typing]

  # 대화 목록 (친구별 최근 메시지)
  def index
    @conversations = Rails.cache.fetch("user_#{current_user.id}_conversations", expires_in: 30.seconds) do
      friends = current_user.friends
      friend_ids = friends.pluck(:id)

      # 각 친구와의 마지막 메시지를 한 번의 쿼리로 가져오기
      last_messages = Message.where(
        "(sender_id = :uid AND receiver_id IN (:fids)) OR (receiver_id = :uid AND sender_id IN (:fids))",
        uid: current_user.id, fids: friend_ids
      ).order(created_at: :desc)

      # 친구별로 그룹핑
      messages_by_friend = {}
      last_messages.each do |msg|
        friend_id = msg.sender_id == current_user.id ? msg.receiver_id : msg.sender_id
        messages_by_friend[friend_id] ||= msg
      end

      unread_counts = current_user.received_messages.unread
        .where(sender_id: friend_ids)
        .group(:sender_id).count

      friends.map do |friend|
        {
          friend: friend,
          last_message: messages_by_friend[friend.id],
          unread_count: unread_counts[friend.id] || 0
        }
      end.sort_by { |c| c[:last_message]&.created_at || Time.at(0) }.reverse
    end

    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 특정 친구와의 대화 (커서 기반 페이지네이션)
  def show
    unless current_user.friend_with?(@friend)
      redirect_to messages_path, alert: "친구만 메시지를 보낼 수 있습니다"
      return
    end

    base_query = current_user.conversation_with(@friend).includes(:sender, :receiver)

    if params[:before].present?
      @messages = base_query.where("messages.id < ?", params[:before].to_i).order(created_at: :desc).limit(50).reverse
      @has_more = base_query.where("messages.id < ?", @messages.first&.id).exists? if @messages.any?
      @oldest_id = @messages.first&.id

      if request.xhr? || request.format.json?
        return render json: {
          messages: @messages.map { |m| message_json(m) },
          has_more: @has_more || false,
          oldest_id: @oldest_id
        }
      end
    else
      @messages = base_query.order(created_at: :desc).limit(50).reverse
      @has_more = base_query.where("messages.id < ?", @messages.first&.id).exists? if @messages.any?
      @oldest_id = @messages.first&.id
    end

    # 읽지 않은 메시지 읽음 처리
    unread_messages = current_user.received_messages.where(sender: @friend).unread
    if unread_messages.any?
      unread_ids = unread_messages.pluck(:id)
      unread_messages.update_all(read_at: Time.current)
      Rails.cache.delete("user_#{current_user.id}_conversations")

      # 상대방에게 읽음 알림
      Pusher.trigger(
        "private-messages-#{@friend.id}",
        "messages-read",
        { reader_id: current_user.id, message_ids: unread_ids }
      )
    end

    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 메시지 전송
  def create
    unless current_user.friend_with?(@friend)
      return render json: { success: false, error: "친구만 메시지를 보낼 수 있습니다" }, status: :forbidden
    end

    if current_user.blocked?(@friend)
      return render json: { success: false, error: "차단된 사용자입니다" }, status: :forbidden
    end

    message = Message.new(
      sender: current_user,
      receiver: @friend,
      content: params[:content]
    )

    if message.save
      Rails.cache.delete("user_#{current_user.id}_conversations")
      Rails.cache.delete("user_#{@friend.id}_conversations")

      # Pusher로 실시간 알림
      Pusher.trigger(
        "private-messages-#{@friend.id}",
        "new-message",
        {
          id: message.id,
          sender_id: current_user.id,
          sender_name: current_user.name,
          content: message.content,
          created_at: message.created_at.iso8601
        }
      )

      # 배달 확인
      Pusher.trigger(
        "private-messages-#{current_user.id}",
        "message-delivered",
        { id: message.id, delivered_at: Time.current.iso8601 }
      )

      # 백그라운드 푸시 알림 전송
      begin
        preview = message.content.truncate(50)
        PushNotificationService.send_message_notification(@friend, current_user, preview)
      rescue => e
        Rails.logger.error "[Messages] Push notification failed: #{e.message}"
      end

      render json: {
        success: true,
        message: message_json(message)
      }
    else
      render json: { success: false, error: message.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  # 타이핑 인디케이터
  def typing
    Pusher.trigger(
      "private-messages-#{@friend.id}",
      "typing",
      {
        sender_id: current_user.id,
        sender_name: current_user.name
      }
    )

    render json: { success: true }
  end

  # 메시지 검색
  def search
    query = params[:q].to_s.strip
    if query.length < 2
      return render json: { results: [] }
    end

    messages = Message.where(
      "(sender_id = :uid OR receiver_id = :uid) AND content LIKE :q",
      uid: current_user.id, q: "%#{query}%"
    ).order(created_at: :desc).limit(50).includes(:sender, :receiver)

    results = messages.map do |msg|
      friend = msg.sender_id == current_user.id ? msg.receiver : msg.sender
      {
        id: msg.id,
        content: msg.content,
        sender_name: msg.sender == current_user ? "나" : msg.sender.name,
        friend_id: friend.id,
        friend_name: friend.name,
        created_at: msg.created_at.iso8601
      }
    end

    render json: { results: results }
  end

  # 리액션 토글
  def react
    message = Message.find(params[:id])

    unless message.sender_id == current_user.id || message.receiver_id == current_user.id
      return render json: { success: false, error: "권한이 없습니다" }, status: :forbidden
    end

    emoji = params[:emoji].to_s.strip
    return render json: { success: false, error: "이모지가 필요합니다" }, status: :bad_request if emoji.blank?

    reactions = message.reactions || {}
    user_ids = reactions[emoji] || []

    if user_ids.include?(current_user.id)
      user_ids.delete(current_user.id)
    else
      user_ids << current_user.id
    end

    if user_ids.empty?
      reactions.delete(emoji)
    else
      reactions[emoji] = user_ids
    end

    message.update!(reactions: reactions)

    # 상대방에게 알림
    other_user_id = message.sender_id == current_user.id ? message.receiver_id : message.sender_id
    Pusher.trigger(
      "private-messages-#{other_user_id}",
      "reaction-update",
      {
        message_id: message.id,
        reactions: reactions,
        user_id: current_user.id,
        emoji: emoji
      }
    )

    render json: { success: true, reactions: reactions }
  end

  # 파일 업로드
  def upload
    friend = User.find(params[:friend_id])

    unless current_user.friend_with?(friend)
      return render json: { success: false, error: "친구만 파일을 보낼 수 있습니다" }, status: :forbidden
    end

    if current_user.blocked?(friend)
      return render json: { success: false, error: "차단된 사용자입니다" }, status: :forbidden
    end

    file = params[:file]
    unless file
      return render json: { success: false, error: "파일이 필요합니다" }, status: :bad_request
    end

    # 10MB 제한
    if file.size > 10.megabytes
      return render json: { success: false, error: "파일 크기는 10MB 이하여야 합니다" }, status: :unprocessable_entity
    end

    # 파일 저장 — 디스크 파일명은 서버가 생성 (경로조작 차단)
    ext = sanitize_extension(file.original_filename)
    filename = ext ? "#{SecureRandom.hex(8)}.#{ext}" : SecureRandom.hex(8)
    filepath = Rails.root.join("storage", "uploads", filename)
    FileUtils.mkdir_p(filepath.dirname)
    File.open(filepath, "wb") { |f| f.write(file.read) }

    attachment_url = "/storage/uploads/#{filename}"
    attachment_type = file.content_type&.start_with?("image") ? "image" : "file"
    attachment_name = file.original_filename

    message = Message.new(
      sender: current_user,
      receiver: friend,
      content: params[:content].presence || attachment_name,
      attachment_url: attachment_url,
      attachment_type: attachment_type,
      attachment_name: attachment_name
    )

    if message.save
      Rails.cache.delete("user_#{current_user.id}_conversations")
      Rails.cache.delete("user_#{friend.id}_conversations")

      Pusher.trigger(
        "private-messages-#{friend.id}",
        "new-message",
        {
          id: message.id,
          sender_id: current_user.id,
          sender_name: current_user.name,
          content: message.content,
          attachment_url: message.attachment_url,
          attachment_type: message.attachment_type,
          attachment_name: message.attachment_name,
          created_at: message.created_at.iso8601
        }
      )

      render json: { success: true, message: message_json(message) }
    else
      render json: { success: false, error: message.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  private

  def set_friend
    @friend = User.find(params[:friend_id] || params[:id])
  rescue ActiveRecord::RecordNotFound
    redirect_to messages_path, alert: "사용자를 찾을 수 없습니다"
  end

  def message_json(message)
    {
      id: message.id,
      content: message.content,
      sender_id: message.sender_id,
      created_at: message.created_at.iso8601,
      read_at: message.read_at&.iso8601,
      reactions: message.reactions || {},
      attachment_url: message.attachment_url,
      attachment_type: message.attachment_type,
      attachment_name: message.attachment_name
    }
  end

  # 업로드 파일의 확장자만 안전하게 추출 (경로 구분자/이상 확장자 제거)
  def sanitize_extension(filename)
    return nil if filename.blank?
    safe_name = File.basename(filename.to_s.gsub(/[\/\\]/, ""))
    extension = File.extname(safe_name).delete_prefix(".")
    extension.match?(/\A[a-zA-Z0-9]+\z/) ? extension.downcase : nil
  end
end
