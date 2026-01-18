class CreateGroupScreenShareParticipants < ActiveRecord::Migration[8.0]
  def change
    create_table :group_screen_share_participants do |t|
      t.references :room, null: false, foreign_key: { to_table: :group_screen_share_rooms }
      t.references :user, null: false, foreign_key: { to_table: :users }
      t.boolean :is_sharing, default: false
      t.datetime :joined_at
      t.datetime :left_at

      t.timestamps
    end
    add_index :group_screen_share_participants, [:room_id, :user_id], unique: true
  end
end
