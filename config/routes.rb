Rails.application.routes.draw do
  mount MissionControl::Jobs::Engine, at: "/jobs"

  # 로그인 페이지를 루트로 설정
  root "sessions#new"

  # 로그인 관련 라우트
  get "login", to: "sessions#new"
  post "login", to: "sessions#create"
  delete "logout", to: "sessions#destroy"

  # 회원가입
  post "signup", to: "users#create"

  # 메인 페이지
  get "main", to: "home#index", as: :main

  # 프로필 페이지
  get "profile", to: "profiles#show", as: :profile
  get "profile/edit", to: "profiles#edit", as: :edit_profile
  patch "profile", to: "profiles#update"
  post "profile/status", to: "profiles#update_status", as: :update_profile_status
  get "profile/:id", to: "profiles#show", as: :user_profile

  # 온라인 상태 하트비트
  post "heartbeat", to: "heartbeat#ping", as: :heartbeat

  # 친구 관리
  resources :friendships, only: [:index, :create, :destroy] do
    member do
      post :accept
      post :reject
    end
  end
  get "friends", to: "friendships#index", as: :friends
  get "friends/search", to: "friendships#search", as: :friends_search

  # 메시지
  get "messages", to: "messages#index", as: :messages
  get "messages/:id", to: "messages#show", as: :conversation
  post "messages/:friend_id", to: "messages#create", as: :send_message

  # 게임 페이지
  get "games", to: "games#index", as: :games
  get "games/number-guess", to: "games#number_guess", as: :game_number_guess

  # 음성연결 페이지
  get "voice", to: "voice#index", as: :voice
  get "voice/room/:channel_id", to: "voice#show", as: :voice_room
  post "voice/request", to: "voice#request_call", as: :voice_request
  post "voice/respond", to: "voice#respond_call", as: :voice_respond
  post "voice/signal", to: "voice#signal", as: :voice_signal
  post "voice/message", to: "voice#send_message", as: :voice_message
  get "voice/online_users", to: "voice#online_users", as: :voice_online_users

  # 화상연결 페이지
  get "video", to: "video#index", as: :video
  get "video/room/:room_id", to: "video#room", as: :video_room
  post "video/request", to: "video#request_call", as: :video_request
  post "video/respond", to: "video#respond_call", as: :video_respond
  post "video/signal", to: "video#signal", as: :video_signal
  get "video/online_users", to: "video#online_users", as: :video_online_users

  # 화면공유 페이지
  get "screen_share", to: "screen_share#index", as: :screen_share
  get "screen_share/room/:room_id", to: "screen_share#room", as: :screen_share_room
  post "screen_share/request", to: "screen_share#request_share", as: :screen_share_request
  post "screen_share/respond", to: "screen_share#respond_share", as: :screen_share_respond
  post "screen_share/signal", to: "screen_share#signal", as: :screen_share_signal
  get "screen_share/online_users", to: "screen_share#online_users", as: :screen_share_online_users

  get "up" => "rails/health#show", as: :rails_health_check

  # Admin routes
  namespace :admin do
    get "/", to: "dashboard#index"
    post "upload/clipboard", to: "uploads#clipboard"
    post "upload/file", to: "uploads#file"
  end
end
