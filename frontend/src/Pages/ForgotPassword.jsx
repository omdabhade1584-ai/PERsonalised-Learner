import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import { IconMail, IconArrowLeft, IconArrowRight, IconLock } from "../components/Icons";
import "../components/Auth.css";
import "./ForgotPassword.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    // Demo navigation only. Email sending will be connected to FastAPI later.
    navigate("/reset-link-sent", { state: { email } });
  };

  return (
    <div className="recovery-page">
      <Link to="/" className="recovery-brand">
        <Logo />
      </Link>

      <div className="recovery-card">
        <div className="recovery-icon">
          <IconLock size={26} />
        </div>

        <h2>Forgot your password?</h2>
        <p className="recovery-desc">
          Enter your registered email address and we’ll send you instructions to
          reset your password.
        </p>

        <form className="recovery-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="reset-email">Email address</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon">
                <IconMail size={16} />
              </span>
              <input
                id="reset-email"
                className="auth-input auth-input--with-icon"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="auth-submit">
            Send Reset Link
            <IconArrowRight size={16} />
          </button>
        </form>

        <Link to="/login" className="recovery-back">
          <IconArrowLeft size={15} />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
