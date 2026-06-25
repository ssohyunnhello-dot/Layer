class ChannelCategory < ApplicationRecord
  belongs_to :server
  has_many :server_channels, foreign_key: :category_id, dependent: :destroy

  validates :name, presence: true, length: { maximum: 100 }
  validates :position, presence: true

  default_scope { order(position: :asc) }
end
