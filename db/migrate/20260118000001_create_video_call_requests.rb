class CreateVideoCallRequests < ActiveRecord::Migration[8.0]
  def change
    create_table :video_call_requests do |t|
      t.references :caller, null: false, foreign_key: { to_table: :users }
      t.references :callee, null: false, foreign_key: { to_table: :users }
      t.string :room_id, null: false
      t.string :status, default: "pending", null: false
      t.datetime :expires_at

      t.timestamps
    end

    add_index :video_call_requests, [:callee_id, :status]
    add_index :video_call_requests, [:caller_id, :status]
    add_index :video_call_requests, :room_id
  end
end
