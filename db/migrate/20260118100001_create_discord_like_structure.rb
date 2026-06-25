class CreateDiscordLikeStructure < ActiveRecord::Migration[8.0]
  def change
    # 서버 (Discord의 Guild)
    create_table :servers do |t|
      t.string :name, null: false
      t.text :description
      t.string :icon_url
      t.string :banner_url
      t.string :invite_code, limit: 10
      t.references :owner, null: false, foreign_key: { to_table: :users }
      t.boolean :public, default: false
      t.integer :member_count, default: 0
      t.integer :max_members, default: 500
      t.timestamps
    end
    add_index :servers, :invite_code, unique: true

    # 서버 멤버
    create_table :server_members do |t|
      t.references :server, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :nickname
      t.datetime :joined_at
      t.boolean :muted, default: false
      t.boolean :deafened, default: false
      t.timestamps
    end
    add_index :server_members, [:server_id, :user_id], unique: true

    # 역할 (Roles)
    create_table :roles do |t|
      t.references :server, null: false, foreign_key: true
      t.string :name, null: false
      t.string :color, default: '#99aab5'
      t.integer :position, default: 0
      t.bigint :permissions, default: 0  # 비트 플래그로 권한 관리
      t.boolean :hoist, default: false   # 멤버 목록에서 분리 표시
      t.boolean :mentionable, default: false
      t.timestamps
    end

    # 멤버 역할 (다대다)
    create_table :member_roles do |t|
      t.references :server_member, null: false, foreign_key: true
      t.references :role, null: false, foreign_key: true
      t.timestamps
    end
    add_index :member_roles, [:server_member_id, :role_id], unique: true

    # 카테고리
    create_table :channel_categories do |t|
      t.references :server, null: false, foreign_key: true
      t.string :name, null: false
      t.integer :position, default: 0
      t.timestamps
    end

    # 서버 채널 (텍스트/음성)
    create_table :server_channels do |t|
      t.references :server, null: false, foreign_key: true
      t.references :category, foreign_key: { to_table: :channel_categories }
      t.string :name, null: false
      t.string :topic
      t.integer :channel_type, default: 0  # 0: text, 1: voice, 2: announcement
      t.integer :position, default: 0
      t.boolean :nsfw, default: false
      t.integer :slowmode_seconds, default: 0
      t.integer :bitrate, default: 64000      # 음성 채널용
      t.integer :user_limit, default: 0       # 음성 채널용 (0 = 무제한)
      t.timestamps
    end

    # 채널 권한 오버라이드
    create_table :channel_permissions do |t|
      t.references :server_channel, null: false, foreign_key: true
      t.references :role, foreign_key: true
      t.references :user, foreign_key: true
      t.bigint :allow, default: 0
      t.bigint :deny, default: 0
      t.timestamps
    end

    # 서버 메시지
    create_table :server_messages do |t|
      t.references :server_channel, null: false, foreign_key: true
      t.references :author, null: false, foreign_key: { to_table: :users }
      t.text :content
      t.boolean :pinned, default: false
      t.boolean :edited, default: false
      t.datetime :edited_at
      t.references :reply_to, foreign_key: { to_table: :server_messages }
      t.timestamps
    end
    add_index :server_messages, [:server_channel_id, :created_at]

    # 서버 초대
    create_table :server_invites do |t|
      t.references :server, null: false, foreign_key: true
      t.references :channel, null: false, foreign_key: { to_table: :server_channels }
      t.references :inviter, null: false, foreign_key: { to_table: :users }
      t.string :code, limit: 10, null: false
      t.integer :max_uses, default: 0  # 0 = 무제한
      t.integer :uses, default: 0
      t.datetime :expires_at
      t.boolean :temporary, default: false
      t.timestamps
    end
    add_index :server_invites, :code, unique: true
  end
end
