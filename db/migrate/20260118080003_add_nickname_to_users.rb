class AddNicknameToUsers < ActiveRecord::Migration[8.0]
  def change
    add_column :users, :nickname, :string, limit: 30
    add_index :users, :nickname, unique: true, where: "nickname IS NOT NULL"
  end
end
