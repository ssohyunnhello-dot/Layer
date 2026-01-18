class CreateScreenShareRequests < ActiveRecord::Migration[8.0]
  def change
    create_table :screen_share_requests do |t|
      t.references :sharer, null: false, foreign_key: { to_table: :users }
      t.references :viewer, null: false, foreign_key: { to_table: :users }
      t.string :room_id, null: false
      t.string :status, default: "pending", null: false
      t.datetime :expires_at

      t.timestamps
    end

    add_index :screen_share_requests, [:viewer_id, :status]
    add_index :screen_share_requests, [:sharer_id, :status]
    add_index :screen_share_requests, :room_id
  end
end
