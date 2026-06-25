module Admin
  class UploadsController < BaseController
    UPLOAD_DIR = Rails.root.join("storage", "uploads")

    # 허용된 이미지 확장자
    ALLOWED_IMAGE_EXTENSIONS = %w[png jpg jpeg gif webp].freeze
    # 허용된 파일 확장자
    ALLOWED_FILE_EXTENSIONS = %w[png jpg jpeg gif webp pdf txt doc docx xls xlsx].freeze
    # 최대 파일 크기 (10MB)
    MAX_FILE_SIZE = 10.megabytes

    def clipboard
      base64_data = params[:image_data]

      if base64_data.blank?
        return render json: { success: false, error: "No image data provided" }, status: :bad_request
      end

      # Extract base64 content (remove data:image/png;base64, prefix)
      image_data = base64_data.sub(/\Adata:image\/\w+;base64,/, "")

      # Determine file extension from mime type and validate
      extension = extract_and_validate_image_extension(base64_data)
      unless extension
        return render json: { success: false, error: "허용되지 않는 이미지 형식입니다" }, status: :bad_request
      end

      # Check file size (base64 is ~33% larger than binary)
      if image_data.length > MAX_FILE_SIZE * 1.4
        return render json: { success: false, error: "파일 크기가 너무 큽니다 (최대 10MB)" }, status: :bad_request
      end

      # 내용 기반 검증: 디코딩된 바이트가 실제 이미지인지 확인 (위장 파일 차단)
      decoded = Base64.decode64(image_data)
      unless image_content_valid?(decoded, extension)
        return render json: { success: false, error: "이미지 내용이 확장자와 일치하지 않습니다" }, status: :bad_request
      end

      # Generate safe unique filename (no user input in filename)
      filename = "clipboard_#{Time.current.strftime('%Y%m%d_%H%M%S')}_#{SecureRandom.hex(8)}.#{extension}"
      filepath = UPLOAD_DIR.join(filename)

      # Ensure filepath is within UPLOAD_DIR (prevent path traversal)
      unless filepath.to_s.start_with?(UPLOAD_DIR.to_s)
        return render json: { success: false, error: "잘못된 파일 경로입니다" }, status: :bad_request
      end

      begin
        FileUtils.mkdir_p(UPLOAD_DIR) unless Dir.exist?(UPLOAD_DIR)

        File.open(filepath, "wb") do |file|
          file.write(decoded)
        end

        render json: {
          success: true,
          filename: filename,
          url: "/storage/uploads/#{filename}"
        }
      rescue => e
        Rails.logger.error "[Admin::Uploads] Clipboard upload failed: #{e.message}"
        render json: { success: false, error: "파일 저장에 실패했습니다" }, status: :internal_server_error
      end
    end

    def file
      uploaded_file = params[:file]

      if uploaded_file.blank?
        return render json: { success: false, error: "No file provided" }, status: :bad_request
      end

      # Validate file size
      if uploaded_file.size > MAX_FILE_SIZE
        return render json: { success: false, error: "파일 크기가 너무 큽니다 (최대 10MB)" }, status: :bad_request
      end

      # Validate and sanitize extension
      extension = sanitize_extension(uploaded_file.original_filename)
      unless extension && ALLOWED_FILE_EXTENSIONS.include?(extension.downcase)
        return render json: { success: false, error: "허용되지 않는 파일 형식입니다" }, status: :bad_request
      end

      # 내용 기반 검증: 이미지 확장자라면 실제 바이트가 이미지인지 확인 (위장 파일 차단)
      content = uploaded_file.read
      unless image_content_valid?(content, extension)
        return render json: { success: false, error: "파일 내용이 확장자와 일치하지 않습니다" }, status: :bad_request
      end

      # Generate safe unique filename (no user input in filename to prevent path traversal)
      filename = "file_#{Time.current.strftime('%Y%m%d_%H%M%S')}_#{SecureRandom.hex(8)}.#{extension}"
      filepath = UPLOAD_DIR.join(filename)

      # Ensure filepath is within UPLOAD_DIR (prevent path traversal)
      unless filepath.to_s.start_with?(UPLOAD_DIR.to_s)
        return render json: { success: false, error: "잘못된 파일 경로입니다" }, status: :bad_request
      end

      begin
        FileUtils.mkdir_p(UPLOAD_DIR) unless Dir.exist?(UPLOAD_DIR)

        File.open(filepath, "wb") do |file|
          file.write(content)
        end

        render json: {
          success: true,
          filename: filename,
          url: "/storage/uploads/#{filename}"
        }
      rescue => e
        Rails.logger.error "[Admin::Uploads] File upload failed: #{e.message}"
        render json: { success: false, error: "파일 저장에 실패했습니다" }, status: :internal_server_error
      end
    end

    private

    # base64 이미지 데이터에서 확장자 추출 및 검증
    def extract_and_validate_image_extension(base64_data)
      match = base64_data.match(/data:image\/(\w+);/)
      return nil unless match

      extension = match[1].downcase
      ALLOWED_IMAGE_EXTENSIONS.include?(extension) ? extension : nil
    end

    # 내용 기반 이미지 검증.
    # 이미지 확장자인 경우에만, 실제 바이트의 MIME 이 image/* 인지 확인한다.
    # (HTML/스크립트를 .png 등으로 위장해 올리는 저장형 XSS 차단)
    # 비이미지(pdf/doc/xls 등)는 매직바이트 판별이 불안정하므로 확장자+nosniff 헤더로 방어한다.
    def image_content_valid?(binary, extension)
      return true unless ALLOWED_IMAGE_EXTENSIONS.include?(extension.to_s.downcase)
      return false if binary.blank?

      mime = Marcel::MimeType.for(StringIO.new(binary))
      mime.to_s.start_with?("image/")
    end

    # 파일명에서 확장자만 안전하게 추출
    def sanitize_extension(filename)
      return nil if filename.blank?

      # 확장자만 추출 (경로 구분자 제거)
      safe_name = File.basename(filename.to_s.gsub(/[\/\\]/, ""))
      extension = File.extname(safe_name).delete_prefix(".")

      # 영숫자만 허용
      extension.match?(/\A[a-zA-Z0-9]+\z/) ? extension : nil
    end
  end
end
