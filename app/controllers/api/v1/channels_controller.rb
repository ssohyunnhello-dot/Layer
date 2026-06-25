module Api
  module V1
    class ChannelsController < BaseController
      before_action :set_server
      before_action :authorize_member!
      before_action :set_channel, only: [:show, :update, :destroy]
      before_action :authorize_manage!, only: [:create, :update, :destroy]

      def index
        channels = @server.server_channels.order(:position)
        render json: channels.map { |c| channel_json(c) }
      end

      def show
        render json: channel_json(@channel)
      end

      def create
        @channel = @server.server_channels.build(channel_params)
        @channel.position = @server.server_channels.maximum(:position).to_i + 1

        if @channel.save
          render json: channel_json(@channel), status: :created
        else
          render json: { error: @channel.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def update
        if @channel.update(channel_params)
          render json: channel_json(@channel)
        else
          render json: { error: @channel.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def destroy
        @channel.destroy
        head :no_content
      end

      private

      def set_server
        @server = Server.find_by(id: params[:server_id])
        render json: { error: 'Server not found' }, status: :not_found unless @server
      end

      def set_channel
        @channel = @server.server_channels.find_by(id: params[:id])
        render json: { error: 'Channel not found' }, status: :not_found unless @channel
      end

      def authorize_member!
        user = current_user || current_bot&.owner
        unless @server&.member?(user) || current_bot&.servers&.include?(@server)
          render json: { error: 'Not a member of this server' }, status: :forbidden
        end
      end

      def authorize_manage!
        user = current_user || current_bot&.owner
        member = @server.server_members.find_by(user: user)
        unless member&.has_permission?(:manage_channels) || @server.owner_id == user&.id
          render json: { error: 'Missing permissions' }, status: :forbidden
        end
      end

      def channel_params
        params.permit(:name, :topic, :channel_type, :category_id, :position, :nsfw, :slowmode_delay, :bitrate, :user_limit)
      end

      def channel_json(channel)
        {
          id: channel.id,
          name: channel.name,
          type: channel.channel_type == 'voice' ? 2 : 0, # Discord API 호환
          topic: channel.topic,
          position: channel.position,
          nsfw: channel.nsfw,
          category_id: channel.category_id,
          slowmode_delay: channel.slowmode_delay,
          bitrate: channel.bitrate,
          user_limit: channel.user_limit
        }
      end
    end
  end
end
