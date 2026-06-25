class CreateCatchMinds < ActiveRecord::Migration[8.0]
  def change
    create_table :catch_minds do |t|
      t.references :drawing_room, null: false, foreign_key: true, index: false
      t.string :status, null: false, default: 'waiting'
      t.integer :round_duration, null: false, default: 90
      t.integer :max_rounds, null: false, default: 3
      t.integer :current_round, null: false, default: 1
      t.integer :current_turn_index, null: false, default: 0
      t.json :turn_order
      t.json :scores
      t.bigint :current_drawer_id
      t.string :current_word
      t.datetime :turn_started_at
      t.datetime :started_at
      t.datetime :finished_at
      t.timestamps
    end

    add_index :catch_minds, :drawing_room_id, unique: true
    add_index :catch_minds, :status
  end
end
