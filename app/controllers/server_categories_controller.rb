class ServerCategoriesController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :authorize_manage!
  before_action :set_category, only: [:update, :destroy]

  def create
    @category = @server.channel_categories.build(category_params)
    @category.position = @server.channel_categories.count

    if @category.save
      render json: { success: true, category: category_json(@category) }
    else
      render json: { success: false, errors: @category.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    if @category.update(category_params)
      render json: { success: true, category: category_json(@category) }
    else
      render json: { success: false, errors: @category.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    @category.destroy
    render json: { success: true }
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_category
    @category = @server.channel_categories.find(params[:id])
  end

  def authorize_manage!
    member = @server.server_members.find_by(user: current_user)
    unless member&.has_permission?(:manage_channels) || @server.owner_id == current_user.id
      render json: { error: "권한이 없습니다" }, status: :forbidden
    end
  end

  def category_params
    params.permit(:name, :position)
  end

  def category_json(category)
    {
      id: category.id,
      name: category.name,
      position: category.position,
      channels_count: category.server_channels.count
    }
  end

  def require_login
    unless current_user
      render json: { error: "로그인이 필요합니다" }, status: :unauthorized
    end
  end
end
