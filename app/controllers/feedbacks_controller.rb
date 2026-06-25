class FeedbacksController < ApplicationController
  before_action :require_login
  before_action :set_feedback, only: [:show, :edit, :update, :destroy, :vote, :comment, :admin_reply, :update_status]

  def index
    @feedbacks = Feedback.includes(:user, :feedback_votes, :feedback_comments)
    @feedbacks = @feedbacks.by_category(params[:category]) if params[:category].present?
    @feedbacks = @feedbacks.by_status(params[:status]) if params[:status].present?
    @feedbacks = @feedbacks.search(params[:q]) if params[:q].present?

    @feedbacks = case params[:sort]
                 when "popular" then @feedbacks.popular
                 when "oldest" then @feedbacks.order(created_at: :asc)
                 else @feedbacks.recent
                 end

    base_query = Feedback.all
    base_query = base_query.by_category(params[:category]) if params[:category].present?
    base_query = base_query.search(params[:q]) if params[:q].present?
    @total_count = base_query.count

    @feedbacks = @feedbacks.page_number(params[:page].to_i)
    @categories_count = Feedback.group(:category).count
  end

  def show
    @comments = @feedback.feedback_comments.includes(:user).recent
  end

  def new
    @feedback = Feedback.new
  end

  def create
    @feedback = Feedback.new(feedback_params)
    @feedback.user = current_user

    if @feedback.save
      redirect_to feedbacks_path, notice: "피드백이 등록되었습니다."
    else
      render :new, status: :unprocessable_entity
    end
  end

  def edit
    unless @feedback.owned_by?(current_user)
      return redirect_to feedback_path(@feedback), alert: "본인의 피드백만 수정할 수 있습니다."
    end
  end

  def update
    unless @feedback.owned_by?(current_user)
      return redirect_to feedback_path(@feedback), alert: "본인의 피드백만 수정할 수 있습니다."
    end

    if @feedback.update(feedback_params)
      redirect_to feedback_path(@feedback), notice: "수정되었습니다."
    else
      render :edit, status: :unprocessable_entity
    end
  end

  def destroy
    unless @feedback.owned_by?(current_user) || current_user.admin?
      return redirect_to feedbacks_path, alert: "삭제 권한이 없습니다."
    end

    @feedback.destroy
    redirect_to feedbacks_path, notice: "삭제되었습니다."
  end

  def vote
    existing_vote = @feedback.feedback_votes.find_by(user: current_user)
    vote_type = params[:vote_type]

    if existing_vote
      if existing_vote.vote_type == vote_type
        existing_vote.destroy
        render json: { status: "removed", upvotes: @feedback.reload.upvotes_count, downvotes: @feedback.downvotes_count, score: @feedback.score }
      else
        existing_vote.update(vote_type: vote_type)
        render json: { status: "changed", upvotes: @feedback.reload.upvotes_count, downvotes: @feedback.downvotes_count, score: @feedback.score }
      end
    else
      @feedback.feedback_votes.create(user: current_user, vote_type: vote_type)
      render json: { status: "voted", upvotes: @feedback.reload.upvotes_count, downvotes: @feedback.downvotes_count, score: @feedback.score }
    end
  end

  def comment
    @comment = @feedback.feedback_comments.build(user: current_user, content: params[:content])

    if @comment.save
      redirect_to feedback_path(@feedback), notice: "댓글이 등록되었습니다."
    else
      redirect_to feedback_path(@feedback), alert: "댓글을 입력해주세요."
    end
  end

  def admin_reply
    unless current_user.admin?
      return redirect_to feedback_path(@feedback), alert: "권한이 없습니다."
    end

    if @feedback.update(admin_reply: params[:admin_reply])
      redirect_to feedback_path(@feedback), notice: "관리자 답변이 등록되었습니다."
    else
      redirect_to feedback_path(@feedback), alert: "답변 등록에 실패했습니다."
    end
  end

  def update_status
    unless current_user.admin?
      return redirect_to feedback_path(@feedback), alert: "권한이 없습니다."
    end

    if @feedback.update(status: params[:feedback_status])
      redirect_to feedback_path(@feedback), notice: "상태가 변경되었습니다."
    else
      redirect_to feedback_path(@feedback), alert: "상태 변경에 실패했습니다."
    end
  end

  private

  def set_feedback
    @feedback = Feedback.find(params[:id])
  end

  def feedback_params
    params.require(:feedback).permit(:title, :content, :category, :anonymous)
  end
end
