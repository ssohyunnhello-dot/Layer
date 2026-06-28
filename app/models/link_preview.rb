require "resolv"
require "ipaddr"

class LinkPreview < ApplicationRecord
  has_many :message_link_previews, dependent: :destroy
  has_many :server_messages, through: :message_link_previews

  validates :url, presence: true, uniqueness: true

  # URL에서 Open Graph 데이터 가져오기
  def self.fetch_for_url(url)
    return nil if url.blank?

    # 이미 존재하면 반환 (24시간 이내 캐시)
    existing = find_by(url: url)
    if existing && existing.fetched_at && existing.fetched_at > 24.hours.ago
      return existing
    end

    # 새로 가져오기
    begin
      uri = URI.parse(url)
      return nil unless uri.is_a?(URI::HTTP) || uri.is_a?(URI::HTTPS)

      # SSRF 방어: 내부/사설/메타데이터 주소로의 요청 차단
      return nil unless safe_remote_host?(uri.host)

      response = fetch_url_with_timeout(url)
      return nil unless response

      og_data = parse_open_graph(response, url)

      if existing
        existing.update(og_data.merge(fetched_at: Time.current))
        existing
      else
        create(og_data.merge(url: url, fetched_at: Time.current))
      end
    rescue => e
      Rails.logger.error "[LinkPreview] Error fetching #{url}: #{e.message}"
      nil
    end
  end

  private

  # SSRF 방어 — 호스트가 해석되는 모든 IP가 공인(public)일 때만 허용한다.
  # loopback/사설망/링크로컬(169.254, 클라우드 메타데이터 포함)을 차단.
  def self.safe_remote_host?(host)
    return false if host.blank?

    addresses = Resolv.getaddresses(host)
    return false if addresses.empty?

    addresses.all? do |addr|
      ip = (IPAddr.new(addr) rescue nil)
      next false if ip.nil?
      !(ip.loopback? || ip.private? || ip.link_local? || ip == IPAddr.new("0.0.0.0"))
    end
  rescue => e
    Rails.logger.error "[LinkPreview] host check error: #{e.message}"
    false
  end

  def self.fetch_url_with_timeout(url, timeout: 5, redirects_left: 3)
    uri = URI.parse(url)
    return nil unless uri.is_a?(URI::HTTP) || uri.is_a?(URI::HTTPS)
    # 리다이렉트 시에도 매 홉마다 SSRF 재검증 (공인→내부 우회 차단)
    return nil unless safe_remote_host?(uri.host)

    http = Net::HTTP.new(uri.host, uri.port)
    http.use_ssl = (uri.scheme == 'https')
    http.open_timeout = timeout
    http.read_timeout = timeout

    request = Net::HTTP::Get.new(uri.request_uri)
    request['User-Agent'] = 'Mozilla/5.0 (compatible; LinkPreview/1.0)'
    request['Accept'] = 'text/html'

    response = http.request(request)

    # 리다이렉트 처리 (깊이 제한)
    if response.is_a?(Net::HTTPRedirection)
      return nil if redirects_left <= 0
      return fetch_url_with_timeout(response['location'], timeout: timeout, redirects_left: redirects_left - 1)
    end

    response.body if response.is_a?(Net::HTTPSuccess)
  rescue => e
    Rails.logger.error "[LinkPreview] HTTP error: #{e.message}"
    nil
  end

  def self.parse_open_graph(html, url)
    doc = Nokogiri::HTML(html)

    {
      title: extract_meta(doc, 'og:title') || doc.at('title')&.text&.strip,
      description: extract_meta(doc, 'og:description') || extract_meta(doc, 'description'),
      image_url: make_absolute_url(extract_meta(doc, 'og:image'), url),
      site_name: extract_meta(doc, 'og:site_name') || URI.parse(url).host,
      favicon_url: extract_favicon(doc, url)
    }
  end

  def self.extract_meta(doc, property)
    # og: 태그
    meta = doc.at("meta[property='#{property}']") || doc.at("meta[name='#{property}']")
    meta&.[]('content')&.strip
  end

  def self.extract_favicon(doc, url)
    uri = URI.parse(url)
    base_url = "#{uri.scheme}://#{uri.host}"

    # link 태그에서 favicon 찾기
    favicon = doc.at("link[rel='icon']") || doc.at("link[rel='shortcut icon']")
    if favicon && favicon['href']
      return make_absolute_url(favicon['href'], url)
    end

    # 기본 favicon 경로
    "#{base_url}/favicon.ico"
  end

  def self.make_absolute_url(relative_url, base_url)
    return nil if relative_url.blank?
    return relative_url if relative_url.start_with?('http')

    uri = URI.parse(base_url)
    if relative_url.start_with?('//')
      "#{uri.scheme}:#{relative_url}"
    elsif relative_url.start_with?('/')
      "#{uri.scheme}://#{uri.host}#{relative_url}"
    else
      "#{uri.scheme}://#{uri.host}/#{relative_url}"
    end
  rescue
    relative_url
  end
end
