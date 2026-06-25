class AddMoodEmojiToUsers < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :mood_emoji, :string, limit: 10
    add_column :users, :mood_updated_at, :datetime
  end
end
