import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconLayoutDashboard,
  IconUsers,
  IconBookOpen,
  IconBarChart,
  IconClipboardCheck,
  IconTrendingUp,
  IconLogOut,
  IconMenu,
  IconX,
  IconSearch,
  IconAlertCircle,
  IconRefresh,
  IconSparkles,
  IconArrowRight,
} from "../components/Icons";
import {
  downloadPilotCsv,
  getTeacherPilotAnalytics,
  getTeacherStudentMastery,
} from "../utils/learningApi";
import "../styles/dashboard.css";

function getInitials(name = "User") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

function TeacherDashboard() {
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [masteryMonitor, setMasteryMonitor] = useState(null);
  const [pilotAnalytics, setPilotAnalytics] = useState(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const teacherName = localStorage.getItem("name") || "Teacher";
  const initials = getInitials(teacherName);

  useEffect(() => {
    const fetchTeacherDashboard = async () => {
      const token = localStorage.getItem("access_token");
      const role = localStorage.getItem("role");

      if (!token || role !== "teacher") {
        navigate("/login");
        return;
      }

      try {
        const response = await fetch(
          "http://127.0.0.1:8000/teacher/dashboard",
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
          throw new Error(data.detail || "Unable to load teacher dashboard");
        }

        setDashboardData(data);
        const [monitor, pilot] = await Promise.all([
          getTeacherStudentMastery().catch(() => null),
          getTeacherPilotAnalytics().catch(() => null),
        ]);
        setMasteryMonitor(monitor);
        setPilotAnalytics(pilot);
      } catch (err) {
        console.error("Teacher dashboard error:", err);
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchTeacherDashboard();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");
    localStorage.removeItem("name");
    navigate("/login");
  };

  const students = useMemo(() => dashboardData?.students || [], [dashboardData]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      const matchesQuery =
        !q ||
        (student.name || "").toLowerCase().includes(q) ||
        (student.email || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "all" || student.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [students, searchQuery, statusFilter]);

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Teacher Dashboard</h2>
          <p>Gathering student progress and cohort insights...</p>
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

  if (!dashboardData) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconUsers size={24} />
          </div>
          <h2>No dashboard data found</h2>
          <p>Please try signing in again.</p>
          <button className="db-btn db-btn--secondary" onClick={handleLogout}>
            Back to Sign in
          </button>
        </div>
      </div>
    );
  }

  const avgProgress = dashboardData.average_progress ?? 0;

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

        <p className="db-nav-label">Instructor</p>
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
            href="#students"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconUsers size={18} />
            My Students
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
            href="#performance"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconBarChart size={18} />
            Performance
          </a>
        </nav>

        <div className="db-sidebar-footer">
          <div className="db-user-chip">
            <div className="db-user-avatar">{initials}</div>
            <div className="db-user-meta">
              <div className="db-user-name">{teacherName}</div>
              <div className="db-user-role">Teacher Account</div>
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
              <h2 className="db-topbar-title">Teacher Dashboard</h2>
              <p className="db-topbar-sub">
                Monitor student mastery and learning outcomes
              </p>
            </div>
          </div>

          <div className="db-topbar-right">
            <span className="db-role-pill">Teacher Portal</span>
            <div className="db-topbar-avatar" title={teacherName}>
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
                Instructor Analytics
              </span>
              <h1>Welcome back, {teacherName}</h1>
              <p>
                Review live student progress across subjects and quickly spot
                learners who could benefit from extra guidance.
              </p>
            </div>
            <a href="#students" className="db-hero-action">
              Inspect Students
              <IconArrowRight size={16} />
            </a>
          </section>

          {/* KPI Stats */}
          <section className="db-stats-grid" aria-label="Instructor statistics">
            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Students</span>
                <div className="db-stat-icon db-stat-icon--indigo">
                  <IconUsers size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {dashboardData.total_students ?? 0}
              </div>
              <div className="db-stat-foot">Registered students</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Subjects</span>
                <div className="db-stat-icon db-stat-icon--cyan">
                  <IconBookOpen size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {dashboardData.total_subjects ?? 0}
              </div>
              <div className="db-stat-foot">Subjects in learning records</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Average Progress</span>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconTrendingUp size={19} />
                </div>
              </div>
              <div className="db-stat-value">{avgProgress}%</div>
              <div className="db-stat-foot">Average cohort mastery</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Pending Reviews</span>
                <div className="db-stat-icon db-stat-icon--amber">
                  <IconClipboardCheck size={19} />
                </div>
              </div>
              <div className="db-stat-value">
                {dashboardData.pending_reviews ?? 0}
              </div>
              <div className="db-stat-foot">Assessments awaiting review</div>
            </div>
          </section>

          {/* Student Performance Table */}
          <section className="db-section" id="students">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">Student Performance</h2>
                <p className="db-section-sub">
                  Search and filter students by learning status
                </p>
              </div>
              <span className="db-live-badge">
                <span className="db-live-dot" />
                Live database data
              </span>
            </div>

            <div className="db-panel">
              <div className="db-toolbar">
                <div className="db-search-box">
                  <span className="db-search-icon">
                    <IconSearch size={15} />
                  </span>
                  <input
                    type="text"
                    className="db-search-input"
                    placeholder="Search students by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="db-filter-group">
                  {["all", "Active", "Needs Attention"].map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`db-filter-btn ${
                        statusFilter === status ? "active" : ""
                      }`}
                      onClick={() => setStatusFilter(status)}
                    >
                      {status === "all" ? "All" : status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="db-table-wrap">
                <table className="db-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Email</th>
                      <th>Progress</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length > 0 ? (
                      filteredStudents.map((student, index) => {
                        const pct = student.progress ?? 0;
                        const isActive = student.status === "Active";
                        return (
                          <tr key={student.email || index}>
                            <td>
                              <div className="db-person-cell">
                                <div className="db-avatar-sm">
                                  {getInitials(student.name)}
                                </div>
                                <span className="db-person-name">
                                  {student.name}
                                </span>
                              </div>
                            </td>
                            <td className="db-email-cell">{student.email}</td>
                            <td>
                              <div className="db-table-progress">
                                <div className="db-progress-track">
                                  <div
                                    className={`db-progress-fill ${
                                      isActive
                                        ? "db-progress-fill--emerald"
                                        : "db-progress-fill--amber"
                                    }`}
                                    style={{
                                      width: `${Math.min(100, Math.max(0, pct))}%`,
                                    }}
                                  />
                                </div>
                                <span>{pct}%</span>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`db-badge ${
                                  isActive
                                    ? "db-badge--success"
                                    : "db-badge--warning"
                                }`}
                              >
                                <span className="db-badge-dot" />
                                {student.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan="4">
                          <div className="db-empty">
                            <div className="db-empty-icon">
                              <IconUsers size={22} />
                            </div>
                            <h3>No matching students</h3>
                            <p>
                              {students.length === 0
                                ? "No registered students found yet."
                                : "Try adjusting your search query or status filter."}
                            </p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Per-Student MCA Sem I Mastery Matrix */}
          {masteryMonitor && (
            <section className="db-section" id="mastery-matrix">
              <div className="db-section-header">
                <div>
                  <h2 className="db-section-title">
                    MCA Sem I — Student Mastery Monitor (BKT)
                  </h2>
                  <p className="db-section-sub">
                    Track every student across all{" "}
                    {masteryMonitor.total_topics ?? 0} syllabus units and spot
                    weak areas instantly
                  </p>
                </div>
                <span className="db-live-badge">
                  <span className="db-live-dot" />
                  Live BKT data
                </span>
              </div>

              <div className="db-panel">
                <div className="db-table-wrap">
                  <table className="db-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        {(masteryMonitor.subjects || []).map((sub) => (
                          <th key={sub.id} title={sub.name}>
                            {sub.code}
                          </th>
                        ))}
                        <th>Overall</th>
                        <th>Mastered / Weak</th>
                        <th>Weak Units</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(masteryMonitor.students || []).length > 0 ? (
                        masteryMonitor.students.map((st) => (
                          <tr key={st.email}>
                            <td>
                              <div className="db-person-cell">
                                <div className="db-avatar-sm">
                                  {getInitials(st.name)}
                                </div>
                                <div>
                                  <div className="db-person-name">{st.name}</div>
                                  <div className="db-email-cell">{st.email}</div>
                                </div>
                              </div>
                            </td>
                            {(masteryMonitor.subjects || []).map((sub) => {
                              const sc = st.subject_scores?.[sub.code];
                              const pct = sc?.mastery_percentage ?? 0;
                              return (
                                <td key={`${st.email}-${sub.code}`}>
                                  <strong>{pct}%</strong>
                                  <div
                                    style={{
                                      fontSize: "11.5px",
                                      color: "var(--slate-500)",
                                    }}
                                  >
                                    {sc?.mastered_topics ?? 0}/
                                    {sc?.total_topics ?? 0} mastered
                                  </div>
                                </td>
                              );
                            })}
                            <td>
                              <strong>{st.overall_mastery_percentage}%</strong>
                            </td>
                            <td>
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                <span className="db-badge db-badge--success">
                                  {st.mastered} mastered
                                </span>
                                {st.weak > 0 && (
                                  <span className="db-badge db-badge--warning">
                                    {st.weak} weak
                                  </span>
                                )}
                              </div>
                            </td>
                            <td style={{ maxWidth: "260px", fontSize: "12.5px", color: "var(--slate-600)" }}>
                              {st.weak_topics?.length > 0 ? (
                                st.weak_topics.slice(0, 3).map((wt) => (
                                  <div key={wt.topic_id}>
                                    <strong>{wt.subject_code}:</strong>{" "}
                                    {wt.topic_title} ({wt.mastery_percentage}%)
                                  </div>
                                ))
                              ) : (
                                <span style={{ color: "var(--slate-400)" }}>
                                  No weak units flagged
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={(masteryMonitor.subjects?.length || 0) + 4}>
                            <div className="db-empty">
                              <h3>No students found</h3>
                              <p>Registered students will appear here automatically.</p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* Pilot Study & Class-Wide Weak Areas */}
          {pilotAnalytics && (
            <section className="db-section" id="pilot-analytics">
              <div className="db-section-header">
                <div>
                  <h2 className="db-section-title">
                    Pilot Study & Class-Wide Weak Areas
                  </h2>
                  <p className="db-section-sub">
                    Pre-test vs. post-test learning gain, time-on-task, and
                    common weak syllabus units
                  </p>
                </div>
                <button
                  type="button"
                  className="db-btn db-btn--secondary"
                  disabled={exportingCsv}
                  onClick={async () => {
                    setExportingCsv(true);
                    try {
                      await downloadPilotCsv();
                    } catch (err) {
                      console.error(err);
                    } finally {
                      setExportingCsv(false);
                    }
                  }}
                >
                  {exportingCsv ? "Exporting..." : "Export Anonymized CSV"}
                </button>
              </div>

              <div className="db-stats-grid">
                <div className="db-stat-card">
                  <div className="db-stat-head">
                    <span className="db-stat-label">Pre-Test Avg</span>
                  </div>
                  <div className="db-stat-value">
                    {pilotAnalytics.pilot_study?.pre_test_average != null
                      ? `${pilotAnalytics.pilot_study.pre_test_average}%`
                      : "—"}
                  </div>
                  <div className="db-stat-foot">
                    {pilotAnalytics.pilot_study?.pre_test_responses ?? 0} responses
                  </div>
                </div>

                <div className="db-stat-card">
                  <div className="db-stat-head">
                    <span className="db-stat-label">Post-Test Avg</span>
                  </div>
                  <div className="db-stat-value">
                    {pilotAnalytics.pilot_study?.post_test_average != null
                      ? `${pilotAnalytics.pilot_study.post_test_average}%`
                      : "—"}
                  </div>
                  <div className="db-stat-foot">
                    {pilotAnalytics.pilot_study?.post_test_responses ?? 0} responses
                  </div>
                </div>

                <div className="db-stat-card">
                  <div className="db-stat-head">
                    <span className="db-stat-label">Learning Gain</span>
                  </div>
                  <div className="db-stat-value">
                    {pilotAnalytics.pilot_study?.learning_gain_percentage != null
                      ? `${pilotAnalytics.pilot_study.learning_gain_percentage >= 0 ? "+" : ""}${pilotAnalytics.pilot_study.learning_gain_percentage}%`
                      : "—"}
                  </div>
                  <div className="db-stat-foot">Proposal target: ≥ +15%</div>
                </div>

                <div className="db-stat-card">
                  <div className="db-stat-head">
                    <span className="db-stat-label">Avg Time / Question</span>
                  </div>
                  <div className="db-stat-value">
                    {pilotAnalytics.average_time_seconds ?? 0}s
                  </div>
                  <div className="db-stat-foot">
                    {pilotAnalytics.total_interactions ?? 0} logged interactions
                  </div>
                </div>
              </div>

              {(pilotAnalytics.class_weak_units || []).length > 0 && (
                <div className="db-card">
                  <h3 className="db-subject-title" style={{ marginBottom: "14px" }}>
                    Class-Wide Weakest Units
                  </h3>
                  <div className="db-grid-2">
                    {pilotAnalytics.class_weak_units.map((u) => (
                      <div key={u.topic_id}>
                        <div className="db-progress-row">
                          <span>
                            <strong>{u.subject_code}</strong> · {u.topic_title} (
                            {u.weak_students} weak)
                          </span>
                          <strong>{u.average_mastery_percentage}%</strong>
                        </div>
                        <div className="db-progress-track">
                          <div
                            className="db-progress-fill db-progress-fill--amber"
                            style={{
                              width: `${Math.min(100, Math.max(0, u.average_mastery_percentage))}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Subjects & Performance Summary */}
          <section className="db-grid-2">
            <div className="db-card" id="subjects">
              <div className="db-subject-top">
                <div>
                  <h3 className="db-subject-title">Managed Subjects</h3>
                  <p className="db-subject-meta">
                    Active curriculum snapshot
                  </p>
                </div>
                <div className="db-stat-icon db-stat-icon--indigo">
                  <IconBookOpen size={19} />
                </div>
              </div>
              <p className="db-rec-text" style={{ marginBottom: "14px" }}>
                Create and manage subjects, ordered topics, prerequisites, and
                study materials for your students.
              </p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <Link
                  to="/teacher/subjects"
                  className="db-btn db-btn--primary"
                  style={{ textDecoration: "none" }}
                >
                  Manage Subjects & Topics
                  <IconArrowRight size={15} />
                </Link>
                <Link
                  to="/teacher/questions"
                  className="db-btn db-btn--secondary"
                  style={{ textDecoration: "none" }}
                >
                  Question Bank & Analytics
                  <IconArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="db-card" id="performance">
              <div className="db-subject-top">
                <div>
                  <h3 className="db-subject-title">Cohort Mastery Overview</h3>
                  <p className="db-subject-meta">
                    Across {dashboardData.total_students ?? 0} registered
                    students
                  </p>
                </div>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconBarChart size={19} />
                </div>
              </div>
              <div className="db-progress-row">
                <span>Average student progress</span>
                <strong>{avgProgress}%</strong>
              </div>
              <div className="db-progress-track">
                <div
                  className="db-progress-fill"
                  style={{
                    width: `${Math.min(100, Math.max(0, avgProgress))}%`,
                  }}
                />
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default TeacherDashboard;
