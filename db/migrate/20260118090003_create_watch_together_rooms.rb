class CreateWatchTogetherRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :watch_together_rooms do |t|
      t.string :room_code, null: false
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.string :video_url
      t.string :video_title
      t.float :current_time, default: 0
      t.boolean :is_playing, default: false
      t.datetime :ended_at
      t.timestamps
    end

    add_index :watch_together_rooms, :room_code, unique: true

    create_table :watch_together_participants do |t|
      t.references :room, null: false, foreign_key: { to_table: :watch_together_rooms }
      t.references :user, null: false, foreign_key: true
      t.datetime :joined_at
      t.datetime :left_at
      t.timestamps
    end

    add_index :watch_together_participants, [:room_id, :user_id], unique: true
  end
end
