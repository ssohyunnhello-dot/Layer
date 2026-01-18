class CallLogsController < ApplicationController
  before_action :require_login

  def index
    @call_logs = CallLog.for_user(current_user.id)
                        .includes(:caller, :callee)
                        .recent
                        .limit(50)
  end
end
