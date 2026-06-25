class ApiRequestLog < ApplicationRecord
  belongs_to :api_application, foreign_key: :client_id, primary_key: :client_id, optional: true

  scope :recent, -> { where('requested_at > ?', 24.hours.ago) }
  scope :by_client, ->(client_id) { where(client_id: client_id) }

  def self.log_request(client_id:, endpoint:, method:, status_code:, ip_address:)
    create(
      client_id: client_id,
      endpoint: endpoint,
      method: method,
      status_code: status_code,
      ip_address: ip_address,
      requested_at: Time.current
    )
  end

  def self.requests_per_minute(client_id)
    where(client_id: client_id)
      .where('requested_at > ?', 1.minute.ago)
      .count
  end
end
