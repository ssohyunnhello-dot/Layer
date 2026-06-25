# frozen_string_literal: true

# Content Security Policy (CSP) 설정
# XSS 공격 방지를 위한 보안 헤더

Rails.application.configure do
  config.content_security_policy do |policy|
    # 기본 소스 정책
    policy.default_src :self, :https

    # 폰트 소스
    policy.font_src :self, :https, :data

    # 이미지 소스 (data: URI 허용 - SVG 아바타용)
    policy.img_src :self, :https, :data, :blob

    # 오브젝트 (Flash 등) 차단
    policy.object_src :none

    # 스크립트 소스
    # 보안 강화:
    #   - :https 와일드카드 제거 → 임의의 https 출처에서 스크립트 로딩 차단(self + Pusher 만 허용)
    #   - :unsafe_eval 제거 → eval / new Function 기반 코드 실행 차단
    #   - :unsafe_inline 은 현재 뷰에 인라인 이벤트 핸들러(onclick 등 222개)가 남아 있어 유지.
    #     ※ 후속 작업으로 인라인 핸들러를 addEventListener 로 옮긴 뒤 제거하고 nonce 로 전환할 것.
    policy.script_src :self, :unsafe_inline,
                      "https://*.pusher.com",
                      "https://*.pusherapp.com"

    # 스타일 소스
    policy.style_src :self, :https, :unsafe_inline

    # 연결 소스 (AJAX, WebSocket 등)
    policy.connect_src :self, :https,
                       "wss://*.pusher.com",
                       "wss://*.pusherapp.com",
                       "https://*.pusher.com",
                       "https://*.pusherapp.com"

    # 미디어 소스 (오디오, 비디오)
    policy.media_src :self, :https, :blob

    # 프레임 소스
    policy.frame_src :self, :https

    # Worker 소스 (Service Worker 등)
    policy.worker_src :self, :blob

    # 자식 소스
    policy.child_src :self, :blob

    # 폼 액션
    policy.form_action :self

    # 프레임 조상 (클릭재킹 방지)
    policy.frame_ancestors :self

    # Base URI
    policy.base_uri :self

    # CSP 위반 보고 (선택사항)
    # policy.report_uri "/csp-violation-report"
  end

  # nonce를 사용한 인라인 스크립트/스타일 허용 (선택사항)
  # config.content_security_policy_nonce_generator = ->(request) { request.session.id.to_s }
  # config.content_security_policy_nonce_directives = %w[script-src style-src]

  # 개발 환경에서는 report-only 모드 사용 (위반만 보고, 차단 안 함)
  config.content_security_policy_report_only = Rails.env.development?
end
