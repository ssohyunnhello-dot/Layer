class CallQualityMetric < ApplicationRecord
  belongs_to :user

  validates :call_type, presence: true, inclusion: { in: %w[voice video screen_share] }
  validates :call_id, presence: true

  scope :recent, -> { where('recorded_at > ?', 24.hours.ago) }
  scope :by_call, ->(call_id) { where(call_id: call_id) }
  scope :by_type, ->(type) { where(call_type: type) }

  def quality_score
    # 품질 점수 계산 (0-100)
    score = 100

    # RTT 점수 (0-100ms: 좋음, 100-300ms: 보통, 300ms+: 나쁨)
    if rtt_ms.present?
      score -= case rtt_ms
               when 0..100 then 0
               when 100..300 then 15
               else 30
               end
    end

    # 지터 점수 (0-30ms: 좋음, 30-100ms: 보통, 100ms+: 나쁨)
    if jitter_ms.present?
      score -= case jitter_ms
               when 0..30 then 0
               when 30..100 then 15
               else 25
               end
    end

    # 패킷 손실 점수 (0-1%: 좋음, 1-5%: 보통, 5%+: 나쁨)
    if packet_loss_percent.present?
      score -= case packet_loss_percent
               when 0..1 then 0
               when 1..5 then 20
               else 35
               end
    end

    [score, 0].max
  end

  def quality_level
    case quality_score
    when 80..100 then :excellent
    when 60..79 then :good
    when 40..59 then :fair
    else :poor
    end
  end

  def as_json(options = {})
    {
      id: id,
      call_id: call_id,
      call_type: call_type,
      rtt_ms: rtt_ms,
      jitter_ms: jitter_ms,
      packet_loss_percent: packet_loss_percent,
      audio_bitrate: audio_bitrate,
      video_bitrate: video_bitrate,
      video_width: video_width,
      video_height: video_height,
      video_fps: video_fps,
      quality_score: quality_score,
      quality_level: quality_level,
      recorded_at: recorded_at&.iso8601
    }
  end
end
