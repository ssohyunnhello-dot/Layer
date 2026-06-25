class CallSettingsController < ApplicationController
  before_action :require_login

  def show
    @settings = UserCallSettings.find_or_create_for(current_user)

    respond_to do |format|
      format.html
      format.json { render json: { success: true, settings: @settings.to_client_json } }
    end
  end

  def update
    @settings = UserCallSettings.find_or_create_for(current_user)

    if @settings.update(settings_params)
      render json: { success: true, settings: @settings.to_client_json }
    else
      render json: { success: false, errors: @settings.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # 개별 설정 업데이트
  def update_single
    @settings = UserCallSettings.find_or_create_for(current_user)
    key = params[:key]
    value = params[:value]

    allowed_keys = %w[
      noise_cancellation noise_cancellation_level echo_cancellation auto_gain_control
      vad_enabled vad_threshold push_to_talk ptt_key
      input_device_id output_device_id video_device_id
      input_volume output_volume video_quality hardware_acceleration
      virtual_background_enabled virtual_background_type virtual_background_url blur_strength
      e2ee_enabled
    ]

    unless allowed_keys.include?(key)
      return render json: { success: false, error: "잘못된 설정 키입니다" }, status: :bad_request
    end

    if @settings.update(key => value)
      render json: { success: true, key: key, value: @settings.send(key) }
    else
      render json: { success: false, errors: @settings.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # 가상 배경 이미지 업로드
  def upload_background
    if params[:image].blank?
      return render json: { success: false, error: "이미지가 없습니다" }, status: :bad_request
    end

    begin
      # Base64 이미지 처리
      image_data = params[:image]
      if image_data.include?("base64,")
        image_data = image_data.split("base64,").last
      end

      decoded = Base64.decode64(image_data)
      filename = "bg_#{current_user.id}_#{Time.current.to_i}.jpg"
      filepath = Rails.root.join("public", "uploads", "backgrounds", filename)

      FileUtils.mkdir_p(File.dirname(filepath))
      File.open(filepath, "wb") { |f| f.write(decoded) }

      background_url = "/uploads/backgrounds/#{filename}"

      # 설정에 저장
      settings = UserCallSettings.find_or_create_for(current_user)
      settings.update!(
        virtual_background_url: background_url,
        virtual_background_type: 'image',
        virtual_background_enabled: true
      )

      render json: { success: true, background_url: background_url }
    rescue => e
      Rails.logger.error "[CallSettings] Background upload failed: #{e.message}"
      render json: { success: false, error: "업로드에 실패했습니다" }, status: :unprocessable_entity
    end
  end

  private

  def settings_params
    params.permit(
      :noise_cancellation, :noise_cancellation_level,
      :echo_cancellation, :auto_gain_control,
      :vad_enabled, :vad_threshold,
      :push_to_talk, :ptt_key,
      :input_device_id, :output_device_id, :video_device_id,
      :input_volume, :output_volume,
      :video_quality, :hardware_acceleration,
      :virtual_background_enabled, :virtual_background_type, :virtual_background_url, :blur_strength,
      :e2ee_enabled
    )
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
