module Api
  module V1
    class ServersController < BaseController
      before_action :set_server, only: [:show, :update, :destroy]
      before_action :authorize_member!, only: [:show]
      before_action :authorize_admin!, only: [:update, :destroy]

      def index
        servers = current_user&.servers || current_bot&.servers || []
        render json: servers.map { |s| server_json(s) }
      end

      def show
        render json: server_json(@server)
      end

      def create
        require_scope('guilds.join')

        @server = Server.new(server_params)
        @server.owner = current_user

        if @server.save
          render json: server_json(@server), status: :created
        else
          render json: { error: @server.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def update
        if @server.update(server_params)
          render json: server_json(@server)
        else
          render json: { error: @server.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def destroy
        unless @server.owner_id == current_user&.id
          return render json: { error: 'Only server owner can delete' }, status: :forbidden
        end

        @server.destroy
        head :no_content
      end

      private

      def set_server
        @server = Server.find_by(id: params[:id])
        render json: { error: 'Server not found' }, status: :not_found unless @server
      end

      def authorize_member!
        user = current_user || current_bot&.owner
        unless @server&.member?(user) || current_bot&.servers&.include?(@server)
          render json: { error: 'Not a member of this server' }, status: :forbidden
        end
      end

      def authorize_admin!
        user = current_user || current_bot&.owner
        member = @server.server_members.find_by(user: user)
        unless member&.has_permission?(:manage_server) || @server.owner_id == user&.id
          render json: { error: 'Missing permissions' }, status: :forbidden
        end
      end

      def server_params
        params.permit(:name, :description, :icon_url, :is_public)
      end

      def server_json(server)
        {
          id: server.id,
          name: server.name,
          description: server.description,
          icon_url: server.icon_url,
          owner_id: server.owner_id,
          member_count: server.members.count,
          is_public: server.is_public,
          created_at: server.created_at.iso8601
        }
      end
    end
  end
end
