module Admin
  class UploadsController < ApplicationController
    skip_before_action :verify_authenticity_token, only: [:clipboard, :file]

    UPLOAD_DIR = Rails.root.join("storage", "uploads")

    def clipboard
      base64_data = params[:image_data]

      if base64_data.blank?
        return render json: { success: false, error: "No image data provided" }, status: :bad_request
      end

      # Extract base64 content (remove data:image/png;base64, prefix)
      image_data = base64_data.sub(/\Adata:image\/\w+;base64,/, "")

      # Determine file extension from mime type
      extension = base64_data.match(/data:image\/(\w+);/)[1] rescue "png"

      # Generate unique filename
      filename = "clipboard_#{Time.current.strftime('%Y%m%d_%H%M%S')}_#{SecureRandom.hex(4)}.#{extension}"
      filepath = UPLOAD_DIR.join(filename)

      begin
        File.open(filepath, "wb") do |file|
          file.write(Base64.decode64(image_data))
        end

        render json: {
          success: true,
          filename: filename,
          filepath: filepath.to_s,
          url: "/storage/uploads/#{filename}"
        }
      rescue => e
        render json: { success: false, error: e.message }, status: :internal_server_error
      end
    end

    def file
      uploaded_file = params[:file]

      if uploaded_file.blank?
        return render json: { success: false, error: "No file provided" }, status: :bad_request
      end

      # Generate unique filename
      original_name = uploaded_file.original_filename
      extension = File.extname(original_name)
      basename = File.basename(original_name, extension)
      filename = "#{basename}_#{Time.current.strftime('%Y%m%d_%H%M%S')}_#{SecureRandom.hex(4)}#{extension}"
      filepath = UPLOAD_DIR.join(filename)

      begin
        File.open(filepath, "wb") do |file|
          file.write(uploaded_file.read)
        end

        render json: {
          success: true,
          filename: filename,
          filepath: filepath.to_s,
          url: "/storage/uploads/#{filename}"
        }
      rescue => e
        render json: { success: false, error: e.message }, status: :internal_server_error
      end
    end
  end
end
