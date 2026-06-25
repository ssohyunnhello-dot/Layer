class DrawingController < ApplicationController
  before_action :require_login
  before_action :set_room, only: [:room, :leave, :save_canvas, :load_canvas, :signal, :relay_start, :relay_advance, :relay_stop, :chat_message, :catch_mind_start, :catch_mind_guess, :catch_mind_advance, :catch_mind_stop]
  before_action :verify_participant, only: [:signal, :save_canvas, :relay_start, :relay_advance, :relay_stop, :chat_message, :catch_mind_start, :catch_mind_guess, :catch_mind_advance, :catch_mind_stop]

  def index
    @rooms = DrawingRoom.active.includes(:host, :participants)
    @my_rooms = @rooms.where(host: current_user)
  end

  def create
    room = DrawingRoom.new(
      host: current_user,
      name: params[:name].presence || "#{current_user.name}의 그림방"
    )

    if room.save
      room.participants.create!(user: current_user, joined_at: Time.current)
      render json: { success: true, room_code: room.room_code, room_id: room.id }
    else
      render json: { success: false, error: room.errors.full_messages.join(", ") }, status: :unprocessable_entity
    end
  end

  def join
    room = DrawingRoom.find_by(room_code: params[:room_code]&.upcase)

    unless room
      return render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found
    end

    unless room.active?
      return render json: { success: false, error: "종료된 방입니다" }, status: :gone
    end

    existing = room.participants.find_by(user: current_user, left_at: nil)
    if existing
      return render json: { success: true, room_code: room.room_code, already_joined: true }
    end

    room.participants.create!(user: current_user, joined_at: Time.current)
    render json: { success: true, room_code: room.room_code }
  end

  def room
    @participant = @room.participants.find_by(user: current_user, left_at: nil)

    unless @participant
      @participant = @room.participants.create!(user: current_user, joined_at: Time.current)
    end

    @participants = @room.active_participants.includes(:user)
  end

  def leave
    participant = @room.participants.find_by(user: current_user, left_at: nil)
    participant&.update(left_at: Time.current)

    if @room.host == current_user
      @room.update(ended_at: Time.current)
    end

    render json: { success: true }
  end

  def save_canvas
    unless params[:canvas_image].present?
      return render json: { success: false, error: "이미지가 필요합니다" }, status: :bad_request
    end

    canvas_blob = params[:canvas_image].read
    layers_json = params[:layers_json]

    @room.update!(
      canvas_data: canvas_blob,
      canvas_layers_json: layers_json,
      last_saved_at: Time.current
    )

    render json: { success: true, saved_at: @room.last_saved_at.iso8601 }
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  def load_canvas
    unless @room.canvas_data.present?
      return render json: { success: false, error: "저장된 데이터가 없습니다" }, status: :not_found
    end

    canvas_base64 = Base64.strict_encode64(@room.canvas_data)
    canvas_url = "data:image/png;base64,#{canvas_base64}"

    render json: {
      success: true,
      canvas_url: canvas_url,
      layers_json: @room.canvas_layers_json,
      saved_at: @room.last_saved_at&.iso8601
    }
  end

  def relay_start
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 시작할 수 있습니다" }, status: :forbidden
    end

    active = @room.active_participants.includes(:user)
    if active.count < 2
      return render json: { success: false, error: "참여자가 2명 이상이어야 합니다" }, status: :unprocessable_entity
    end

    turn_duration = params[:turn_duration].to_i
    turn_duration = 30 unless [15, 30, 60].include?(turn_duration)
    max_rounds = params[:max_rounds].to_i
    max_rounds = 3 unless (1..5).include?(max_rounds)

    order = active.order(:joined_at).pluck(:user_id)

    relay = @room.drawing_relay || @room.build_drawing_relay
    relay.assign_attributes(
      status: 'playing',
      turn_duration: turn_duration,
      max_rounds: max_rounds,
      current_round: 1,
      current_turn_index: 0,
      turn_order: order,
      current_drawer_id: order.first,
      turn_started_at: Time.current,
      started_at: Time.current,
      finished_at: nil
    )
    relay.save!

    broadcast_relay_event('relay-started', relay.as_broadcast_json)
    render json: { success: true, relay: relay.as_broadcast_json }
  end

  def relay_advance
    relay = @room.drawing_relay
    unless relay&.playing?
      return render json: { success: false, error: "진행 중인 릴레이가 없습니다" }, status: :unprocessable_entity
    end

    unless relay.turn_expired?
      return render json: { success: false, error: "턴이 아직 끝나지 않았습니다" }, status: :unprocessable_entity
    end

    relay.advance_turn!
    relay.reload

    if relay.finished?
      broadcast_relay_event('relay-finished', relay.as_broadcast_json)
    else
      broadcast_relay_event('relay-turn-changed', relay.as_broadcast_json)
    end

    render json: { success: true, relay: relay.as_broadcast_json }
  end

  def relay_stop
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 중지할 수 있습니다" }, status: :forbidden
    end

    relay = @room.drawing_relay
    unless relay&.playing?
      return render json: { success: false, error: "진행 중인 릴레이가 없습니다" }, status: :unprocessable_entity
    end

    relay.finish!

    broadcast_relay_event('relay-finished', relay.as_broadcast_json)
    render json: { success: true, relay: relay.as_broadcast_json }
  end

  def chat_message
    message_text = params[:message].to_s.strip
    return render json: { success: false, error: "메시지가 비어있습니다" }, status: :bad_request if message_text.blank?

    # Filter answer word during catch mind game
    catch_mind = @room.catch_mind
    display_text = message_text
    if catch_mind&.playing? && catch_mind.current_word.present?
      word = catch_mind.current_word
      display_text = message_text.gsub(/#{Regexp.escape(word)}/i, '***')
    end

    channel_name = "presence-drawing-#{@room.room_code}"
    if defined?(Pusher)
      Pusher.trigger(channel_name, 'chat-message', {
        userId: current_user.id,
        userName: current_user.name,
        content: display_text,
        type: 'user',
        timestamp: (Time.current.to_f * 1000).to_i
      })
    end

    render json: { success: true }
  end

  def catch_mind_start
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 시작할 수 있습니다" }, status: :forbidden
    end

    relay = @room.drawing_relay
    if relay&.playing?
      return render json: { success: false, error: "릴레이 진행 중에는 시작할 수 없습니다" }, status: :unprocessable_entity
    end

    active = @room.active_participants.includes(:user)
    if active.count < 2
      return render json: { success: false, error: "참여자가 2명 이상이어야 합니다" }, status: :unprocessable_entity
    end

    round_duration = params[:round_duration].to_i
    round_duration = 90 unless [60, 90, 120].include?(round_duration)
    max_rounds = params[:max_rounds].to_i
    max_rounds = 3 unless (1..10).include?(max_rounds)

    order = active.order(:joined_at).pluck(:user_id)

    game = @room.catch_mind || @room.build_catch_mind
    first_word = game.select_random_word
    game.assign_attributes(
      status: 'playing',
      round_duration: round_duration,
      max_rounds: max_rounds,
      current_round: 1,
      current_turn_index: 0,
      turn_order: order,
      scores: {},
      current_drawer_id: order.first,
      current_word: first_word,
      turn_started_at: Time.current,
      started_at: Time.current,
      finished_at: nil
    )
    game.save!

    # Broadcast to all - drawer gets the word
    broadcast_catch_mind_event('catch-mind-started', game)
    render json: { success: true, game: game.as_broadcast_json(include_word: current_user.id == game.current_drawer_id) }
  end

  def catch_mind_guess
    game = @room.catch_mind
    unless game&.playing?
      return render json: { success: false, error: "진행 중인 게임이 없습니다" }, status: :unprocessable_entity
    end

    if game.current_drawer_id == current_user.id
      return render json: { success: false, error: "그리는 사람은 추측할 수 없습니다" }, status: :forbidden
    end

    guess_text = params[:guess].to_s.strip
    result = game.check_guess(guess_text)

    if result == :correct
      guesser_id = current_user.id
      game.advance_turn!(word_guessed: true, guesser_id: guesser_id)
      game.reload

      channel_name = "presence-drawing-#{@room.room_code}"
      if defined?(Pusher)
        Pusher.trigger(channel_name, 'catch-mind-correct-guess', {
          guesserId: guesser_id,
          guesserName: current_user.name,
          word: params[:guess].to_s.strip
        })
      end

      if game.finished?
        broadcast_catch_mind_event('catch-mind-finished', game)
      else
        broadcast_catch_mind_event('catch-mind-turn-changed', game)
      end

      render json: { success: true, result: 'correct' }
    elsif result == :close
      render json: { success: true, result: 'close' }
    else
      render json: { success: true, result: 'wrong' }
    end
  end

  def catch_mind_advance
    game = @room.catch_mind
    unless game&.playing?
      return render json: { success: false, error: "진행 중인 게임이 없습니다" }, status: :unprocessable_entity
    end

    unless game.turn_expired?
      return render json: { success: false, error: "턴이 아직 끝나지 않았습니다" }, status: :unprocessable_entity
    end

    game.advance_turn!(word_guessed: false)
    game.reload

    if game.finished?
      broadcast_catch_mind_event('catch-mind-finished', game)
    else
      broadcast_catch_mind_event('catch-mind-turn-changed', game)
    end

    render json: { success: true, game: game.as_broadcast_json }
  end

  def catch_mind_stop
    unless @room.host_id == current_user.id
      return render json: { success: false, error: "호스트만 중지할 수 있습니다" }, status: :forbidden
    end

    game = @room.catch_mind
    unless game&.playing?
      return render json: { success: false, error: "진행 중인 게임이 없습니다" }, status: :unprocessable_entity
    end

    game.finish!
    broadcast_catch_mind_event('catch-mind-finished', game)
    render json: { success: true, game: game.as_broadcast_json }
  end

  def signal
    channel_name = "presence-drawing-#{@room.room_code}"
    event_name = params[:type] == 'stroke' ? 'client-stroke' : 'client-cursor'
    signal_data = drawing_signal_params
    signal_data[:userId] = current_user.id.to_s
    signal_data[:userName] = current_user.name

    if defined?(Pusher)
      Pusher.trigger(channel_name, event_name, signal_data)
    end

    render json: { success: true }
  rescue => e
    render json: { success: false, error: e.message }, status: :unprocessable_entity
  end

  private

  def set_room
    @room = DrawingRoom.find_by(room_code: params[:room_code]&.upcase)
    unless @room && @room.active?
      respond_to do |format|
        format.html { redirect_to drawing_index_path, alert: "방을 찾을 수 없거나 종료된 방입니다" }
        format.json { render json: { success: false, error: "방을 찾을 수 없습니다" }, status: :not_found }
      end
    end
  end

  def verify_participant
    return unless @room
    participant = @room.participants.find_by(user: current_user, left_at: nil)
    unless participant
      render json: { success: false, error: "참여자가 아닙니다" }, status: :forbidden
    end
  end

  def broadcast_catch_mind_event(event_name, game)
    channel_name = "presence-drawing-#{@room.room_code}"
    return unless defined?(Pusher)

    # Send personalized data - drawer gets the word, others don't
    participants = @room.active_participants.pluck(:user_id)
    participants.each do |uid|
      include_word = (uid == game.current_drawer_id)
      data = game.as_broadcast_json(include_word: include_word)
      Pusher.trigger("private-drawing-user-#{uid}", event_name, data)
    end

    # Also send to presence channel without word for general listeners
    Pusher.trigger(channel_name, event_name, game.as_broadcast_json(include_word: false))
  end

  def broadcast_relay_event(event_name, data)
    channel_name = "presence-drawing-#{@room.room_code}"
    if defined?(Pusher)
      Pusher.trigger(channel_name, event_name, data)
    end
  end

  def drawing_signal_params
    permitted = params.fetch(:data, {}).permit(:type, :x, :y, :color, :brush, :size, :opacity, points: [])
    permitted.to_h
  end

  def require_login
    unless current_user
      respond_to do |format|
        format.html { redirect_to login_path, alert: "로그인이 필요합니다" }
        format.json { render json: { error: "로그인이 필요합니다" }, status: :unauthorized }
      end
    end
  end
end
