class CallLog < ApplicationRecord
  belongs_to :caller, class_name: 'User'
  belongs_to :callee, class_name: 'User', optional: true

  CALL_TYPES = %w[voice video screen_share].freeze
  STATUSES = %w[missed answered rejected].freeze

  validates :call_type, presence: true, inclusion: { in: CALL_TYPES }
  validates :status, presence: true, inclusion: { in: STATUSES }

  scope :for_user, ->(user_id) { where(caller_id: user_id).or(where(callee_id: user_id)) }
  scope :recent, -> { order(created_at: :desc) }

  def other_party(user)
    caller_id == user.id ? callee : caller
  end

  def formatted_duration
    return '--:--' unless duration && duration > 0
    minutes = duration / 60
    seconds = duration % 60
    format('%02d:%02d', minutes, seconds)
  end

  def call_type_korean
    case call_type
    when 'voice' then '음성'
    when 'video' then '화상'
    when 'screen_share' then '화면공유'
    else call_type
    end
  end

  def status_korean
    case status
    when 'missed' then '부재중'
    when 'answered' then '완료'
    when 'rejected' then '거절됨'
    else status
    end
  end
end
