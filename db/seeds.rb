# 테스트 계정 생성
test_users = [
  { name: "테스트1", email: "test1@test.com", password: "password123" },
  { name: "테스트2", email: "test2@test.com", password: "password123" },
  { name: "테스트3", email: "test3@test.com", password: "password123" }
]

test_users.each do |user_data|
  User.find_or_create_by!(email: user_data[:email]) do |user|
    user.name = user_data[:name]
    user.password = user_data[:password]
  end
end

puts "테스트 계정 3개 생성 완료!"
