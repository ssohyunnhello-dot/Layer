class Feedback < ApplicationRecord
  belongs_to :user, optional: true
  has_many :feedback_votes, dependent: :destroy
  has_many :feedback_comments, dependent: :destroy

  validates :title, presence: true, length: { maximum: 100 }
  validates :content, presence: true, length: { maximum: 2000 }
  validates :category, inclusion: { in: %w[bug suggestion praise complaint] }
  validates :status, inclusion: { in: %w[pending reviewing in_progress completed on_hold] }

  PER_PAGE = 15

  scope :recent, -> { order(created_at: :desc) }
  scope :popular, -> { order(upvotes_count: :desc) }
  scope :by_category, ->(cat) { where(category: cat) if cat.present? }
  scope :by_status, ->(status) { where(status: status) if status.present? }
  scope :page_number, ->(page) { limit(PER_PAGE).offset([(page.to_i - 1), 0].max * PER_PAGE) }
  scope :search, ->(q) { where("title LIKE :q OR content LIKE :q", q: "%#{q}%") if q.present? }

  def owned_by?(u)
    u && user_id == u.id
  end

  CATEGORIES = {
    "bug" => { label: "버그 신고", color: "red", icon: "bug" },
    "suggestion" => { label: "기능 제안", color: "blue", icon: "lightbulb" },
    "praise" => { label: "칭찬", color: "green", icon: "heart" },
    "complaint" => { label: "불만", color: "orange", icon: "flag" }
  }.freeze

  STATUSES = {
    "pending" => { label: "대기중", color: "gray" },
    "reviewing" => { label: "검토중", color: "blue" },
    "in_progress" => { label: "진행중", color: "yellow" },
    "completed" => { label: "반영완료", color: "green" },
    "on_hold" => { label: "보류", color: "red" }
  }.freeze

  def author_name
    if anonymous? || user.nil?
      "익명"
    else
      user.name
    end
  end

  def author_avatar
    if anonymous? || user.nil?
      nil
    else
      user.avatar_url
    end
  end

  def category_info
    CATEGORIES[category] || CATEGORIES["suggestion"]
  end

  def status_info
    STATUSES[status] || STATUSES["pending"]
  end

  def voted_by?(user, type = nil)
    return false unless user
    votes = feedback_votes.where(user: user)
    type ? votes.where(vote_type: type).exists? : votes.exists?
  end

  def score
    upvotes_count - downvotes_count
  end
end
