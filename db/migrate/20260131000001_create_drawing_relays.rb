class CreateDrawingRelays < ActiveRecord::Migration[7.1]
  def change
    create_table :drawing_relays do |t|
      t.references :drawing_room, null: false, foreign_key: true, index: { unique: true }
      t.string :status, null: false, default: 'waiting'
      t.integer :turn_duration, null: false, default: 30
      t.integer :current_round, null: false, default: 1
      t.integer :max_rounds, null: false, default: 3
      t.integer :current_turn_index, null: false, default: 0
      t.json :turn_order
      t.bigint :current_drawer_id
      t.datetime :turn_started_at
      t.datetime :started_at
      t.datetime :finished_at

      t.timestamps
    end

    add_index :drawing_relays, :status
  end
end
