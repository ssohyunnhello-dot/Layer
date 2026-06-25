class FeedbackComment < ApplicationRecord
  belongs_to :feedback
  belongs_to :user

  validates :content, presence: true, length: { maximum: 1000 }

  scope :recent, -> { order(created_at: :asc) }
end
