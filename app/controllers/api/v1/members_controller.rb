module Api
  module V1
    class MembersController < BaseController
      before_action :set_server
      before_action :authorize_member!
      before_action :set_member, only: [:show, :update, :destroy]
      before_action :authorize_manage!, only: [:update, :destroy]

      def index
        members = @server.server_members.includes(:user, :roles)

        # 검색
        if params[:query].present?
          members = members.joins(:user).where(
            'users.username ILIKE :q OR users.nickname ILIKE :q',
            q: "%#{params[:query]}%"
          )
        end

        limit = [params[:limit]&.to_i || 100, 1000].min
        members = members.limit(limit)

        render json: members.map { |m| member_json(m) }
      end

      def show
        render json: member_json(@member)
      end

      def update
        # 닉네임 변경
        if params[:nick].present?
          @member.update(nickname: params[:nick])
        end

        # 역할 변경
        if params[:roles].present?
          new_roles = @server.roles.where(id: params[:roles])
          @member.roles = new_roles
        end

        render json: member_json(@member)
      end

      def destroy
        user = current_user || current_bot&.owner

        if @member.user_id == @server.owner_id
          return render json: { error: 'Cannot kick the server owner' }, status: :forbidden
        end

        if @member.user_id == user&.id
          return render json: { error: 'Cannot kick yourself' }, status: :forbidden
        end

        @member.destroy
        head :no_content
      end

      private

      def set_server
        @server = Server.find_by(id: params[:server_id])
        render json: { error: 'Server not found' }, status: :not_found unless @server
      end

      def set_member
        @member = @server.server_members.includes(:user, :roles).find_by(user_id: params[:id]) ||
                  @server.server_members.includes(:user, :roles).find_by(id: params[:id])
        render json: { error: 'Member not found' }, status: :not_found unless @member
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
        unless member&.has_permission?(:kick_members) || @server.owner_id == user&.id
          render json: { error: 'Missing permissions' }, status: :forbidden
        end
      end

      def member_json(member)
        {
          user: {
            id: member.user.id,
            username: member.user.username,
            avatar: member.user.avatar_url
          },
          nick: member.nickname,
          roles: member.roles.pluck(:id),
          joined_at: member.created_at.iso8601
        }
      end
    end
  end
end
