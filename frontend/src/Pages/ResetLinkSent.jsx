import { Link, useLocation } from "react-router-dom";
import Logo from "../components/Logo";
import { IconCheckCircle, IconArrowLeft } from "../components/Icons";
import "../components/Auth.css";
import "./ForgotPassword.css";

function ResetLinkSent() {
  const location = useLocation();
  const email = location.state?.email;

  return (
    <div className="recovery-page">
      <Link to="/" className="recovery-brand">
        <Logo />
      </Link>

      <div className="recovery-card">
        <div className="recovery-icon recovery-icon--success">
          <IconCheckCircle size={28} />
        </div>

        <h2>Check your inbox</h2>
        <p className="recovery-desc">
          If an account exists for{" "}
          <strong>{email || "your email address"}</strong>, a password reset
          link would be sent shortly.
        </p>

        <Link to="/login" className="auth-submit" style={{ textDecoration: "none" }}>
          Return to Sign in
        </Link>

        <p className="recovery-note">
          Demo preview — email delivery is not connected to the backend yet.
        </p>

        <Link to="/forgot-password" className="recovery-back">
          <IconArrowLeft size={15} />
          Try a different email
        </Link>
      </div>
    </div>
  );
}

export default ResetLinkSent;
