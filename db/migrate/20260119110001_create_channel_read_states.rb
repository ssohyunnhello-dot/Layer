class CreateChannelReadStates < ActiveRecord::Migration[8.0]
  def change
    create_table :channel_read_states do |t|
      t.references :user, null: false, foreign_key: true
      t.references :server_channel, null: false, foreign_key: true
      t.bigint :last_read_message_id
      t.datetime :last_read_at

      t.timestamps
    end

    add_index :channel_read_states, [:user_id, :server_channel_id], unique: true
  end
end
