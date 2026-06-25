class AddReactionsAndAttachments < ActiveRecord::Migration[8.0]
  def change
    # 메시지 이모지 반응 테이블
    create_table :message_reactions do |t|
      t.references :server_message, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :emoji, null: false, limit: 32

      t.timestamps
    end

    # 같은 메시지에 같은 사용자가 같은 이모지는 한 번만
    add_index :message_reactions, [:server_message_id, :user_id, :emoji], unique: true, name: 'idx_reactions_unique'

    # 메시지 첨부파일 테이블
    create_table :message_attachments do |t|
      t.references :server_message, null: false, foreign_key: true
      t.string :filename, null: false
      t.string :content_type
      t.integer :file_size
      t.string :url, null: false
      t.integer :width  # 이미지인 경우
      t.integer :height # 이미지인 경우

      t.timestamps
    end

    # add_index :message_attachments, :server_message_id  # Already created by t.references
  end
end
