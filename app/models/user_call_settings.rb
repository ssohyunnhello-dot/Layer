class UserCallSettings < ApplicationRecord
  belongs_to :user

  validates :noise_cancellation_level, inclusion: { in: 1..3 }
  validates :vad_threshold, inclusion: { in: -100..0 }
  validates :input_volume, inclusion: { in: 0..200 }
  validates :output_volume, inclusion: { in: 0..200 }
  validates :blur_strength, inclusion: { in: 1..20 }
  validates :video_quality, inclusion: { in: %w[auto 1080p 720p 480p 360p] }
  validates :virtual_background_type, inclusion: { in: %w[none blur image] }

  # 기본 설정으로 사용자 설정 생성
  def self.find_or_create_for(user)
    find_or_create_by!(user: user)
  end

  # 설정을 JSON으로 내보내기 (클라이언트용)
  def to_client_json
    {
      noiseCancellation: noise_cancellation,
      noiseCancellationLevel: noise_cancellation_level,
      echoCancellation: echo_cancellation,
      autoGainControl: auto_gain_control,
      vadEnabled: vad_enabled,
      vadThreshold: vad_threshold,
      pushToTalk: push_to_talk,
      pttKey: ptt_key,
      inputDeviceId: input_device_id,
      outputDeviceId: output_device_id,
      videoDeviceId: video_device_id,
      inputVolume: input_volume,
      outputVolume: output_volume,
      videoQuality: video_quality,
      hardwareAcceleration: hardware_acceleration,
      virtualBackgroundEnabled: virtual_background_enabled,
      virtualBackgroundType: virtual_background_type,
      virtualBackgroundUrl: virtual_background_url,
      blurStrength: blur_strength,
      e2eeEnabled: e2ee_enabled
    }
  end
end
