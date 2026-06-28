class SearchController < ApplicationController
  before_action :require_login

  # 통합 검색 — 사용자 + 공개 서버를 한 번에 검색.
  def index
    @query = params[:q].to_s.strip

    if @query.length >= 2
      like = "%#{@query}%"
      @users = User.where.not(id: current_user.id)
                   .where("name LIKE ? OR nickname LIKE ?", like, like)
                   .limit(10)
      @servers = Server.where(public: true)
                       .where("name LIKE ? OR description LIKE ?", like, like)
                       .order(member_count: :desc)
                       .limit(10)
    else
      @users = User.none
      @servers = Server.none
    end

    respond_to do |format|
      format.html
      format.json do
        render json: {
          query: @query,
          users: @users.map { |u|
            { id: u.id, name: u.display_name(current_user), nickname: u.nickname, avatar_url: u.avatar_url }
          },
          servers: @servers.map { |s|
            { id: s.id, name: s.name, member_count: s.member_count, description: s.description }
          }
        }
      end
    end
  end

  private

  def require_login
    unless logged_in?
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
