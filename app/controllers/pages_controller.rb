class PagesController < ApplicationController
  # 비로그인 방문자용 랜딩 및 정적 정보 페이지. 로그인 불필요.

  # 루트(/) — 로그인한 사용자는 메인으로, 비로그인 방문자는 소개 페이지를 본다.
  def landing
    redirect_to main_path if logged_in?
  end

  def terms; end
  def privacy; end
  def guidelines; end
  def help; end
end
