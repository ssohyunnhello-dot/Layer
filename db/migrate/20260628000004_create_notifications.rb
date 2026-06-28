class CreateNotifications < ActiveRecord::Migration[8.0]
  def change
    create_table :notifications do |t|
      t.bigint :user_id, null: false          # 수신자
      t.bigint :actor_id                       # 행위자 (nullable)
      t.string :notification_type, null: false
      t.string :notifiable_type
      t.bigint :notifiable_id
      t.text :data
      t.datetime :read_at

      t.timestamps
    end

    add_index :notifications, [:user_id, :read_at]
    add_index :notifications, [:notifiable_type, :notifiable_id]
  end
end
