import { Link } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconArrowRight,
  IconSparkles,
  IconTarget,
  IconBarChart,
  IconBrain,
  IconBookOpen,
  IconGraduationCap,
  IconUsers,
  IconShield,
  IconFlame,
  IconCheckCircle,
  IconLayers,
  IconTrendingUp,
} from "../components/Icons";
import "./Home.css";

function Home() {
  return (
    <div className="home-page">
      {/* NAVBAR */}
      <header className="home-navbar">
        <div className="home-container home-navbar-inner">
          <Link to="/" className="home-logo-link">
            <Logo />
          </Link>

          <nav className="home-nav-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#portals">Portals</a>
          </nav>

          <div className="home-nav-actions">
            <Link to="/login" className="home-btn home-btn--ghost">
              Sign in
            </Link>
            <Link to="/register" className="home-btn home-btn--primary">
              Get Started
              <IconArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="home-hero" id="home">
        <div className="home-hero-bg" aria-hidden="true" />
        <div className="home-container home-hero-grid">
          <div className="home-hero-content">
            <div className="home-eyebrow">
              <IconSparkles size={14} />
              AI-Powered Adaptive Learning Platform
            </div>

            <h1 className="home-hero-title">
              Learn Smarter.
              <br />
              Master Every Concept{" "}
              <span className="home-gradient-text">Faster.</span>
            </h1>

            <p className="home-hero-desc">
              Personalised Learner adapts to every student’s knowledge level,
              identifies weak concepts with Bayesian Knowledge Tracing, and
              builds a custom learning path backed by real-time instructor
              analytics.
            </p>

            <div className="home-hero-cta">
              <Link
                to="/register"
                className="home-btn home-btn--primary home-btn--lg"
              >
                Start Learning Free
                <IconArrowRight size={18} />
              </Link>
              <Link
                to="/login"
                className="home-btn home-btn--outline home-btn--lg"
              >
                Sign in to Portal
              </Link>
            </div>

            <div className="home-hero-trust">
              <span>
                <IconCheckCircle size={15} />
                Knowledge Tracing
              </span>
              <span>
                <IconCheckCircle size={15} />
                Adaptive Difficulty
              </span>
              <span>
                <IconCheckCircle size={15} />
                Role-Based Dashboards
              </span>
            </div>
          </div>

          {/* Product Preview Card */}
          <div className="home-hero-visual">
            <div className="preview-window">
              <div className="preview-window-bar">
                <div className="preview-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="preview-window-title">
                  Student Mastery Overview
                </span>
                <span className="preview-live">
                  <span className="preview-live-dot" />
                  Live
                </span>
              </div>

              <div className="preview-body">
                <div className="preview-top-row">
                  <div>
                    <p className="preview-kicker">WEEKLY PROGRESS</p>
                    <h3 className="preview-score">
                      78% <span>+12% this week</span>
                    </h3>
                  </div>
                  <div className="preview-streak">
                    <IconFlame size={16} />
                    <span>7 day streak</span>
                  </div>
                </div>

                <div className="preview-bar-lg">
                  <div className="preview-bar-lg-fill" />
                </div>

                <div className="preview-topics">
                  <div className="preview-topic-row">
                    <span className="preview-topic-name">
                      Data Structures
                    </span>
                    <div className="preview-mini-track">
                      <div style={{ width: "86%" }} />
                    </div>
                    <strong>86%</strong>
                  </div>
                  <div className="preview-topic-row">
                    <span className="preview-topic-name">
                      Algorithms &amp; Graphs
                    </span>
                    <div className="preview-mini-track">
                      <div
                        className="preview-fill--amber"
                        style={{ width: "54%" }}
                      />
                    </div>
                    <strong>54%</strong>
                  </div>
                  <div className="preview-topic-row">
                    <span className="preview-topic-name">
                      Database Systems
                    </span>
                    <div className="preview-mini-track">
                      <div
                        className="preview-fill--emerald"
                        style={{ width: "92%" }}
                      />
                    </div>
                    <strong>92%</strong>
                  </div>
                </div>

                <div className="preview-metrics">
                  <div>
                    <IconBookOpen size={16} />
                    <strong>12</strong>
                    <span>Lessons</span>
                  </div>
                  <div>
                    <IconTarget size={16} />
                    <strong>85%</strong>
                    <span>Accuracy</span>
                  </div>
                  <div>
                    <IconTrendingUp size={16} />
                    <strong>Top 15%</strong>
                    <span>Pace</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="preview-float-card">
              <div className="preview-float-icon">
                <IconSparkles size={16} />
              </div>
              <div>
                <strong>AI Recommendation</strong>
                <p>Practice Graph Traversal next</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="home-section" id="features">
        <div className="home-container">
          <div className="home-section-head">
            <span className="home-section-tag">CAPABILITIES</span>
            <h2>Everything You Need for Adaptive Education</h2>
            <p>
              Built from the ground up to connect student mastery modeling,
              personalised paths, and actionable teacher insights.
            </p>
          </div>

          <div className="home-features-grid">
            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--indigo">
                <IconBrain size={22} />
              </div>
              <h3>Knowledge Tracing (BKT)</h3>
              <p>
                Continuously estimates concept mastery and pinpoints weak topics
                before learners fall behind.
              </p>
            </div>

            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--violet">
                <IconTarget size={22} />
              </div>
              <h3>Personalised Learning Paths</h3>
              <p>
                Generates tailored resource recommendations aligned with each
                student’s prerequisite graph and pace.
              </p>
            </div>

            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--cyan">
                <IconLayers size={22} />
              </div>
              <h3>Adaptive Assessments</h3>
              <p>
                Adjusts quiz difficulty dynamically between easy, medium, and
                hard with targeted hints and feedback.
              </p>
            </div>

            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--emerald">
                <IconBarChart size={22} />
              </div>
              <h3>Instructor Analytics</h3>
              <p>
                Gives teachers live visibility into cohort progress, average
                mastery, and students needing attention.
              </p>
            </div>

            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--amber">
                <IconTrendingUp size={22} />
              </div>
              <h3>Progress Tracking</h3>
              <p>
                Visual mastery bars and completion stats help learners stay
                motivated and focused on measurable goals.
              </p>
            </div>

            <div className="home-feature-card">
              <div className="home-icon-box home-icon-box--slate">
                <IconShield size={22} />
              </div>
              <h3>Secure Role Access</h3>
              <p>
                JWT-secured authentication with dedicated workspaces for
                students, teachers, and administrators.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="home-section home-section--tint" id="how-it-works">
        <div className="home-container">
          <div className="home-section-head">
            <span className="home-section-tag">HOW IT WORKS</span>
            <h2>From Sign-Up to Mastery in Three Steps</h2>
          </div>

          <div className="home-steps-grid">
            <div className="home-step-card">
              <span className="home-step-num">01</span>
              <h3>Create Your Account</h3>
              <p>
                Join as a student or teacher in seconds and step into a
                workspace tailored to your role.
              </p>
            </div>
            <div className="home-step-card">
              <span className="home-step-num">02</span>
              <h3>Track &amp; Analyse Mastery</h3>
              <p>
                Monitor subject progress, completed topics, and learning hours
                in real time as knowledge evolves.
              </p>
            </div>
            <div className="home-step-card">
              <span className="home-step-num">03</span>
              <h3>Follow Guided Recommendations</h3>
              <p>
                Focus effort where it matters most with targeted next steps and
                adaptive practice feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PORTALS */}
      <section className="home-section" id="portals">
        <div className="home-container">
          <div className="home-section-head">
            <span className="home-section-tag">PORTALS</span>
            <h2>Choose Your Dedicated Workspace</h2>
            <p>
              Sign in through your role portal to access the tools designed for
              you.
            </p>
          </div>

          <div className="home-portals-grid">
            <Link to="/login" className="home-portal-card">
              <div className="home-icon-box home-icon-box--indigo">
                <IconGraduationCap size={24} />
              </div>
              <h3>Student Portal</h3>
              <p>
                View subject progress, personalised recommendations, and
                upcoming assessments.
              </p>
              <span className="home-portal-link">
                Student Sign in <IconArrowRight size={16} />
              </span>
            </Link>

            <Link to="/teacher-login" className="home-portal-card">
              <div className="home-icon-box home-icon-box--violet">
                <IconUsers size={24} />
              </div>
              <h3>Teacher Portal</h3>
              <p>
                Monitor student performance, track average progress, and spot
                learners who need support.
              </p>
              <span className="home-portal-link">
                Teacher Sign in <IconArrowRight size={16} />
              </span>
            </Link>

            <Link to="/admin-login" className="home-portal-card">
              <div className="home-icon-box home-icon-box--slate">
                <IconShield size={24} />
              </div>
              <h3>Admin Portal</h3>
              <p>
                Oversee all registered accounts, role distribution, and live
                platform status.
              </p>
              <span className="home-portal-link">
                Admin Sign in <IconArrowRight size={16} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="home-cta-section">
        <div className="home-container">
          <div className="home-cta-banner">
            <div>
              <h2>Ready to Transform How You Learn?</h2>
              <p>
                Create your free account today and experience structured,
                adaptive learning designed around you.
              </p>
            </div>
            <div className="home-cta-buttons">
              <Link to="/register" className="home-btn home-btn--white">
                Create Free Account
                <IconArrowRight size={16} />
              </Link>
              <Link to="/login" className="home-btn home-btn--white-ghost">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="home-footer">
        <div className="home-container home-footer-inner">
          <div className="home-footer-brand">
            <Logo light />
            <p>
              AI-based adaptive and personalised learning platform helping
              students master concepts at their own pace.
            </p>
          </div>

          <div className="home-footer-cols">
            <div>
              <h4>Platform</h4>
              <a href="#features">Features</a>
              <a href="#how-it-works">How It Works</a>
              <a href="#portals">Role Portals</a>
            </div>
            <div>
              <h4>Access</h4>
              <Link to="/login">Student Login</Link>
              <Link to="/teacher-login">Teacher Login</Link>
              <Link to="/admin-login">Admin Login</Link>
              <Link to="/register">Register</Link>
            </div>
          </div>
        </div>

        <div className="home-container home-footer-bottom">
          <p>© 2026 Personalised Learner. All rights reserved.</p>
          <p>Built with React &amp; FastAPI</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
