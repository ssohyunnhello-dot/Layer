class CreateLinkPreviews < ActiveRecord::Migration[8.0]
  def change
    create_table :link_previews do |t|
      t.string :url, null: false
      t.string :title
      t.text :description
      t.string :image_url
      t.string :site_name
      t.string :favicon_url
      t.datetime :fetched_at

      t.timestamps
    end

    add_index :link_previews, :url, unique: true

    # 메시지와 링크 미리보기 연결 테이블
    create_table :message_link_previews do |t|
      t.references :server_message, null: false, foreign_key: true
      t.references :link_preview, null: false, foreign_key: true

      t.timestamps
    end

    add_index :message_link_previews, [:server_message_id, :link_preview_id], unique: true, name: 'idx_msg_link_preview_unique'
  end
end
