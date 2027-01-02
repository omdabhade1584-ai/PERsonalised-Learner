import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBrain,
  IconLayers,
  IconLightbulb,
  IconRefresh,
  IconSparkles,
} from "../components/Icons";
import { clearAuthSession } from "../utils/psychometricApi";
import {
  getHybridRecommendations,
  getKnowledgeGraph,
} from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";
import "./Learning.css";

function getGraphBadge(status) {
  if (status === "mastered") return { cls: "db-badge--success", text: "Mastered" };
  if (status === "developing") return { cls: "db-badge--indigo", text: "Developing" };
  if (status === "weak") return { cls: "db-badge--warning", text: "Weak" };
  if (status === "ready") return { cls: "db-badge--success", text: "Ready" };
  return { cls: "db-badge--neutral", text: "Prereq Pending" };
}

function LearningPath() {
  const navigate = useNavigate();

  const [graph, setGraph] = useState(null);
  const [hybrid, setHybrid] = useState(null);
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        const [gData, hData] = await Promise.all([
          getKnowledgeGraph(),
          getHybridRecommendations(8),
        ]);
        if (active) {
          setGraph(gData);
          setHybrid(hData);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Unable to load learning path.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [navigate, reloadTick]);

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Building Your Adaptive Learning Path</h2>
          <p>Running Knowledge Graph ordering and hybrid filtering...</p>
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
          <h2>Unable to load learning path</h2>
          <p>{error}</p>
          <div className="db-state-actions">
            <button
              type="button"
              className="db-btn db-btn--primary"
              onClick={() => {
                setError("");
                setLoading(true);
                setReloadTick((t) => t + 1);
              }}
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

  const allNodes = graph?.nodes || [];
  const subjectCodes = [...new Set(allNodes.map((n) => n.subject_code))];
  const visibleNodes =
    subjectFilter === "ALL"
      ? allNodes
      : allNodes.filter((n) => n.subject_code === subjectFilter);
  const recs = hybrid?.recommendations || [];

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
          <span className="db-role-pill">Knowledge Graph & Hybrid AI</span>
        </div>
      </header>

      <main className="psy-main">
        {/* Hero */}
        <section className="psy-result-hero">
          <div>
            <span className="db-hero-eyebrow">
              <IconSparkles size={13} />
              {hybrid?.strategy === "hybrid"
                ? `Hybrid Filtering Active (${hybrid.similar_peers_found} similar peer(s))`
                : "Content-Based Filtering (Cold Start — grows with more students)"}
            </span>
            <h1>Personalised Learning Path</h1>
            <p>
              Ordered with Kahn’s topological sort across{" "}
              <strong>{graph?.total_nodes ?? 0}</strong> syllabus units and{" "}
              <strong>{graph?.total_edges ?? 0}</strong> prerequisite edges.
            </p>
          </div>
          <div className="psy-score-ring">
            <span className="psy-score-pct">{graph?.total_nodes ?? 0}</span>
            <span className="psy-score-caption">Units</span>
          </div>
        </section>

        {/* Hybrid Recommendations */}
        <section className="db-section" style={{ marginBottom: "30px" }}>
          <div className="db-section-header">
            <div>
              <h2 className="db-section-title">
                Hybrid Recommendations (Content + Collaborative)
              </h2>
              <p className="db-section-sub">
                Score = 65% content deficit & syllabus weightage + 35% cosine-similar peer mastery
              </p>
            </div>
            <span className="db-badge db-badge--indigo">
              <IconLightbulb size={13} />
              Top {recs.length}
            </span>
          </div>

          {recs.length > 0 ? (
            <div className="db-grid-2">
              {recs.map((rec) => (
                <div className="db-card" key={rec.topic_id}>
                  <div className="db-subject-top">
                    <div>
                      <span
                        className="lrn-subject-code"
                        style={{ display: "inline-block", marginBottom: "6px" }}
                      >
                        {rec.subject_code} · Next: {rec.target_difficulty}
                      </span>
                      <h3 className="db-subject-title">{rec.topic_title}</h3>
                    </div>
                    <span className="db-badge db-badge--indigo">
                      Score: {Math.round(rec.hybrid_score * 100)}
                    </span>
                  </div>

                  <p className="db-rec-text" style={{ marginBottom: "10px" }}>
                    {rec.reason}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      fontSize: "12px",
                      color: "var(--slate-500)",
                      marginBottom: "14px",
                    }}
                  >
                    <span>Content: {(rec.content_score * 100).toFixed(0)}%</span>
                    <span>
                      Collaborative: {(rec.collaborative_score * 100).toFixed(0)}%
                    </span>
                    {rec.weightage != null && (
                      <span>Weightage: {rec.weightage}%</span>
                    )}
                  </div>

                  <Link
                    to={`/topics/${rec.topic_id}/quiz`}
                    className="db-btn db-btn--primary"
                    style={{ textDecoration: "none" }}
                  >
                    Practice ({rec.target_difficulty})
                    <IconArrowRight size={14} />
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="db-panel">
              <div className="db-empty">
                <div className="db-empty-icon">
                  <IconBrain size={22} />
                </div>
                <h3>All units mastered!</h3>
                <p>Great work — you have mastered every active unit.</p>
              </div>
            </div>
          )}
        </section>

        {/* Knowledge Graph Prerequisite Sequence */}
        <section className="db-section">
          <div className="db-section-header">
            <div>
              <h2 className="db-section-title">
                Prerequisite Knowledge Graph Sequence
              </h2>
              <p className="db-section-sub">
                Topological study order respecting prerequisites across your MCA Sem I syllabus
              </p>
            </div>

            <div className="db-filter-group">
              <button
                type="button"
                className={`db-filter-btn ${subjectFilter === "ALL" ? "active" : ""}`}
                onClick={() => setSubjectFilter("ALL")}
              >
                All Subjects
              </button>
              {subjectCodes.map((code) => (
                <button
                  type="button"
                  key={code}
                  className={`db-filter-btn ${subjectFilter === code ? "active" : ""}`}
                  onClick={() => setSubjectFilter(code)}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <div className="lrn-topic-list">
            {visibleNodes.map((node) => {
              const badge = getGraphBadge(node.status);
              return (
                <div className="lrn-topic-card" key={node.id}>
                  <div className="lrn-topic-head">
                    <div className="lrn-topic-title-wrap">
                      <span className="lrn-topic-order">{node.step}</span>
                      <div>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            alignItems: "center",
                            flexWrap: "wrap",
                            marginBottom: "4px",
                          }}
                        >
                          <span className="lrn-subject-code">
                            {node.subject_code}
                          </span>
                          <span className={`db-badge ${badge.cls}`}>
                            <span className="db-badge-dot" />
                            {badge.text}
                            {node.attempts > 0 ? ` (${node.mastery_percentage}%)` : ""}
                          </span>
                          <span className="db-badge db-badge--neutral">
                            <IconLayers size={12} />
                            Target: {node.target_difficulty}
                          </span>
                        </div>
                        <h3 className="lrn-topic-title">{node.title}</h3>
                      </div>
                    </div>

                    <Link
                      to={`/topics/${node.id}/quiz`}
                      className={`db-btn ${
                        node.status === "locked"
                          ? "db-btn--secondary"
                          : "db-btn--primary"
                      }`}
                      style={{ textDecoration: "none", whiteSpace: "nowrap" }}
                    >
                      {node.attempts > 0 ? "Practice Again" : "Start Quiz"}
                      <IconArrowRight size={14} />
                    </Link>
                  </div>

                  {node.prerequisites?.length > 0 && (
                    <div className="lrn-prereqs">
                      <strong>Depends on:</strong>
                      {node.prerequisites.map((pre) => {
                        const isUnmet = node.unmet_prerequisites?.some(
                          (u) => u.id === pre.id
                        );
                        return (
                          <span
                            key={pre.id}
                            className={`db-badge ${
                              isUnmet ? "db-badge--warning" : "db-badge--success"
                            }`}
                          >
                            {isUnmet ? "Pending: " : "Met: "}
                            {pre.title}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

export default LearningPath;
