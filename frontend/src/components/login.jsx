
import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Auth.css";

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email,
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(
          typeof data.detail === "string"
            ? data.detail
            : "Login failed. Check your email and password."
        );
        return;
      }

      const dashboardRoutes = {
        student: "/student-dashboard",
        teacher: "/teacher-dashboard",
        admin: "/admin-dashboard",
      };

      const dashboard = dashboardRoutes[data.role];

      if (!dashboard || !data.access_token) {
        alert("Invalid login response from the server.");
        return;
      }

      localStorage.setItem("access_token", data.access_token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("email", data.email);
      localStorage.setItem("name", data.name);

      alert("Login successful!");
      window.location.href = dashboard;
    } catch (error) {
      console.error(error);
      alert("Cannot connect to FastAPI. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    alert("Google Login will be implemented using Google OAuth!");
  };

  return (
    <div className="login-page">
      {/* Left Section */}
      <div className="login-left">
        <Link to="/" className="login-brand">
          Personalised<span>Learner</span>
        </Link>

        <div className="login-welcome">
          <p className="login-tag">
            WELCOME TO PERSONALISED LEARNER
          </p>

          <h1>
            Unlock Your
            <br />
            Learning Potential.
          </h1>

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

      {/* Right Section */}
      <div className="login-right">
        <div className="login-form-card">
          <Link to="/" className="back-home">
            ← Back to Home
          </Link>

          <div className="login-heading">
            <h2>Welcome Back!</h2>
            <p>Login to continue your learning journey.</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin}>
            <label htmlFor="email">Email Address</label>

            <input
              id="email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>

            <div className="password-box">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              <Link to="/forgot-password">
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              className="auth-button"
              disabled={loading}
            >
              {loading ? "Logging in..." : "Login to Account"}
            </button>
          </form>

          {/* OR Divider */}
          <div className="auth-divider">
            <span>OR</span>
          </div>

          {/* Google Login */}
          <button
            type="button"
            className="google-button"
            onClick={handleGoogleLogin}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.98 46.98 31.8 46.98 24.55z"/>
              <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.96-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.16 1.45-4.95 2.3-8.18 2.3-6.26 0-11.47-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>

            Continue with Google
          </button>

          {/* Register Link */}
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
