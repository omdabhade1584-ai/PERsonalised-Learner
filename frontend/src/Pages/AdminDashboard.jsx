import React from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

function AdminDashboard() {
    const navigate = useNavigate();

    const adminName = localStorage.getItem("name") || "Administrator";

    const users = [
        {
            id: 1,
            name: "Nayan",
            email: "nayan@example.com",
            role: "Student"
        },
        {
            id: 2,
            name: "Teacher One",
            email: "teacher@example.com",
            role: "Teacher"
        },
        {
            id: 3,
            name: "Administrator",
            email: "admin@example.com",
            role: "Admin"
        }
    ];

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("role");
        localStorage.removeItem("email");
        localStorage.removeItem("name");
        navigate("/login");
    };

    return (
        <div className="admin-dashboard">

            {/* SIDEBAR */}
            <aside className="admin-sidebar">
                <h2 className="admin-logo">Personalised Learner</h2>

                <nav>
                    <a href="#overview" className="active">Dashboard</a>
                    <a href="#users">User Management</a>
                    <a href="#students">Students</a>
                    <a href="#teachers">Teachers</a>
                    <a href="#system">System Overview</a>
                </nav>

                <button className="admin-logout" onClick={handleLogout}>
                    Logout
                </button>
            </aside>

            {/* MAIN CONTENT */}
            <main className="admin-main">

                {/* TOPBAR */}
                <header className="admin-topbar">
                    <div>
                        <h2>Admin Dashboard</h2>
                        <p>Manage and monitor the entire learning platform</p>
                    </div>

                    <div className="admin-profile">
                        {adminName}
                    </div>
                </header>

                {/* WELCOME */}
                <section className="admin-welcome" id="overview">
                    <h1>Welcome back, {adminName}! 👋</h1>
                    <p>
                        Monitor users, manage platform activities,
                        and oversee the learning environment.
                    </p>
                </section>

                {/* STATISTICS */}
                <section className="admin-stats">

                    <div className="admin-stat-card">
                        <h3>Total Users</h3>
                        <h1>3</h1>
                        <p>All registered accounts</p>
                    </div>

                    <div className="admin-stat-card">
                        <h3>Total Students</h3>
                        <h1>1</h1>
                        <p>Student accounts</p>
                    </div>

                    <div className="admin-stat-card">
                        <h3>Total Teachers</h3>
                        <h1>1</h1>
                        <p>Teacher accounts</p>
                    </div>

                    <div className="admin-stat-card">
                        <h3>Platform Status</h3>
                        <h1 className="system-status">Active</h1>
                        <p>Platform availability</p>
                    </div>

                </section>

                {/* USER MANAGEMENT */}
                <section className="admin-section" id="users">

                    <div className="admin-section-heading">
                        <h2>User Management</h2>
                        <span>Sample data</span>
                    </div>

                    <div className="admin-table-wrapper">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {users.map((user) => (
                                    <tr key={user.id}>
                                        <td>{user.name}</td>
                                        <td>{user.email}</td>
                                        <td>
                                            <span className={`role-${user.role.toLowerCase()}`}>
                                                {user.role}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="admin-active">
                                                Registered
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                </section>

                {/* STUDENTS AND TEACHERS */}
                <section className="admin-section admin-management-grid">

                    <div className="admin-management-card" id="students">
                        <h2>Student Management</h2>
                        <p>
                            Monitor student accounts, learning activity,
                            and progress.
                        </p>
                        <h3>Student Accounts: 1</h3>
                    </div>

                    <div className="admin-management-card" id="teachers">
                        <h2>Teacher Management</h2>
                        <p>
                            Monitor teacher accounts and their teaching
                            activities.
                        </p>
                        <h3>Teacher Accounts: 1</h3>
                    </div>

                </section>

                {/* SYSTEM OVERVIEW */}
                <section className="admin-section" id="system">
                    <h2>System Overview</h2>

                    <div className="admin-system-card">
                        <div>
                            <h3>Authentication System</h3>
                            <span className="admin-active">Active</span>
                        </div>

                        <div>
                            <h3>Database Connection</h3>
                            <span className="admin-active">Configured</span>
                        </div>

                        <div>
                            <h3>Role Management</h3>
                            <span className="admin-active">Active</span>
                        </div>
                    </div>
                </section>

            </main>
        </div>
    );
}

export default AdminDashboard;
