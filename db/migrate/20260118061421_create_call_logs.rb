class CreateCallLogs < ActiveRecord::Migration[8.0]
  def change
    create_table :call_logs do |t|
      t.references :caller, null: false, foreign_key: { to_table: :users }
      t.references :callee, foreign_key: { to_table: :users }
      t.string :call_type, null: false  # voice, video, screen_share
      t.string :status, null: false, default: 'missed'  # missed, answered, rejected
      t.datetime :started_at
      t.datetime :ended_at
      t.integer :duration, default: 0  # in seconds

      t.timestamps
    end

    add_index :call_logs, [:caller_id, :created_at]
    add_index :call_logs, [:callee_id, :created_at]
  end
end
