class ServersController < ApplicationController
  before_action :require_login
  before_action :set_server, only: [:show, :update, :destroy, :invite, :leave, :settings, :search, :typing, :mark_read]
  before_action :authorize_member!, only: [:show, :settings, :search, :typing, :mark_read]
  before_action :authorize_admin!, only: [:update, :destroy, :invite]

  def index
    @my_servers = current_user.servers.includes(:owner, :members)
    @public_servers = Server.where(public: true)
                            .where.not(id: @my_servers.pluck(:id))
                            .includes(:members)
                            .limit(20)
  end

  def show
    @member = @server.server_members.find_by(user: current_user)
    @is_owner = @server.owner_id == current_user.id
    @can_manage = @is_owner || @member&.has_permission?(:manage_server)

    @categories = @server.channel_categories.includes(server_channels: :channel_permissions).order(:position)
    @uncategorized_channels = @server.server_channels.where(category_id: nil).includes(:channel_permissions).order(:position)
    @members = @server.server_members.includes(:user, :roles).order(created_at: :asc).limit(100)

    # 멤버가 볼 수 있는(view_channel) 채널 집합 — 사이드바 표시·입장 게이트에 사용
    @visible_channel_ids = @server.server_channels.includes(:channel_permissions)
                                  .select { |c| @member&.can_in?(c, :view_channel) }
                                  .map(&:id).to_set

    # 각 채널의 읽지 않은 메시지 수 계산 (볼 수 있는 채널만)
    @unread_counts = {}
    @server.server_channels.where(channel_type: 'text').each do |channel|
      next unless @visible_channel_ids.include?(channel.id)
      @unread_counts[channel.id] = channel.unread_count_for(current_user)
    end

    # 현재 채널 (파라미터로 전달되거나 첫 번째 볼 수 있는 텍스트 채널)
    @current_channel = if params[:channel_id]
      @server.server_channels.find_by(id: params[:channel_id])
    else
      @server.server_channels.where(channel_type: 'text').order(:position)
             .find { |c| @visible_channel_ids.include?(c.id) }
    end

    # 볼 수 없는 채널을 직접 선택하면 차단
    if @current_channel && !@visible_channel_ids.include?(@current_channel.id)
      redirect_to server_path(@server), alert: "이 채널을 볼 권한이 없습니다"
      return
    end

    # 음성 채널 입장(connect) 권한 — 뷰에서 "음성 연결" 버튼 게이트에 사용
    @can_connect_voice = @current_channel&.voice? ? !!@member&.can_in?(@current_channel, :connect) : false

    # 메시지 로드 (텍스트 채널인 경우)
    if @current_channel&.channel_type == 'text'
      @messages = @current_channel.messages.includes(:author, :reactions, :attachments).order(created_at: :asc).last(50)
      # 채널 읽음 처리
      @current_channel.mark_as_read_for(current_user) if @messages.any?
    else
      @messages = []
    end
  end

  def new
    @server = Server.new
  end

  def create
    @server = Server.new(server_params)
    @server.owner = current_user

    if @server.save
      if request.format.json?
        render json: { success: true, server: server_json(@server) }
      else
        redirect_to server_path(@server), notice: "서버가 생성되었습니다"
      end
    else
      if request.format.json?
        render json: { success: false, errors: @server.errors.full_messages }, status: :unprocessable_entity
      else
        render :new, status: :unprocessable_entity
      end
    end
  end

  def update
    if @server.update(server_params)
      render json: { success: true, server: server_json(@server) }
    else
      render json: { success: false, errors: @server.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    if @server.owner_id == current_user.id
      @server.destroy
      render json: { success: true }
    else
      render json: { success: false, error: "서버 소유자만 삭제할 수 있습니다" }, status: :forbidden
    end
  end

  # 초대 코드 생성
  def invite
    @server.generate_new_invite_code
    render json: { success: true, invite_code: @server.invite_code }
  end

  # 초대 코드로 서버 참가
  def join
    # 공개 서버 직접 참가 (server_id)
    if params[:server_id].present?
      server = Server.find_by(id: params[:server_id], public: true)
    else
      # 초대 코드로 참가
      invite_code = params[:invite_code]&.strip
      server = Server.find_by(invite_code: invite_code)

      # ServerInvite 테이블에서도 찾기
      unless server
        invite = ServerInvite.active.available.find_by(code: invite_code)
        server = invite&.server
        invite&.use! if server
      end
    end

    if server.nil?
      respond_to do |format|
        format.html { redirect_to servers_path, alert: "유효하지 않은 초대 코드입니다" }
        format.json { render json: { success: false, error: "유효하지 않은 초대 코드입니다" }, status: :not_found }
      end
      return
    end

    if server.member?(current_user)
      respond_to do |format|
        format.html { redirect_to server_path(server), notice: "이미 서버에 가입되어 있습니다" }
        format.json { render json: { success: false, error: "이미 서버에 가입되어 있습니다" }, status: :unprocessable_entity }
      end
      return
    end

    if server.add_member(current_user)
      # Pusher로 알림
      begin
        Pusher.trigger(
          "server-#{server.id}",
          "member-joined",
          {
            user_id: current_user.id,
            user_name: current_user.username,
            user_avatar: current_user.avatar_url
          }
        )
      rescue => e
        Rails.logger.error "[Servers] Pusher error: #{e.message}"
      end

      respond_to do |format|
        format.html { redirect_to server_path(server), notice: "서버에 참가했습니다" }
        format.json { render json: { success: true, server: server_json(server) } }
      end
    else
      respond_to do |format|
        format.html { redirect_to servers_path, alert: "서버에 참가할 수 없습니다" }
        format.json { render json: { success: false, error: "서버에 참가할 수 없습니다" }, status: :unprocessable_entity }
      end
    end
  end

  # 서버 나가기
  def leave
    if @server.owner_id == current_user.id
      return render json: { success: false, error: "서버 소유자는 나갈 수 없습니다. 서버를 삭제하거나 소유권을 이전하세요." }, status: :forbidden
    end

    if @server.remove_member(current_user)
      Pusher.trigger(
        "server-#{@server.id}",
        "member-left",
        { user_id: current_user.id }
      )

      render json: { success: true }
    else
      render json: { success: false, error: "서버에서 나갈 수 없습니다" }, status: :unprocessable_entity
    end
  end

  # 메시지 검색
  def search
    query = params[:q]&.strip

    if query.blank?
      return render json: { success: true, messages: [] }
    end

    # 서버 내 모든 텍스트 채널에서 검색
    channel_ids = @server.server_channels.where(channel_type: 'text').pluck(:id)

    @messages = ServerMessage.where(server_channel_id: channel_ids)
                             .where('content LIKE ?', "%#{query}%")
                             .includes(:author, :server_channel)
                             .order(created_at: :desc)
                             .limit(50)

    render json: {
      success: true,
      messages: @messages.map { |m| search_result_json(m) }
    }
  end

  # 타이핑 상태 전송
  def typing
    channel_id = params[:channel_id]
    channel = @server.server_channels.find_by(id: channel_id)

    unless channel
      return render json: { error: '채널을 찾을 수 없습니다' }, status: :not_found
    end

    begin
      Pusher.trigger(
        "server-channel-#{channel_id}",
        "user-typing",
        {
          user_id: current_user.id,
          username: current_user.nickname || current_user.username,
          timestamp: Time.current.to_i
        }
      )
    rescue => e
      Rails.logger.error "[Servers] Pusher typing error: #{e.message}"
    end

    render json: { success: true }
  end

  # 채널 읽음 처리
  def mark_read
    channel = @server.server_channels.find_by(id: params[:channel_id])

    unless channel
      return render json: { error: '채널을 찾을 수 없습니다' }, status: :not_found
    end

    channel.mark_as_read_for(current_user, params[:message_id])
    render json: { success: true }
  end

  # 서버 설정 페이지
  def settings
    @member = @server.server_members.find_by(user: current_user)
    @is_owner = @server.owner_id == current_user.id
    @can_manage = @is_owner || @member&.has_permission?(:manage_server)

    @categories = @server.channel_categories.includes(:server_channels).order(:position)
    @channels = @server.server_channels.order(:position)
    @roles = @server.roles.order(position: :desc)
    @members = @server.server_members.includes(:user, :roles).order(created_at: :asc)
    @invites = @server.server_invites.includes(:inviter).where('expires_at IS NULL OR expires_at > ?', Time.current).order(created_at: :desc)
  end

  private

  def set_server
    @server = Server.find(params[:id])
  end

  def authorize_member!
    unless @server.member?(current_user)
      if request.format.json?
        render json: { error: "서버 멤버가 아닙니다" }, status: :forbidden
      else
        redirect_to servers_path, alert: "서버 멤버가 아닙니다"
      end
    end
  end

  def authorize_admin!
    member = @server.server_members.find_by(user: current_user)
    unless member&.has_permission?(:manage_server) || @server.owner_id == current_user.id
      render json: { error: "권한이 없습니다" }, status: :forbidden
    end
  end

  def server_params
    params.require(:server).permit(:name, :description, :icon_url, :public)
  end

  def server_json(server)
    {
      id: server.id,
      name: server.name,
      description: server.description,
      icon_url: server.icon_url,
      invite_code: server.invite_code,
      member_count: server.member_count,
      owner_id: server.owner_id,
      is_owner: server.owner_id == current_user.id,
      public: server.public
    }
  end

  def search_result_json(message)
    {
      id: message.id,
      content: message.content,
      author: {
        id: message.author.id,
        name: message.author.name,
        nickname: message.author.nickname
      },
      channel: {
        id: message.server_channel.id,
        name: message.server_channel.name
      },
      created_at: message.created_at.iso8601
    }
  end

  def require_login
    unless current_user
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
