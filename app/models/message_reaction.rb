class MessageReaction < ApplicationRecord
  belongs_to :server_message
  belongs_to :user

  validates :emoji, presence: true, length: { maximum: 32 }
  validates :user_id, uniqueness: { scope: [:server_message_id, :emoji], message: "이미 이 이모지로 반응했습니다" }

  # 자주 사용되는 이모지 목록
  COMMON_EMOJIS = %w[
    👍 👎 😀 😂 🥰 😍 🤔 😢 😡 🎉
    ❤️ 🔥 👀 🙏 💯 ✨ 🚀 👏 💪 🤝
  ].freeze

  def self.grouped_by_emoji(message_id)
    where(server_message_id: message_id)
      .group(:emoji)
      .select('emoji, COUNT(*) as count, GROUP_CONCAT(user_id) as user_ids')
      .map do |r|
        {
          emoji: r.emoji,
          count: r.count,
          user_ids: r.user_ids.split(',').map(&:to_i)
        }
      end
  end
end
