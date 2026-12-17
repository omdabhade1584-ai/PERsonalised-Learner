
import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

function Login() {
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    alert("Login form submitted!");
  };

  return (
    <div className="login-page">

      <div className="login-left">
        <Link to="/" className="login-brand">
          Personalised<span>Learner</span>
        </Link>

        <div className="login-welcome">
          <p className="login-tag">WELCOME TO PERSONALISED LEARNER</p>
          <h1>Unlock Your<br />Learning Potential.</h1>
          <p>
            Every learner is different. Start your personalised
            learning journey and achieve your goals.
          </p>

          <div className="login-benefits">
            <p>✓ Personalised learning experience</p>
            <p>✓ Track your learning progress</p>
            <p>✓ Improve your knowledge every day</p>
          </div>
        </div>

        <p className="login-left-footer">
          Learn at your own pace. Achieve your goals.
        </p>
      </div>

      <div className="login-right">
        <div className="login-form-card">

          <Link to="/" className="back-home">← Back to Home</Link>

          <div className="login-heading">
            <h2>Welcome Back!</h2>
            <p>Login to continue your learning journey.</p>
          </div>

          <form onSubmit={handleLogin}>

            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email address"
              required
            />

            <label>Password</label>
            <div className="password-box">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                required
              />

              <button
                type="button"
                className="show-btn"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <div className="form-options">
              <label className="remember">
                <input type="checkbox" />
                Remember me
              </label>

              <Link to="/forgot-password">
                Forgot Password?
              </Link>
            </div>

            <button type="submit" className="auth-button">
              Login to Account
            </button>

          </form>

          <p className="auth-switch">
            Don't have an account?
            <Link to="/register"> Register</Link>
          </p>

        </div>
      </div>

    </div>
  );
}

export default Login;
