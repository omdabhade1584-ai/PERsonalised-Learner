import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import {
  IconArrowLeft,
  IconArrowRight,
  IconUser,
  IconMail,
  IconLock,
  IconEye,
  IconEyeOff,
  IconCheck,
  IconCheckCircle,
  IconAlertCircle,
  IconSparkles,
  IconChevronDown,
} from "./Icons";
import "./Auth.css";

function Register() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "student",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
      general: "",
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    let newErrors = {};

    const name = formData.name.trim();
    const email = formData.email.trim();
    const password = formData.password;
    const confirmPassword = formData.confirmPassword;

    // Name validation
    if (name.length < 2) {
      newErrors.name = "Name must contain at least 2 characters.";
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email)) {
      newErrors.email = "Please enter a valid email address.";
    }

    // Password validation
    if (password.length < 8) {
      newErrors.password = "Password must contain at least 8 characters.";
    } else if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      newErrors.password = "Include uppercase, lowercase and a number.";
    }

    // Confirm password validation
    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);
    setSuccess("");

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name,
          email: email,
          password: password,
          role: formData.role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 422) {
          setErrors({
            email: "Please check your registration details.",
          });
        } else {
          setErrors({
            general: data.detail || "Registration failed.",
          });
        }
        return;
      }

      setSuccess("Account created! Redirecting you to sign in...");

      setFormData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "student",
      });

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error) {
      console.error("Registration error:", error);
      setErrors({
        general: "Cannot connect to server. Please try again.",
      });
    } finally {
      setLoading(false);
    }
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
            GET STARTED FREE
          </div>
          <h1>
            Start Your Adaptive
            <br />
            Learning Journey.
          </h1>
          <p className="auth-panel-desc">
            Create an account in under a minute and unlock personalised mastery
            tracking, guided recommendations, and role-based analytics.
          </p>

          <div className="auth-benefit-list">
            <div className="auth-benefit-item">
              <span className="auth-benefit-check">
                <IconCheck size={14} />
              </span>
              <span>Choose Student or Teacher workspace</span>
            </div>
            <div className="auth-benefit-item">
              <span className="auth-benefit-check">
                <IconCheck size={14} />
              </span>
              <span>Protected with bcrypt hashing &amp; JWT</span>
            </div>
            <div className="auth-benefit-item">
              <span className="auth-benefit-check">
                <IconCheck size={14} />
              </span>
              <span>Instant access to your live dashboard</span>
            </div>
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
            <div className="auth-heading">
              <h2>Create your account</h2>
              <p>Join Personalised Learner and start progressing faster.</p>
            </div>

            <form className="auth-form" onSubmit={handleRegister}>
              {errors.general && (
                <div className="auth-alert auth-alert--error" role="alert">
                  <IconAlertCircle size={17} />
                  <span>{errors.general}</span>
                </div>
              )}

              {success && (
                <div className="auth-alert auth-alert--success" role="status">
                  <IconCheckCircle size={17} />
                  <span>{success}</span>
                </div>
              )}

              <div className="auth-field">
                <label htmlFor="reg-name">Full name</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconUser size={16} />
                  </span>
                  <input
                    id="reg-name"
                    className={`auth-input auth-input--with-icon ${
                      errors.name ? "is-error" : ""
                    }`}
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </div>
                {errors.name && (
                  <p className="auth-field-error">{errors.name}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-email">Email address</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconMail size={16} />
                  </span>
                  <input
                    id="reg-email"
                    className={`auth-input auth-input--with-icon ${
                      errors.email ? "is-error" : ""
                    }`}
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
                {errors.email && (
                  <p className="auth-field-error">{errors.email}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-password">Password</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconLock size={16} />
                  </span>
                  <input
                    id="reg-password"
                    className={`auth-input auth-input--with-icon auth-input--with-toggle ${
                      errors.password ? "is-error" : ""
                    }`}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Min. 8 chars, A-Z, a-z, 0-9"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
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
                {errors.password && (
                  <p className="auth-field-error">{errors.password}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-confirm">Confirm password</label>
                <div className="auth-input-wrap">
                  <span className="auth-input-icon">
                    <IconLock size={16} />
                  </span>
                  <input
                    id="reg-confirm"
                    className={`auth-input auth-input--with-icon ${
                      errors.confirmPassword ? "is-error" : ""
                    }`}
                    type="password"
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="auth-field-error">{errors.confirmPassword}</p>
                )}
              </div>

              <div className="auth-field">
                <label htmlFor="reg-role">Account role</label>
                <div className="auth-select-wrap">
                  <select
                    id="reg-role"
                    className="auth-select"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                  >
                    <option value="student">Student</option>
                    <option value="teacher">Teacher</option>
                  </select>
                  <span className="auth-select-chevron">
                    <IconChevronDown size={16} />
                  </span>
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
                    Creating account...
                  </>
                ) : (
                  <>
                    Create Account
                    <IconArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <p className="auth-switch">
              Already have an account?
              <Link to="/login">Sign in</Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Register;
