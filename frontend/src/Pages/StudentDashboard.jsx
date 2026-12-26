import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconLayoutDashboard,
  IconBookOpen,
  IconLightbulb,
  IconClipboardCheck,
  IconLogOut,
  IconMenu,
  IconX,
  IconClock,
  IconTrendingUp,
  IconCheckCircle,
  IconSparkles,
  IconArrowRight,
  IconAlertCircle,
  IconRefresh,
} from "../components/Icons";
import "../styles/dashboard.css";

function getInitials(name = "Student") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "S";
}

function getProgressTone(progress = 0) {
  if (progress >= 75) {
    return { badge: "db-badge--success", fill: "db-progress-fill--emerald", label: "On Track" };
  }
  if (progress >= 40) {
    return { badge: "db-badge--indigo", fill: "", label: "In Progress" };
  }
  return { badge: "db-badge--warning", fill: "db-progress-fill--amber", label: "Needs Focus" };
}

function StudentDashboard() {
  const navigate = useNavigate();

  const [learningData, setLearningData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const studentName = localStorage.getItem("name") || "Student";
  const initials = getInitials(studentName);

  useEffect(() => {
    const fetchLearningData = async () => {
      const token = localStorage.getItem("access_token");
      const role = localStorage.getItem("role");

      if (!token || role !== "student") {
        navigate("/login");
        return;
      }

      try {
        const response = await fetch(
          "http://127.0.0.1:8000/student/learning-data",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("role");
          localStorage.removeItem("email");
          localStorage.removeItem("name");
          navigate("/login");
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load dashboard data");
        }

        setLearningData(data);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchLearningData();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");
    localStorage.removeItem("name");
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading your dashboard</h2>
          <p>Fetching your subjects, progress, and recommendations...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconAlertCircle size={24} />
          </div>
          <h2>Unable to load dashboard</h2>
          <p>{error}</p>
          <div className="db-state-actions">
            <button
              className="db-btn db-btn--primary"
              onClick={() => window.location.reload()}
            >
              <IconRefresh size={15} />
              Try Again
            </button>
            <button className="db-btn db-btn--secondary" onClick={handleLogout}>
              <IconLogOut size={15} />
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!learningData) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconBookOpen size={24} />
          </div>
          <h2>No learning data found</h2>
          <p>Your learning record hasn’t been initialized yet.</p>
          <button className="db-btn db-btn--secondary" onClick={handleLogout}>
            Back to Sign in
          </button>
        </div>
      </div>
    );
  }

  const subjects = learningData.subjects || [];
  const recommendations = learningData.recommendations || [];

  return (
    <div className="db-shell">
      <div
        className={`db-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`db-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="db-sidebar-top">
          <Logo light size="sm" />
          <button
            className="db-sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <IconX size={18} />
          </button>
        </div>

        <p className="db-nav-label">Workspace</p>
        <nav className="db-nav">
          <a
            href="#overview"
            className="db-nav-link active"
            onClick={() => setSidebarOpen(false)}
          >
            <IconLayoutDashboard size={18} />
            Dashboard
          </a>
          <a
            href="#subjects"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconBookOpen size={18} />
            My Subjects
          </a>
          <a
            href="#recommendations"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconLightbulb size={18} />
            Recommendations
          </a>
          <a
            href="#assessment"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconClipboardCheck size={18} />
            Assessments
          </a>
        </nav>

        <div className="db-sidebar-footer">
          <div className="db-user-chip">
            <div className="db-user-avatar">{initials}</div>
            <div className="db-user-meta">
              <div className="db-user-name">{studentName}</div>
              <div className="db-user-role">Student Account</div>
            </div>
          </div>

          <button className="db-logout-btn" onClick={handleLogout}>
            <IconLogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="db-main">
        <header className="db-topbar">
          <div className="db-topbar-left">
            <button
              className="db-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <IconMenu size={19} />
            </button>
            <div>
              <h2 className="db-topbar-title">Student Dashboard</h2>
              <p className="db-topbar-sub">
                Track your mastery and adaptive learning path
              </p>
            </div>
          </div>

          <div className="db-topbar-right">
            <span className="db-role-pill">Student Portal</span>
            <div className="db-topbar-avatar" title={studentName}>
              {initials}
            </div>
          </div>
        </header>

        <main className="db-content">
          {/* Welcome Hero */}
          <section className="db-hero" id="overview">
            <div className="db-hero-body">
              <span className="db-hero-eyebrow">
                <IconSparkles size={13} />
                Personalised Learning Space
              </span>
              <h1>Welcome back, {studentName}</h1>
              <p>
                Stay consistent and focus on your highest-impact topics. Your
                progress updates directly from your learning records.
              </p>
            </div>
            <a href="#subjects" className="db-hero-action">
              View My Subjects
              <IconArrowRight size={16} />
            </a>
          </section>

          {/* KPI Stats */}
          <section className="db-stats-grid" aria-label="Learning statistics">
            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Subjects</span>
                <div className="db-stat-icon db-stat-icon--indigo">
                  <IconBookOpen size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {learningData.total_subjects ?? 0}
              </div>
              <div className="db-stat-foot">Active enrolled subjects</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Completed Topics</span>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconCheckCircle size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {learningData.completed_topics ?? 0}
              </div>
              <div className="db-stat-foot">Topics mastered so far</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Learning Hours</span>
                <div className="db-stat-icon db-stat-icon--cyan">
                  <IconClock size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {learningData.learning_hours ?? 0}
              </div>
              <div className="db-stat-foot">Total study time logged</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Overall Progress</span>
                <div className="db-stat-icon db-stat-icon--violet">
                  <IconTrendingUp size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {learningData.overall_progress ?? 0}%
              </div>
              <div className="db-stat-foot">Combined course mastery</div>
            </div>
          </section>

          {/* Subjects */}
          <section className="db-section" id="subjects">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">My Subjects</h2>
                <p className="db-section-sub">
                  Mastery breakdown across your active courses
                </p>
              </div>
              <span className="db-live-badge">
                <span className="db-live-dot" />
                Live data
              </span>
            </div>

            {subjects.length > 0 ? (
              <div className="db-grid-2">
                {subjects.map((subject, index) => {
                  const pct = subject.progress ?? 0;
                  const tone = getProgressTone(pct);
                  return (
                    <div className="db-card" key={subject.name || index}>
                      <div className="db-subject-top">
                        <div>
                          <h3 className="db-subject-title">{subject.name}</h3>
                          <p className="db-subject-meta">
                            {subject.completed_topics} of {subject.total_topics}{" "}
                            topics completed
                          </p>
                        </div>
                        <span className={`db-badge ${tone.badge}`}>
                          <span className="db-badge-dot" />
                          {tone.label}
                        </span>
                      </div>

                      <div className="db-progress-row">
                        <span>Mastery progress</span>
                        <strong>{pct}%</strong>
                      </div>
                      <div className="db-progress-track">
                        <div
                          className={`db-progress-fill ${tone.fill}`}
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="db-panel">
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconBookOpen size={22} />
                  </div>
                  <h3>No subjects yet</h3>
                  <p>
                    Once subjects are added to your learning record, your
                    progress bars will appear here.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Recommendations */}
          <section className="db-section" id="recommendations">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">
                  Personalised Recommendations
                </h2>
                <p className="db-section-sub">
                  Suggested next actions based on your current progress
                </p>
              </div>
            </div>

            {recommendations.length > 0 ? (
              <div className="db-grid-3">
                {recommendations.map((recommendation, index) => (
                  <div className="db-rec-card" key={index}>
                    <div className="db-rec-head">
                      <div className="db-rec-icon">
                        <IconLightbulb size={17} />
                      </div>
                      <span className="db-rec-tag">
                        Recommended #{index + 1}
                      </span>
                    </div>
                    <p className="db-rec-text">{recommendation}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="db-panel">
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconSparkles size={22} />
                  </div>
                  <h3>No recommendations yet</h3>
                  <p>
                    Keep learning to unlock tailored study suggestions here.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Assessments Placeholder */}
          <section className="db-section" id="assessment">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">Adaptive Assessments</h2>
                <p className="db-section-sub">
                  Dynamic quizzes tailored to your knowledge level
                </p>
              </div>
            </div>

            <div className="db-panel">
              <div className="db-empty">
                <div className="db-empty-icon">
                  <IconClipboardCheck size={22} />
                </div>
                <h3>No upcoming assessments</h3>
                <p>
                  Your adaptive quizzes with easy, medium, and hard difficulty
                  levels will appear here when assigned.
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;
