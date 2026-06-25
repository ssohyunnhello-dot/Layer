class CreatePushSubscriptions < ActiveRecord::Migration[8.0]
  def change
    create_table :push_subscriptions do |t|
      t.references :user, null: false, foreign_key: true
      t.string :endpoint, null: false, limit: 500
      t.string :p256dh, limit: 500
      t.string :auth, limit: 500
      t.string :user_agent, limit: 500

      t.timestamps
    end

    add_index :push_subscriptions, :endpoint, unique: true
  end
end
