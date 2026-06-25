module Api
  module V1
    class OauthController < ActionController::API
      # OAuth 토큰 교환
      def token
        grant_type = params[:grant_type]

        case grant_type
        when 'authorization_code'
          handle_authorization_code
        when 'refresh_token'
          handle_refresh_token
        when 'client_credentials'
          handle_client_credentials
        else
          render json: { error: 'unsupported_grant_type' }, status: :bad_request
        end
      end

      # 토큰 폐기
      def revoke
        token = params[:token]
        token_type = params[:token_type_hint] || 'access_token'

        oauth_token = if token_type == 'refresh_token'
          OauthAccessToken.find_by(refresh_token: token)
        else
          OauthAccessToken.find_by(token: token)
        end

        oauth_token&.revoke!
        head :ok
      end

      private

      def handle_authorization_code
        app = authenticate_client
        return unless app

        # 인가 코드 교환 (실제 구현에서는 authorization_codes 테이블 필요)
        # 여기서는 단순화
        render json: { error: 'not_implemented' }, status: :not_implemented
      end

      def handle_refresh_token
        app = authenticate_client
        return unless app

        refresh_token = params[:refresh_token]
        old_token = OauthAccessToken.find_by(
          api_application: app,
          refresh_token: refresh_token
        )

        unless old_token && !old_token.revoked?
          return render json: { error: 'invalid_grant' }, status: :bad_request
        end

        new_token = old_token.refresh!

        render json: {
          access_token: new_token.token,
          token_type: 'Bearer',
          expires_in: 604800, # 7 days
          refresh_token: new_token.refresh_token,
          scope: new_token.scopes
        }
      end

      def handle_client_credentials
        app = authenticate_client
        return unless app

        # Client Credentials는 사용자 없이 앱 자체로 인증
        token = OauthAccessToken.create!(
          api_application: app,
          user: app.owner,
          scopes: params[:scope] || app.scopes,
          expires_at: 1.hour.from_now
        )

        render json: {
          access_token: token.token,
          token_type: 'Bearer',
          expires_in: 3600,
          scope: token.scopes
        }
      end

      def authenticate_client
        client_id = params[:client_id]
        client_secret = params[:client_secret]

        # Basic Auth도 지원
        if client_id.blank? && request.authorization
          auth = request.authorization.to_s.split(' ', 2).last
          decoded = Base64.decode64(auth)
          client_id, client_secret = decoded.split(':', 2)
        end

        app = ApiApplication.find_by(client_id: client_id)

        unless app && secret_matches?(app.client_secret, client_secret)
          render json: { error: 'invalid_client' }, status: :unauthorized
          return nil
        end

        app
      end

      # 타이밍 공격 방지를 위한 상수시간 비교.
      # secure_compare 는 길이가 다르면 예외를 던지므로,
      # 양쪽을 SHA256 으로 고정 길이 해시한 뒤 비교한다.
      def secret_matches?(expected, given)
        return false if expected.blank? || given.blank?

        ActiveSupport::SecurityUtils.secure_compare(
          Digest::SHA256.hexdigest(expected.to_s),
          Digest::SHA256.hexdigest(given.to_s)
        )
      end
    end
  end
end
