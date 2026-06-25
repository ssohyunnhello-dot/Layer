class CreatePersistentVoiceChannels < ActiveRecord::Migration[8.0]
  def change
    create_table :voice_channels do |t|
      t.string :name, null: false
      t.string :description
      t.string :icon, default: 'microphone'
      t.references :owner, null: false, foreign_key: { to_table: :users }
      t.integer :max_participants, default: 10
      t.boolean :is_public, default: true
      t.timestamps
    end

    create_table :voice_channel_participants do |t|
      t.references :channel, null: false, foreign_key: { to_table: :voice_channels }
      t.references :user, null: false, foreign_key: true
      t.boolean :is_muted, default: false
      t.boolean :is_deafened, default: false
      t.datetime :joined_at
      t.timestamps
    end

    add_index :voice_channel_participants, [:channel_id, :user_id], unique: true
  end
end
