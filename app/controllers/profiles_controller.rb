class ProfilesController < ApplicationController
  before_action :require_login
  before_action :set_user, only: [:show]

  # 아바타 업로드 허용 타입(콘텐츠 타입 → 확장자) 및 크기 제한
  ALLOWED_AVATAR_TYPES = {
    "image/png"  => "png",
    "image/jpeg" => "jpg",
    "image/gif"  => "gif",
    "image/webp" => "webp"
  }.freeze
  MAX_AVATAR_SIZE = 5.megabytes

  # 내 프로필 보기
  def show
    @user = current_user if @user.nil?

    respond_to do |format|
      format.html
      format.json {
        render json: {
          success: true,
          user: user_profile_json(@user)
        }
      }
    end
  end

  # 프로필 수정 페이지
  def edit
    @user = current_user
  end

  # 프로필 업데이트
  def update
    @user = current_user
    if @user.update(profile_params)
      redirect_to profile_path, notice: "프로필이 업데이트되었습니다"
    else
      render :edit, status: :unprocessable_entity
    end
  end

  # 아바타 이미지 업로드 (URL 입력 대신 파일 업로드)
  def upload_avatar
    file = params[:file]
    unless file.respond_to?(:read) && file.respond_to?(:content_type)
      return render json: { success: false, error: "파일을 선택하세요" }, status: :bad_request
    end

    ext = ALLOWED_AVATAR_TYPES[file.content_type]
    unless ext
      return render json: { success: false, error: "이미지 파일만 업로드할 수 있습니다 (PNG/JPG/GIF/WebP)" }, status: :unprocessable_entity
    end

    if file.size > MAX_AVATAR_SIZE
      return render json: { success: false, error: "이미지 크기는 5MB 이하여야 합니다" }, status: :unprocessable_entity
    end

    # 파일명은 서버가 생성한다 — 사용자 입력 파일명을 쓰지 않아 경로조작/확장자 위조를 차단.
    filename = "#{SecureRandom.uuid}.#{ext}"
    dir = Rails.root.join("public", "uploads", "avatars")
    FileUtils.mkdir_p(dir)
    File.binwrite(dir.join(filename), file.read)

    url = "/uploads/avatars/#{filename}"
    current_user.update_column(:avatar, url)

    render json: { success: true, url: url }
  end

  # 온라인 상태 변경 (AJAX)
  def update_status
    current_user.update_online_status(params[:status])
    render json: { success: true, status: current_user.status_display }
  end

  # 감정 상태 (기분 이모지) 업데이트
  def update_mood
    emoji = params[:emoji]

    if current_user.update_mood!(emoji)
      # 친구들에게 기분 변경 알림 (Pusher)
      current_user.friends.each do |friend|
        Pusher.trigger(
          "private-user-#{friend.id}",
          "friend-mood-updated",
          {
            user_id: current_user.id,
            user_name: current_user.name,
            mood_emoji: current_user.display_mood
          }
        )
      end

      render json: {
        success: true,
        mood_emoji: current_user.display_mood,
        message: emoji.present? ? "기분이 업데이트되었습니다" : "기분 상태가 삭제되었습니다"
      }
    else
      render json: {
        success: false,
        error: "올바른 이모지를 선택해주세요"
      }, status: :unprocessable_entity
    end
  end

  private

  def set_user
    @user = User.find_by(id: params[:id])
  end

  def profile_params
    params.require(:user).permit(:name, :status_message, :bio, :avatar, :online_status)
  end

  def user_profile_json(user)
    {
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      avatar_url: user.avatar_url,
      status: user.online? ? 'online' : 'offline',
      status_message: user.status_message,
      bio: user.bio,
      mood_emoji: user.respond_to?(:display_mood) ? user.display_mood : nil,
      created_at: user.created_at.strftime("%Y년 %m월 가입"),
      is_friend: current_user.friends.include?(user),
      is_self: user.id == current_user.id
    }
  end

  def require_login
    unless current_user
      redirect_to login_path, alert: "로그인이 필요합니다"
    end
  end
end
