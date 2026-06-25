class CreateFeedbacks < ActiveRecord::Migration[8.0]
  def change
    create_table :feedbacks do |t|
      t.references :user, null: true, foreign_key: true
      t.string :category, null: false, default: "suggestion"
      t.string :title, null: false
      t.text :content, null: false
      t.boolean :anonymous, default: false
      t.string :status, null: false, default: "pending"
      t.text :admin_reply
      t.integer :upvotes_count, default: 0
      t.integer :downvotes_count, default: 0
      t.timestamps
    end

    create_table :feedback_votes do |t|
      t.references :feedback, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :vote_type, null: false
      t.timestamps
    end

    add_index :feedback_votes, [:feedback_id, :user_id], unique: true
    add_index :feedbacks, :category
    add_index :feedbacks, :status
    add_index :feedbacks, :created_at
  end
end
