module Api
  module V1
    class UsersController < BaseController
      def me
        render json: user_json(current_user || current_bot&.owner)
      end

      def show
        user = User.find_by(id: params[:id])

        if user.nil?
          return render json: { error: 'User not found' }, status: :not_found
        end

        render json: user_json(user)
      end

      private

      def user_json(user)
        {
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          avatar_url: user.avatar_url,
          email: user == (current_user || current_bot&.owner) ? user.email : nil,
          created_at: user.created_at.iso8601,
          online: user.online?
        }
      end
    end
  end
end
