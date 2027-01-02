import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconBookOpen,
  IconLayers,
  IconRefresh,
} from "../components/Icons";
import { clearAuthSession } from "../utils/psychometricApi";
import {
  addTopicMaterial,
  createSubject,
  createTopic,
  listSubjectTopics,
  listSubjects,
} from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";
import "./Learning.css";

function TeacherSubjects() {
  const navigate = useNavigate();

  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [topicData, setTopicData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [subjectsTick, setSubjectsTick] = useState(0);
  const [topicsTick, setTopicsTick] = useState(0);
  const [preferredSubjectId, setPreferredSubjectId] = useState("");

  // New subject form
  const [subjectForm, setSubjectForm] = useState({
    name: "",
    code: "",
    description: "",
    difficulty: "beginner",
  });
  const [savingSubject, setSavingSubject] = useState(false);

  // New topic form
  const [topicForm, setTopicForm] = useState({
    title: "",
    description: "",
    order: 1,
    prerequisite_topic_ids: [],
  });
  const [savingTopic, setSavingTopic] = useState(false);

  // Add material inline form
  const [activeMaterialTopicId, setActiveMaterialTopicId] = useState("");
  const [materialForm, setMaterialForm] = useState({
    title: "",
    url: "",
    type: "article",
  });
  const [savingMaterial, setSavingMaterial] = useState(false);

  const handleAuthError = useCallback(
    (err) => {
      if (err?.status === 401 || err?.status === 403) {
        clearAuthSession();
        navigate("/teacher-login", { replace: true });
        return true;
      }
      return false;
    },
    [navigate]
  );

  const loadSubjects = useCallback(async (preferredId = "") => {
    setPreferredSubjectId(preferredId);
    setLoading(true);
    setError("");
    setSubjectsTick((tick) => tick + 1);
  }, []);

  const loadTopics = useCallback(async () => {
    setTopicsLoading(true);
    setTopicsTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    let active = true;

    const fetchSubjects = async () => {
      try {
        const data = await listSubjects();
        if (!active) return;
        const items = data?.subjects || [];
        setSubjects(items);
        setSelectedSubjectId((prev) => {
          if (
            preferredSubjectId &&
            items.some((s) => s.id === preferredSubjectId)
          ) {
            return preferredSubjectId;
          }
          if (prev && items.some((s) => s.id === prev)) {
            return prev;
          }
          return items[0]?.id || "";
        });
      } catch (err) {
        if (!active) return;
        if (!handleAuthError(err)) {
          setError(err.message || "Unable to load subjects.");
        }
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
  }, [subjectsTick, preferredSubjectId, handleAuthError]);

  useEffect(() => {
    if (!selectedSubjectId) {
      return;
    }

    let active = true;

    const fetchTopics = async () => {
      try {
        const data = await listSubjectTopics(selectedSubjectId);
        if (!active) return;
        setTopicData(data);
        setTopicForm((prev) => ({
          ...prev,
          order: (data?.topics?.length || 0) + 1,
          prerequisite_topic_ids: [],
        }));
      } catch (err) {
        if (!active) return;
        if (!handleAuthError(err)) {
          setFeedback({
            type: "err",
            text: err.message || "Unable to load topics.",
          });
        }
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
  }, [selectedSubjectId, topicsTick, handleAuthError]);

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    setSavingSubject(true);
    setFeedback({ type: "", text: "" });
    try {
      const created = await createSubject(subjectForm);
      setSubjectForm({
        name: "",
        code: "",
        description: "",
        difficulty: "beginner",
      });
      setFeedback({
        type: "ok",
        text: `Subject "${created.name}" (${created.code}) created.`,
      });
      await loadSubjects(created.id);
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: "err",
          text: err.message || "Failed to create subject.",
        });
      }
    } finally {
      setSavingSubject(false);
    }
  };

  const handleTogglePrereq = (topicId) => {
    setTopicForm((prev) => {
      const exists = prev.prerequisite_topic_ids.includes(topicId);
      return {
        ...prev,
        prerequisite_topic_ids: exists
          ? prev.prerequisite_topic_ids.filter((id) => id !== topicId)
          : [...prev.prerequisite_topic_ids, topicId],
      };
    });
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    if (!selectedSubjectId) return;
    setSavingTopic(true);
    setFeedback({ type: "", text: "" });
    try {
      const created = await createTopic({
        subject_id: selectedSubjectId,
        title: topicForm.title,
        description: topicForm.description,
        order: Number(topicForm.order) || 1,
        prerequisite_topic_ids: topicForm.prerequisite_topic_ids,
      });
      setTopicForm({
        title: "",
        description: "",
        order: (topicData?.topics?.length || 0) + 2,
        prerequisite_topic_ids: [],
      });
      setFeedback({
        type: "ok",
        text: `Topic "${created.title}" added successfully.`,
      });
      await loadSubjects(selectedSubjectId);
      await loadTopics(selectedSubjectId);
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: "err",
          text: err.message || "Failed to create topic.",
        });
      }
    } finally {
      setSavingTopic(false);
    }
  };

  const handleAddMaterial = async (e, topicId) => {
    e.preventDefault();
    setSavingMaterial(true);
    setFeedback({ type: "", text: "" });
    try {
      await addTopicMaterial(topicId, materialForm);
      setMaterialForm({ title: "", url: "", type: "article" });
      setActiveMaterialTopicId("");
      setFeedback({
        type: "ok",
        text: "Learning material added successfully.",
      });
      await loadTopics(selectedSubjectId);
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: "err",
          text: err.message || "Failed to add learning material.",
        });
      }
    } finally {
      setSavingMaterial(false);
    }
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Subjects</h2>
          <p>Fetching active subjects and curriculum topics...</p>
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
              onClick={() => loadSubjects()}
            >
              <IconRefresh size={15} />
              Try Again
            </button>
            <Link to="/teacher-dashboard" className="db-btn db-btn--secondary">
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
            <Link to="/teacher-dashboard" className="psy-back-btn">
              <IconArrowLeft size={15} />
              Dashboard
            </Link>
            <Logo size="sm" />
          </div>
          <span className="db-role-pill">Subject & Topic Manager</span>
        </div>
      </header>

      <main className="psy-main">
        <div className="db-section-header" style={{ marginBottom: "22px" }}>
          <div>
            <h1 className="db-section-title" style={{ fontSize: "24px" }}>
              Subjects & Curriculum Topics
            </h1>
            <p className="db-section-sub">
              Organize subjects, define topic prerequisites, and attach study
              materials
            </p>
          </div>
          <span className="db-badge db-badge--indigo">
            <span className="db-badge-dot" />
            {subjects.length} {subjects.length === 1 ? "Subject" : "Subjects"}
          </span>
        </div>

        {feedback.text && (
          <div
            className={feedback.type === "ok" ? "lrn-msg-ok" : "lrn-msg-err"}
            style={{ marginBottom: "18px" }}
            role="status"
          >
            {feedback.text}
          </div>
        )}

        <div className="lrn-layout">
          {/* Left Column: Subject List + New Subject Form */}
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div className="lrn-form-card">
              <h3 style={{ fontSize: "15px" }}>Subjects</h3>
              {subjects.length > 0 ? (
                <div className="lrn-subject-list">
                  {subjects.map((subject) => (
                    <button
                      type="button"
                      key={subject.id}
                      className={`lrn-subject-item ${
                        selectedSubjectId === subject.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedSubjectId(subject.id);
                        setFeedback({ type: "", text: "" });
                      }}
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
                  No subjects yet. Create your first subject below.
                </p>
              )}
            </div>

            <form className="lrn-form-card" onSubmit={handleCreateSubject}>
              <h3 style={{ fontSize: "15px" }}>Create New Subject</h3>
              <div className="lrn-field">
                <label htmlFor="sub-name">Subject Name</label>
                <input
                  id="sub-name"
                  className="lrn-input"
                  value={subjectForm.name}
                  onChange={(e) =>
                    setSubjectForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Operating Systems"
                  required
                />
              </div>

              <div className="lrn-form-grid">
                <div className="lrn-field">
                  <label htmlFor="sub-code">Code</label>
                  <input
                    id="sub-code"
                    className="lrn-input"
                    value={subjectForm.code}
                    onChange={(e) =>
                      setSubjectForm((prev) => ({
                        ...prev,
                        code: e.target.value,
                      }))
                    }
                    placeholder="OS201"
                    required
                  />
                </div>
                <div className="lrn-field">
                  <label htmlFor="sub-diff">Difficulty</label>
                  <select
                    id="sub-diff"
                    className="lrn-select"
                    value={subjectForm.difficulty}
                    onChange={(e) =>
                      setSubjectForm((prev) => ({
                        ...prev,
                        difficulty: e.target.value,
                      }))
                    }
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="lrn-field">
                <label htmlFor="sub-desc">Description</label>
                <textarea
                  id="sub-desc"
                  className="lrn-textarea"
                  value={subjectForm.description}
                  onChange={(e) =>
                    setSubjectForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Brief overview of what students will learn"
                />
              </div>

              <button
                type="submit"
                className="db-btn db-btn--primary"
                disabled={savingSubject}
              >
                {savingSubject ? "Creating..." : "Add Subject"}
              </button>
            </form>
          </div>

          {/* Right Column: Topics & Materials for Selected Subject */}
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
                          "No description provided."}
                      </p>
                    </div>
                    <span className="db-badge db-badge--indigo">
                      <IconLayers size={13} />
                      {topics.length} {topics.length === 1 ? "Topic" : "Topics"}
                    </span>
                  </div>
                </div>

                {/* Topic List */}
                {topicsLoading ? (
                  <div className="db-card" style={{ textAlign: "center" }}>
                    <div className="spinner-lg" style={{ margin: "0 auto" }} />
                  </div>
                ) : topics.length > 0 ? (
                  <div className="lrn-topic-list">
                    {topics.map((topic) => (
                      <div className="lrn-topic-card" key={topic.id}>
                        <div className="lrn-topic-head">
                          <div className="lrn-topic-title-wrap">
                            <span className="lrn-topic-order">
                              {topic.order}
                            </span>
                            <div>
                              <h3 className="lrn-topic-title">{topic.title}</h3>
                              {(topic.weightage != null ||
                                topic.sessions != null) && (
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "6px",
                                    marginTop: "6px",
                                    flexWrap: "wrap",
                                  }}
                                >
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
                              )}
                              {topic.description && (
                                <p className="lrn-topic-desc">
                                  {topic.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="db-btn db-btn--secondary"
                            onClick={() =>
                              setActiveMaterialTopicId(
                                activeMaterialTopicId === topic.id
                                  ? ""
                                  : topic.id
                              )
                            }
                          >
                            {activeMaterialTopicId === topic.id
                              ? "Close"
                              : "+ Material"}
                          </button>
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

                        {topic.learning_materials?.length > 0 && (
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
                        )}

                        {activeMaterialTopicId === topic.id && (
                          <form
                            className="lrn-form-grid"
                            style={{
                              paddingTop: "12px",
                              borderTop: "1px solid var(--slate-100)",
                            }}
                            onSubmit={(e) => handleAddMaterial(e, topic.id)}
                          >
                            <div className="lrn-field">
                              <label>Material Title</label>
                              <input
                                className="lrn-input"
                                value={materialForm.title}
                                onChange={(e) =>
                                  setMaterialForm((prev) => ({
                                    ...prev,
                                    title: e.target.value,
                                  }))
                                }
                                placeholder="e.g. Official Docs Guide"
                                required
                              />
                            </div>
                            <div className="lrn-field">
                              <label>Type</label>
                              <select
                                className="lrn-select"
                                value={materialForm.type}
                                onChange={(e) =>
                                  setMaterialForm((prev) => ({
                                    ...prev,
                                    type: e.target.value,
                                  }))
                                }
                              >
                                <option value="article">Article</option>
                                <option value="video">Video</option>
                                <option value="notes">Notes</option>
                                <option value="practice">Practice</option>
                              </select>
                            </div>
                            <div className="lrn-field lrn-field--full">
                              <label>Resource URL (https://...)</label>
                              <input
                                type="url"
                                className="lrn-input"
                                value={materialForm.url}
                                onChange={(e) =>
                                  setMaterialForm((prev) => ({
                                    ...prev,
                                    url: e.target.value,
                                  }))
                                }
                                placeholder="https://..."
                                required
                              />
                            </div>
                            <div className="lrn-field--full">
                              <button
                                type="submit"
                                className="db-btn db-btn--primary"
                                disabled={savingMaterial}
                              >
                                {savingMaterial ? "Saving..." : "Save Material"}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="db-panel">
                    <div className="db-empty">
                      <div className="db-empty-icon">
                        <IconBookOpen size={22} />
                      </div>
                      <h3>No topics in this subject yet</h3>
                      <p>Use the form below to add the first topic.</p>
                    </div>
                  </div>
                )}

                {/* Add Topic Form */}
                <form className="lrn-form-card" onSubmit={handleCreateTopic}>
                  <h3 style={{ fontSize: "15px" }}>
                    Add Topic to {topicData.subject.name}
                  </h3>

                  <div className="lrn-form-grid">
                    <div className="lrn-field">
                      <label htmlFor="topic-title">Topic Title</label>
                      <input
                        id="topic-title"
                        className="lrn-input"
                        value={topicForm.title}
                        onChange={(e) =>
                          setTopicForm((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                        placeholder="e.g. Dynamic Programming"
                        required
                      />
                    </div>
                    <div className="lrn-field">
                      <label htmlFor="topic-order">Order</label>
                      <input
                        id="topic-order"
                        type="number"
                        min={1}
                        max={500}
                        className="lrn-input"
                        value={topicForm.order}
                        onChange={(e) =>
                          setTopicForm((prev) => ({
                            ...prev,
                            order: e.target.value,
                          }))
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="lrn-field">
                    <label htmlFor="topic-desc">Description</label>
                    <textarea
                      id="topic-desc"
                      className="lrn-textarea"
                      value={topicForm.description}
                      onChange={(e) =>
                        setTopicForm((prev) => ({
                          ...prev,
                          description: e.target.value,
                        }))
                      }
                      placeholder="Key concepts covered in this topic"
                    />
                  </div>

                  {topics.length > 0 && (
                    <div className="lrn-field">
                      <label>Prerequisites (optional)</label>
                      <div className="lrn-checkbox-list">
                        {topics.map((topic) => (
                          <label className="lrn-checkbox-chip" key={topic.id}>
                            <input
                              type="checkbox"
                              checked={topicForm.prerequisite_topic_ids.includes(
                                topic.id
                              )}
                              onChange={() => handleTogglePrereq(topic.id)}
                            />
                            {topic.order}. {topic.title}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <button
                      type="submit"
                      className="db-btn db-btn--primary"
                      disabled={savingTopic}
                    >
                      {savingTopic ? "Adding..." : "Add Topic"}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="db-panel">
                <div className="db-empty">
                  <div className="db-empty-icon">
                    <IconBookOpen size={22} />
                  </div>
                  <h3>Select or create a subject</h3>
                  <p>
                    Choose a subject from the left column to manage its topics
                    and learning materials.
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

export default TeacherSubjects;
