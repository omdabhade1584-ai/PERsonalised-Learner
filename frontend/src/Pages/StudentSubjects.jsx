import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBookOpen,
  IconLayers,
  IconRefresh,
} from "../components/Icons";
import { clearAuthSession } from "../utils/psychometricApi";
import {
  getStudentMastery,
  listSubjectTopics,
  listSubjects,
} from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";
import "./Learning.css";

function StudentSubjects() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSubjectId = searchParams.get("subject") || "";

  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [topicData, setTopicData] = useState(null);
  const [masteryByTopic, setMasteryByTopic] = useState({});
  const [masteryError, setMasteryError] = useState("");
  const [loading, setLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchSubjects = async () => {
      try {
        let masteryLoadFailed = false;
        const [data, masteryData] = await Promise.all([
          listSubjects(),
          getStudentMastery().catch((err) => {
            if (err?.status === 401 || err?.status === 403) {
              throw err;
            }
            masteryLoadFailed = true;
            return null;
          }),
        ]);
        if (!active) return;
        if (masteryData?.subjects) {
          const map = {};
          for (const sub of masteryData.subjects) {
            for (const t of sub.topics || []) {
              map[t.id] = t;
            }
          }
          setMasteryByTopic(map);
          setMasteryError("");
        } else if (masteryLoadFailed) {
          setMasteryError(
            "Live BKT mastery indicators could not be loaded right now. You can still browse units and materials."
          );
        }
        const items = data?.subjects || [];
        setSubjects(items);
        setSelectedSubjectId((prev) => {
          if (
            requestedSubjectId &&
            items.some((s) => s.id === requestedSubjectId)
          ) {
            return requestedSubjectId;
          }
          if (prev && items.some((s) => s.id === prev)) {
            return prev;
          }
          return items[0]?.id || "";
        });
      } catch (err) {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Unable to load subjects.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchSubjects();

    return () => {
      active = false;
    };
  }, [navigate, retryTick, requestedSubjectId]);

  useEffect(() => {
    if (!selectedSubjectId) return;
    let active = true;

    const fetchTopics = async () => {
      try {
        const data = await listSubjectTopics(selectedSubjectId);
        if (active) {
          setTopicData(data);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Unable to load topics.");
      } finally {
        if (active) {
          setTopicsLoading(false);
        }
      }
    };

    fetchTopics();

    return () => {
      active = false;
    };
  }, [selectedSubjectId, retryTick, navigate]);

  const handleSelectSubject = (subjectId) => {
    if (subjectId === selectedSubjectId) return;
    setTopicData(null);
    setTopicsLoading(true);
    setSelectedSubjectId(subjectId);
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Curriculum</h2>
          <p>Fetching available subjects and topics...</p>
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
          <h2>Unable to load subjects</h2>
          <p>{error}</p>
          <div className="db-state-actions">
            <button
              type="button"
              className="db-btn db-btn--primary"
              onClick={() => {
                setError("");
                setLoading(true);
                setRetryTick((t) => t + 1);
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

  const topics = topicData?.topics || [];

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
          <span className="db-role-pill">Subject & Topic Explorer</span>
        </div>
      </header>

      <main className="psy-main">
        <div className="db-section-header" style={{ marginBottom: "22px" }}>
          <div>
            <h1 className="db-section-title" style={{ fontSize: "24px" }}>
              Explore Subjects & Topics
            </h1>
            <p className="db-section-sub">
              Follow prerequisite chains and access curated learning materials
            </p>
          </div>
          <span className="db-badge db-badge--indigo">
            <span className="db-badge-dot" />
            {subjects.length} {subjects.length === 1 ? "Subject" : "Subjects"}
          </span>
        </div>

        {masteryError && (
          <div className="psy-alert" role="status" style={{ marginBottom: "18px" }}>
            <IconAlertCircle size={18} />
            <span>{masteryError}</span>
          </div>
        )}

        <div className="lrn-layout">
          <div className="lrn-form-card">
            <h3 style={{ fontSize: "15px" }}>Available Subjects</h3>
            {subjects.length > 0 ? (
              <div className="lrn-subject-list">
                {subjects.map((subject) => (
                  <button
                    type="button"
                    key={subject.id}
                    className={`lrn-subject-item ${
                      selectedSubjectId === subject.id ? "active" : ""
                    }`}
                    onClick={() => handleSelectSubject(subject.id)}
                  >
                    <div className="lrn-subject-item-top">
                      <span className="lrn-subject-code">{subject.code}</span>
                      <span className="db-badge db-badge--neutral">
                        {subject.difficulty}
                      </span>
                    </div>
                    <span className="lrn-subject-name">{subject.name}</span>
                    <span className="lrn-subject-meta">
                      {subject.topic_count ?? 0} topics
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: "13px", color: "var(--slate-500)" }}>
                No subjects are published yet.
              </p>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {selectedSubjectId && topicData?.subject ? (
              <>
                <div className="db-card">
                  <div className="db-subject-top" style={{ marginBottom: 0 }}>
                    <div>
                      <span
                        className="lrn-subject-code"
                        style={{ display: "inline-block", marginBottom: "8px" }}
                      >
                        {topicData.subject.code}
                      </span>
                      <h2 className="db-section-title">
                        {topicData.subject.name}
                      </h2>
                      <p className="db-section-sub">
                        {topicData.subject.description ||
                          "Explore topics in recommended order."}
                      </p>
                    </div>
                    <span className="db-badge db-badge--indigo">
                      <IconLayers size={13} />
                      {topics.length} {topics.length === 1 ? "Topic" : "Topics"}
                    </span>
                  </div>
                </div>

                {topicsLoading ? (
                  <div className="db-card" style={{ textAlign: "center" }}>
                    <div className="spinner-lg" style={{ margin: "0 auto" }} />
                  </div>
                ) : topics.length > 0 ? (
                  <div className="lrn-topic-list">
                    {topics.map((topic) => {
                      const m = masteryByTopic[topic.id];
                      const status = m?.status || "not_started";
                      const pct = m?.mastery_percentage ?? 0;
                      const badgeCls =
                        status === "mastered"
                          ? "db-badge--success"
                          : status === "developing"
                          ? "db-badge--indigo"
                          : status === "weak"
                          ? "db-badge--warning"
                          : "db-badge--neutral";
                      const badgeText =
                        status === "mastered"
                          ? `Mastered (${pct}%)`
                          : status === "developing"
                          ? `Developing (${pct}%)`
                          : status === "weak"
                          ? `Weak (${pct}%)`
                          : "Not Started";
                      const qCount = m?.question_count ?? 0;

                      return (
                      <div className="lrn-topic-card" key={topic.id}>
                        <div className="lrn-topic-head">
                          <div className="lrn-topic-title-wrap">
                            <span className="lrn-topic-order">
                              {topic.order}
                            </span>
                            <div>
                              <h3 className="lrn-topic-title">{topic.title}</h3>
                              <div
                                style={{
                                  display: "flex",
                                  gap: "6px",
                                  marginTop: "6px",
                                  flexWrap: "wrap",
                                }}
                              >
                                <span className={`db-badge ${badgeCls}`}>
                                  <span className="db-badge-dot" />
                                  {badgeText}
                                </span>
                                {topic.weightage != null && (
                                  <span className="db-badge db-badge--indigo">
                                    Weightage: {topic.weightage}%
                                  </span>
                                )}
                                {topic.sessions != null && (
                                  <span className="db-badge db-badge--neutral">
                                    {topic.sessions} sessions
                                  </span>
                                )}
                              </div>
                              {topic.description && (
                                <p className="lrn-topic-desc" style={{ marginTop: "8px" }}>
                                  {topic.description}
                                </p>
                              )}
                            </div>
                          </div>

                          {qCount > 0 && (
                            <Link
                              to={`/topics/${topic.id}/quiz`}
                              className="db-btn db-btn--primary"
                              style={{ textDecoration: "none", whiteSpace: "nowrap" }}
                            >
                              {status === "not_started" ? "Take Quiz" : "Practice Again"}
                              <IconArrowRight size={14} />
                            </Link>
                          )}
                        </div>

                        {topic.prerequisites?.length > 0 && (
                          <div className="lrn-prereqs">
                            <strong>Prerequisites:</strong>
                            {topic.prerequisites.map((pre) => (
                              <span
                                className="db-badge db-badge--warning"
                                key={pre.id}
                              >
                                {pre.title}
                              </span>
                            ))}
                          </div>
                        )}

                        {topic.learning_materials?.length > 0 ? (
                          <div className="lrn-materials">
                            {topic.learning_materials.map((mat, idx) => (
                              <a
                                key={`${topic.id}-mat-${idx}`}
                                href={mat.url}
                                target="_blank"
                                rel="noreferrer"
                                className="lrn-material-link"
                              >
                                <span className="lrn-material-type">
                                  {mat.type}
                                </span>
                                {mat.title}
                              </a>
                            ))}
                          </div>
                        ) : (
                          <p
                            style={{
                              fontSize: "12.5px",
                              color: "var(--slate-400)",
                            }}
                          >
                            No study materials attached yet.
                          </p>
                        )}
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="db-panel">
                    <div className="db-empty">
                      <div className="db-empty-icon">
                        <IconBookOpen size={22} />
                      </div>
                      <h3>No topics available yet</h3>
                      <p>
                        Your instructor hasn’t added topics to this subject yet.
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="db-panel">
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconBookOpen size={22} />
                  </div>
                  <h3>Select a subject</h3>
                  <p>
                    Pick a subject from the left to browse its ordered topics
                    and study resources.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default StudentSubjects;
