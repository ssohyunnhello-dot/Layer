require 'net/http'
require 'json'
require 'openssl'
require 'base64'

class PushNotificationService
  class << self
    # 특정 사용자에게 푸시 알림 전송
    def send_to_user(user, title, body, data = {})
      subscriptions = user.push_subscriptions
      return 0 if subscriptions.empty?

      sent_count = 0
      failed_endpoints = []

      subscriptions.each do |subscription|
        result = send_notification(subscription, title, body, data)
        if result
          sent_count += 1
        else
          failed_endpoints << subscription.endpoint
        end
      end

      # 실패한 구독 삭제 (만료된 구독)
      PushSubscription.where(endpoint: failed_endpoints).destroy_all if failed_endpoints.any?

      sent_count
    end

    # 음성 통화 알림 전송
    def send_incoming_call_notification(callee, caller_user, channel_name, request_id = nil)
      caller_name = caller_user.display_name(callee)
      title = "📞 음성 통화"
      body = "#{caller_name}님이 통화를 요청합니다"
      data = {
        type: "incoming_call",
        caller_id: caller_user.id,
        caller_name: caller_name,
        channel_name: channel_name,
        request_id: request_id,
        url: "/voice",
        acceptUrl: "/voice",
        rejectUrl: request_id ? "/voice/respond?request_id=#{request_id}&accepted=false" : nil
      }

      send_to_user(callee, title, body, data)
    end

    # 화상 통화 알림 전송
    def send_video_call_notification(callee, caller_user, request_id = nil, room_id = nil)
      caller_name = caller_user.display_name(callee)
      title = "📹 화상 통화"
      body = "#{caller_name}님이 화상 통화를 요청합니다"
      data = {
        type: "video_call",
        caller_id: caller_user.id,
        caller_name: caller_name,
        request_id: request_id,
        room_id: room_id,
        url: "/video",
        acceptUrl: room_id ? "/video/room/#{room_id}" : "/video",
        rejectUrl: request_id ? "/video/respond?request_id=#{request_id}&accepted=false" : nil
      }

      send_to_user(callee, title, body, data)
    end

    # 화면 공유 알림 전송
    def send_screen_share_notification(callee, caller_user, request_id = nil, room_id = nil)
      caller_name = caller_user.display_name(callee)
      title = "🖥️ 화면 공유"
      body = "#{caller_name}님이 화면 공유를 요청합니다"
      data = {
        type: "screen_share_call",
        caller_id: caller_user.id,
        caller_name: caller_name,
        request_id: request_id,
        room_id: room_id,
        url: "/screen_share",
        acceptUrl: room_id ? "/screen_share/room/#{room_id}" : "/screen_share",
        rejectUrl: request_id ? "/screen_share/respond?request_id=#{request_id}&accepted=false" : nil
      }

      send_to_user(callee, title, body, data)
    end

    # 메시지 알림 전송
    def send_message_notification(receiver, sender, message_preview)
      sender_name = sender.display_name(receiver)
      title = "💬 새 메시지"
      body = "#{sender_name}: #{message_preview}"
      data = {
        type: "message",
        sender_id: sender.id,
        sender_name: sender_name,
        url: "/messages/#{sender.id}"
      }

      send_to_user(receiver, title, body, data)
    end

    # 친구 요청 알림 전송
    def send_friend_request_notification(receiver, sender)
      sender_name = sender.display_name(receiver)
      title = "👋 친구 요청"
      body = "#{sender_name}님이 친구 요청을 보냈습니다"
      data = {
        type: "friend_request",
        sender_id: sender.id,
        sender_name: sender_name,
        url: "/friends"
      }

      send_to_user(receiver, title, body, data)
    end

    private

    # 개별 구독에 푸시 알림 전송
    def send_notification(subscription, title, body, data)
      vapid_private_key = ENV['VAPID_PRIVATE_KEY']
      vapid_public_key = ENV['VAPID_PUBLIC_KEY']

      if vapid_private_key.blank? || vapid_public_key.blank?
        Rails.logger.warn "[PushNotification] VAPID keys not configured"
        return false
      end

      payload = {
        title: title,
        body: body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'voice-call',
        requireInteraction: true,
        vibrate: [200, 100, 200, 100, 200],
        data: data,
        actions: data[:type] == 'incoming_call' ? [
          { action: 'accept', title: '수락' },
          { action: 'reject', title: '거절' }
        ] : []
      }.to_json

      begin
        # Web Push 전송 (web-push gem 사용 시)
        if defined?(WebPush)
          WebPush.payload_send(
            message: payload,
            endpoint: subscription.endpoint,
            p256dh: subscription.p256dh,
            auth: subscription.auth,
            vapid: {
              subject: 'mailto:admin@example.com',
              public_key: vapid_public_key,
              private_key: vapid_private_key
            }
          )
          true
        else
          # web-push gem 미설치 시 로그 출력
          Rails.logger.info "[PushNotification] Would send to #{subscription.endpoint}: #{title} - #{body}"
          true
        end
      rescue WebPush::ExpiredSubscription, WebPush::InvalidSubscription
        Rails.logger.info "[PushNotification] Subscription expired: #{subscription.endpoint}"
        false
      rescue => e
        Rails.logger.error "[PushNotification] Failed to send: #{e.message}"
        false
      end
    end
  end
end
