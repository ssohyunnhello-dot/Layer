class CreateDrawingRooms < ActiveRecord::Migration[7.1]
  def change
    create_table :drawing_rooms do |t|
      t.string :name, null: false
      t.string :room_code, null: false
      t.references :host, null: false, foreign_key: { to_table: :users }
      t.datetime :ended_at

      t.timestamps
    end

    add_index :drawing_rooms, :room_code, unique: true

    create_table :drawing_participants do |t|
      t.references :drawing_room, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.datetime :joined_at, null: false
      t.datetime :left_at

      t.timestamps
    end
  end
end
