class DrawingRelay < ApplicationRecord
  belongs_to :drawing_room

  after_initialize { self.turn_order ||= [] }

  validates :status, inclusion: { in: %w[waiting playing finished] }
  validates :turn_duration, inclusion: { in: [15, 30, 60] }
  validates :max_rounds, inclusion: { in: 1..5 }

  def playing?
    status == 'playing'
  end

  def finished?
    status == 'finished'
  end

  def advance_turn!
    return unless playing?

    next_index = current_turn_index + 1

    if next_index >= turn_order.length
      # End of round
      next_round = current_round + 1
      if next_round > max_rounds
        finish!
        return
      end

      update!(
        current_round: next_round,
        current_turn_index: 0,
        current_drawer_id: turn_order[0],
        turn_started_at: Time.current
      )
    else
      update!(
        current_turn_index: next_index,
        current_drawer_id: turn_order[next_index],
        turn_started_at: Time.current
      )
    end
  end

  def finish!
    update!(
      status: 'finished',
      finished_at: Time.current,
      current_drawer_id: nil
    )
  end

  def turn_expired?
    return false unless playing? && turn_started_at.present?
    Time.current - turn_started_at >= turn_duration
  end

  def time_remaining
    return 0 unless playing? && turn_started_at.present?
    remaining = turn_duration - (Time.current - turn_started_at).to_i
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
      attrs[:turn_started_at] = Time.current
    elsif current_turn_index >= new_order.length
      attrs[:current_turn_index] = new_order.length - 1
    end

    update!(attrs)
  end

  def as_broadcast_json
    {
      status: status,
      turnDuration: turn_duration,
      currentRound: current_round,
      maxRounds: max_rounds,
      currentTurnIndex: current_turn_index,
      turnOrder: turn_order,
      currentDrawerId: current_drawer_id,
      turnStartedAt: turn_started_at&.iso8601(3),
      serverTime: Time.current.iso8601(3),
      startedAt: started_at&.iso8601(3),
      finishedAt: finished_at&.iso8601(3)
    }
  end
end
