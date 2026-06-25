class CreateCallQualityMetrics < ActiveRecord::Migration[8.0]
  def change
    # 통화 품질 메트릭 저장
    create_table :call_quality_metrics do |t|
      t.references :user, null: false, foreign_key: true
      t.string :call_type  # voice, video, screen_share
      t.string :room_id

      # 네트워크 품질
      t.float :round_trip_time       # RTT (ms)
      t.float :jitter                # 지터 (ms)
      t.float :packet_loss_rate      # 패킷 손실률 (%)
      t.integer :packets_sent
      t.integer :packets_received
      t.integer :packets_lost

      # 비디오 품질
      t.integer :video_width
      t.integer :video_height
      t.integer :frames_per_second
      t.integer :frames_dropped
      t.integer :video_bitrate       # bps

      # 오디오 품질
      t.integer :audio_bitrate       # bps
      t.float :audio_level           # 0-1
      t.integer :audio_jitter_buffer # ms

      # 연결 정보
      t.string :local_candidate_type   # host, srflx, relay
      t.string :remote_candidate_type
      t.string :transport_protocol     # udp, tcp
      t.string :ice_state
      t.string :connection_state

      # 품질 점수 (계산된 값)
      t.float :quality_score          # 0-100

      t.datetime :recorded_at
      t.timestamps
    end

    add_index :call_quality_metrics, [:user_id, :recorded_at]
    add_index :call_quality_metrics, [:room_id, :recorded_at]

    # 사용자 통화 설정 (노이즈 캔슬링, VAD 등)
    create_table :user_call_settings do |t|
      t.references :user, null: false, foreign_key: true, index: { unique: true }

      # 노이즈 캔슬링
      t.boolean :noise_cancellation, default: true
      t.integer :noise_cancellation_level, default: 2  # 1-3

      # 에코 제거
      t.boolean :echo_cancellation, default: true

      # 자동 게인 컨트롤
      t.boolean :auto_gain_control, default: true

      # VAD (Voice Activity Detection)
      t.boolean :vad_enabled, default: true
      t.integer :vad_threshold, default: -50  # dB

      # 푸시투토크
      t.boolean :push_to_talk, default: false
      t.string :ptt_key, default: 'Space'

      # 입출력 장치
      t.string :input_device_id
      t.string :output_device_id
      t.string :video_device_id

      # 볼륨
      t.integer :input_volume, default: 100
      t.integer :output_volume, default: 100

      # 비디오 설정
      t.string :video_quality, default: 'auto'  # auto, 1080p, 720p, 480p
      t.boolean :hardware_acceleration, default: true

      # 가상 배경
      t.boolean :virtual_background_enabled, default: false
      t.string :virtual_background_type, default: 'blur'  # blur, image, none
      t.string :virtual_background_url
      t.integer :blur_strength, default: 10

      # E2EE
      t.boolean :e2ee_enabled, default: false

      t.timestamps
    end
  end
end
