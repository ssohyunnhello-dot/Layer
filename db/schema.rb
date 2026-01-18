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

ActiveRecord::Schema[8.0].define(version: 2026_01_18_061846) do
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

  create_table "messages", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.bigint "sender_id", null: false
    t.bigint "receiver_id", null: false
    t.text "content", null: false
    t.datetime "read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["receiver_id", "sender_id"], name: "index_messages_on_receiver_id_and_sender_id"
    t.index ["receiver_id"], name: "index_messages_on_receiver_id"
    t.index ["sender_id", "receiver_id"], name: "index_messages_on_sender_id_and_receiver_id"
    t.index ["sender_id"], name: "index_messages_on_sender_id"
  end

  create_table "posts", charset: "utf8mb4", collation: "utf8mb4_0900_ai_ci", force: :cascade do |t|
    t.string "title"
    t.string "body"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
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
    t.index ["email"], name: "index_users_on_email", unique: true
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

  add_foreign_key "call_logs", "users", column: "callee_id"
  add_foreign_key "call_logs", "users", column: "caller_id"
  add_foreign_key "friendships", "users", column: "receiver_id"
  add_foreign_key "friendships", "users", column: "requester_id"
  add_foreign_key "group_screen_share_participants", "group_screen_share_rooms", column: "room_id"
  add_foreign_key "group_screen_share_participants", "users"
  add_foreign_key "group_screen_share_rooms", "users", column: "host_id"
  add_foreign_key "messages", "users", column: "receiver_id"
  add_foreign_key "messages", "users", column: "sender_id"
  add_foreign_key "screen_share_requests", "users", column: "sharer_id"
  add_foreign_key "screen_share_requests", "users", column: "viewer_id"
  add_foreign_key "video_call_requests", "users", column: "callee_id"
  add_foreign_key "video_call_requests", "users", column: "caller_id"
  add_foreign_key "voice_call_requests", "users", column: "callee_id"
  add_foreign_key "voice_call_requests", "users", column: "caller_id"
  add_foreign_key "voice_rooms", "users", column: "host_id"
end
