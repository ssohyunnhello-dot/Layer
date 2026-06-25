class CreateScreenShareRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :screen_share_rooms do |t|
      t.string :name, null: false
      t.string :description
      t.string :icon, default: "screen"
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.integer :max_participants, default: 10
      t.boolean :is_private, default: false

      t.timestamps
    end

    add_index :screen_share_rooms, :created_at
  end
end
