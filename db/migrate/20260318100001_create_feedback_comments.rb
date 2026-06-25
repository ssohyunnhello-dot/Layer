class CreateFeedbackComments < ActiveRecord::Migration[8.0]
  def change
    create_table :feedback_comments do |t|
      t.references :feedback, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.text :content, null: false
      t.timestamps
    end
  end
end
