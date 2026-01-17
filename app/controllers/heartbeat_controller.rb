class HeartbeatController < ApplicationController
  skip_before_action :verify_authenticity_token, only: [:ping]

  def ping
    if current_user
      current_user.touch_last_seen!
      render json: { status: "ok", online: true }
    else
      render json: { status: "ok", online: false }
    end
  end
end
