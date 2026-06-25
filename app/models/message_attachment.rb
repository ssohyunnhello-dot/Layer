class MessageAttachment < ApplicationRecord
  belongs_to :server_message

  validates :filename, presence: true
  validates :url, presence: true

  # 허용된 파일 형식
  ALLOWED_CONTENT_TYPES = {
    image: %w[image/jpeg image/png image/gif image/webp],
    video: %w[video/mp4 video/webm video/quicktime],
    audio: %w[audio/mpeg audio/wav audio/ogg audio/webm],
    document: %w[application/pdf text/plain application/msword application/vnd.openxmlformats-officedocument.wordprocessingml.document]
  }.freeze

  MAX_FILE_SIZE = 25.megabytes

  def image?
    ALLOWED_CONTENT_TYPES[:image].include?(content_type)
  end

  def video?
    ALLOWED_CONTENT_TYPES[:video].include?(content_type)
  end

  def audio?
    ALLOWED_CONTENT_TYPES[:audio].include?(content_type)
  end

  def document?
    ALLOWED_CONTENT_TYPES[:document].include?(content_type)
  end

  def file_type
    return :image if image?
    return :video if video?
    return :audio if audio?
    return :document if document?
    :unknown
  end

  def human_file_size
    if file_size.nil?
      '알 수 없음'
    elsif file_size < 1024
      "#{file_size} B"
    elsif file_size < 1024 * 1024
      "#{(file_size / 1024.0).round(1)} KB"
    else
      "#{(file_size / (1024.0 * 1024)).round(1)} MB"
    end
  end

  def as_json(options = {})
    {
      id: id,
      filename: filename,
      content_type: content_type,
      file_size: file_size,
      human_file_size: human_file_size,
      url: url,
      width: width,
      height: height,
      file_type: file_type
    }
  end
end
