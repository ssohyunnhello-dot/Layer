class AddReactionsAndAttachmentsToMessages < ActiveRecord::Migration[8.0]
  def change
    add_column :messages, :reactions, :json
    add_column :messages, :attachment_url, :string
    add_column :messages, :attachment_type, :string
    add_column :messages, :attachment_name, :string
  end
end
