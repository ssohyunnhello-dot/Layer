module Api
  module V1
    class MessagesController < BaseController
      before_action :set_channel
      before_action :authorize_member!
      before_action :set_message, only: [:update, :destroy]

      def index
        messages = @channel.messages.includes(:author).order(created_at: :desc)

        # 페이지네이션 (Discord API 호환)
        if params[:before].present?
          messages = messages.where('id < ?', params[:before])
        end

        if params[:after].present?
          messages = messages.where('id > ?', params[:after])
        end

        limit = [params[:limit]&.to_i || 50, 100].min
        messages = messages.limit(limit)

        render json: messages.reverse.map { |m| message_json(m) }
      end

      def create
        @message = @channel.messages.build(
          content: params[:content],
          author: current_user || current_bot&.owner
        )

        if @message.save
          # Pusher로 실시간 전송
          begin
            Pusher.trigger(
              "server-channel-#{@channel.id}",
              "new-message",
              { message: message_json(@message) }
            )
          rescue => e
            Rails.logger.error "[API Messages] Pusher error: #{e.message}"
          end

          render json: message_json(@message), status: :created
        else
          render json: { error: @message.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def update
        unless @message.author_id == (current_user&.id || current_bot&.owner_id)
          return render json: { error: 'Cannot edit messages from other users' }, status: :forbidden
        end

        if @message.update(content: params[:content], edited: true)
          begin
            Pusher.trigger(
              "server-channel-#{@channel.id}",
              "message-updated",
              { message: message_json(@message) }
            )
          rescue => e
            Rails.logger.error "[API Messages] Pusher error: #{e.message}"
          end

          render json: message_json(@message)
        else
          render json: { error: @message.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def destroy
        user = current_user || current_bot&.owner
        member = @server.server_members.find_by(user: user)
        can_delete = @message.author_id == user&.id ||
                     member&.has_permission?(:manage_messages) ||
                     @server.owner_id == user&.id

        unless can_delete
          return render json: { error: 'Missing permissions' }, status: :forbidden
        end

        @message.destroy

        begin
          Pusher.trigger(
            "server-channel-#{@channel.id}",
            "message-deleted",
            { id: @message.id, channel_id: @channel.id }
          )
        rescue => e
          Rails.logger.error "[API Messages] Pusher error: #{e.message}"
        end

        head :no_content
      end

      private

      def set_channel
        @channel = ServerChannel.find_by(id: params[:channel_id])
        unless @channel
          return render json: { error: 'Channel not found' }, status: :not_found
        end
        @server = @channel.server
      end

      def set_message
        @message = @channel.messages.find_by(id: params[:id])
        render json: { error: 'Message not found' }, status: :not_found unless @message
      end

      def authorize_member!
        user = current_user || current_bot&.owner
        unless @server&.member?(user) || current_bot&.servers&.include?(@server)
          render json: { error: 'Not a member of this server' }, status: :forbidden
        end
      end

      def message_json(message)
        {
          id: message.id,
          content: message.content,
          channel_id: message.channel_id,
          author: {
            id: message.author.id,
            username: message.author.username,
            avatar: message.author.avatar_url
          },
          timestamp: message.created_at.iso8601,
          edited_timestamp: message.edited ? message.updated_at.iso8601 : nil
        }
      end
    end
  end
end
