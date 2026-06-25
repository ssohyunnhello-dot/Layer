class CreateBotAndApiInfrastructure < ActiveRecord::Migration[8.0]
  def change
    # API 애플리케이션 (OAuth 앱)
    create_table :api_applications do |t|
      t.references :owner, null: false, foreign_key: { to_table: :users }
      t.string :name, null: false
      t.text :description
      t.string :icon_url
      t.string :client_id, null: false
      t.string :client_secret, null: false
      t.text :redirect_uris  # JSON 배열
      t.boolean :bot_enabled, default: false
      t.boolean :public, default: false
      t.bigint :flags, default: 0
      t.timestamps
    end
    add_index :api_applications, :client_id, unique: true

    # 봇 계정
    create_table :bots do |t|
      t.references :api_application, null: false, foreign_key: true
      t.string :username, null: false
      t.string :discriminator, limit: 4
      t.string :avatar_url
      t.string :token, null: false  # 봇 토큰
      t.boolean :verified, default: false
      t.bigint :permissions, default: 0
      t.timestamps
    end
    add_index :bots, :token, unique: true

    # 봇 서버 연결
    create_table :bot_servers do |t|
      t.references :bot, null: false, foreign_key: true
      t.references :server, null: false, foreign_key: true
      t.references :added_by, null: false, foreign_key: { to_table: :users }
      t.bigint :permissions, default: 0
      t.timestamps
    end
    add_index :bot_servers, [:bot_id, :server_id], unique: true

    # OAuth 액세스 토큰
    create_table :oauth_access_tokens do |t|
      t.references :api_application, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.string :token, null: false
      t.string :refresh_token
      t.string :scopes  # space-separated
      t.datetime :expires_at
      t.datetime :revoked_at
      t.timestamps
    end
    add_index :oauth_access_tokens, :token, unique: true
    add_index :oauth_access_tokens, :refresh_token, unique: true

    # 웹훅
    create_table :webhooks do |t|
      t.references :server_channel, null: false, foreign_key: true
      t.references :creator, null: false, foreign_key: { to_table: :users }
      t.string :name, null: false
      t.string :avatar_url
      t.string :token, null: false
      t.string :webhook_type, default: 'incoming'  # incoming, channel_follower
      t.timestamps
    end
    add_index :webhooks, :token, unique: true

    # API 요청 로그 (레이트 리밋용)
    create_table :api_request_logs do |t|
      t.string :client_id
      t.string :endpoint
      t.string :method
      t.integer :status_code
      t.string :ip_address
      t.datetime :requested_at
    end
    add_index :api_request_logs, [:client_id, :requested_at]
    add_index :api_request_logs, [:ip_address, :requested_at]

    # 사용자 API 키
    create_table :user_api_keys do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.string :key_hash, null: false
      t.string :key_prefix, limit: 8  # 표시용
      t.string :scopes
      t.datetime :last_used_at
      t.datetime :expires_at
      t.timestamps
    end
    add_index :user_api_keys, :key_hash, unique: true
  end
end
