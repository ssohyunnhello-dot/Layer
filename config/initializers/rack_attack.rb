# frozen_string_literal: true

# Rack::Attack 설정
# Rate Limiting 및 요청 제한을 통한 보안 강화

# 테스트 환경에서는 Rack::Attack 비활성화
if Rails.env.test?
  Rack::Attack.enabled = false
end

class Rack::Attack
  ### Configure Cache ###
  # Rails.cache를 사용하여 요청 횟수 추적
  Rack::Attack.cache.store = ActiveSupport::Cache::MemoryStore.new

  ### Throttle Spammy Clients ###
  # IP당 전체 요청 제한 (분당 300회)
  throttle("req/ip", limit: 300, period: 1.minute) do |req|
    req.ip unless req.path.start_with?("/assets")
  end

  ### Prevent Brute-Force Login Attacks ###
  # 로그인 시도 제한 (IP당 분당 5회)
  throttle("logins/ip", limit: 5, period: 1.minute) do |req|
    if req.path == "/login" && req.post?
      req.ip
    end
  end

  # 로그인 시도 제한 (이메일당 분당 5회)
  throttle("logins/email", limit: 5, period: 1.minute) do |req|
    if req.path == "/login" && req.post?
      # 이메일 파라미터 정규화 (소문자, 공백 제거)
      req.params["email"].to_s.downcase.gsub(/\s+/, "").presence
    end
  end

  ### Prevent Brute-Force Signup Attacks ###
  # 회원가입 시도 제한 (IP당 시간당 10회)
  throttle("signups/ip", limit: 10, period: 1.hour) do |req|
    if req.path == "/signup" && req.post?
      req.ip
    end
  end

  ### API Rate Limiting ###
  # API 엔드포인트 제한 (IP당 분당 60회)
  throttle("api/ip", limit: 60, period: 1.minute) do |req|
    if req.path.start_with?("/voice/", "/video/", "/screen_share/", "/messages/", "/friendships/")
      req.ip
    end
  end

  ### Password Reset Rate Limiting ###
  # 비밀번호 관련 요청 제한 (IP당 시간당 5회)
  throttle("password/ip", limit: 5, period: 1.hour) do |req|
    if req.path.start_with?("/settings/change_password", "/settings/verify_identity") && req.post?
      req.ip
    end
  end

  ### Friend Request Rate Limiting ###
  # 친구 요청 제한 (IP당 분당 20회)
  throttle("friend_requests/ip", limit: 20, period: 1.minute) do |req|
    if req.path == "/friendships" && req.post?
      req.ip
    end
  end

  ### Message Rate Limiting ###
  # 메시지 전송 제한 (IP당 분당 30회)
  throttle("messages/ip", limit: 30, period: 1.minute) do |req|
    if req.path.match?(/^\/messages\/\d+$/) && req.post?
      req.ip
    end
  end

  ### Voice/Video Call Request Rate Limiting ###
  # 통화 요청 제한 (IP당 분당 10회)
  throttle("call_requests/ip", limit: 10, period: 1.minute) do |req|
    if (req.path == "/voice/request" || req.path == "/video/request") && req.post?
      req.ip
    end
  end

  ### Admin Upload Rate Limiting ###
  # 관리자 업로드 제한 (IP당 분당 10회)
  throttle("admin_uploads/ip", limit: 10, period: 1.minute) do |req|
    if req.path.start_with?("/admin/upload") && req.post?
      req.ip
    end
  end

  ### Blocklists ###
  # 악의적인 요청 차단 (SQL Injection 시도 등)
  blocklist("fail2ban/sql_injection") do |req|
    # SQL Injection 패턴 감지
    Rack::Attack::Fail2Ban.filter("sql_injection:#{req.ip}", maxretry: 3, findtime: 10.minutes, bantime: 1.hour) do
      CGI.unescape(req.query_string.to_s).match?(/(\bUNION\b|\bSELECT\b|\bDROP\b|\bDELETE\b|\bINSERT\b|\bUPDATE\b)/i) ||
        req.path.match?(/(\bUNION\b|\bSELECT\b|\bDROP\b|\bDELETE\b|\bINSERT\b|\bUPDATE\b)/i)
    end
  end

  # Path Traversal 시도 차단
  blocklist("fail2ban/path_traversal") do |req|
    Rack::Attack::Fail2Ban.filter("path_traversal:#{req.ip}", maxretry: 3, findtime: 10.minutes, bantime: 1.hour) do
      req.path.include?("..") || req.path.include?("%2e%2e")
    end
  end

  ### Custom Responses ###
  # 제한 초과 시 응답
  self.throttled_responder = lambda do |request|
    match_data = request.env["rack.attack.match_data"]
    now = match_data[:epoch_time]

    headers = {
      "Content-Type" => "application/json",
      "Retry-After" => (match_data[:period] - (now % match_data[:period])).to_s
    }

    body = {
      error: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.",
      retry_after: headers["Retry-After"].to_i
    }.to_json

    [429, headers, [body]]
  end

  # 차단 시 응답
  self.blocklisted_responder = lambda do |request|
    headers = { "Content-Type" => "application/json" }
    body = { error: "접근이 차단되었습니다." }.to_json

    [403, headers, [body]]
  end
end

# 로깅 설정 (개발 환경에서 유용)
ActiveSupport::Notifications.subscribe("throttle.rack_attack") do |_name, _start, _finish, _id, payload|
  Rails.logger.warn "[Rack::Attack] Throttled #{payload[:request].ip} - #{payload[:request].path}"
end

ActiveSupport::Notifications.subscribe("blocklist.rack_attack") do |_name, _start, _finish, _id, payload|
  Rails.logger.warn "[Rack::Attack] Blocked #{payload[:request].ip} - #{payload[:request].path}"
end
