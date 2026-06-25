class MemberRole < ApplicationRecord
  belongs_to :server_member
  belongs_to :role

  validates :role_id, uniqueness: { scope: :server_member_id }
end
