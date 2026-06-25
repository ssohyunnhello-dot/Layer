module Api
  module V1
    class RolesController < BaseController
      before_action :set_server
      before_action :authorize_member!
      before_action :set_role, only: [:show, :update, :destroy]
      before_action :authorize_manage!, only: [:create, :update, :destroy]

      def index
        roles = @server.roles.order(position: :desc)
        render json: roles.map { |r| role_json(r) }
      end

      def show
        render json: role_json(@role)
      end

      def create
        @role = @server.roles.build(role_params)
        @role.position = @server.roles.maximum(:position).to_i + 1

        if @role.save
          render json: role_json(@role), status: :created
        else
          render json: { error: @role.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def update
        if @role.update(role_params)
          render json: role_json(@role)
        else
          render json: { error: @role.errors.full_messages.first }, status: :unprocessable_entity
        end
      end

      def destroy
        if @role.name == '@everyone'
          return render json: { error: 'Cannot delete @everyone role' }, status: :forbidden
        end

        @role.destroy
        head :no_content
      end

      private

      def set_server
        @server = Server.find_by(id: params[:server_id])
        render json: { error: 'Server not found' }, status: :not_found unless @server
      end

      def set_role
        @role = @server.roles.find_by(id: params[:id])
        render json: { error: 'Role not found' }, status: :not_found unless @role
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
        unless member&.has_permission?(:manage_roles) || @server.owner_id == user&.id
          render json: { error: 'Missing permissions' }, status: :forbidden
        end
      end

      def role_params
        params.permit(:name, :color, :permissions, :hoist, :mentionable, :position)
      end

      def role_json(role)
        {
          id: role.id,
          name: role.name,
          color: role.color.to_i,
          hoist: role.hoist,
          position: role.position,
          permissions: role.permissions.to_s,
          mentionable: role.mentionable
        }
      end
    end
  end
end
