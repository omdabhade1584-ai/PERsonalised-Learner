
import React from "react";
import { useNavigate } from "react-router-dom";
import "./TeacherDashboard.css";

function TeacherDashboard() {
    const navigate = useNavigate();

    const teacherName = localStorage.getItem("name") || "Teacher";

    const students = [
        { id: 1, name: "Rahul Sharma", email: "rahul@example.com", progress: 85, status: "Active" },
        { id: 2, name: "Priya Patel", email: "priya@example.com", progress: 70, status: "Active" },
        { id: 3, name: "Amit Kumar", email: "amit@example.com", progress: 55, status: "Needs Attention" },
        { id: 4, name: "Sneha Joshi", email: "sneha@example.com", progress: 90, status: "Active" }
    ];

    const handleLogout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("role");
        localStorage.removeItem("email");
        localStorage.removeItem("name");
        navigate("/login");
    };

    return (
        <div className="teacher-dashboard">

            <aside className="teacher-sidebar">
                <h2 className="teacher-logo">Personalised Learner</h2>

                <nav>
                    <a href="#overview" className="active">Dashboard</a>
                    <a href="#students">My Students</a>
                    <a href="#subjects">My Subjects</a>
                    <a href="#performance">Performance</a>
                </nav>

                <button className="teacher-logout" onClick={handleLogout}>
                    Logout
                </button>
            </aside>

            <main className="teacher-main">

                <header className="teacher-topbar">
                    <div>
                        <h2>Teacher Dashboard</h2>
                        <p>Manage your students and learning activities</p>
                    </div>

                    <div className="teacher-profile">
                        {teacherName}
                    </div>
                </header>

                <section className="teacher-welcome" id="overview">
                    <h1>Welcome back, {teacherName}! 👋</h1>
                    <p>
                        Monitor student progress and help them achieve
                        their learning goals.
                    </p>
                </section>

                <section className="teacher-stats">

                    <div className="teacher-stat-card">
                        <h3>Total Students</h3>
                        <h1>120</h1>
                        <p>Students enrolled</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Total Subjects</h3>
                        <h1>8</h1>
                        <p>Subjects managed</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Average Progress</h3>
                        <h1>72%</h1>
                        <p>Overall student progress</p>
                    </div>

                    <div className="teacher-stat-card">
                        <h3>Pending Reviews</h3>
                        <h1>12</h1>
                        <p>Assessments to review</p>
                    </div>

                </section>

                <section className="teacher-section" id="students">
                    <div className="teacher-section-heading">
                        <h2>Student Performance</h2>
                        <span>Sample data</span>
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
                                {students.map((student) => (
                                    <tr key={student.id}>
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
                                                <span>{student.progress}%</span>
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
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="teacher-section" id="subjects">
                    <h2>My Subjects</h2>

                    <div className="teacher-subjects">
                        <div className="teacher-subject-card">
                            <h3>Python Programming</h3>
                            <p>45 Students</p>
                        </div>

                        <div className="teacher-subject-card">
                            <h3>Database Management</h3>
                            <p>38 Students</p>
                        </div>

                        <div className="teacher-subject-card">
                            <h3>Machine Learning</h3>
                            <p>37 Students</p>
                        </div>
                    </div>
                </section>

                <section className="teacher-section" id="performance">
                    <h2>Performance Overview</h2>

                    <div className="teacher-overview-card">
                        <h3>Student Learning Progress</h3>
                        <p>
                            This section will show student performance
                            analytics and assessment results.
                        </p>
                    </div>
                </section>

            </main>
        </div>
    );
}

export default TeacherDashboard;
