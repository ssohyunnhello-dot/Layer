# 개발용 클립보드 페이지.
# 이미지/파일을 드래그드롭으로 업로드하면 storage 에 저장하고 공유 가능한 URL 을 돌려준다.
# 보안 검증(확장자 화이트리스트 · 크기 제한 · 내용 기반 이미지 검증 · 경로 traversal 방어)은
# Admin::UploadsController 와 동일한 정책을 따른다.
class DevController < ApplicationController
  before_action :require_login

  # public 하위라 정적 파일 서버(public_file_server)가 그대로 서빙한다 → 공유 URL 동작 보장.
  UPLOAD_DIR = Rails.root.join("public", "uploads", "clipboard").freeze
  URL_PREFIX = "/uploads/clipboard".freeze

  # 허용 확장자.
  # svg 는 직접 열람 시 스크립트 실행(저장형 XSS) 위험이 있어 의도적으로 제외한다.
  ALLOWED_IMAGE_EXTENSIONS = %w[png jpg jpeg gif webp].freeze
  ALLOWED_FILE_EXTENSIONS = %w[
    png jpg jpeg gif webp
    pdf txt md csv json log
    doc docx xls xlsx ppt pptx
    zip
  ].freeze
  MAX_FILE_SIZE = 10.megabytes

  def index
  end

  def upload
    uploaded_file = params[:file]

    if uploaded_file.blank?
      return render json: { success: false, error: "파일이 필요합니다" }, status: :bad_request
    end

    if uploaded_file.size > MAX_FILE_SIZE
      return render json: { success: false, error: "파일 크기가 너무 큽니다 (최대 10MB)" }, status: :unprocessable_entity
    end

    extension = sanitize_extension(uploaded_file.original_filename)
    unless extension && ALLOWED_FILE_EXTENSIONS.include?(extension.downcase)
      return render json: { success: false, error: "허용되지 않는 파일 형식입니다" }, status: :unprocessable_entity
    end

    content = uploaded_file.read

    # 이미지 확장자로 위장한 HTML/스크립트 차단 (저장형 XSS 방어)
    unless image_content_valid?(content, extension)
      return render json: { success: false, error: "파일 내용이 확장자와 일치하지 않습니다" }, status: :unprocessable_entity
    end

    # 사용자 입력을 파일명에 넣지 않아 경로 traversal 자체를 차단
    filename = "clip_#{Time.current.strftime('%Y%m%d_%H%M%S')}_#{SecureRandom.hex(8)}.#{extension.downcase}"
    filepath = UPLOAD_DIR.join(filename)

    unless filepath.to_s.start_with?(UPLOAD_DIR.to_s)
      return render json: { success: false, error: "잘못된 파일 경로입니다" }, status: :bad_request
    end

    begin
      FileUtils.mkdir_p(UPLOAD_DIR) unless Dir.exist?(UPLOAD_DIR)
      File.binwrite(filepath, content)
    rescue => e
      Rails.logger.error "[Dev] 업로드 실패: #{e.message}"
      return render json: { success: false, error: "파일 저장에 실패했습니다" }, status: :internal_server_error
    end

    url = "#{URL_PREFIX}/#{filename}"
    render json: {
      success: true,
      filename: filename,
      original_name: uploaded_file.original_filename,
      size: content.bytesize,
      is_image: ALLOWED_IMAGE_EXTENSIONS.include?(extension.downcase),
      url: url,
      absolute_url: "#{request.base_url}#{url}"
    }
  end

  private

  # 이미지 확장자인 경우에만, 실제 바이트의 MIME 이 image/* 인지 확인한다.
  def image_content_valid?(binary, extension)
    ext = extension.to_s.downcase
    return true unless ALLOWED_IMAGE_EXTENSIONS.include?(ext)
    return false if binary.blank?

    mime = Marcel::MimeType.for(StringIO.new(binary))
    mime.to_s.start_with?("image/")
  end

  # 파일명에서 확장자만 안전하게 추출 (경로 구분자 제거, 영숫자만 허용)
  def sanitize_extension(filename)
    return nil if filename.blank?

    safe_name = File.basename(filename.to_s.gsub(/[\/\\]/, ""))
    extension = File.extname(safe_name).delete_prefix(".")
    extension.match?(/\A[a-zA-Z0-9]+\z/) ? extension : nil
  end
end
