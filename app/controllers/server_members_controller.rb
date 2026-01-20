class ServerMembersController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :authorize_member!
  before_action :set_member, only: [:show, :update, :destroy]
  before_action :authorize_manage!, only: [:update, :destroy]

  def index
    @members = @server.server_members
                      .includes(:user, :roles)
                      .order(created_at: :asc)

    # 검색
    if params[:query].present?
      @members = @members.joins(:user).where(
        'users.name LIKE :q OR users.nickname LIKE :q OR server_members.nickname LIKE :q',
        q: "%#{params[:query]}%"
      )
    end

    @members = @members.limit(params[:limit] || 100)

    render json: {
      success: true,
      members: @members.map { |m| member_json(m) }
    }
  end

  def show
    render json: {
      success: true,
      member: member_json(@member).merge(role_ids: @member.roles.pluck(:id))
    }
  end

  def update
    # 닉네임 또는 역할 변경
    if params[:nickname].present?
      @member.update(nickname: params[:nickname])
    end

    if params[:role_ids].present?
      # 현재 사용자보다 높은 역할은 부여 불가
      current_member = @server.server_members.find_by(user: current_user)
      current_highest = current_member.roles.maximum(:position) || 0

      new_roles = @server.roles.where(id: params[:role_ids])
      if new_roles.maximum(:position).to_i > current_highest && @server.owner_id != current_user.id
        return render json: { error: "자신보다 높은 역할은 부여할 수 없습니다" }, status: :forbidden
      end

      @member.roles = new_roles
    end

    render json: { success: true, member: member_json(@member) }
  end

  def destroy
    # 자기 자신이나 서버 소유자는 추방 불가
    if @member.user_id == current_user.id
      return render json: { error: "자기 자신을 추방할 수 없습니다" }, status: :forbidden
    end

    if @member.user_id == @server.owner_id
      return render json: { error: "서버 소유자를 추방할 수 없습니다" }, status: :forbidden
    end

    # 자신보다 높은 역할의 멤버는 추방 불가
    current_member = @server.server_members.find_by(user: current_user)
    current_highest = current_member.roles.maximum(:position) || 0
    target_highest = @member.roles.maximum(:position) || 0

    if target_highest >= current_highest && @server.owner_id != current_user.id
      return render json: { error: "자신과 같거나 높은 역할의 멤버를 추방할 수 없습니다" }, status: :forbidden
    end

    @member.destroy

    begin
      Pusher.trigger(
        "server-#{@server.id}",
        "member-removed",
        { user_id: @member.user_id }
      )
    rescue => e
      Rails.logger.error "[ServerMembers] Pusher error: #{e.message}"
    end

    render json: { success: true }
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_member
    @member = @server.server_members.find(params[:id])
  end

  def authorize_member!
    unless @server.member?(current_user)
      render json: { error: "서버 멤버가 아닙니다" }, status: :forbidden
    end
  end

  def authorize_manage!
    member = @server.server_members.find_by(user: current_user)
    unless member&.has_permission?(:kick_members) || @server.owner_id == current_user.id
      render json: { error: "권한이 없습니다" }, status: :forbidden
    end
  end

  def member_json(member)
    {
      id: member.id,
      user: {
        id: member.user.id,
        username: member.user.username,
        nickname: member.user.nickname,
        avatar_url: member.user.avatar_url,
        online: member.user.online?
      },
      nickname: member.nickname,
      roles: member.roles.map { |r| { id: r.id, name: r.name, color: r.color } },
      joined_at: member.created_at.iso8601,
      is_owner: member.user_id == @server.owner_id
    }
  end

  def require_login
    unless current_user
      render json: { error: "로그인이 필요합니다" }, status: :unauthorized
    end
  end
end
