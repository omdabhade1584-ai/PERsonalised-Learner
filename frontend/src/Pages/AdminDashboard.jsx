import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconLayoutDashboard,
  IconUsers,
  IconGraduationCap,
  IconBriefcase,
  IconShield,
  IconDatabase,
  IconCheckCircle,
  IconLogOut,
  IconMenu,
  IconX,
  IconSearch,
  IconAlertCircle,
  IconRefresh,
  IconArrowRight,
} from "../components/Icons";
import { updateAdminUserStatus } from "../utils/learningApi";
import "../styles/dashboard.css";

function getInitials(name = "User") {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "A"
  );
}

function getRoleBadgeClass(role) {
  if (role === "student") return "db-badge--success";
  if (role === "teacher") return "db-badge--indigo";
  if (role === "admin") return "db-badge--warning";
  return "db-badge--neutral";
}

function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [updatingEmail, setUpdatingEmail] = useState("");

  const adminName = localStorage.getItem("name") || "Administrator";
  const initials = getInitials(adminName);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");
    localStorage.removeItem("name");
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      const token = localStorage.getItem("access_token");
      const role = localStorage.getItem("role");

      if (!token || role !== "admin") {
        navigate("/login", { replace: true });
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/admin/dashboard", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("role");
          localStorage.removeItem("email");
          localStorage.removeItem("name");
          navigate("/login", { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load admin dashboard");
        }

        setData(await response.json());
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [navigate]);

  const users = useMemo(() => data?.users || [], [data]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      const matchesQuery =
        !q ||
        (user.name || "").toLowerCase().includes(q) ||
        (user.email || "").toLowerCase().includes(q);
      const matchesRole = roleFilter === "all" || user.role === roleFilter;
      return matchesQuery && matchesRole;
    });
  }, [users, searchQuery, roleFilter]);

  const handleStatusChange = async (targetEmail, nextStatus) => {
    setUpdatingEmail(targetEmail);
    try {
      await updateAdminUserStatus(targetEmail, nextStatus);
      setData((prev) =>
        prev
          ? {
              ...prev,
              users: (prev.users || []).map((u) =>
                u.email === targetEmail ? { ...u, status: nextStatus } : u
              ),
            }
          : prev
      );
    } catch (err) {
      setError(err.message || "Unable to update user status.");
    } finally {
      setUpdatingEmail("");
    }
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Admin Dashboard</h2>
          <p>Fetching platform accounts and system health...</p>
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
          <h2>Dashboard Error</h2>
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

  if (!data) return null;

  const totalUsers = data.total_users || 0;
  const studentShare =
    totalUsers > 0 ? Math.round(((data.total_students || 0) / totalUsers) * 100) : 0;
  const teacherShare =
    totalUsers > 0 ? Math.round(((data.total_teachers || 0) / totalUsers) * 100) : 0;
  const adminCount = users.filter((u) => u.role === "admin").length;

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

        <p className="db-nav-label">Administration</p>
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
            href="#users"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconUsers size={18} />
            User Management
          </a>
          <a
            href="#breakdown"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconGraduationCap size={18} />
            Role Breakdown
          </a>
          <a
            href="#system"
            className="db-nav-link"
            onClick={() => setSidebarOpen(false)}
          >
            <IconShield size={18} />
            System Overview
          </a>
        </nav>

        <div className="db-sidebar-footer">
          <div className="db-user-chip">
            <div className="db-user-avatar">{initials}</div>
            <div className="db-user-meta">
              <div className="db-user-name">{adminName}</div>
              <div className="db-user-role">Administrator</div>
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
              <h2 className="db-topbar-title">Admin Dashboard</h2>
              <p className="db-topbar-sub">
                Manage platform accounts and monitor system health
              </p>
            </div>
          </div>

          <div className="db-topbar-right">
            <span className="db-role-pill">Admin Portal</span>
            <div className="db-topbar-avatar" title={adminName}>
              {initials}
            </div>
          </div>
        </header>

        <main className="db-content">
          {/* Welcome Hero */}
          <section className="db-hero" id="overview">
            <div className="db-hero-body">
              <span className="db-hero-eyebrow">
                <IconShield size={13} />
                System Administration
              </span>
              <h1>Welcome back, {adminName}</h1>
              <p>
                Review registered accounts across all roles, filter your user
                directory, and verify live platform services.
              </p>
            </div>
            <a href="#users" className="db-hero-action">
              Manage Users
              <IconArrowRight size={16} />
            </a>
          </section>

          {/* KPI Stats */}
          <section className="db-stats-grid" aria-label="Platform statistics">
            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Users</span>
                <div className="db-stat-icon db-stat-icon--indigo">
                  <IconUsers size={19} />
                </div>
              </div>
              <div className="db-stat-value">{totalUsers}</div>
              <div className="db-stat-foot">All registered accounts</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Students</span>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconGraduationCap size={19} />
                </div>
              </div>
              <div className="db-stat-value">{data.total_students}</div>
              <div className="db-stat-foot">{studentShare}% of platform</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Teachers</span>
                <div className="db-stat-icon db-stat-icon--violet">
                  <IconBriefcase size={19} />
                </div>
              </div>
              <div className="db-stat-value">{data.total_teachers}</div>
              <div className="db-stat-foot">{teacherShare}% of platform</div>
            </div>

            <div className="db-stat-card">
              <div className="db-stat-head">
                <span className="db-stat-label">Total Admins</span>
                <div className="db-stat-icon db-stat-icon--amber">
                  <IconShield size={19} />
                </div>
              </div>
              <div className="db-stat-value">{adminCount}</div>
              <div className="db-stat-foot">Administrator accounts</div>
            </div>
          </section>

          {/* User Management Table */}
          <section className="db-section" id="users">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">User Management</h2>
                <p className="db-section-sub">
                  Browse and filter every registered account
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
                    placeholder="Search users by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div className="db-filter-group">
                  {["all", "student", "teacher", "admin"].map((role) => (
                    <button
                      key={role}
                      type="button"
                      className={`db-filter-btn ${
                        roleFilter === role ? "active" : ""
                      }`}
                      onClick={() => setRoleFilter(role)}
                    >
                      {role === "all"
                        ? "All"
                        : role.charAt(0).toUpperCase() + role.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="db-table-wrap">
                <table className="db-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan="5">
                          <div className="db-empty">
                            <div className="db-empty-icon">
                              <IconUsers size={22} />
                            </div>
                            <h3>No matching users</h3>
                            <p>
                              {users.length === 0
                                ? "No users found in the database."
                                : "Try adjusting your search or role filter."}
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((user) => {
                        const userStatus = user.status || "approved";
                        const isSuspended = userStatus === "suspended";
                        return (
                        <tr key={user.email}>
                          <td>
                            <div className="db-person-cell">
                              <div className="db-avatar-sm">
                                {getInitials(user.name)}
                              </div>
                              <span className="db-person-name">{user.name}</span>
                            </div>
                          </td>
                          <td className="db-email-cell">{user.email}</td>
                          <td>
                            <span
                              className={`db-badge ${getRoleBadgeClass(
                                user.role
                              )}`}
                              style={{ textTransform: "capitalize" }}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`db-badge ${
                                isSuspended
                                  ? "db-badge--warning"
                                  : "db-badge--success"
                              }`}
                              style={{ textTransform: "capitalize" }}
                            >
                              <span className="db-badge-dot" />
                              {userStatus}
                            </span>
                          </td>
                          <td>
                            {user.role !== "admin" ? (
                              <button
                                type="button"
                                className="db-filter-btn"
                                disabled={updatingEmail === user.email}
                                onClick={() =>
                                  handleStatusChange(
                                    user.email,
                                    isSuspended ? "approved" : "suspended"
                                  )
                                }
                              >
                                {updatingEmail === user.email
                                  ? "Saving..."
                                  : isSuspended
                                  ? "Approve"
                                  : "Suspend"}
                              </button>
                            ) : (
                              <span
                                style={{
                                  fontSize: "12px",
                                  color: "var(--slate-400)",
                                }}
                              >
                                Protected
                              </span>
                            )}
                          </td>
                        </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Role Breakdown */}
          <section className="db-grid-2" id="breakdown">
            <div className="db-card">
              <div className="db-subject-top">
                <div>
                  <h3 className="db-subject-title">Student Accounts</h3>
                  <p className="db-subject-meta">
                    {data.total_students} of {totalUsers} total accounts
                  </p>
                </div>
                <div className="db-stat-icon db-stat-icon--emerald">
                  <IconGraduationCap size={19} />
                </div>
              </div>
              <div className="db-progress-row">
                <span>Share of registered users</span>
                <strong>{studentShare}%</strong>
              </div>
              <div className="db-progress-track">
                <div
                  className="db-progress-fill db-progress-fill--emerald"
                  style={{ width: `${studentShare}%` }}
                />
              </div>
            </div>

            <div className="db-card">
              <div className="db-subject-top">
                <div>
                  <h3 className="db-subject-title">Teacher Accounts</h3>
                  <p className="db-subject-meta">
                    {data.total_teachers} of {totalUsers} total accounts
                  </p>
                </div>
                <div className="db-stat-icon db-stat-icon--violet">
                  <IconBriefcase size={19} />
                </div>
              </div>
              <div className="db-progress-row">
                <span>Share of registered users</span>
                <strong>{teacherShare}%</strong>
              </div>
              <div className="db-progress-track">
                <div
                  className="db-progress-fill"
                  style={{ width: `${teacherShare}%` }}
                />
              </div>
            </div>
          </section>

          {/* System Overview */}
          <section className="db-section" id="system">
            <div className="db-section-header">
              <div>
                <h2 className="db-section-title">System Overview</h2>
                <p className="db-section-sub">
                  Verified service status for this session
                </p>
              </div>
            </div>

            <div className="db-card">
              <div className="db-grid-3">
                <div className="db-sys-tile">
                  <div className="db-stat-icon db-stat-icon--emerald">
                    <IconCheckCircle size={19} />
                  </div>
                  <div className="db-sys-info">
                    <h4>Authentication</h4>
                    <span>Token verified</span>
                  </div>
                </div>

                <div className="db-sys-tile">
                  <div className="db-stat-icon db-stat-icon--emerald">
                    <IconDatabase size={19} />
                  </div>
                  <div className="db-sys-info">
                    <h4>Database</h4>
                    <span>Live data loaded</span>
                  </div>
                </div>

                <div className="db-sys-tile">
                  <div className="db-stat-icon db-stat-icon--emerald">
                    <IconShield size={19} />
                  </div>
                  <div className="db-sys-info">
                    <h4>Role Management</h4>
                    <span>Admin access active</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
