module Api
  module V1
    class BaseController < ActionController::API
      include ActionController::HttpAuthentication::Token::ControllerMethods

      before_action :authenticate_request!
      before_action :rate_limit!

      protected

      attr_reader :current_user, :current_bot, :current_application

      def authenticate_request!
        # Bearer 토큰 인증
        authenticate_with_http_token do |token, options|
          # Bot 토큰 확인
          if token.include?('.')
            @current_bot = Bot.find_by(token: token)
            return true if @current_bot
          end

          # OAuth 액세스 토큰 확인
          oauth_token = OauthAccessToken.find_by(token: token)
          if oauth_token && oauth_token.expires_at > Time.current && oauth_token.revoked_at.nil?
            @current_user = oauth_token.user
            @current_application = oauth_token.api_application
            return true
          end

          # 사용자 API 키 확인
          key_hash = Digest::SHA256.hexdigest(token)
          api_key = UserApiKey.find_by(key_hash: key_hash)
          if api_key && (api_key.expires_at.nil? || api_key.expires_at > Time.current)
            api_key.touch(:last_used_at)
            @current_user = api_key.user
            return true
          end
        end

        render json: { error: 'Unauthorized' }, status: :unauthorized
      end

      def rate_limit!
        client_id = @current_application&.client_id || request.remote_ip
        key = "api_rate_limit:#{client_id}"

        count = Rails.cache.increment(key, 1, expires_in: 1.minute, initial: 0)

        # 분당 60 요청 제한
        if count > 60
          response.headers['X-RateLimit-Limit'] = '60'
          response.headers['X-RateLimit-Remaining'] = '0'
          response.headers['Retry-After'] = '60'
          render json: { error: 'Rate limit exceeded' }, status: :too_many_requests
        else
          response.headers['X-RateLimit-Limit'] = '60'
          response.headers['X-RateLimit-Remaining'] = (60 - count).to_s
        end
      end

      def log_request
        ApiRequestLog.create(
          client_id: @current_application&.client_id,
          endpoint: request.path,
          method: request.method,
          status_code: response.status,
          ip_address: request.remote_ip,
          requested_at: Time.current
        )
      end

      def require_scope(scope)
        unless has_scope?(scope)
          render json: { error: "Missing required scope: #{scope}" }, status: :forbidden
        end
      end

      def has_scope?(scope)
        return true if @current_bot # Bots have full access
        return false unless @current_application

        token = OauthAccessToken.find_by(
          api_application: @current_application,
          user: @current_user
        )
        return false unless token

        token.scopes.to_s.split(' ').include?(scope)
      end
    end
  end
end
