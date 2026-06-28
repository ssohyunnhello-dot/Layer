class AddServerChannelToGroupVoiceRooms < ActiveRecord::Migration[8.0]
  def change
    add_column :group_voice_rooms, :server_channel_id, :bigint
    add_index :group_voice_rooms, :server_channel_id
  end
end
