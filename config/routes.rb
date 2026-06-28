Rails.application.routes.draw do
  mount MissionControl::Jobs::Engine, at: "/jobs"

  # 루트는 비로그인 방문자용 랜딩 페이지 (로그인 시 메인으로 리다이렉트)
  root "pages#landing"

  # 정적 정보 페이지 (약관/개인정보/커뮤니티 가이드/도움말)
  get "terms", to: "pages#terms", as: :terms
  get "privacy", to: "pages#privacy", as: :privacy
  get "guidelines", to: "pages#guidelines", as: :guidelines
  get "help", to: "pages#help", as: :help

  # 로그인 관련 라우트
  get "login", to: "sessions#new"
  post "login", to: "sessions#create"
  delete "logout", to: "sessions#destroy"

  # 비밀번호 재설정
  get   "password/new",  to: "password_resets#new",    as: :new_password_reset
  post  "password",      to: "password_resets#create", as: :password_resets
  get   "password/edit", to: "password_resets#edit",   as: :edit_password_reset
  patch "password",      to: "password_resets#update", as: :password_reset

  # 회원가입
  post "signup", to: "users#create"

  # 신고 (유저/메시지 등)
  resources :reports, only: [:create]

  # 이메일 인증
  get  "verify",        to: "verifications#show",   as: :verify_email
  post "verify/resend", to: "verifications#resend", as: :resend_verification

  # 통합 검색 (유저 + 서버)
  get "search", to: "search#index", as: :search

  # 인앱 알림 센터
  resources :notifications, only: [:index] do
    member { post :mark_read }
    collection { post :mark_all_read }
  end

  # 메인 페이지
  get "main", to: "home#index", as: :main

  # 개발용 클립보드 (이미지/파일 드래그드롭 → 공유 URL)
  get "dev", to: "dev#index", as: :dev
  post "dev/upload", to: "dev#upload", as: :dev_upload

  # 프로필 페이지
  get "profile", to: "profiles#show", as: :profile
  get "profile/edit", to: "profiles#edit", as: :edit_profile
  patch "profile", to: "profiles#update"
  post "profile/avatar", to: "profiles#upload_avatar", as: :upload_avatar
  post "profile/status", to: "profiles#update_status", as: :update_profile_status
  get "profile/:id", to: "profiles#show", as: :user_profile

  # 온라인 상태 하트비트
  post "heartbeat", to: "heartbeat#ping", as: :heartbeat

  # 친구 관리
  resources :friendships, only: [:index, :create, :destroy] do
    member do
      post :accept
      post :reject
      post :block
      post :unblock
    end
  end
  get "friends", to: "friendships#index", as: :friends
  get "friends/search", to: "friendships#search", as: :friends_search

  # 메시지
  get "messages", to: "messages#index", as: :messages
  get "messages/search", to: "messages#search", as: :messages_search
  get "messages/:id", to: "messages#show", as: :conversation
  post "messages/:friend_id", to: "messages#create", as: :send_message
  post "messages/:friend_id/typing", to: "messages#typing", as: :message_typing
  post "messages/:id/react", to: "messages#react", as: :message_react
  post "messages/upload", to: "messages#upload", as: :message_upload

  # 음성연결 페이지
  get "voice", to: "voice#index", as: :voice
  get "voice/room/:channel_id", to: "voice#show", as: :voice_room
  post "voice/rooms", to: "voice#create_room", as: :voice_create_room
  delete "voice/rooms/:id", to: "voice#destroy_room", as: :voice_destroy_room
  post "voice/request", to: "voice#request_call", as: :voice_request
  post "voice/respond", to: "voice#respond_call", as: :voice_respond
  post "voice/signal", to: "voice#signal", as: :voice_signal
  post "voice/message", to: "voice#send_message", as: :voice_message
  get "voice/online_users", to: "voice#online_users", as: :voice_online_users

  # 화상연결 페이지
  get "video", to: "video#index", as: :video
  get "video/room/:room_id", to: "video#room", as: :video_room
  post "video/rooms", to: "video#create_room", as: :video_create_room
  delete "video/rooms/:id", to: "video#destroy_room", as: :video_destroy_room
  post "video/request", to: "video#request_call", as: :video_request
  post "video/respond", to: "video#respond_call", as: :video_respond
  post "video/signal", to: "video#signal", as: :video_signal
  get "video/online_users", to: "video#online_users", as: :video_online_users

  # 화면공유 페이지 (1:1)
  get "screen_share", to: "screen_share#index", as: :screen_share
  get "screen_share/room/:room_id", to: "screen_share#room", as: :screen_share_room
  post "screen_share/rooms", to: "screen_share#create_room", as: :screen_share_create_room
  delete "screen_share/rooms/:id", to: "screen_share#destroy_room", as: :screen_share_destroy_room
  post "screen_share/request", to: "screen_share#request_share", as: :screen_share_request
  post "screen_share/respond", to: "screen_share#respond_share", as: :screen_share_respond
  post "screen_share/signal", to: "screen_share#signal", as: :screen_share_signal
  get "screen_share/online_users", to: "screen_share#online_users", as: :screen_share_online_users

  # 그룹 화면공유 페이지 (다중 참여자)
  get "group_screen_share", to: "group_screen_share#index", as: :group_screen_share
  post "group_screen_share/create", to: "group_screen_share#create", as: :group_screen_share_create
  post "group_screen_share/join", to: "group_screen_share#join", as: :group_screen_share_join
  get "group_screen_share/room/:room_code", to: "group_screen_share#room", as: :group_screen_share_room
  post "group_screen_share/room/:room_code/leave", to: "group_screen_share#leave", as: :group_screen_share_leave
  post "group_screen_share/room/:room_code/toggle_sharing", to: "group_screen_share#toggle_sharing", as: :group_screen_share_toggle_sharing
  post "group_screen_share/room/:room_code/signal", to: "group_screen_share#signal", as: :group_screen_share_signal
  post "group_screen_share/room/:room_code/reaction", to: "group_screen_share#reaction", as: :group_screen_share_reaction
  get "group_screen_share/room/:room_code/participants", to: "group_screen_share#participants", as: :group_screen_share_participants

  # 통화 기록
  get "call_logs", to: "call_logs#index", as: :call_logs

  # 피드백 보드
  resources :feedbacks, only: [:index, :show, :new, :create, :edit, :update, :destroy] do
    member do
      post :vote
      post :comment
      patch :admin_reply
      patch :update_status
    end
  end

  # 설정 페이지
  get "settings", to: "settings#index", as: :settings
  patch "settings/profile", to: "settings#update_profile", as: :settings_update_profile
  patch "settings/notifications", to: "settings#update_notifications", as: :settings_update_notifications
  patch "settings/privacy", to: "settings#update_privacy", as: :settings_update_privacy
  post "settings/verify_identity", to: "settings#verify_identity", as: :settings_verify_identity
  post "settings/change_password", to: "settings#change_password", as: :settings_change_password
  post "settings/change_email", to: "settings#change_email", as: :settings_change_email
  delete "settings/delete_account", to: "settings#delete_account", as: :settings_delete_account
  get "settings/check_verification", to: "settings#check_verification_status", as: :settings_check_verification

  # 푸시 알림
  get "push/vapid_public_key", to: "push#vapid_public_key", as: :push_vapid_key
  post "push/subscribe", to: "push#subscribe", as: :push_subscribe
  post "push/unsubscribe", to: "push#unsubscribe", as: :push_unsubscribe

  # Pusher Private/Presence 채널 인증
  post "pusher/auth", to: "pusher#auth", as: :pusher_auth

  get "up" => "rails/health#show", as: :rails_health_check

  # 그룹 음성/영상 통화
  get "group_voice", to: "group_voice#index", as: :group_voice
  post "group_voice/create", to: "group_voice#create", as: :group_voice_create
  post "group_voice/join", to: "group_voice#join", as: :group_voice_join
  get "group_voice/room/:room_code", to: "group_voice#room", as: :group_voice_room
  post "group_voice/room/:room_code/leave", to: "group_voice#leave", as: :group_voice_leave
  post "group_voice/room/:room_code/signal", to: "group_voice#signal", as: :group_voice_signal
  get "group_voice/room/:room_code/participants", to: "group_voice#participants", as: :group_voice_participants
  post "group_voice/room/:room_code/reaction", to: "group_voice#reaction", as: :group_voice_reaction
  post "group_voice/room/:room_code/toggle_mute", to: "group_voice#toggle_mute", as: :group_voice_toggle_mute
  post "group_voice/room/:room_code/toggle_video", to: "group_voice#toggle_video", as: :group_voice_toggle_video

  # 그림방 (Drawing)
  get "drawing", to: "drawing#index", as: :drawing_index
  post "drawing/create", to: "drawing#create", as: :drawing_create
  post "drawing/join", to: "drawing#join", as: :drawing_join
  get "drawing/room/:room_code", to: "drawing#room", as: :drawing_room
  post "drawing/room/:room_code/leave", to: "drawing#leave", as: :drawing_leave
  post "drawing/room/:room_code/save", to: "drawing#save_canvas", as: :drawing_save_canvas
  get "drawing/room/:room_code/load", to: "drawing#load_canvas", as: :drawing_load_canvas
  post "drawing/room/:room_code/signal", to: "drawing#signal", as: :drawing_signal
  post "drawing/room/:room_code/relay/start", to: "drawing#relay_start", as: :drawing_relay_start
  post "drawing/room/:room_code/relay/advance", to: "drawing#relay_advance", as: :drawing_relay_advance
  post "drawing/room/:room_code/relay/stop", to: "drawing#relay_stop", as: :drawing_relay_stop
  post "drawing/room/:room_code/chat", to: "drawing#chat_message", as: :drawing_chat
  post "drawing/room/:room_code/catch_mind/start", to: "drawing#catch_mind_start", as: :drawing_catch_mind_start
  post "drawing/room/:room_code/catch_mind/guess", to: "drawing#catch_mind_guess", as: :drawing_catch_mind_guess
  post "drawing/room/:room_code/catch_mind/advance", to: "drawing#catch_mind_advance", as: :drawing_catch_mind_advance
  post "drawing/room/:room_code/catch_mind/stop", to: "drawing#catch_mind_stop", as: :drawing_catch_mind_stop

  # 함께 보기 (Watch Together)
  get "watch_together", to: "watch_together#index", as: :watch_together
  post "watch_together/create", to: "watch_together#create", as: :watch_together_create
  post "watch_together/join", to: "watch_together#join", as: :watch_together_join
  get "watch_together/room/:room_code", to: "watch_together#room", as: :watch_together_room
  post "watch_together/room/:room_code/leave", to: "watch_together#leave", as: :watch_together_leave
  post "watch_together/room/:room_code/sync", to: "watch_together#sync", as: :watch_together_sync
  post "watch_together/room/:room_code/update_video", to: "watch_together#update_video", as: :watch_together_update_video
  post "watch_together/room/:room_code/chat", to: "watch_together#chat", as: :watch_together_chat
  post "watch_together/room/:room_code/reaction", to: "watch_together#reaction", as: :watch_together_reaction

  # 상시 음성 채널
  get "voice_channels", to: "voice_channels#index", as: :voice_channels
  post "voice_channels", to: "voice_channels#create"
  delete "voice_channels/:id", to: "voice_channels#destroy", as: :voice_channel_destroy
  post "voice_channels/:id/join", to: "voice_channels#join", as: :voice_channel_join
  post "voice_channels/:id/leave", to: "voice_channels#leave", as: :voice_channel_leave
  get "voice_channels/:id/room", to: "voice_channels#room", as: :voice_channel_room
  post "voice_channels/:id/signal", to: "voice_channels#signal", as: :voice_channel_signal
  get "voice_channels/:id/participants", to: "voice_channels#participants", as: :voice_channel_participants
  post "voice_channels/:id/reaction", to: "voice_channels#reaction", as: :voice_channel_reaction

  # 음성 메시지 (워키토키)
  get "walkie_talkie", to: "voice_messages#index", as: :walkie_talkie
  get "voice_messages/:friend_id", to: "voice_messages#index", as: :voice_messages
  post "voice_messages", to: "voice_messages#create"
  post "voice_messages/:id/read", to: "voice_messages#mark_as_read", as: :voice_message_read
  post "voice_messages/upload", to: "voice_messages#upload", as: :voice_message_upload

  # 감정 상태
  post "profile/mood", to: "profiles#update_mood", as: :update_mood

  # 서버 (Discord 스타일)
  resources :servers do
    member do
      post :invite
      post :leave
      get :settings
      get :search
      post :typing
      post :mark_read
    end
    collection do
      post :join
    end
    resources :channels, controller: 'server_channels' do
      post :join_voice, on: :member
      resources :permissions, controller: 'channel_permissions', only: [:index, :create, :destroy]
      resources :messages, controller: 'server_messages', only: [:index, :show, :create, :update, :destroy] do
        member do
          post :pin
          post :unpin
          post :react
          delete :unreact
        end
        collection do
          get :pinned
          post :upload_attachment
        end
      end
    end
    resources :roles, controller: 'server_roles'
    resources :members, controller: 'server_members', only: [:index, :show, :update, :destroy]
    resources :categories, controller: 'server_categories', only: [:create, :update, :destroy]
  end

  # 통화 설정 (노이즈 캔슬링, VAD, 가상배경 등)
  get "call_settings", to: "call_settings#show", as: :call_settings
  patch "call_settings", to: "call_settings#update"
  post "call_settings/single", to: "call_settings#update_single", as: :call_settings_single
  post "call_settings/background", to: "call_settings#upload_background", as: :call_settings_background

  # 통화 품질 메트릭
  post "call_metrics", to: "call_metrics#create", as: :call_metrics

  # API v1
  namespace :api do
    namespace :v1 do
      # 사용자 정보
      get "users/@me", to: "users#me"
      get "users/:id", to: "users#show"

      # 서버 API
      resources :servers, only: [:index, :show, :create, :update, :destroy] do
        resources :channels, only: [:index, :show, :create, :update, :destroy]
        resources :members, only: [:index, :show, :update, :destroy]
        resources :roles, only: [:index, :show, :create, :update, :destroy]
      end

      # 메시지 API
      get "channels/:channel_id/messages", to: "messages#index"
      post "channels/:channel_id/messages", to: "messages#create"
      patch "channels/:channel_id/messages/:id", to: "messages#update"
      delete "channels/:channel_id/messages/:id", to: "messages#destroy"

      # 웹훅
      resources :webhooks, only: [:show, :update, :destroy]
      post "webhooks/:id/execute", to: "webhooks#execute"
      post "channels/:channel_id/webhooks", to: "webhooks#create"

      # OAuth
      post "oauth2/token", to: "oauth#token"
      post "oauth2/revoke", to: "oauth#revoke"

      # 게이트웨이 정보
      get "gateway", to: "gateway#index"
    end
  end

  # Admin routes
  namespace :admin do
    get "/", to: "dashboard#index"
    post "upload/clipboard", to: "uploads#clipboard"
    post "upload/file", to: "uploads#file"

    # 회원 관리
    resources :users, only: [:index, :show, :destroy] do
      member do
        post :toggle_admin
        post :toggle_lock
      end
    end

    # 신고 검토
    resources :reports, only: [:index, :update]
  end
end
