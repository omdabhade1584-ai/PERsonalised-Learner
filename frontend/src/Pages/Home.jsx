
import React from "react";
import { Link } from "react-router-dom";
import "./Home.css";

function Home() {
  return (
    <div className="home-page">

      <nav className="home-navbar">
        <h2>Personalised<span>Learner</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-buttons">
          <Link to="/login" className="nav-login">Login</Link>
          <Link to="/register" className="nav-register">
            Get Started
          </Link>
        </div>
      </nav>

      <section className="hero-section" id="home">
        <div className="hero-content">
          <p className="hero-tag">SMARTER LEARNING STARTS HERE</p>

          <h1>
            Learn Smarter.
            <br />
            Grow <span>Faster.</span>
          </h1>

          <p className="hero-description">
            Discover a personalised learning experience designed
            around your knowledge, learning speed and goals.
          </p>

          <div className="hero-actions">
            <Link to="/register" className="primary-btn">
              Start Learning →
            </Link>

            <Link to="/login" className="secondary-btn">
              Login to Account
            </Link>
          </div>

          <div className="hero-note">
            Learn at your own pace. Achieve your goals.
          </div>
        </div>

        <div className="hero-visual">
          <div className="learning-card">
            <div className="card-top">
              <span>MY LEARNING</span>
              <span>✦</span>
            </div>

            <h3>Your Progress</h3>
            <p>Keep moving towards your goals!</p>

            <div className="progress-info">
              <span>Weekly progress</span>
              <strong>75%</strong>
            </div>

            <div className="progress-bar">
              <div></div>
            </div>

            <div className="learning-bottom">
              <div>📚<br /><strong>12</strong><br />Lessons</div>
              <div>🎯<br /><strong>85%</strong><br />Accuracy</div>
              <div>🔥<br /><strong>7 Days</strong><br />Streak</div>
            </div>
          </div>
        </div>
      </section>

      <section className="features-section" id="features">
        <p className="section-tag">WHY PERSONALised LEARNER?</p>
        <h2>Learning Designed Around You</h2>

        <div className="feature-grid">
          <div className="feature-card">
            <span>🎯</span>
            <h3>Personalised Learning</h3>
            <p>Learning recommendations based on your knowledge and progress.</p>
          </div>

          <div className="feature-card">
            <span>📊</span>
            <h3>Track Your Progress</h3>
            <p>Understand your strengths and identify topics that need improvement.</p>
          </div>

          <div className="feature-card">
            <span>🧠</span>
            <h3>Adaptive Assessment</h3>
            <p>Practice with learning activities suited to your current level.</p>
          </div>
        </div>
      </section>

      <section className="role-section" id="about">
        <h2>Choose Your Portal</h2>
        <p>Access the platform according to your role.</p>

        <div className="role-grid">
          <Link to="/login" className="role-card">
            <span>🎓</span>
            <h3>Student Portal</h3>
            <p>Continue your personalised learning journey.</p>
            <strong>Student Login →</strong>
          </Link>

          <Link to="/teacher-login" className="role-card">
            <span>👨‍🏫</span>
            <h3>Teacher Portal</h3>
            <p>Manage students and monitor their learning progress.</p>
            <strong>Teacher Login →</strong>
          </Link>

          <Link to="/admin-login" className="role-card">
            <span>⚙️</span>
            <h3>Admin Portal</h3>
            <p>Manage users, roles and platform activities.</p>
            <strong>Admin Login →</strong>
          </Link>
        </div>
      </section>

      <footer className="home-footer">
        <h3>Personalised Learner</h3>
        <p>Empowering every learner through personalised education.</p>
        <p>© 2026 Personalised Learner. All rights reserved.</p>
      </footer>

    </div>
  );
}

export default Home;
