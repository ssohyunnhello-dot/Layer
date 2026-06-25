class MessageLinkPreview < ApplicationRecord
  belongs_to :server_message
  belongs_to :link_preview
end
