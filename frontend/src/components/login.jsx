import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";
import {
  IconArrowLeft,
  IconArrowRight,
  IconMail,
  IconLock,
  IconEye,
  IconEyeOff,
  IconCheck,
  IconAlertCircle,
  IconSparkles,
  GoogleIcon,
} from "./Icons";
import "./Auth.css";

const ROLE_CONFIG = {
  student: {
    badge: "STUDENT PORTAL",
    headline: (
      <>
        Unlock Your
        <br />
        Learning Potential.
      </>
    ),
    description:
      "Every learner moves at a different pace. Pick up right where you left off with adaptive recommendations built around you.",
    heading: "Welcome back",
    subheading: "Sign in to continue your personalised learning journey.",
    benefits: [
      "Personalised topic mastery tracking",
      "Weak-concept identification with BKT",
      "Tailored learning path recommendations",
    ],
  },
  teacher: {
    badge: "TEACHER PORTAL",
    headline: (
      <>
        Guide Every Learner
        <br />
        With Live Insights.
      </>
    ),
    description:
      "Monitor class progress in real time, spot students who need extra help, and focus your instruction where it matters most.",
    heading: "Teacher Sign in",
    subheading: "Access your instructor analytics and student roster.",
    benefits: [
      "Real-time cohort performance table",
      "Instant identification of struggling learners",
      "Subject-level average mastery metrics",
    ],
  },
  admin: {
    badge: "ADMIN PORTAL",
    headline: (
      <>
        Manage the Platform
        <br />
        With Confidence.
      </>
    ),
    description:
      "Oversee registered student and teacher accounts, verify system health, and maintain role-based access control.",
    heading: "Admin Sign in",
    subheading: "Sign in with your administrator credentials.",
    benefits: [
      "Complete user directory & role counts",
      "Live database & auth status overview",
      "Role-protected administrative access",
    ],
  },
};

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || "";

function Login({ portalRole = "student" }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const googleBtnRef = useRef(null);

  const config = ROLE_CONFIG[portalRole] || ROLE_CONFIG.student;

  const completeAuth = useCallback((data) => {
    const dashboardRoutes = {
      student: "/student-dashboard",
      teacher: "/teacher-dashboard",
      admin: "/admin-dashboard",
    };

    const dashboard = dashboardRoutes[data.role];

    if (!dashboard || !data.access_token) {
      setError("Invalid login response from the server.");
      return;
    }

    localStorage.setItem("access_token", data.access_token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("email", data.email);
    localStorage.setItem("name", data.name);

    window.location.href = dashboard;
  }, []);

  const handleGoogleCredential = useCallback(
    async (credentialResponse) => {
      if (!credentialResponse?.credential) {
        setError("Google did not return a valid sign-in credential.");
        return;
      }

      setError("");
      setNotice("");
      setLoading(true);

      try {
        const response = await fetch("http://127.0.0.1:8000/auth/google", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            credential: credentialResponse.credential,
            role: portalRole,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          setError(
            typeof data.detail === "string"
              ? data.detail
              : "Google sign-in failed."
          );
          return;
        }

        completeAuth(data);
      } catch (err) {
        console.error(err);
        setError(
          "Cannot connect to the backend server. Make sure FastAPI is running."
        );
      } finally {
        setLoading(false);
      }
    },
    [completeAuth, portalRole]
  );

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleGoogleCredential,
      });

      googleBtnRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: Math.min(374, googleBtnRef.current.offsetWidth || 360),
      });
      return true;
    };

    if (renderGoogleButton()) return;

    const timer = setInterval(() => {
      if (renderGoogleButton()) {
        clearInterval(timer);
      }
    }, 200);

    const stopTimer = setTimeout(() => clearInterval(timer), 8000);

    return () => {
      clearInterval(timer);
      clearTimeout(stopTimer);
    };
  }, [handleGoogleCredential]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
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
        setError(
          typeof data.detail === "string"
            ? data.detail
            : "Login failed. Check your email and password."
        );
        return;
      }

      completeAuth(data);
    } catch (err) {
      console.error(err);
      setError(
        "Cannot connect to the backend server. Make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError("");
    setNotice(
      "To enable Google Sign-In, add your Google OAuth Client ID as GOOGLE_CLIENT_ID in backend/.env and VITE_GOOGLE_CLIENT_ID in frontend/.env, then restart both servers."
    );
  };

  return (
    <div className="auth-split">
      {/* Left Brand Panel */}
      <aside className="auth-brand-panel">
        <Link to="/" className="auth-brand-link">
          <Logo light />
        </Link>

        <div className="auth-panel-content">
          <div className="auth-panel-badge">
            <IconSparkles size={13} />
            {config.badge}
          </div>
          <h1>{config.headline}</h1>
          <p className="auth-panel-desc">{config.description}</p>

          <div className="auth-benefit-list">
            {config.benefits.map((item) => (
              <div className="auth-benefit-item" key={item}>
                <span className="auth-benefit-check">
                  <IconCheck size={14} />
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="auth-panel-footer">
          © 2026 Personalised Learner · Adaptive AI Education
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="auth-form-panel">
        <div className="auth-form-wrap">
          <Link to="/" className="auth-back-link">
            <IconArrowLeft size={15} />
            Back to home
          </Link>

          <div className="auth-card">
            <div className="auth-role-tabs" role="tablist" aria-label="Portal">
              <Link
                to="/login"
                className={`auth-role-tab ${
                  portalRole === "student" ? "active" : ""
                }`}
              >
                Student
              </Link>
              <Link
                to="/teacher-login"
                className={`auth-role-tab ${
                  portalRole === "teacher" ? "active" : ""
                }`}
              >
                Teacher
              </Link>
              <Link
                to="/admin-login"
                className={`auth-role-tab ${
                  portalRole === "admin" ? "active" : ""
                }`}
              >
                Admin
              </Link>
            </div>

            <div className="auth-heading">
              <h2>{config.heading}</h2>
              <p>{config.subheading}</p>
            </div>

            <form className="auth-form" onSubmit={handleLogin}>
              {error && (
                <div className="auth-alert auth-alert--error" role="alert">
                  <IconAlertCircle size={17} />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div className="auth-alert auth-alert--info" role="status">
                  <IconSparkles size={17} />
                  <span>{notice}</span>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="login-email">Email address</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconMail size={16} />
                  </span>
                  <input
                    id="login-email"
                    className="auth-input auth-input--with-icon"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <div className="auth-label-row">
                  <label htmlFor="login-password">Password</label>
                  <Link to="/forgot-password" className="auth-forgot-link">
                    Forgot password?
                  </Link>
                </div>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconLock size={16} />
                  </span>
                  <input
                    id="login-password"
                    className="auth-input auth-input--with-icon auth-input--with-toggle"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <IconEyeOff size={16} />
                    ) : (
                      <IconEye size={16} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to Account
                    <IconArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            {GOOGLE_CLIENT_ID ? (
              <div className="auth-google-gis" ref={googleBtnRef} />
            ) : (
              <button
                type="button"
                className="auth-google-btn"
                onClick={handleGoogleLogin}
              >
                <GoogleIcon size={18} />
                Continue with Google
              </button>
            )}

            <p className="auth-switch">
              Don’t have an account?
              <Link to="/register">Create one</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Login;
