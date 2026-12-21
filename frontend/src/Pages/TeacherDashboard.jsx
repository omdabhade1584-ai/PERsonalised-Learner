
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./TeacherDashboard.css";

function TeacherDashboard() {
    const navigate = useNavigate();

    const [dashboardData, setDashboardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const teacherName = localStorage.getItem("name") || "Teacher";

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
                            Authorization: `Bearer ${token}`
                        }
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
                    throw new Error(
                        data.detail || "Unable to load teacher dashboard"
                    );
                }

                setDashboardData(data);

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

    if (loading) {
        return (
            <div className="dashboard-message">
                Loading Teacher Dashboard...
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-message">
                <h2>Unable to load dashboard</h2>
                <p>{error}</p>
                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>
            </div>
        );
    }

    if (!dashboardData) {
        return (
            <div className="dashboard-message">
                No dashboard data found.
            </div>
        );
    }

    const students = dashboardData.students || [];

    return (
        <div className="teacher-dashboard">

            {/* SIDEBAR */}
            <aside className="teacher-sidebar">

                <h2 className="teacher-logo">
                    Personalised Learner
                </h2>

                <nav>
                    <a href="#overview" className="active">
                        Dashboard
                    </a>

                    <a href="#students">
                        My Students
                    </a>

                    <a href="#subjects">
                        My Subjects
                    </a>

                    <a href="#performance">
                        Performance
                    </a>
                </nav>

                <button
                    className="teacher-logout"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </aside>

            {/* MAIN CONTENT */}
            <main className="teacher-main">

                {/* TOPBAR */}
                <header className="teacher-topbar">

                    <div>
                        <h2>Teacher Dashboard</h2>
                        <p>
                            Manage your students and learning activities
                        </p>
                    </div>

                    <div className="teacher-profile">
                        {teacherName}
                    </div>

                </header>

                {/* WELCOME */}
                <section
                    className="teacher-welcome"
                    id="overview"
                >
                    <h1>
                        Welcome back, {teacherName}! 👋
                    </h1>

                    <p>
                        Monitor student progress and help them achieve
                        their learning goals.
                    </p>
                </section>

                {/* STATISTICS */}
                <section className="teacher-stats">

                    <div className="teacher-stat-card">
                        <h3>Total Students</h3>
                        <h1>
                            {dashboardData.total_students ?? 0}
                        </h1>
                        <p>Registered students</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Total Subjects</h3>
                        <h1>
                            {dashboardData.total_subjects ?? 0}
                        </h1>
                        <p>Subjects in learning records</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Average Progress</h3>
                        <h1>
                            {dashboardData.average_progress ?? 0}%
                        </h1>
                        <p>Average student progress</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Pending Reviews</h3>
                        <h1>
                            {dashboardData.pending_reviews ?? 0}
                        </h1>
                        <p>Assessments to review</p>
                    </div>

                </section>

                {/* STUDENT PERFORMANCE */}
                <section
                    className="teacher-section"
                    id="students"
                >

                    <div className="teacher-section-heading">
                        <h2>Student Performance</h2>
                        <span>Live database data</span>
                    </div>

                    <div className="teacher-table-wrapper">

                        <table className="teacher-table">

                            <thead>
                                <tr>
                                    <th>Student Name</th>
                                    <th>Email</th>
                                    <th>Progress</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>

                                {students.length > 0 ? (
                                    students.map((student, index) => (

                                        <tr key={student.email || index}>

                                            <td>{student.name}</td>

                                            <td>{student.email}</td>

                                            <td>
                                                <div className="teacher-progress">

                                                    <div className="teacher-progress-bar">
                                                        <div
                                                            className="teacher-progress-fill"
                                                            style={{
                                                                width: `${student.progress}%`
                                                            }}
                                                        />
                                                    </div>

                                                    <span>
                                                        {student.progress}%
                                                    </span>

                                                </div>
                                            </td>

                                            <td>
                                                <span className={
                                                    student.status === "Active"
                                                        ? "status-active"
                                                        : "status-warning"
                                                }>
                                                    {student.status}
                                                </span>
                                            </td>

                                        </tr>

                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4">
                                            No registered students found.
                                        </td>
                                    </tr>
                                )}

                            </tbody>

                        </table>

                    </div>

                </section>

                {/* SUBJECTS */}
                <section
                    className="teacher-section"
                    id="subjects"
                >
                    <h2>My Subjects</h2>

                    <div className="teacher-subjects">

                        <div className="teacher-subject-card">
                            <h3>Total Managed Subjects</h3>
                            <p>
                                {dashboardData.total_subjects ?? 0} subjects
                                found in student learning records.
                            </p>
                        </div>

                    </div>

                </section>

                {/* PERFORMANCE OVERVIEW */}
                <section
                    className="teacher-section"
                    id="performance"
                >
                    <h2>Performance Overview</h2>

                    <div className="teacher-overview-card">

                        <h3>Student Learning Progress</h3>

                        <p>
                            Your students have an average learning
                            progress of{" "}
                            <strong>
                                {dashboardData.average_progress ?? 0}%
                            </strong>.
                        </p>

                        <p>
                            Total registered students:{" "}
                            <strong>
                                {dashboardData.total_students ?? 0}
                            </strong>
                        </p>

                    </div>

                </section>

            </main>

        </div>
    );
}

export default TeacherDashboard;
