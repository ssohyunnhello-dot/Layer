module Api
  module V1
    class GatewayController < BaseController
      skip_before_action :authenticate_request!, only: [:index]
      skip_before_action :rate_limit!, only: [:index]

      def index
        # Discord API 호환 게이트웨이 정보
        # 실제로는 WebSocket 서버 URL을 반환하지만,
        # 여기서는 Pusher 정보를 대신 반환
        render json: {
          url: "wss://ws-#{ENV['PUSHER_CLUSTER'] || 'ap3'}.pusher.com/app/#{ENV['PUSHER_KEY']}",
          # 실제 Discord 스타일 WebSocket 게이트웨이 사용 시
          # url: "wss://gateway.voiceapp.com",
          shards: 1,
          session_start_limit: {
            total: 1000,
            remaining: 999,
            reset_after: 14400000,
            max_concurrency: 1
          }
        }
      end
    end
  end
end
