ENV["RAILS_ENV"] ||= "test"
require_relative "../config/environment"
require "rails/test_help"

class ActiveSupport::TestCase
  # Run tests in parallel with specified workers
  parallelize(workers: :number_of_processors)

  # Setup all fixtures in test/fixtures/*.yml for all tests in alphabetical order.
  # fixtures :all

  # Add more helper methods to be used by all tests here...
  def sign_in(user)
    post login_path, params: { email: user.email, password: "password123" }
  end

  # Helper to create a user with all required fields
  def create_test_user(email:, name:, password: "password123", **options)
    nickname = options.delete(:nickname) || name.downcase.gsub(/[^a-z0-9]/, "_")
    User.find_or_create_by!(email: email) do |u|
      u.name = name
      u.password = password
      u.nickname = nickname
      options.each { |key, value| u.send("#{key}=", value) }
    end
  end
end
