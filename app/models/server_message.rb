class ServerMessage < ApplicationRecord
  belongs_to :server_channel
  belongs_to :author, class_name: 'User'
  belongs_to :reply_to, class_name: 'ServerMessage', optional: true
  has_many :replies, class_name: 'ServerMessage', foreign_key: :reply_to_id, dependent: :nullify
  has_many :reactions, class_name: 'MessageReaction', dependent: :destroy
  has_many :attachments, class_name: 'MessageAttachment', dependent: :destroy
  has_many :message_link_previews, dependent: :destroy
  has_many :link_previews, through: :message_link_previews

  after_create :fetch_link_previews_async

  validates :content, presence: true, length: { maximum: 2000 }, unless: :has_attachments?

  def has_attachments?
    attachments.any?
  end

  default_scope { order(created_at: :asc) }

  scope :pinned, -> { where(pinned: true) }

  # @username 멘션 파싱
  def mentioned_users
    return [] unless content.present?
    usernames = content.scan(/@(\w+)/).flatten
    User.where(name: usernames)
  end

  # 멘션이 하이라이트된 HTML 콘텐츠 (마크다운 지원)
  def formatted_content
    return '' unless content.present?

    html_content = ERB::Util.html_escape(content)

    # 코드 블록 (```code```) - 먼저 처리
    html_content = html_content.gsub(/```(\w*)\n?([\s\S]*?)```/) do
      lang = $1
      code = $2.strip
      %(<pre class="bg-gray-900 text-gray-300 p-3 rounded-lg my-2 overflow-x-auto text-sm font-mono"><code>#{code}</code></pre>)
    end

    # 인라인 코드 (`code`)
    html_content = html_content.gsub(/`([^`\n]+)`/) do
      code = $1
      %(<code class="bg-gray-800 text-pink-400 px-1.5 py-0.5 rounded text-sm font-mono">#{code}</code>)
    end

    # 굵게 (**text** 또는 __text__)
    html_content = html_content.gsub(/\*\*(.+?)\*\*/) do
      %(<strong class="font-bold">#{$1}</strong>)
    end
    html_content = html_content.gsub(/__(.+?)__/) do
      %(<strong class="font-bold">#{$1}</strong>)
    end

    # 기울임 (*text* 또는 _text_)
    html_content = html_content.gsub(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/) do
      %(<em class="italic">#{$1}</em>)
    end
    html_content = html_content.gsub(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/) do
      %(<em class="italic">#{$1}</em>)
    end

    # 취소선 (~~text~~)
    html_content = html_content.gsub(/~~(.+?)~~/) do
      %(<del class="line-through text-gray-500">#{$1}</del>)
    end

    # 스포일러 (||text||)
    html_content = html_content.gsub(/\|\|(.+?)\|\|/) do
      %(<span class="spoiler bg-gray-700 text-gray-700 hover:text-gray-300 rounded px-1 cursor-pointer transition-colors" onclick="this.classList.remove('text-gray-700')">#{$1}</span>)
    end

    # @username 멘션 하이라이트
    html_content = html_content.gsub(/@(\w+)/) do |match|
      username = $1
      user = User.find_by(username: username) || User.find_by(name: username)
      if user
        %(<span class="mention bg-emerald-900/50 text-emerald-400 px-1 rounded cursor-pointer hover:bg-emerald-900" data-user-id="#{user.id}" onclick="showUserProfile(#{user.id})">@#{username}</span>)
      else
        match
      end
    end

    # #channel 멘션 하이라이트
    html_content = html_content.gsub(/#([a-zA-Z0-9_-]+)/) do |match|
      channel_name = $1
      channel = server_channel.server.server_channels.find_by(name: channel_name)
      if channel
        %(<a href="/servers/#{server_channel.server_id}/channels/#{channel.id}" class="channel-mention text-blue-400 cursor-pointer hover:underline">##{channel_name}</a>)
      else
        match
      end
    end

    # URL 링크 자동 변환
    url_regex = /(https?:\/\/[^\s<]+)/
    html_content = html_content.gsub(url_regex) do |url|
      %(<a href="#{url}" target="_blank" rel="noopener noreferrer" class="text-blue-400 hover:underline break-all">#{url}</a>)
    end

    html_content.html_safe
  end

  # URL 추출
  def extract_urls
    return [] unless content.present?
    content.scan(/(https?:\/\/[^\s]+)/).flatten.uniq
  end

  def as_json(options = {})
    json = {
      id: id,
      content: content,
      author: {
        id: author.id,
        username: author.username,
        nickname: author.nickname,
        avatar_url: author.avatar_url
      },
      channel_id: channel_id,
      created_at: created_at.iso8601,
      updated_at: updated_at.iso8601,
      edited: edited,
      edited_at: edited_at&.iso8601,
      pinned: pinned
    }

    if reply_to_id.present? && reply_to
      json[:reply_to] = {
        id: reply_to.id,
        content: reply_to.content&.truncate(100),
        author: {
          id: reply_to.author.id,
          username: reply_to.author.username,
          nickname: reply_to.author.nickname
        }
      }
    end

    # 반응 그룹화
    json[:reactions] = grouped_reactions

    # 첨부파일
    json[:attachments] = attachments.map(&:as_json)

    # 링크 미리보기
    json[:link_previews] = link_previews.map { |lp| preview_json(lp) }

    json
  end

  # 이모지별로 그룹화된 반응
  def grouped_reactions
    reactions.group(:emoji).count.map do |emoji, count|
      {
        emoji: emoji,
        count: count,
        user_ids: reactions.where(emoji: emoji).pluck(:user_id)
      }
    end
  end

  # 링크 미리보기 비동기 가져오기
  def fetch_link_previews_async
    urls = extract_urls
    return if urls.empty?

    # 백그라운드에서 처리 (Thread 사용, 프로덕션에서는 Sidekiq 등 사용)
    Thread.new do
      urls.first(3).each do |url| # 최대 3개 URL만 처리
        preview = LinkPreview.fetch_for_url(url)
        if preview
          message_link_previews.find_or_create_by(link_preview: preview)

          # Pusher로 미리보기 업데이트 알림
          begin
            Pusher.trigger(
              "server-channel-#{channel_id}",
              "link-preview-added",
              { message_id: id, preview: preview_json(preview) }
            )
          rescue => e
            Rails.logger.error "[ServerMessage] Pusher error: #{e.message}"
          end
        end
      end
    rescue => e
      Rails.logger.error "[ServerMessage] Link preview error: #{e.message}"
    end
  end

  def preview_json(preview)
    {
      id: preview.id,
      url: preview.url,
      title: preview.title,
      description: preview.description&.truncate(200),
      image_url: preview.image_url,
      site_name: preview.site_name,
      favicon_url: preview.favicon_url
    }
  end
end
