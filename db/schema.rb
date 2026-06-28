# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.0].define(version: 2026_06_28_000004) do
  create_table "admin_audit_logs", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "admin_id", null: false
    t.string "action", null: false
    t.string "target_type"
    t.bigint "target_id"
    t.text "details"
    t.string "ip_address"
    t.datetime "created_at", null: false
    t.index ["admin_id"], name: "index_admin_audit_logs_on_admin_id"
    t.index ["created_at"], name: "index_admin_audit_logs_on_created_at"
    t.index ["target_type", "target_id"], name: "index_admin_audit_logs_on_target_type_and_target_id"
  end

  create_table "api_applications", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "owner_id", null: false
    t.string "name", null: false
    t.text "description"
    t.string "icon_url"
    t.string "client_id", null: false
    t.string "client_secret", null: false
    t.text "redirect_uris"
    t.boolean "bot_enabled", default: false
    t.boolean "public", default: false
    t.bigint "flags", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["client_id"], name: "index_api_applications_on_client_id", unique: true
    t.index ["owner_id"], name: "index_api_applications_on_owner_id"
  end

  create_table "api_request_logs", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "client_id"
    t.string "endpoint"
    t.string "method"
    t.integer "status_code"
    t.string "ip_address"
    t.datetime "requested_at"
    t.index ["client_id", "requested_at"], name: "index_api_request_logs_on_client_id_and_requested_at"
    t.index ["ip_address", "requested_at"], name: "index_api_request_logs_on_ip_address_and_requested_at"
  end

  create_table "bot_servers", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "bot_id", null: false
    t.bigint "server_id", null: false
    t.bigint "added_by_id", null: false
    t.bigint "permissions", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["added_by_id"], name: "index_bot_servers_on_added_by_id"
    t.index ["bot_id", "server_id"], name: "index_bot_servers_on_bot_id_and_server_id", unique: true
    t.index ["bot_id"], name: "index_bot_servers_on_bot_id"
    t.index ["server_id"], name: "index_bot_servers_on_server_id"
  end

  create_table "bots", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "api_application_id", null: false
    t.string "username", null: false
    t.string "discriminator", limit: 4
    t.string "avatar_url"
    t.string "token", null: false
    t.boolean "verified", default: false
    t.bigint "permissions", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["api_application_id"], name: "index_bots_on_api_application_id"
    t.index ["token"], name: "index_bots_on_token", unique: true
  end

  create_table "call_logs", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "caller_id", null: false
    t.bigint "callee_id"
    t.string "call_type", null: false
    t.string "status", default: "missed", null: false
    t.datetime "started_at"
    t.datetime "ended_at"
    t.integer "duration", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["callee_id", "created_at"], name: "index_call_logs_on_callee_id_and_created_at"
    t.index ["callee_id"], name: "index_call_logs_on_callee_id"
    t.index ["caller_id", "created_at"], name: "index_call_logs_on_caller_id_and_created_at"
    t.index ["caller_id"], name: "index_call_logs_on_caller_id"
  end

  create_table "call_quality_metrics", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "call_type"
    t.string "room_id"
    t.float "round_trip_time"
    t.float "jitter"
    t.float "packet_loss_rate"
    t.integer "packets_sent"
    t.integer "packets_received"
    t.integer "packets_lost"
    t.integer "video_width"
    t.integer "video_height"
    t.integer "frames_per_second"
    t.integer "frames_dropped"
    t.integer "video_bitrate"
    t.integer "audio_bitrate"
    t.float "audio_level"
    t.integer "audio_jitter_buffer"
    t.string "local_candidate_type"
    t.string "remote_candidate_type"
    t.string "transport_protocol"
    t.string "ice_state"
    t.string "connection_state"
    t.float "quality_score"
    t.datetime "recorded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["room_id", "recorded_at"], name: "index_call_quality_metrics_on_room_id_and_recorded_at"
    t.index ["user_id", "recorded_at"], name: "index_call_quality_metrics_on_user_id_and_recorded_at"
    t.index ["user_id"], name: "index_call_quality_metrics_on_user_id"
  end

  create_table "catch_minds", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "drawing_room_id", null: false
    t.string "status", default: "waiting", null: false
    t.integer "round_duration", default: 90, null: false
    t.integer "max_rounds", default: 3, null: false
    t.integer "current_round", default: 1, null: false
    t.integer "current_turn_index", default: 0, null: false
    t.json "turn_order"
    t.json "scores"
    t.bigint "current_drawer_id"
    t.string "current_word"
    t.datetime "turn_started_at"
    t.datetime "started_at"
    t.datetime "finished_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["drawing_room_id"], name: "index_catch_minds_on_drawing_room_id", unique: true
    t.index ["status"], name: "index_catch_minds_on_status"
  end

  create_table "channel_categories", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_id", null: false
    t.string "name", null: false
    t.integer "position", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_id"], name: "index_channel_categories_on_server_id"
  end

  create_table "channel_permissions", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_channel_id", null: false
    t.bigint "role_id"
    t.bigint "user_id"
    t.bigint "allow", default: 0
    t.bigint "deny", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["role_id"], name: "index_channel_permissions_on_role_id"
    t.index ["server_channel_id"], name: "index_channel_permissions_on_server_channel_id"
    t.index ["user_id"], name: "index_channel_permissions_on_user_id"
  end

  create_table "channel_read_states", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "server_channel_id", null: false
    t.bigint "last_read_message_id"
    t.datetime "last_read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_channel_id"], name: "index_channel_read_states_on_server_channel_id"
    t.index ["user_id", "server_channel_id"], name: "index_channel_read_states_on_user_id_and_server_channel_id", unique: true
    t.index ["user_id"], name: "index_channel_read_states_on_user_id"
  end

  create_table "drawing_participants", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "drawing_room_id", null: false
    t.bigint "user_id", null: false
    t.datetime "joined_at", null: false
    t.datetime "left_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["drawing_room_id"], name: "index_drawing_participants_on_drawing_room_id"
    t.index ["user_id"], name: "index_drawing_participants_on_user_id"
  end

  create_table "drawing_relays", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "drawing_room_id", null: false
    t.string "status", default: "waiting", null: false
    t.integer "turn_duration", default: 30, null: false
    t.integer "current_round", default: 1, null: false
    t.integer "max_rounds", default: 3, null: false
    t.integer "current_turn_index", default: 0, null: false
    t.json "turn_order"
    t.bigint "current_drawer_id"
    t.datetime "turn_started_at"
    t.datetime "started_at"
    t.datetime "finished_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["drawing_room_id"], name: "index_drawing_relays_on_drawing_room_id", unique: true
    t.index ["status"], name: "index_drawing_relays_on_status"
  end

  create_table "drawing_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.string "room_code", null: false
    t.bigint "host_id", null: false
    t.datetime "ended_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.binary "canvas_data"
    t.text "canvas_layers_json"
    t.datetime "last_saved_at"
    t.index ["host_id"], name: "index_drawing_rooms_on_host_id"
    t.index ["room_code"], name: "index_drawing_rooms_on_room_code", unique: true
  end

  create_table "feedback_comments", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "feedback_id", null: false
    t.bigint "user_id", null: false
    t.text "content", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["feedback_id"], name: "index_feedback_comments_on_feedback_id"
    t.index ["user_id"], name: "index_feedback_comments_on_user_id"
  end

  create_table "feedback_votes", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "feedback_id", null: false
    t.bigint "user_id", null: false
    t.string "vote_type", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["feedback_id", "user_id"], name: "index_feedback_votes_on_feedback_id_and_user_id", unique: true
    t.index ["feedback_id"], name: "index_feedback_votes_on_feedback_id"
    t.index ["user_id"], name: "index_feedback_votes_on_user_id"
  end

  create_table "feedbacks", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id"
    t.string "category", default: "suggestion", null: false
    t.string "title", null: false
    t.text "content", null: false
    t.boolean "anonymous", default: false
    t.string "status", default: "pending", null: false
    t.text "admin_reply"
    t.integer "upvotes_count", default: 0
    t.integer "downvotes_count", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["category"], name: "index_feedbacks_on_category"
    t.index ["created_at"], name: "index_feedbacks_on_created_at"
    t.index ["status"], name: "index_feedbacks_on_status"
    t.index ["user_id"], name: "index_feedbacks_on_user_id"
  end

  create_table "friendships", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "requester_id", null: false
    t.bigint "receiver_id", null: false
    t.string "status", default: "pending"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["receiver_id"], name: "index_friendships_on_receiver_id"
    t.index ["requester_id", "receiver_id"], name: "index_friendships_on_requester_id_and_receiver_id", unique: true
    t.index ["requester_id"], name: "index_friendships_on_requester_id"
  end

  create_table "group_screen_share_participants", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "room_id", null: false
    t.bigint "user_id", null: false
    t.boolean "is_sharing", default: false
    t.datetime "joined_at"
    t.datetime "left_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["room_id", "user_id"], name: "index_group_screen_share_participants_on_room_id_and_user_id", unique: true
    t.index ["room_id"], name: "index_group_screen_share_participants_on_room_id"
    t.index ["user_id"], name: "index_group_screen_share_participants_on_user_id"
  end

  create_table "group_screen_share_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "room_code", null: false
    t.bigint "host_id", null: false
    t.string "name"
    t.datetime "ended_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["host_id"], name: "index_group_screen_share_rooms_on_host_id"
    t.index ["room_code"], name: "index_group_screen_share_rooms_on_room_code", unique: true
  end

  create_table "group_voice_participants", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "room_id", null: false
    t.bigint "user_id", null: false
    t.boolean "is_muted", default: false
    t.boolean "is_video_on", default: false
    t.datetime "joined_at"
    t.datetime "left_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["room_id", "user_id"], name: "index_group_voice_participants_on_room_id_and_user_id", unique: true
    t.index ["room_id"], name: "index_group_voice_participants_on_room_id"
    t.index ["user_id"], name: "index_group_voice_participants_on_user_id"
  end

  create_table "group_voice_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "room_code", null: false
    t.bigint "host_id", null: false
    t.string "name"
    t.integer "max_participants", default: 4
    t.boolean "video_enabled", default: false
    t.datetime "ended_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "server_channel_id"
    t.index ["host_id"], name: "index_group_voice_rooms_on_host_id"
    t.index ["room_code"], name: "index_group_voice_rooms_on_room_code", unique: true
    t.index ["server_channel_id"], name: "index_group_voice_rooms_on_server_channel_id"
  end

  create_table "link_previews", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "url", null: false
    t.string "title"
    t.text "description"
    t.string "image_url"
    t.string "site_name"
    t.string "favicon_url"
    t.datetime "fetched_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["url"], name: "index_link_previews_on_url", unique: true
  end

  create_table "member_roles", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_member_id", null: false
    t.bigint "role_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["role_id"], name: "index_member_roles_on_role_id"
    t.index ["server_member_id", "role_id"], name: "index_member_roles_on_server_member_id_and_role_id", unique: true
    t.index ["server_member_id"], name: "index_member_roles_on_server_member_id"
  end

  create_table "message_attachments", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_message_id", null: false
    t.string "filename", null: false
    t.string "content_type"
    t.integer "file_size"
    t.string "url", null: false
    t.integer "width"
    t.integer "height"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_message_id"], name: "index_message_attachments_on_server_message_id"
  end

  create_table "message_link_previews", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_message_id", null: false
    t.bigint "link_preview_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["link_preview_id"], name: "index_message_link_previews_on_link_preview_id"
    t.index ["server_message_id", "link_preview_id"], name: "idx_msg_link_preview_unique", unique: true
    t.index ["server_message_id"], name: "index_message_link_previews_on_server_message_id"
  end

  create_table "message_reactions", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_message_id", null: false
    t.bigint "user_id", null: false
    t.string "emoji", limit: 32, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_message_id", "user_id", "emoji"], name: "idx_reactions_unique", unique: true
    t.index ["server_message_id"], name: "index_message_reactions_on_server_message_id"
    t.index ["user_id"], name: "index_message_reactions_on_user_id"
  end

  create_table "messages", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "sender_id", null: false
    t.bigint "receiver_id", null: false
    t.text "content", null: false
    t.datetime "read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.json "reactions"
    t.string "attachment_url"
    t.string "attachment_type"
    t.string "attachment_name"
    t.index ["receiver_id", "sender_id"], name: "index_messages_on_receiver_id_and_sender_id"
    t.index ["receiver_id"], name: "index_messages_on_receiver_id"
    t.index ["sender_id", "receiver_id"], name: "index_messages_on_sender_id_and_receiver_id"
    t.index ["sender_id"], name: "index_messages_on_sender_id"
  end

  create_table "notifications", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "actor_id"
    t.string "notification_type", null: false
    t.string "notifiable_type"
    t.bigint "notifiable_id"
    t.text "data"
    t.datetime "read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["notifiable_type", "notifiable_id"], name: "index_notifications_on_notifiable_type_and_notifiable_id"
    t.index ["user_id", "read_at"], name: "index_notifications_on_user_id_and_read_at"
  end

  create_table "oauth_access_tokens", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "api_application_id", null: false
    t.bigint "user_id", null: false
    t.string "token", null: false
    t.string "refresh_token"
    t.string "scopes"
    t.datetime "expires_at"
    t.datetime "revoked_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["api_application_id"], name: "index_oauth_access_tokens_on_api_application_id"
    t.index ["refresh_token"], name: "index_oauth_access_tokens_on_refresh_token", unique: true
    t.index ["token"], name: "index_oauth_access_tokens_on_token", unique: true
    t.index ["user_id"], name: "index_oauth_access_tokens_on_user_id"
  end

  create_table "posts", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "title"
    t.string "body"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "push_subscriptions", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "endpoint", limit: 500, null: false
    t.string "p256dh", limit: 500
    t.string "auth", limit: 500
    t.string "user_agent", limit: 500
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["endpoint"], name: "index_push_subscriptions_on_endpoint", unique: true
    t.index ["user_id"], name: "index_push_subscriptions_on_user_id"
  end

  create_table "reports", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "reporter_id", null: false
    t.string "reportable_type", null: false
    t.bigint "reportable_id", null: false
    t.string "reason", null: false
    t.text "details"
    t.integer "status", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["reportable_type", "reportable_id"], name: "index_reports_on_reportable_type_and_reportable_id"
    t.index ["reporter_id", "reportable_type", "reportable_id"], name: "index_reports_unique_per_reporter", unique: true
    t.index ["reporter_id"], name: "index_reports_on_reporter_id"
    t.index ["status"], name: "index_reports_on_status"
  end

  create_table "roles", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_id", null: false
    t.string "name", null: false
    t.string "color", default: "#99aab5"
    t.integer "position", default: 0
    t.bigint "permissions", default: 0
    t.boolean "hoist", default: false
    t.boolean "mentionable", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_id"], name: "index_roles_on_server_id"
  end

  create_table "screen_share_requests", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "sharer_id", null: false
    t.bigint "viewer_id", null: false
    t.string "room_id", null: false
    t.string "status", default: "pending", null: false
    t.datetime "expires_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["room_id"], name: "index_screen_share_requests_on_room_id"
    t.index ["sharer_id", "status"], name: "index_screen_share_requests_on_sharer_id_and_status"
    t.index ["sharer_id"], name: "index_screen_share_requests_on_sharer_id"
    t.index ["viewer_id", "status"], name: "index_screen_share_requests_on_viewer_id_and_status"
    t.index ["viewer_id"], name: "index_screen_share_requests_on_viewer_id"
  end

  create_table "screen_share_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.string "description"
    t.string "icon", default: "screen"
    t.bigint "host_id", null: false
    t.integer "max_participants", default: 10
    t.boolean "is_private", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["created_at"], name: "index_screen_share_rooms_on_created_at"
    t.index ["host_id"], name: "index_screen_share_rooms_on_host_id"
  end

  create_table "server_channels", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_id", null: false
    t.bigint "category_id"
    t.string "name", null: false
    t.string "topic"
    t.integer "channel_type", default: 0
    t.integer "position", default: 0
    t.boolean "nsfw", default: false
    t.integer "slowmode_seconds", default: 0
    t.integer "bitrate", default: 64000
    t.integer "user_limit", default: 0
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["category_id"], name: "index_server_channels_on_category_id"
    t.index ["server_id"], name: "index_server_channels_on_server_id"
  end

  create_table "server_invites", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_id", null: false
    t.bigint "channel_id", null: false
    t.bigint "inviter_id", null: false
    t.string "code", limit: 10, null: false
    t.integer "max_uses", default: 0
    t.integer "uses", default: 0
    t.datetime "expires_at"
    t.boolean "temporary", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["channel_id"], name: "index_server_invites_on_channel_id"
    t.index ["code"], name: "index_server_invites_on_code", unique: true
    t.index ["inviter_id"], name: "index_server_invites_on_inviter_id"
    t.index ["server_id"], name: "index_server_invites_on_server_id"
  end

  create_table "server_members", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_id", null: false
    t.bigint "user_id", null: false
    t.string "nickname"
    t.datetime "joined_at"
    t.boolean "muted", default: false
    t.boolean "deafened", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["server_id", "user_id"], name: "index_server_members_on_server_id_and_user_id", unique: true
    t.index ["server_id"], name: "index_server_members_on_server_id"
    t.index ["user_id"], name: "index_server_members_on_user_id"
  end

  create_table "server_messages", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_channel_id", null: false
    t.bigint "author_id", null: false
    t.text "content"
    t.boolean "pinned", default: false
    t.boolean "edited", default: false
    t.datetime "edited_at"
    t.bigint "reply_to_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["author_id"], name: "index_server_messages_on_author_id"
    t.index ["reply_to_id"], name: "index_server_messages_on_reply_to_id"
    t.index ["server_channel_id", "created_at"], name: "index_server_messages_on_server_channel_id_and_created_at"
    t.index ["server_channel_id"], name: "index_server_messages_on_server_channel_id"
  end

  create_table "servers", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.text "description"
    t.string "icon_url"
    t.string "banner_url"
    t.string "invite_code", limit: 10
    t.bigint "owner_id", null: false
    t.boolean "public", default: false
    t.integer "member_count", default: 0
    t.integer "max_members", default: 500
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["invite_code"], name: "index_servers_on_invite_code", unique: true
    t.index ["owner_id"], name: "index_servers_on_owner_id"
  end

  create_table "user_api_keys", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "name", null: false
    t.string "key_hash", null: false
    t.string "key_prefix", limit: 8
    t.string "scopes"
    t.datetime "last_used_at"
    t.datetime "expires_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["key_hash"], name: "index_user_api_keys_on_key_hash", unique: true
    t.index ["user_id"], name: "index_user_api_keys_on_user_id"
  end

  create_table "user_blocks", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "blocker_id", null: false
    t.bigint "blocked_id", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["blocked_id"], name: "index_user_blocks_on_blocked_id"
    t.index ["blocker_id", "blocked_id"], name: "index_user_blocks_on_blocker_id_and_blocked_id", unique: true
    t.index ["blocker_id"], name: "index_user_blocks_on_blocker_id"
  end

  create_table "user_call_settings", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.boolean "noise_cancellation", default: true
    t.integer "noise_cancellation_level", default: 2
    t.boolean "echo_cancellation", default: true
    t.boolean "auto_gain_control", default: true
    t.boolean "vad_enabled", default: true
    t.integer "vad_threshold", default: -50
    t.boolean "push_to_talk", default: false
    t.string "ptt_key", default: "Space"
    t.string "input_device_id"
    t.string "output_device_id"
    t.string "video_device_id"
    t.integer "input_volume", default: 100
    t.integer "output_volume", default: 100
    t.string "video_quality", default: "auto"
    t.boolean "hardware_acceleration", default: true
    t.boolean "virtual_background_enabled", default: false
    t.string "virtual_background_type", default: "blur"
    t.string "virtual_background_url"
    t.integer "blur_strength", default: 10
    t.boolean "e2ee_enabled", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_user_call_settings_on_user_id", unique: true
  end

  create_table "users", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "email", null: false
    t.string "name", null: false
    t.string "password_digest", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "avatar"
    t.string "status_message", limit: 100
    t.text "bio"
    t.integer "online_status", default: 0, null: false
    t.datetime "last_seen_at"
    t.boolean "admin", default: false, null: false
    t.integer "failed_login_attempts", default: 0, null: false
    t.datetime "locked_at"
    t.datetime "last_failed_login_at"
    t.string "nickname", limit: 30
    t.string "mood_emoji", limit: 10
    t.datetime "mood_updated_at"
    t.datetime "email_verified_at"
    t.index ["email"], name: "index_users_on_email", unique: true
    t.index ["nickname"], name: "index_users_on_nickname", unique: true
  end

  create_table "video_call_requests", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "caller_id", null: false
    t.bigint "callee_id", null: false
    t.string "room_id", null: false
    t.string "status", default: "pending", null: false
    t.datetime "expires_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["callee_id", "status"], name: "index_video_call_requests_on_callee_id_and_status"
    t.index ["callee_id"], name: "index_video_call_requests_on_callee_id"
    t.index ["caller_id", "status"], name: "index_video_call_requests_on_caller_id_and_status"
    t.index ["caller_id"], name: "index_video_call_requests_on_caller_id"
    t.index ["room_id"], name: "index_video_call_requests_on_room_id"
  end

  create_table "video_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.string "description"
    t.string "icon", default: "video"
    t.bigint "host_id", null: false
    t.integer "max_participants", default: 10
    t.boolean "is_private", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["created_at"], name: "index_video_rooms_on_created_at"
    t.index ["host_id"], name: "index_video_rooms_on_host_id"
  end

  create_table "voice_call_requests", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "caller_id", null: false
    t.bigint "callee_id", null: false
    t.string "channel_name", null: false
    t.string "status", default: "pending", null: false
    t.datetime "expires_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["callee_id", "status"], name: "index_voice_call_requests_on_callee_id_and_status"
    t.index ["callee_id"], name: "index_voice_call_requests_on_callee_id"
    t.index ["caller_id", "status"], name: "index_voice_call_requests_on_caller_id_and_status"
    t.index ["caller_id"], name: "index_voice_call_requests_on_caller_id"
  end

  create_table "voice_channel_participants", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "channel_id", null: false
    t.bigint "user_id", null: false
    t.boolean "is_muted", default: false
    t.boolean "is_deafened", default: false
    t.datetime "joined_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["channel_id", "user_id"], name: "index_voice_channel_participants_on_channel_id_and_user_id", unique: true
    t.index ["channel_id"], name: "index_voice_channel_participants_on_channel_id"
    t.index ["user_id"], name: "index_voice_channel_participants_on_user_id"
  end

  create_table "voice_channels", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.string "description"
    t.string "icon", default: "microphone"
    t.bigint "owner_id", null: false
    t.integer "max_participants", default: 10
    t.boolean "is_public", default: true
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["owner_id"], name: "index_voice_channels_on_owner_id"
  end

  create_table "voice_messages", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "sender_id", null: false
    t.bigint "receiver_id", null: false
    t.string "audio_url", null: false
    t.integer "duration", default: 0
    t.datetime "read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["receiver_id", "read_at"], name: "index_voice_messages_on_receiver_id_and_read_at"
    t.index ["receiver_id"], name: "index_voice_messages_on_receiver_id"
    t.index ["sender_id", "receiver_id"], name: "index_voice_messages_on_sender_id_and_receiver_id"
    t.index ["sender_id"], name: "index_voice_messages_on_sender_id"
  end

  create_table "voice_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "name", null: false
    t.string "description"
    t.string "icon", default: "chat"
    t.bigint "host_id", null: false
    t.integer "max_participants", default: 10
    t.boolean "is_private", default: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["created_at"], name: "index_voice_rooms_on_created_at"
    t.index ["host_id"], name: "index_voice_rooms_on_host_id"
  end

  create_table "watch_together_participants", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "room_id", null: false
    t.bigint "user_id", null: false
    t.datetime "joined_at"
    t.datetime "left_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["room_id", "user_id"], name: "index_watch_together_participants_on_room_id_and_user_id", unique: true
    t.index ["room_id"], name: "index_watch_together_participants_on_room_id"
    t.index ["user_id"], name: "index_watch_together_participants_on_user_id"
  end

  create_table "watch_together_rooms", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "room_code", null: false
    t.bigint "host_id", null: false
    t.string "video_url"
    t.string "video_title"
    t.float "current_time", default: 0.0
    t.boolean "is_playing", default: false
    t.datetime "ended_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["host_id"], name: "index_watch_together_rooms_on_host_id"
    t.index ["room_code"], name: "index_watch_together_rooms_on_room_code", unique: true
  end

  create_table "webhooks", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "server_channel_id", null: false
    t.bigint "creator_id", null: false
    t.string "name", null: false
    t.string "avatar_url"
    t.string "token", null: false
    t.string "webhook_type", default: "incoming"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["creator_id"], name: "index_webhooks_on_creator_id"
    t.index ["server_channel_id"], name: "index_webhooks_on_server_channel_id"
    t.index ["token"], name: "index_webhooks_on_token", unique: true
  end

  add_foreign_key "api_applications", "users", column: "owner_id"
  add_foreign_key "bot_servers", "bots"
  add_foreign_key "bot_servers", "servers"
  add_foreign_key "bot_servers", "users", column: "added_by_id"
  add_foreign_key "bots", "api_applications"
  add_foreign_key "call_logs", "users", column: "callee_id"
  add_foreign_key "call_logs", "users", column: "caller_id"
  add_foreign_key "call_quality_metrics", "users"
  add_foreign_key "catch_minds", "drawing_rooms"
  add_foreign_key "channel_categories", "servers"
  add_foreign_key "channel_permissions", "roles"
  add_foreign_key "channel_permissions", "server_channels"
  add_foreign_key "channel_permissions", "users"
  add_foreign_key "channel_read_states", "server_channels"
  add_foreign_key "channel_read_states", "users"
  add_foreign_key "drawing_participants", "drawing_rooms"
  add_foreign_key "drawing_participants", "users"
  add_foreign_key "drawing_relays", "drawing_rooms"
  add_foreign_key "drawing_rooms", "users", column: "host_id"
  add_foreign_key "feedback_comments", "feedbacks"
  add_foreign_key "feedback_comments", "users"
  add_foreign_key "feedback_votes", "feedbacks"
  add_foreign_key "feedback_votes", "users"
  add_foreign_key "feedbacks", "users"
  add_foreign_key "friendships", "users", column: "receiver_id"
  add_foreign_key "friendships", "users", column: "requester_id"
  add_foreign_key "group_screen_share_participants", "group_screen_share_rooms", column: "room_id"
  add_foreign_key "group_screen_share_participants", "users"
  add_foreign_key "group_screen_share_rooms", "users", column: "host_id"
  add_foreign_key "group_voice_participants", "group_voice_rooms", column: "room_id"
  add_foreign_key "group_voice_participants", "users"
  add_foreign_key "group_voice_rooms", "users", column: "host_id"
  add_foreign_key "member_roles", "roles"
  add_foreign_key "member_roles", "server_members"
  add_foreign_key "message_attachments", "server_messages"
  add_foreign_key "message_link_previews", "link_previews"
  add_foreign_key "message_link_previews", "server_messages"
  add_foreign_key "message_reactions", "server_messages"
  add_foreign_key "message_reactions", "users"
  add_foreign_key "messages", "users", column: "receiver_id"
  add_foreign_key "messages", "users", column: "sender_id"
  add_foreign_key "oauth_access_tokens", "api_applications"
  add_foreign_key "oauth_access_tokens", "users"
  add_foreign_key "push_subscriptions", "users"
  add_foreign_key "roles", "servers"
  add_foreign_key "screen_share_requests", "users", column: "sharer_id"
  add_foreign_key "screen_share_requests", "users", column: "viewer_id"
  add_foreign_key "screen_share_rooms", "users", column: "host_id"
  add_foreign_key "server_channels", "channel_categories", column: "category_id"
  add_foreign_key "server_channels", "servers"
  add_foreign_key "server_invites", "server_channels", column: "channel_id"
  add_foreign_key "server_invites", "servers"
  add_foreign_key "server_invites", "users", column: "inviter_id"
  add_foreign_key "server_members", "servers"
  add_foreign_key "server_members", "users"
  add_foreign_key "server_messages", "server_channels"
  add_foreign_key "server_messages", "server_messages", column: "reply_to_id"
  add_foreign_key "server_messages", "users", column: "author_id"
  add_foreign_key "servers", "users", column: "owner_id"
  add_foreign_key "user_api_keys", "users"
  add_foreign_key "user_blocks", "users", column: "blocked_id"
  add_foreign_key "user_blocks", "users", column: "blocker_id"
  add_foreign_key "user_call_settings", "users"
  add_foreign_key "video_call_requests", "users", column: "callee_id"
  add_foreign_key "video_call_requests", "users", column: "caller_id"
  add_foreign_key "video_rooms", "users", column: "host_id"
  add_foreign_key "voice_call_requests", "users", column: "callee_id"
  add_foreign_key "voice_call_requests", "users", column: "caller_id"
  add_foreign_key "voice_channel_participants", "users"
  add_foreign_key "voice_channel_participants", "voice_channels", column: "channel_id"
  add_foreign_key "voice_channels", "users", column: "owner_id"
  add_foreign_key "voice_messages", "users", column: "receiver_id"
  add_foreign_key "voice_messages", "users", column: "sender_id"
  add_foreign_key "voice_rooms", "users", column: "host_id"
  add_foreign_key "watch_together_participants", "users"
  add_foreign_key "watch_together_participants", "watch_together_rooms", column: "room_id"
  add_foreign_key "watch_together_rooms", "users", column: "host_id"
  add_foreign_key "webhooks", "server_channels"
  add_foreign_key "webhooks", "users", column: "creator_id"
end
