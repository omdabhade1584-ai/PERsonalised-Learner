
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ForgotPassword.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    // Demo navigation only. Email sending will be connected to FastAPI later.
    navigate("/reset-link-sent");
  };

  return (
    <div className="forgot-page">
      <div className="forgot-card">
        <Link to="/" className="forgot-brand">
          Personalised<span>Learner</span>
        </Link>

        <div className="forgot-icon">🔐</div>

        <h2>Forgot Password?</h2>

        <p className="forgot-description">
          Don't worry! Enter your registered email address
          and we'll help you reset your password.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email Address</label>

          <input
            type="email"
            placeholder="Enter your registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <button type="submit" className="forgot-button">
            Send Reset Link
          </button>
        </form>

        <Link to="/login" className="back-login">
          ← Back to Login
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
