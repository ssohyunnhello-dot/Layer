class CreateGroupScreenShareRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :group_screen_share_rooms do |t|
      t.string :room_code, null: false
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.string :name
      t.datetime :ended_at

      t.timestamps
    end
    add_index :group_screen_share_rooms, :room_code, unique: true
  end
end
