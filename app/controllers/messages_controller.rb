class MessagesController < ApplicationController
  before_action :require_login
  before_action :set_friend, only: [:show, :create]

  # 대화 목록 (친구별 최근 메시지)
  def index
    @conversations = current_user.friends.map do |friend|
      last_message = current_user.conversation_with(friend).last
      unread_count = current_user.unread_from(friend)
      {
        friend: friend,
        last_message: last_message,
        unread_count: unread_count
      }
    end.sort_by { |c| c[:last_message]&.created_at || Time.at(0) }.reverse

    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 특정 친구와의 대화
  def show
    unless current_user.friend_with?(@friend)
      redirect_to messages_path, alert: "친구만 메시지를 보낼 수 있습니다"
      return
    end

    @messages = current_user.conversation_with(@friend).includes(:sender, :receiver)

    # 읽지 않은 메시지 읽음 처리
    current_user.received_messages.where(sender: @friend).unread.update_all(read_at: Time.current)

    @pusher_key = ENV.fetch("PUSHER_KEY", "")
    @pusher_cluster = ENV.fetch("PUSHER_CLUSTER", "ap3")
  end

  # 메시지 전송
  def create
    unless current_user.friend_with?(@friend)
      return render json: { success: false, error: "친구만 메시지를 보낼 수 있습니다" }, status: :forbidden
    end

    message = Message.new(
      sender: current_user,
      receiver: @friend,
      content: params[:content]
    )

    if message.save
      # Pusher로 실시간 알림
      Pusher.trigger(
        "messages-#{@friend.id}",
        "new-message",
        {
          id: message.id,
          sender_id: current_user.id,
          sender_name: current_user.name,
          content: message.content,
          created_at: message.created_at.iso8601
        }
      )

      render json: {
        success: true,
        message: {
          id: message.id,
          content: message.content,
          created_at: message.created_at.iso8601
        }
      }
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
end
