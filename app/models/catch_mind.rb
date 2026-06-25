class CatchMind < ApplicationRecord
  belongs_to :drawing_room

  after_initialize do
    self.turn_order ||= []
    self.scores ||= {}
  end

  validates :status, inclusion: { in: %w[waiting playing finished] }
  validates :round_duration, inclusion: { in: [60, 90, 120] }
  validates :max_rounds, inclusion: { in: 1..10 }

  WORD_BANK = %w[
    사과 바나나 포도 수박 딸기 체리 레몬 오렌지 복숭아 키위
    강아지 고양이 토끼 코끼리 사자 호랑이 기린 펭귄 돌고래 곰
    자동차 버스 비행기 자전거 오토바이 기차 배 헬리콥터 트럭 택시
    피아노 기타 드럼 바이올린 트럼펫 플루트 하프 마이크 헤드폰 스피커
    햄버거 피자 치킨 라면 김밥 초밥 케이크 아이스크림 도넛 쿠키
    축구공 야구공 농구공 테니스 배드민턴 골프 수영 스키 스케이트 볼링
    집 아파트 성 텐트 등대 풍차 다리 탑 학교 병원
    나무 꽃 산 강 바다 해변 섬 사막 폭포 무지개
    전화기 컴퓨터 카메라 시계 안경 우산 가방 모자 신발 장갑
    연필 책 가위 풀 지우개 자 공책 크레파스 물감 붓
    태양 달 별 구름 비 눈 번개 토네이도 화산 지구
    로봇 우주선 외계인 공룡 요정 마녀 유령 드래곤 해적 닌자
    하트 별표 다이아몬드 왕관 열쇠 자물쇠 선물 풍선 촛불 종
    소방차 경찰차 구급차 잠수함 로켓 열기구 스쿠터 카약 요트 썰매
  ].freeze

  def playing?
    status == 'playing'
  end

  def finished?
    status == 'finished'
  end

  def select_random_word
    WORD_BANK.sample
  end

  def check_guess(text)
    return :wrong if current_word.blank? || text.blank?

    normalized_guess = text.strip.downcase
    normalized_word = current_word.strip.downcase

    return :correct if normalized_guess == normalized_word

    # Levenshtein distance-based similarity
    distance = levenshtein(normalized_guess, normalized_word)
    max_len = [normalized_guess.length, normalized_word.length].max
    similarity = max_len > 0 ? (1.0 - distance.to_f / max_len) : 0.0

    similarity >= 0.7 ? :close : :wrong
  end

  def advance_turn!(word_guessed: false, guesser_id: nil)
    return unless playing?

    # Award points if word was guessed
    if word_guessed && guesser_id
      current_scores = scores || {}
      guesser_key = guesser_id.to_s
      drawer_key = current_drawer_id.to_s
      current_scores[guesser_key] = (current_scores[guesser_key] || 0) + 3
      current_scores[drawer_key] = (current_scores[drawer_key] || 0) + 2
      self.scores = current_scores
    end

    next_index = current_turn_index + 1

    if next_index >= turn_order.length
      next_round = current_round + 1
      if next_round > max_rounds
        finish!
        return
      end

      new_word = select_random_word
      update!(
        scores: scores,
        current_round: next_round,
        current_turn_index: 0,
        current_drawer_id: turn_order[0],
        current_word: new_word,
        turn_started_at: Time.current
      )
    else
      new_word = select_random_word
      update!(
        scores: scores,
        current_turn_index: next_index,
        current_drawer_id: turn_order[next_index],
        current_word: new_word,
        turn_started_at: Time.current
      )
    end
  end

  def finish!
    update!(
      status: 'finished',
      finished_at: Time.current,
      current_drawer_id: nil,
      current_word: nil
    )
  end

  def turn_expired?
    return false unless playing? && turn_started_at.present?
    Time.current - turn_started_at >= round_duration
  end

  def time_remaining
    return 0 unless playing? && turn_started_at.present?
    remaining = round_duration - (Time.current - turn_started_at).to_i
    [remaining, 0].max
  end

  def remove_participant!(user_id)
    new_order = turn_order.reject { |id| id == user_id }

    if new_order.empty?
      finish!
      return
    end

    attrs = { turn_order: new_order }

    if current_drawer_id == user_id
      new_index = [current_turn_index, new_order.length - 1].min
      attrs[:current_turn_index] = new_index
      attrs[:current_drawer_id] = new_order[new_index]
      attrs[:current_word] = select_random_word
      attrs[:turn_started_at] = Time.current
    elsif current_turn_index >= new_order.length
      attrs[:current_turn_index] = new_order.length - 1
    end

    # Remove from scores
    current_scores = scores || {}
    current_scores.delete(user_id.to_s)
    attrs[:scores] = current_scores

    update!(attrs)
  end

  def as_broadcast_json(include_word: false)
    data = {
      status: status,
      roundDuration: round_duration,
      currentRound: current_round,
      maxRounds: max_rounds,
      currentTurnIndex: current_turn_index,
      turnOrder: turn_order,
      scores: scores || {},
      currentDrawerId: current_drawer_id,
      turnStartedAt: turn_started_at&.iso8601(3),
      serverTime: Time.current.iso8601(3),
      startedAt: started_at&.iso8601(3),
      finishedAt: finished_at&.iso8601(3),
      wordLength: current_word&.length || 0
    }
    data[:currentWord] = current_word if include_word
    data
  end

  private

  def levenshtein(s, t)
    m = s.length
    n = t.length
    return n if m == 0
    return m if n == 0

    d = Array.new(m + 1) { Array.new(n + 1, 0) }
    (0..m).each { |i| d[i][0] = i }
    (0..n).each { |j| d[0][j] = j }

    (1..m).each do |i|
      (1..n).each do |j|
        cost = s[i - 1] == t[j - 1] ? 0 : 1
        d[i][j] = [
          d[i - 1][j] + 1,
          d[i][j - 1] + 1,
          d[i - 1][j - 1] + cost
        ].min
      end
    end

    d[m][n]
  end
end
