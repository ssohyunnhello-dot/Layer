class AddProfileFieldsToUsers < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :avatar, :string
    add_column :users, :status_message, :string, limit: 100
    add_column :users, :bio, :text
    add_column :users, :online_status, :integer, default: 0, null: false
    add_column :users, :last_seen_at, :datetime
  end
end
