class FeedbackVote < ApplicationRecord
  belongs_to :feedback, counter_cache: false
  belongs_to :user

  validates :vote_type, inclusion: { in: %w[up down] }
  validates :user_id, uniqueness: { scope: :feedback_id, message: "이미 투표했습니다" }

  after_save :update_counters
  after_destroy :update_counters

  private

  def update_counters
    feedback.update_columns(
      upvotes_count: feedback.feedback_votes.where(vote_type: "up").count,
      downvotes_count: feedback.feedback_votes.where(vote_type: "down").count
    )
  end
end
