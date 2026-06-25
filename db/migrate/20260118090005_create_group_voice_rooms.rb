class CreateGroupVoiceRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :group_voice_rooms do |t|
      t.string :room_code, null: false
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.string :name
      t.integer :max_participants, default: 4
      t.boolean :video_enabled, default: false
      t.datetime :ended_at
      t.timestamps
    end

    add_index :group_voice_rooms, :room_code, unique: true

    create_table :group_voice_participants do |t|
      t.references :room, null: false, foreign_key: { to_table: :group_voice_rooms }
      t.references :user, null: false, foreign_key: true
      t.boolean :is_muted, default: false
      t.boolean :is_video_on, default: false
      t.datetime :joined_at
      t.datetime :left_at
      t.timestamps
    end

    add_index :group_voice_participants, [:room_id, :user_id], unique: true
  end
end
