import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  IconBrain,
} from "../components/Icons";
import {
  clearAuthSession,
  formatSubmittedDate,
  getPsychometricHistory,
} from "../utils/psychometricApi";
import { getStudentMastery } from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";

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
  const [masteryData, setMasteryData] = useState(null);
  const [assessmentHistory, setAssessmentHistory] = useState([]);
  const [historyError, setHistoryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const studentName = localStorage.getItem("name") || "Student";
  const initials = getInitials(studentName);

  useEffect(() => {
    let active = true;

    const fetchDashboardData = async () => {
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
          clearAuthSession();
          navigate("/login");
          return;
        }

        if (response.status === 404) {
          // Newly registered students may not have a learning record yet
          if (active) {
            setLearningData({
              total_subjects: 0,
              completed_topics: 0,
              learning_hours: 0,
              overall_progress: 0,
              subjects: [],
              recommendations: [],
            });
          }
        } else {
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.detail || "Unable to load dashboard data");
          }

          if (active) {
            setLearningData(data);
          }
        }

        try {
          const [historyData, masteryResp] = await Promise.all([
            getPsychometricHistory(),
            getStudentMastery().catch(() => null),
          ]);
          if (active) {
            setAssessmentHistory(historyData?.history || []);
            setMasteryData(masteryResp);
            setHistoryError("");
          }
        } catch (histErr) {
          if (!active) return;
          if (histErr.status === 401 || histErr.status === 403) {
            clearAuthSession();
            navigate("/login");
            return;
          }
          setHistoryError(
            histErr.message || "Unable to load past assessment results."
          );
        }
      } catch (err) {
        console.error("Dashboard error:", err);
        if (active) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogout = () => {
    clearAuthSession();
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

  const subjects =
    masteryData?.subjects?.length > 0
      ? masteryData.subjects.map((sub) => ({
          id: sub.id,
          name: `${sub.code} — ${sub.name}`,
          completed_topics: sub.mastered_topics ?? 0,
          total_topics: sub.total_topics ?? 0,
          progress: sub.average_mastery_percentage ?? 0,
        }))
      : learningData.subjects || [];
  const adaptiveRecommendations = masteryData?.recommendations || [];
  const recommendations = learningData.recommendations || [];
  const totalSubjectsCount =
    masteryData?.subjects?.length ?? learningData.total_subjects ?? 0;
  const completedTopicsCount =
    masteryData?.summary?.mastered ?? learningData.completed_topics ?? 0;
  const overallProgressCount =
    masteryData?.overall_mastery_percentage ??
    learningData.overall_progress ??
    0;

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
                {totalSubjectsCount}
              </div>
              <div className="db-stat-foot">Active enrolled subjects</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Mastered Topics</span>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconCheckCircle size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {completedTopicsCount}
              </div>
              <div className="db-stat-foot">Units at ≥ 80% BKT mastery</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Weak Units</span>
                <div className="db-stat-icon db-stat-icon--cyan">
                  <IconClock size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {masteryData?.summary?.weak ?? 0}
              </div>
              <div className="db-stat-foot">Flagged for revision</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Overall Mastery</span>
                <div className="db-stat-icon db-stat-icon--violet">
                  <IconTrendingUp size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {overallProgressCount}%
              </div>
              <div className="db-stat-foot">Combined BKT mastery</div>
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
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <Link
                  to="/learning-path"
                  className="db-btn db-btn--primary"
                  style={{ textDecoration: "none" }}
                >
                  Knowledge Graph & Path
                  <IconArrowRight size={15} />
                </Link>
                <Link
                  to="/subjects"
                  className="db-btn db-btn--secondary"
                  style={{ textDecoration: "none" }}
                >
                  Explore All Subjects
                  <IconArrowRight size={15} />
                </Link>
              </div>
            </div>

            {subjects.length > 0 ? (
              <div className="db-grid-2">
                {subjects.map((subject, index) => {
                  const pct = subject.progress ?? 0;
                  const tone = getProgressTone(pct);
                  const targetUrl = subject.id
                    ? `/subjects?subject=${subject.id}`
                    : "/subjects";
                  return (
                    <Link
                      to={targetUrl}
                      className="db-card"
                      key={subject.id || subject.name || index}
                      style={{
                        textDecoration: "none",
                        color: "inherit",
                        cursor: "pointer",
                        display: "block",
                      }}
                    >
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
                      <div
                        style={{
                          marginTop: "12px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          fontSize: "12.5px",
                          fontWeight: 600,
                          color: "var(--primary-600)",
                        }}
                      >
                        Open units & quizzes
                        <IconArrowRight size={13} />
                      </div>
                    </Link>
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

            {adaptiveRecommendations.length > 0 ? (
              <div className="db-grid-3">
                {adaptiveRecommendations.map((rec, index) => (
                  <div className="db-rec-card" key={`${rec.topic_id}-${index}`}>
                    <div className="db-rec-head">
                      <div className="db-rec-icon">
                        <IconLightbulb size={17} />
                      </div>
                      <span className="db-rec-tag">
                        {rec.subject_code} ·{" "}
                        {rec.status === "weak"
                          ? "Needs Revision"
                          : rec.status === "developing"
                          ? "Keep Practicing"
                          : "Next Ready"}
                      </span>
                    </div>
                    <h3 style={{ fontSize: "15px", fontWeight: 700 }}>
                      {rec.topic_title}
                    </h3>
                    <p className="db-rec-text">{rec.reason}</p>
                    <Link
                      to={`/topics/${rec.topic_id}/quiz`}
                      className="psy-history-link"
                      style={{ alignSelf: "flex-start" }}
                    >
                      {rec.status === "not_started"
                        ? "Start Unit Quiz"
                        : "Practice Now"}
                      <IconArrowRight size={13} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : recommendations.length > 0 ? (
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

          {/* Psychometric Assessments */}
          <section className="db-section" id="assessment">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">Psychometric Assessment</h2>
                <p className="db-section-sub">
                  Evaluate your reasoning across logical, numerical, verbal,
                  abstract, and problem-solving dimensions
                </p>
              </div>
              <Link
                to="/psychometric-assessment"
                className="db-btn db-btn--primary"
                style={{ textDecoration: "none" }}
              >
                Start Assessment
                <IconArrowRight size={15} />
              </Link>
            </div>

            <div className="db-card">
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "16px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "14px",
                  }}
                >
                  <div className="db-stat-icon db-stat-icon--indigo">
                    <IconBrain size={21} />
                  </div>
                  <div>
                    <h3 className="db-subject-title">
                      Aptitude & Reasoning Assessment
                    </h3>
                    <p className="db-subject-meta">
                      Timed multiple-choice test with shuffled questions and
                      dimension-wise scoring
                    </p>
                  </div>
                </div>
                <span className="db-badge db-badge--indigo">
                  <span className="db-badge-dot" />
                  5 Dimensions
                </span>
              </div>
            </div>

            <div className="db-panel">
              <div className="db-toolbar">
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 700 }}>
                    Saved Assessment Results
                  </h3>
                  <p style={{ fontSize: "12.5px", color: "var(--slate-500)" }}>
                    {assessmentHistory.length}{" "}
                    {assessmentHistory.length === 1 ? "attempt" : "attempts"}{" "}
                    recorded
                  </p>
                </div>
              </div>

              {historyError ? (
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconAlertCircle size={22} />
                  </div>
                  <h3>Couldn’t load past results</h3>
                  <p>{historyError}</p>
                </div>
              ) : assessmentHistory.length > 0 ? (
                <div className="db-table-wrap">
                  <table className="db-table">
                    <thead>
                      <tr>
                        <th>Date Submitted</th>
                        <th>Score</th>
                        <th>Answered</th>
                        <th>Unanswered</th>
                        <th>Performance</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assessmentHistory.map((item) => {
                        const pct = Number(item.percentage ?? 0);
                        const tone = getProgressTone(pct);
                        return (
                          <tr key={item.attempt_id}>
                            <td>{formatSubmittedDate(item.submitted_at)}</td>
                            <td>
                              <strong>
                                {item.correct}/{item.total_questions}
                              </strong>{" "}
                              ({pct}%)
                            </td>
                            <td>{item.answered}</td>
                            <td>{item.unanswered}</td>
                            <td>
                              <span className={`db-badge ${tone.badge}`}>
                                <span className="db-badge-dot" />
                                {pct >= 75
                                  ? "Strong"
                                  : pct >= 40
                                  ? "Developing"
                                  : "Needs Practice"}
                              </span>
                            </td>
                            <td>
                              <Link
                                to={`/psychometric-result/${item.attempt_id}`}
                                className="psy-history-link"
                              >
                                View Result
                                <IconArrowRight size={13} />
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconClipboardCheck size={22} />
                  </div>
                  <h3>No completed assessments yet</h3>
                  <p>
                    Click <strong>Start Assessment</strong> above to take your
                    first psychometric assessment and view your results here.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default StudentDashboard;
