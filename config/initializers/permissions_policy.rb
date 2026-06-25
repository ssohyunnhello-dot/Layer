# Permissions-Policy 헤더 설정
# WebRTC 기능(영상/음성 통화, 화면 공유)에 필요한 권한만 same-origin(self)에 허용하고,
# 사용하지 않는 강력한 브라우저 기능은 전면 차단한다.
Rails.application.config.permissions_policy do |policy|
  # WebRTC: 카메라/마이크/화면공유는 자기 출처에서만 허용
  policy.camera          :self
  policy.microphone      :self
  policy.display_capture :self
  policy.fullscreen      :self

  # 사용하지 않는 기능은 완전 차단 (:none = 모든 출처 거부)
  policy.geolocation :none
  policy.payment     :none
  policy.usb         :none
end
