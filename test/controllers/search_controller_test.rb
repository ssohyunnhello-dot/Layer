require "test_helper"

class SearchControllerTest < ActionDispatch::IntegrationTest
  setup do
    @user = User.create!(name: "Searcher", email: "srch_#{Time.now.to_i}_#{rand(10000)}@test.com",
                         password: "password123", nickname: "searcher#{Time.now.to_i}#{rand(1000)}")
    @target = User.create!(name: "FindMe", email: "find_#{Time.now.to_i}_#{rand(10000)}@test.com",
                           password: "password123", nickname: "findme_unique#{rand(100000)}")
    @owner = User.create!(name: "SrvOwner", email: "sown_#{Time.now.to_i}_#{rand(10000)}@test.com",
                          password: "password123", nickname: "sown#{Time.now.to_i}#{rand(1000)}")
    @public_server = Server.create!(name: "FindableServer#{rand(100000)}", owner: @owner, public: true)
    @private_server = Server.create!(name: "HiddenServer#{rand(100000)}", owner: @owner, public: false)
  end

  test "requires login" do
    get search_path(q: "find"), as: :json
    assert_response :unauthorized
  end

  test "short query returns no results" do
    sign_in(@user)
    get search_path(q: "a"), as: :json
    json = JSON.parse(response.body)
    assert_empty json["users"]
    assert_empty json["servers"]
  end

  test "finds user by nickname" do
    sign_in(@user)
    get search_path(q: "findme_unique"), as: :json
    json = JSON.parse(response.body)
    assert_includes json["users"].map { |u| u["id"] }, @target.id
  end

  test "finds public server by name" do
    sign_in(@user)
    get search_path(q: "FindableServer"), as: :json
    json = JSON.parse(response.body)
    assert_includes json["servers"].map { |s| s["id"] }, @public_server.id
  end

  test "does not return private servers" do
    sign_in(@user)
    get search_path(q: "HiddenServer"), as: :json
    json = JSON.parse(response.body)
    assert_not_includes json["servers"].map { |s| s["id"] }, @private_server.id
  end

  test "does not return self in user results" do
    sign_in(@user)
    get search_path(q: "searcher"), as: :json
    json = JSON.parse(response.body)
    assert_not_includes json["users"].map { |u| u["id"] }, @user.id
  end

  test "html page renders" do
    sign_in(@user)
    get search_path(q: "findme_unique")
    assert_response :success
    assert_match "findme_unique", response.body
  end

  private

  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end
end
