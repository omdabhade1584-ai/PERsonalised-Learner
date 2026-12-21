
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./StudentDashboard.css";

function StudentDashboard() {
    const navigate = useNavigate();

    const [learningData, setLearningData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const studentName = localStorage.getItem("name") || "Student";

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
            <div className="dashboard-message">
                Loading your learning dashboard...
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

    if (!learningData) {
        return (
            <div className="dashboard-message">
                No learning data found.
            </div>
        );
    }

    return (
        <div className="student-dashboard">

            {/* Sidebar */}
            <aside className="sidebar">
                <h2 className="logo">Personalised Learner</h2>

                <nav>
                    <a href="#overview" className="active">Dashboard</a>
                    <a href="#subjects">My Subjects</a>
                    <a href="#recommendations">Recommendations</a>
                    <a href="#assessment">Assessments</a>
                </nav>

                <button className="logout-btn" onClick={handleLogout}>
                    Logout
                </button>
            </aside>

            {/* Main Content */}
            <main className="dashboard-main">

                {/* Topbar */}
                <header className="dashboard-topbar">
                    <div>
                        <h2>Student Dashboard</h2>
                        <p>Track your learning journey</p>
                    </div>

                    <div className="student-profile">
                        <span>{studentName}</span>
                    </div>
                </header>

                {/* Welcome Section */}
                <section className="welcome-banner" id="overview">
                    <div>
                        <h1>Welcome back, {studentName}! 👋</h1>
                        <p>
                            Continue learning and improve your skills
                            every day.
                        </p>
                    </div>
                </section>

                {/* Statistics */}
                <section className="stats-container">

                    <div className="stat-card">
                        <h3>Total Subjects</h3>
                        <h1>{learningData.total_subjects ?? 0}</h1>
                    </div>

                    <div className="stat-card">
                        <h3>Completed Topics</h3>
                        <h1>{learningData.completed_topics ?? 0}</h1>
                    </div>

                    <div className="stat-card">
                        <h3>Learning Hours</h3>
                        <h1>{learningData.learning_hours ?? 0}</h1>
                    </div>

                    <div className="stat-card">
                        <h3>Overall Progress</h3>
                        <h1>{learningData.overall_progress ?? 0}%</h1>
                    </div>

                </section>

                {/* Subjects */}
                <section className="dashboard-section" id="subjects">
                    <h2>My Subjects</h2>

                    <div className="subjects-grid">
                        {learningData.subjects?.map((subject, index) => (
                            <div className="subject-card" key={index}>
                                <h3>{subject.name}</h3>

                                <div className="progress-info">
                                    <span>Progress</span>
                                    <strong>{subject.progress}%</strong>
                                </div>

                                <div className="progress-bar">
                                    <div
                                        className="progress-fill"
                                        style={{
                                            width: `${subject.progress}%`
                                        }}
                                    />
                                </div>

                                <p>
                                    {subject.completed_topics} of{" "}
                                    {subject.total_topics} topics completed
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Recommendations */}
                <section
                    className="dashboard-section"
                    id="recommendations"
                >
                    <h2>Personalised Recommendations</h2>

                    <div className="recommendations-grid">
                        {learningData.recommendations?.map(
                            (recommendation, index) => (
                                <div
                                    className="recommendation-card"
                                    key={index}
                                >
                                    <h3>Recommended for You</h3>
                                    <p>{recommendation}</p>
                                </div>
                            )
                        )}
                    </div>
                </section>

                {/* Assessment Placeholder */}
                <section className="dashboard-section" id="assessment">
                    <h2>Assessments</h2>
                    <div className="assessment-card">
                        <p>
                            Your upcoming assessments will appear here.
                        </p>
                    </div>
                </section>

            </main>
        </div>
    );
}

export default StudentDashboard;
