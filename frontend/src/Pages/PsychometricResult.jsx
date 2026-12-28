import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconAward,
  IconBarChart,
  IconCheckCircle,
  IconClipboardCheck,
  IconClock,
  IconRefresh,
  IconSparkles,
} from "../components/Icons";
import {
  clearAuthSession,
  formatDimensionLabel,
  formatSubmittedDate,
  getPsychometricResult,
} from "../utils/psychometricApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";

function getScoreTone(percentage = 0) {
  if (percentage >= 75) {
    return {
      badge: "db-badge--success",
      fill: "db-progress-fill--emerald",
      label: "Strong",
    };
  }
  if (percentage >= 40) {
    return {
      badge: "db-badge--indigo",
      fill: "",
      label: "Developing",
    };
  }
  return {
    badge: "db-badge--warning",
    fill: "db-progress-fill--amber",
    label: "Needs Practice",
  };
}

function PsychometricResult() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const loadResult = async () => {
      if (!attemptId) {
        if (active) {
          setError("No assessment attempt ID was provided.");
          setLoading(false);
        }
        return;
      }

      if (active) {
        setLoading(true);
        setError("");
      }

      try {
        const data = await getPsychometricResult(attemptId);
        if (active) {
          setResult(data);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Unable to load assessment result.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadResult();

    return () => {
      active = false;
    };
  }, [attemptId, navigate, retryCount]);

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading your result</h2>
          <p>Retrieving your saved score and dimension breakdown...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconAlertCircle size={24} />
          </div>
          <h2>Unable to load result</h2>
          <p>{error || "The requested assessment result could not be found."}</p>
          <div className="db-state-actions">
            <button
              type="button"
              className="db-btn db-btn--primary"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              <IconRefresh size={15} />
              Try Again
            </button>
            <Link to="/student-dashboard" className="db-btn db-btn--secondary">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const percentage = Number(result.percentage ?? 0);
  const overallTone = getScoreTone(percentage);
  const dimensionEntries = Object.entries(result.dimension_scores || {});

  return (
    <div className="psy-page">
      <header className="psy-header">
        <div className="psy-header-inner">
          <div className="psy-header-left">
            <Link to="/student-dashboard" className="psy-back-btn">
              <IconArrowLeft size={15} />
              Dashboard
            </Link>
            <Logo size="sm" />
          </div>

          <div className="psy-header-right">
            <Link to="/psychometric-assessment" className="db-btn db-btn--primary">
              Retake Assessment
              <IconArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <main className="psy-main">
        {/* Hero Score Summary */}
        <section className="psy-result-hero">
          <div>
            <span className="db-hero-eyebrow">
              <IconSparkles size={13} />
              Assessment Completed · {overallTone.label}
            </span>
            <h1>Your Psychometric Result</h1>
            <p>
              Score: <strong>{result.correct ?? 0}</strong> out of{" "}
              <strong>{result.total_questions ?? 0}</strong> correct · Submitted{" "}
              {formatSubmittedDate(result.submitted_at)}
            </p>
          </div>

          <div className="psy-score-ring" aria-label={`Overall score ${percentage}%`}>
            <span className="psy-score-pct">{percentage}%</span>
            <span className="psy-score-caption">Overall</span>
          </div>
        </section>

        {/* KPI Breakdown */}
        <section
          className="db-stats-grid"
          aria-label="Score summary"
          style={{ marginBottom: "28px" }}
        >
          <div className="db-stat-card">
            <div className="db-stat-head">
              <span className="db-stat-label">Answered</span>
              <div className="db-stat-icon db-stat-icon--indigo">
                <IconClipboardCheck size={19} />
              </div>
            </div>
            <div className="db-stat-value">{result.answered ?? 0}</div>
            <div className="db-stat-foot">
              Out of {result.total_questions ?? 0} total questions
            </div>
          </div>

          <div className="db-stat-card">
            <div className="db-stat-head">
              <span className="db-stat-label">Correct</span>
              <div className="db-stat-icon db-stat-icon--emerald">
                <IconCheckCircle size={19} />
              </div>
            </div>
            <div className="db-stat-value">{result.correct ?? 0}</div>
            <div className="db-stat-foot">Accurate responses</div>
          </div>

          <div className="db-stat-card">
            <div className="db-stat-head">
              <span className="db-stat-label">Incorrect</span>
              <div className="db-stat-icon db-stat-icon--amber">
                <IconAlertCircle size={19} />
              </div>
            </div>
            <div className="db-stat-value">{result.incorrect ?? 0}</div>
            <div className="db-stat-foot">Needs review</div>
          </div>

          <div className="db-stat-card">
            <div className="db-stat-head">
              <span className="db-stat-label">Unanswered</span>
              <div className="db-stat-icon db-stat-icon--cyan">
                <IconClock size={19} />
              </div>
            </div>
            <div className="db-stat-value">{result.unanswered ?? 0}</div>
            <div className="db-stat-foot">Skipped questions</div>
          </div>
        </section>

        {/* Dimension-wise Performance */}
        <section className="db-section">
          <div className="db-section-header">
            <div>
              <h2 className="db-section-title">Dimension-Wise Performance</h2>
              <p className="db-section-sub">
                Accuracy across each aptitude and reasoning dimension
              </p>
            </div>
            <span className="db-live-badge">
              <IconBarChart size={14} />
              Saved result
            </span>
          </div>

          {dimensionEntries.length > 0 ? (
            <div className="db-grid-2">
              {dimensionEntries.map(([dimension, scores]) => {
                const dimPct = Number(scores?.percentage ?? 0);
                const tone = getScoreTone(dimPct);

                return (
                  <div className="db-card" key={dimension}>
                    <div className="db-subject-top">
                      <div>
                        <h3 className="db-subject-title">
                          {formatDimensionLabel(dimension)}
                        </h3>
                        <p className="db-subject-meta">
                          {scores.correct ?? 0} of {scores.total ?? 0} correct
                        </p>
                      </div>
                      <span className={`db-badge ${tone.badge}`}>
                        <span className="db-badge-dot" />
                        {tone.label}
                      </span>
                    </div>

                    <div className="db-progress-row">
                      <span>Accuracy</span>
                      <strong>{dimPct}%</strong>
                    </div>
                    <div className="db-progress-track">
                      <div
                        className={`db-progress-fill ${tone.fill}`}
                        style={{ width: `${Math.min(100, Math.max(0, dimPct))}%` }}
                      />
                    </div>

                    <div className="psy-dim-breakdown">
                      <span>Correct: {scores.correct ?? 0}</span>
                      <span>Incorrect: {scores.incorrect ?? 0}</span>
                      <span>Unanswered: {scores.unanswered ?? 0}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="db-panel">
              <div className="db-empty">
                <div className="db-empty-icon">
                  <IconAward size={22} />
                </div>
                <h3>No dimension breakdown available</h3>
                <p>This result does not contain per-dimension scores.</p>
              </div>
            </div>
          )}
        </section>

        {/* Bottom Actions */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginTop: "28px",
            flexWrap: "wrap",
          }}
        >
          <Link to="/student-dashboard" className="db-btn db-btn--secondary">
            <IconArrowLeft size={15} />
            Back to Student Dashboard
          </Link>
          <Link to="/psychometric-assessment" className="db-btn db-btn--primary">
            Start New Assessment
            <IconArrowRight size={15} />
          </Link>
        </div>
      </main>
    </div>
  );
}

export default PsychometricResult;
