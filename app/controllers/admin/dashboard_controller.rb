module Admin
  # BaseController 를 상속해 require_admin(관리자 인증/인가) 를 강제한다.
  # 직접 ApplicationController 를 상속하면 인증 없이 /admin 이 노출되므로 주의.
  class DashboardController < BaseController
    def index
    end
  end
end
