class ServerRolesController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :authorize_manage!
  before_action :set_role, only: [:show, :update, :destroy]

  def index
    @roles = @server.roles.order(position: :desc)
    render json: { success: true, roles: @roles.map { |r| role_json(r) } }
  end

  def show
    render json: { success: true, role: role_json(@role) }
  end

  def create
    @role = @server.roles.build(role_params)
    @role.position = @server.roles.maximum(:position).to_i + 1

    if @role.save
      render json: { success: true, role: role_json(@role) }, status: :created
    else
      render json: { success: false, errors: @role.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    if @role.update(role_params)
      render json: { success: true, role: role_json(@role) }
    else
      render json: { success: false, errors: @role.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    # @everyone 역할은 삭제 불가
    if @role.name == '@everyone'
      return render json: { success: false, error: "@everyone 역할은 삭제할 수 없습니다" }, status: :forbidden
    end

    @role.destroy
    render json: { success: true }
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_role
    @role = @server.roles.find(params[:id])
  end

  def authorize_manage!
    member = @server.server_members.find_by(user: current_user)
    unless member&.has_permission?(:manage_roles) || @server.owner_id == current_user.id
      render json: { error: "권한이 없습니다" }, status: :forbidden
    end
  end

  def role_params
    params.permit(:name, :color, :permissions, :hoist, :mentionable, :position)
  end

  def role_json(role)
    {
      id: role.id,
      name: role.name,
      color: role.color,
      permissions: role.permissions,
      hoist: role.hoist,
      mentionable: role.mentionable,
      position: role.position,
      created_at: role.created_at.iso8601
    }
  end

  def require_login
    unless current_user
      render json: { error: "로그인이 필요합니다" }, status: :unauthorized
    end
  end
end
