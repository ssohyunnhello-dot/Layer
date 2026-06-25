module Api
  module V1
    class WebhooksController < BaseController
      skip_before_action :authenticate_request!, only: [:execute]
      before_action :set_webhook, only: [:show, :update, :destroy, :execute]
      before_action :authorize_manage!, only: [:show, :update, :destroy]
      before_action :set_channel, only: [:create]

      def show
        render json: webhook_json(@webhook)
      end

      def create
        user = current_user || current_bot&.owner
        member = @server.server_members.find_by(user: user)
        unless member&.has_permission?(:manage_webhooks) || @server.owner_id == user&.id
          return render json: { error: 'Missing permissions' }, status: :forbidden
        end

        @webhook = @channel.webhooks.build(
          name: params[:name] || 'Captain Hook',
          avatar_url: params[:avatar],
          creator: user
        )

        if @webhook.save
          render json: webhook_json(@webhook, include_token: true), status: :created
        else
          render json: { error: @webhook.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def update
        if @webhook.update(webhook_params)
          render json: webhook_json(@webhook)
        else
          render json: { error: @webhook.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def destroy
        @webhook.destroy
        head :no_content
      end

      # 웹훅 실행 (토큰으로 인증)
      def execute
        unless @webhook && params[:token] == @webhook.token
          return render json: { error: 'Invalid webhook token' }, status: :unauthorized
        end

        content = params[:content]
        if content.blank?
          return render json: { error: 'Content is required' }, status: :bad_request
        end

        message = @webhook.channel.messages.create!(
          content: content,
          author: @webhook.creator,
          webhook_id: @webhook.id
        )

        # Pusher로 실시간 전송
        begin
          Pusher.trigger(
            "server-channel-#{@webhook.channel_id}",
            "new-message",
            {
              message: {
                id: message.id,
                content: message.content,
                channel_id: message.channel_id,
                webhook_id: @webhook.id,
                author: {
                  id: @webhook.id,
                  username: params[:username] || @webhook.name,
                  avatar: params[:avatar_url] || @webhook.avatar_url,
                  bot: true
                },
                timestamp: message.created_at.iso8601
              }
            }
          )
        rescue => e
          Rails.logger.error "[API Webhooks] Pusher error: #{e.message}"
        end

        head :no_content
      end

      private

      def set_webhook
        @webhook = Webhook.find_by(id: params[:id])
        return render json: { error: 'Webhook not found' }, status: :not_found unless @webhook
        @channel = @webhook.channel
        @server = @channel.server
      end

      def set_channel
        @channel = ServerChannel.find_by(id: params[:channel_id])
        return render json: { error: 'Channel not found' }, status: :not_found unless @channel
        @server = @channel.server
      end

      def authorize_manage!
        user = current_user || current_bot&.owner
        member = @server.server_members.find_by(user: user)
        unless member&.has_permission?(:manage_webhooks) || @server.owner_id == user&.id || @webhook.creator_id == user&.id
          render json: { error: 'Missing permissions' }, status: :forbidden
        end
      end

      def webhook_params
        params.permit(:name, :avatar)
      end

      def webhook_json(webhook, include_token: false)
        json = {
          id: webhook.id,
          name: webhook.name,
          avatar: webhook.avatar_url,
          channel_id: webhook.channel_id,
          guild_id: webhook.channel.server_id,
          user: {
            id: webhook.creator.id,
            username: webhook.creator.username
          }
        }
        json[:token] = webhook.token if include_token
        json
      end
    end
  end
end
