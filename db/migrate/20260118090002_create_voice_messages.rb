class CreateVoiceMessages < ActiveRecord::Migration[8.0]
  def change
    create_table :voice_messages do |t|
      t.references :sender, null: false, foreign_key: { to_table: :users }
      t.references :receiver, null: false, foreign_key: { to_table: :users }
      t.string :audio_url, null: false
      t.integer :duration, default: 0 # 초 단위
      t.datetime :read_at
      t.timestamps
    end

    add_index :voice_messages, [:sender_id, :receiver_id]
    add_index :voice_messages, [:receiver_id, :read_at]
  end
end
