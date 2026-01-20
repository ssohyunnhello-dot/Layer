require "test_helper"

class UsersControllerTest < ActionDispatch::IntegrationTest
  # 회원가입 성공 테스트
  test "should create user with valid data" do
    assert_difference "User.count", 1 do
      post signup_path, params: {
        user: {
          name: "NewUser",
          email: "newuser_#{Time.now.to_i}@test.com",
          password: "password123",
          password_confirmation: "password123",
          nickname: "newuser#{Time.now.to_i}"
        }
      }
    end
    assert_redirected_to main_path
  end

  # 회원가입 실패 테스트
  test "should fail signup with invalid email" do
    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "NewUser",
          email: "invalid-email",
          password: "password123",
          password_confirmation: "password123",
          nickname: "newuser_invalid"
        }
      }
    end
    assert_redirected_to login_path
  end

  test "should fail signup with short password" do
    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "NewUser",
          email: "short_pwd_#{Time.now.to_i}@test.com",
          password: "12345",
          password_confirmation: "12345",
          nickname: "shortpwd#{Time.now.to_i}"
        }
      }
    end
    assert_redirected_to login_path
  end

  test "should fail signup with mismatched password" do
    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "NewUser",
          email: "mismatch_#{Time.now.to_i}@test.com",
          password: "password123",
          password_confirmation: "different123",
          nickname: "mismatch#{Time.now.to_i}"
        }
      }
    end
    assert_redirected_to login_path
  end

  test "should fail signup with duplicate email" do
    existing_user = User.find_or_create_by!(email: "existing@test.com") do |u|
      u.name = "Existing"
      u.password = "password123"
      u.nickname = "existing"
    end

    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "NewUser",
          email: existing_user.email,
          password: "password123",
          password_confirmation: "password123",
          nickname: "duplicateemail"
        }
      }
    end
    assert_redirected_to login_path
  end

  test "should fail signup with short name" do
    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "A",
          email: "short_name_#{Time.now.to_i}@test.com",
          password: "password123",
          password_confirmation: "password123",
          nickname: "shortname#{Time.now.to_i}"
        }
      }
    end
    assert_redirected_to login_path
  end

  test "should fail signup with blank name" do
    assert_no_difference "User.count" do
      post signup_path, params: {
        user: {
          name: "",
          email: "blank_name_#{Time.now.to_i}@test.com",
          password: "password123",
          password_confirmation: "password123",
          nickname: "blankname#{Time.now.to_i}"
        }
      }
    end
    assert_redirected_to login_path
  end
end
