class CreateVideoRooms < ActiveRecord::Migration[8.0]
  def change
    create_table :video_rooms do |t|
      t.string :name, null: false
      t.string :description
      t.string :icon, default: "video"
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.integer :max_participants, default: 10
      t.boolean :is_private, default: false

      t.timestamps
    end

    add_index :video_rooms, :created_at
  end
end
