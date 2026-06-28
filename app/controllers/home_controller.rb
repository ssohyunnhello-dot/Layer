class HomeController < ApplicationController
  def index
    return unless logged_in?

    # 신규 사용자 온보딩 체크리스트 — 핵심 행동(프로필/친구/서버)으로 유도
    @onboarding_steps = [
      {
        key: :profile, icon: "👤", label: "프로필 꾸미기",
        desc: "아바타를 설정해 나를 알려요", done: current_user.avatar.present?,
        path: edit_profile_path, cta: "프로필 설정"
      },
      {
        key: :friend, icon: "🤝", label: "첫 친구 추가하기",
        desc: "닉네임이나 이메일로 친구를 찾아요", done: current_user.friends.exists?,
        path: friends_path, cta: "친구 찾기"
      },
      {
        key: :server, icon: "💬", label: "서버 참가하기",
        desc: "공개 커뮤니티에 들어가 대화해요", done: current_user.servers.exists?,
        path: servers_path, cta: "서버 둘러보기"
      }
    ]
    @onboarding_done_count = @onboarding_steps.count { |s| s[:done] }
    @onboarding_complete = @onboarding_done_count == @onboarding_steps.size

    # 발견(콜드스타트 완화) — 추천 친구/서버
    @suggested_friends = current_user.suggested_friends(5).to_a
    @suggested_servers = current_user.suggested_servers(4).to_a
  end
end
