class ChannelPermissionsController < ApplicationController
  before_action :require_login
  before_action :set_server
  before_action :set_channel
  before_action :authorize_manage!

  # 채널의 권한 오버라이드 목록
  def index
    perms = @channel.channel_permissions.includes(:role, :user)
    render json: {
      success: true,
      permissions: perms.map { |p| permission_json(p) },
      available: ChannelPermission::PERMISSIONS
    }
  end

  # 역할/멤버 오버라이드 생성·수정(upsert).
  # allow/deny 둘 다 0이면 오버라이드를 제거한다(상속).
  def create
    target = permission_target
    unless target
      return render json: { success: false, error: "역할 또는 멤버를 지정하세요" }, status: :unprocessable_entity
    end

    perm = @channel.channel_permissions.find_or_initialize_by(target)
    perm.allow = sanitize_bits(params[:allow])
    perm.deny  = sanitize_bits(params[:deny])

    if perm.allow.zero? && perm.deny.zero?
      perm.destroy if perm.persisted?
      return render json: { success: true, removed: true }
    end

    if perm.save
      render json: { success: true, permission: permission_json(perm) }, status: :created
    else
      render json: { success: false, errors: perm.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # 오버라이드 제거(상속으로 복귀)
  def destroy
    perm = @channel.channel_permissions.find(params[:id])
    perm.destroy
    render json: { success: true }
  end

  private

  def set_server
    @server = Server.find(params[:server_id])
  end

  def set_channel
    @channel = @server.server_channels.find(params[:channel_id])
  end

  def authorize_manage!
    member = @server.server_members.find_by(user: current_user)
    allowed = member&.has_permission?(:manage_roles) ||
              member&.has_permission?(:manage_channels) ||
              @server.owner_id == current_user.id
    unless allowed
      render json: { error: "권한이 없습니다" }, status: :forbidden
    end
  end

  def permission_target
    if params[:role_id].present?
      { role_id: params[:role_id], user_id: nil }
    elsif params[:user_id].present?
      { user_id: params[:user_id], role_id: nil }
    end
  end

  # 유효한 채널 권한 비트만 통과 (정의되지 않은 비트 차단)
  def sanitize_bits(value)
    value.to_i & ChannelPermission::ALL
  end

  def permission_json(perm)
    {
      id: perm.id,
      role_id: perm.role_id,
      user_id: perm.user_id,
      target_type: perm.role_id ? "role" : "user",
      target_name: perm.role_id ? perm.role&.name : (perm.user&.nickname.presence || perm.user&.username),
      allow: perm.allow,
      deny: perm.deny
    }
  end

  def require_login
    unless current_user
      render json: { error: "로그인이 필요합니다" }, status: :unauthorized
    end
  end
end
