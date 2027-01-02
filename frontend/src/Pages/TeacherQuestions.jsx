import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconBarChart,
  IconBrain,
  IconCheckCircle,
  IconClipboardCheck,
  IconRefresh,
} from "../components/Icons";
import {
  DIMENSION_LABELS,
  clearAuthSession,
  createPsychometricQuestion,
  formatDimensionLabel,
  formatSubmittedDate,
  getTeacherPsychometricResults,
} from "../utils/psychometricApi";
import {
  createTopicQuestion,
  listSubjectTopics,
  listSubjects,
  listTeacherTopicQuestions,
} from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";
import "./Learning.css";

const OPTION_LETTERS = ["A", "B", "C", "D"];

function emptyQuestionForm() {
  return {
    question: "",
    difficulty: "medium",
    options: ["", "", "", ""],
    correct_option_index: 0,
    explanation: "",
  };
}

function TeacherQuestions() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("unit"); // "unit" | "psychometric"
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [topics, setTopics] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [unitQuestions, setUnitQuestions] = useState([]);
  const [psyAnalytics, setPsyAnalytics] = useState(null);

  const [loading, setLoading] = useState(true);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });
  const [reloadTick, setReloadTick] = useState(0);
  const [qReloadTick, setQReloadTick] = useState(0);
  const [psyReloadTick, setPsyReloadTick] = useState(0);

  // Unit question form
  const [unitForm, setUnitForm] = useState(emptyQuestionForm);
  const [savingUnit, setSavingUnit] = useState(false);

  // Psychometric question form
  const [psyForm, setPsyForm] = useState(() => ({
    ...emptyQuestionForm(),
    dimension: "logical_reasoning",
  }));
  const [savingPsy, setSavingPsy] = useState(false);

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

  // Initial load: subjects
  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      try {
        const data = await listSubjects();
        if (!active) return;
        const items = data?.subjects || [];
        setSubjects(items);
        setSelectedSubjectId((prev) =>
          prev && items.some((s) => s.id === prev) ? prev : items[0]?.id || ""
        );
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

    loadInitial();
    return () => {
      active = false;
    };
  }, [reloadTick, handleAuthError]);

  // Load topics when subject changes
  useEffect(() => {
    if (!selectedSubjectId) return;
    let active = true;

    const loadTopics = async () => {
      try {
        const data = await listSubjectTopics(selectedSubjectId);
        if (!active) return;
        const items = data?.topics || [];
        setTopics(items);
        setSelectedTopicId((prev) =>
          prev && items.some((t) => t.id === prev) ? prev : items[0]?.id || ""
        );
      } catch (err) {
        if (!active) return;
        if (!handleAuthError(err)) {
          setFeedback({
            type: "err",
            text: err.message || "Unable to load units for this subject.",
          });
        }
      }
    };

    loadTopics();
    return () => {
      active = false;
    };
  }, [selectedSubjectId, handleAuthError]);

  // Load existing questions for selected topic
  useEffect(() => {
    if (!selectedTopicId) return;
    let active = true;

    const loadQuestions = async () => {
      try {
        const data = await listTeacherTopicQuestions(selectedTopicId);
        if (active) {
          setUnitQuestions(data?.questions || []);
        }
      } catch (err) {
        if (!active) return;
        if (!handleAuthError(err)) {
          setFeedback({
            type: "err",
            text: err.message || "Unable to load unit questions.",
          });
        }
      } finally {
        if (active) {
          setQuestionsLoading(false);
        }
      }
    };

    loadQuestions();
    return () => {
      active = false;
    };
  }, [selectedTopicId, qReloadTick, handleAuthError]);

  // Load cohort psychometric analytics
  useEffect(() => {
    let active = true;

    const loadPsy = async () => {
      try {
        const data = await getTeacherPsychometricResults();
        if (active) {
          setPsyAnalytics(data);
        }
      } catch (err) {
        if (!active) return;
        if (!handleAuthError(err)) {
          setFeedback({
            type: "err",
            text: err.message || "Unable to load psychometric analytics.",
          });
        }
      }
    };

    loadPsy();
    return () => {
      active = false;
    };
  }, [psyReloadTick, handleAuthError]);

  const handleSubjectChange = (subjectId) => {
    if (subjectId === selectedSubjectId) return;
    setTopics([]);
    setSelectedTopicId("");
    setUnitQuestions([]);
    setQuestionsLoading(true);
    setSelectedSubjectId(subjectId);
  };

  const handleTopicChange = (topicId) => {
    if (topicId === selectedTopicId) return;
    setUnitQuestions([]);
    setQuestionsLoading(true);
    setSelectedTopicId(topicId);
  };

  const handleOptionChange = (setter, index, value) => {
    setter((prev) => {
      const next = [...prev.options];
      next[index] = value;
      return { ...prev, options: next };
    });
  };

  const handleCreateUnitQuestion = async (e) => {
    e.preventDefault();
    if (!selectedTopicId) return;

    const trimmedOptions = unitForm.options.map((o) => o.trim());
    if (trimmedOptions.some((o) => !o)) {
      setFeedback({ type: "err", text: "Please fill in all 4 options." });
      return;
    }

    setSavingUnit(true);
    setFeedback({ type: "", text: "" });
    try {
      await createTopicQuestion({
        topic_id: selectedTopicId,
        question: unitForm.question.trim(),
        difficulty: unitForm.difficulty,
        options: trimmedOptions,
        correct_option_index: Number(unitForm.correct_option_index),
        explanation: unitForm.explanation.trim(),
      });
      setUnitForm(emptyQuestionForm());
      setFeedback({
        type: "ok",
        text: "Unit question added to the BKT question bank.",
      });
      setQuestionsLoading(true);
      setQReloadTick((t) => t + 1);
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: "err",
          text: err.message || "Failed to add unit question.",
        });
      }
    } finally {
      setSavingUnit(false);
    }
  };

  const handleCreatePsyQuestion = async (e) => {
    e.preventDefault();

    const trimmedOptions = psyForm.options.map((o) => o.trim());
    if (trimmedOptions.some((o) => !o)) {
      setFeedback({ type: "err", text: "Please fill in all 4 options." });
      return;
    }

    setSavingPsy(true);
    setFeedback({ type: "", text: "" });
    try {
      await createPsychometricQuestion({
        dimension: psyForm.dimension,
        difficulty: psyForm.difficulty,
        question: psyForm.question.trim(),
        options: trimmedOptions,
        correct_option_index: Number(psyForm.correct_option_index),
        explanation: psyForm.explanation.trim(),
      });
      setPsyForm((prev) => ({
        ...emptyQuestionForm(),
        dimension: prev.dimension,
      }));
      setFeedback({
        type: "ok",
        text: "Psychometric question added successfully.",
      });
      setPsyReloadTick((t) => t + 1);
    } catch (err) {
      if (!handleAuthError(err)) {
        setFeedback({
          type: "err",
          text: err.message || "Failed to add psychometric question.",
        });
      }
    } finally {
      setSavingPsy(false);
    }
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Question Bank</h2>
          <p>Preparing syllabus units and psychometric analytics...</p>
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
          <h2>Unable to load Question Bank</h2>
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
            <Link to="/teacher-dashboard" className="db-btn db-btn--secondary">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const dimEntries = Object.entries(psyAnalytics?.dimension_averages || {});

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
          <span className="db-role-pill">Question Bank & Analytics</span>
        </div>
      </header>

      <main className="psy-main">
        <div className="db-section-header" style={{ marginBottom: "20px" }}>
          <div>
            <h1 className="db-section-title" style={{ fontSize: "24px" }}>
              Question Bank & Psychometric Analytics
            </h1>
            <p className="db-section-sub">
              Add syllabus MCQs for BKT tracking or manage psychometric aptitude
              questions and review cohort scores
            </p>
          </div>

          <div className="db-filter-group">
            <button
              type="button"
              className={`db-filter-btn ${activeTab === "unit" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("unit");
                setFeedback({ type: "", text: "" });
              }}
            >
              MCA Sem I Unit Bank
            </button>
            <button
              type="button"
              className={`db-filter-btn ${
                activeTab === "psychometric" ? "active" : ""
              }`}
              onClick={() => {
                setActiveTab("psychometric");
                setFeedback({ type: "", text: "" });
              }}
            >
              Psychometric & Analytics
            </button>
          </div>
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

        {activeTab === "unit" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Subject & Unit selectors */}
            <div className="lrn-form-card">
              <div className="lrn-form-grid">
                <div className="lrn-field">
                  <label htmlFor="qb-subject">Subject</label>
                  <select
                    id="qb-subject"
                    className="lrn-select"
                    value={selectedSubjectId}
                    onChange={(e) => handleSubjectChange(e.target.value)}
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lrn-field">
                  <label htmlFor="qb-topic">Syllabus Unit</label>
                  <select
                    id="qb-topic"
                    className="lrn-select"
                    value={selectedTopicId}
                    onChange={(e) => handleTopicChange(e.target.value)}
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Add Unit Question Form */}
            <form className="lrn-form-card" onSubmit={handleCreateUnitQuestion}>
              <h3 style={{ fontSize: "16px" }}>Add New Unit Quiz Question</h3>

              <div className="lrn-field">
                <label htmlFor="uq-text">Question</label>
                <textarea
                  id="uq-text"
                  className="lrn-textarea"
                  value={unitForm.question}
                  onChange={(e) =>
                    setUnitForm((p) => ({ ...p, question: e.target.value }))
                  }
                  placeholder="Enter a clear multiple-choice question..."
                  required
                />
              </div>

              <div className="lrn-form-grid">
                {unitForm.options.map((val, idx) => (
                  <div className="lrn-field" key={`u-opt-${idx}`}>
                    <label htmlFor={`u-opt-${idx}`}>
                      Option {OPTION_LETTERS[idx]}
                    </label>
                    <input
                      id={`u-opt-${idx}`}
                      className="lrn-input"
                      value={val}
                      onChange={(e) =>
                        handleOptionChange(setUnitForm, idx, e.target.value)
                      }
                      placeholder={`Option ${OPTION_LETTERS[idx]}`}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="lrn-form-grid">
                <div className="lrn-field">
                  <label htmlFor="uq-correct">Correct Option</label>
                  <select
                    id="uq-correct"
                    className="lrn-select"
                    value={unitForm.correct_option_index}
                    onChange={(e) =>
                      setUnitForm((p) => ({
                        ...p,
                        correct_option_index: Number(e.target.value),
                      }))
                    }
                  >
                    {OPTION_LETTERS.map((letter, idx) => (
                      <option key={letter} value={idx}>
                        Option {letter}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lrn-field">
                  <label htmlFor="uq-diff">Difficulty</label>
                  <select
                    id="uq-diff"
                    className="lrn-select"
                    value={unitForm.difficulty}
                    onChange={(e) =>
                      setUnitForm((p) => ({ ...p, difficulty: e.target.value }))
                    }
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="lrn-field">
                <label htmlFor="uq-exp">Explanation</label>
                <textarea
                  id="uq-exp"
                  className="lrn-textarea"
                  value={unitForm.explanation}
                  onChange={(e) =>
                    setUnitForm((p) => ({ ...p, explanation: e.target.value }))
                  }
                  placeholder="Shown to students after they submit the quiz"
                  required
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="db-btn db-btn--primary"
                  disabled={savingUnit || !selectedTopicId}
                >
                  {savingUnit ? "Adding..." : "Add Unit Question"}
                </button>
              </div>
            </form>

            {/* Existing Questions for Selected Unit */}
            <section className="db-section">
              <div className="db-section-header">
                <h2 className="db-section-title">
                  Existing Questions ({unitQuestions.length})
                </h2>
              </div>

              {questionsLoading ? (
                <div className="db-card" style={{ textAlign: "center" }}>
                  <div className="spinner-lg" style={{ margin: "0 auto" }} />
                </div>
              ) : unitQuestions.length > 0 ? (
                <div className="lrn-topic-list">
                  {unitQuestions.map((q, idx) => (
                    <div className="lrn-topic-card" key={q.id}>
                      <div className="psy-q-top">
                        <span className="psy-q-number">Question {idx + 1}</span>
                        <span className="db-badge db-badge--indigo">
                          {q.difficulty}
                        </span>
                      </div>
                      <h3 style={{ fontSize: "15.5px" }}>{q.question}</h3>
                      <div className="lrn-form-grid">
                        {(q.options || []).map((opt, optIdx) => {
                          const isCorrect = optIdx === q.correct_option_index;
                          return (
                            <div
                              key={`${q.id}-${optIdx}`}
                              style={{
                                padding: "8px 12px",
                                borderRadius: "var(--radius-sm)",
                                border: `1px solid ${
                                  isCorrect
                                    ? "var(--success-600)"
                                    : "var(--border-subtle)"
                                }`,
                                background: isCorrect
                                  ? "var(--success-50)"
                                  : "var(--slate-50)",
                                fontSize: "13px",
                                fontWeight: isCorrect ? 600 : 400,
                              }}
                            >
                              <strong>{OPTION_LETTERS[optIdx] || optIdx + 1}.</strong>{" "}
                              {opt}
                              {isCorrect ? " (Correct)" : ""}
                            </div>
                          );
                        })}
                      </div>
                      {q.explanation && (
                        <p style={{ fontSize: "13px", color: "var(--slate-600)" }}>
                          <strong>Explanation:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="db-panel">
                  <div className="db-empty">
                    <div className="db-empty-icon">
                      <IconBrain size={22} />
                    </div>
                    <h3>No questions for this unit yet</h3>
                    <p>Add your first question using the form above.</p>
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {/* Psychometric Cohort Analytics KPIs */}
            <section className="db-stats-grid">
              <div className="db-stat-card">
                <div className="db-stat-head">
                  <span className="db-stat-label">Total Attempts</span>
                  <div className="db-stat-icon db-stat-icon--indigo">
                    <IconClipboardCheck size={19} />
                  </div>
                </div>
                <div className="db-stat-value">
                  {psyAnalytics?.total_attempts ?? 0}
                </div>
                <div className="db-stat-foot">Completed psychometric tests</div>
              </div>

              <div className="db-stat-card">
                <div className="db-stat-head">
                  <span className="db-stat-label">Cohort Average</span>
                  <div className="db-stat-icon db-stat-icon--emerald">
                    <IconBarChart size={19} />
                  </div>
                </div>
                <div className="db-stat-value">
                  {psyAnalytics?.average_percentage ?? 0}%
                </div>
                <div className="db-stat-foot">Mean overall score</div>
              </div>

              <div className="db-stat-card">
                <div className="db-stat-head">
                  <span className="db-stat-label">Dimensions Tracked</span>
                  <div className="db-stat-icon db-stat-icon--violet">
                    <IconBrain size={19} />
                  </div>
                </div>
                <div className="db-stat-value">
                  {Object.keys(DIMENSION_LABELS).length}
                </div>
                <div className="db-stat-foot">Aptitude & reasoning areas</div>
              </div>

              <div className="db-stat-card">
                <div className="db-stat-head">
                  <span className="db-stat-label">Status</span>
                  <div className="db-stat-icon db-stat-icon--cyan">
                    <IconCheckCircle size={19} />
                  </div>
                </div>
                <div className="db-stat-value" style={{ fontSize: "22px" }}>
                  Live
                </div>
                <div className="db-stat-foot">Connected to MongoDB</div>
              </div>
            </section>

            {/* Dimension Averages */}
            {dimEntries.length > 0 && (
              <div className="db-card">
                <h3 className="db-subject-title" style={{ marginBottom: "16px" }}>
                  Cohort Average by Dimension
                </h3>
                <div className="db-grid-2">
                  {dimEntries.map(([dim, avgPct]) => (
                    <div key={dim}>
                      <div className="db-progress-row">
                        <span>{formatDimensionLabel(dim)}</span>
                        <strong>{avgPct}%</strong>
                      </div>
                      <div className="db-progress-track">
                        <div
                          className="db-progress-fill"
                          style={{
                            width: `${Math.min(100, Math.max(0, Number(avgPct)))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add Psychometric Question Form */}
            <form className="lrn-form-card" onSubmit={handleCreatePsyQuestion}>
              <h3 style={{ fontSize: "16px" }}>Add Psychometric Question</h3>

              <div className="lrn-form-grid">
                <div className="lrn-field">
                  <label htmlFor="pq-dim">Dimension</label>
                  <select
                    id="pq-dim"
                    className="lrn-select"
                    value={psyForm.dimension}
                    onChange={(e) =>
                      setPsyForm((p) => ({ ...p, dimension: e.target.value }))
                    }
                  >
                    {Object.entries(DIMENSION_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lrn-field">
                  <label htmlFor="pq-diff">Difficulty</label>
                  <select
                    id="pq-diff"
                    className="lrn-select"
                    value={psyForm.difficulty}
                    onChange={(e) =>
                      setPsyForm((p) => ({ ...p, difficulty: e.target.value }))
                    }
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="lrn-field">
                <label htmlFor="pq-text">Question</label>
                <textarea
                  id="pq-text"
                  className="lrn-textarea"
                  value={psyForm.question}
                  onChange={(e) =>
                    setPsyForm((p) => ({ ...p, question: e.target.value }))
                  }
                  placeholder="Enter psychometric aptitude question..."
                  required
                />
              </div>

              <div className="lrn-form-grid">
                {psyForm.options.map((val, idx) => (
                  <div className="lrn-field" key={`p-opt-${idx}`}>
                    <label htmlFor={`p-opt-${idx}`}>
                      Option {OPTION_LETTERS[idx]}
                    </label>
                    <input
                      id={`p-opt-${idx}`}
                      className="lrn-input"
                      value={val}
                      onChange={(e) =>
                        handleOptionChange(setPsyForm, idx, e.target.value)
                      }
                      placeholder={`Option ${OPTION_LETTERS[idx]}`}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="lrn-form-grid">
                <div className="lrn-field">
                  <label htmlFor="pq-correct">Correct Option</label>
                  <select
                    id="pq-correct"
                    className="lrn-select"
                    value={psyForm.correct_option_index}
                    onChange={(e) =>
                      setPsyForm((p) => ({
                        ...p,
                        correct_option_index: Number(e.target.value),
                      }))
                    }
                  >
                    {OPTION_LETTERS.map((letter, idx) => (
                      <option key={letter} value={idx}>
                        Option {letter}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="lrn-field">
                <label htmlFor="pq-exp">Explanation</label>
                <textarea
                  id="pq-exp"
                  className="lrn-textarea"
                  value={psyForm.explanation}
                  onChange={(e) =>
                    setPsyForm((p) => ({ ...p, explanation: e.target.value }))
                  }
                  placeholder="Explain why the correct answer is right"
                  required
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="db-btn db-btn--primary"
                  disabled={savingPsy}
                >
                  {savingPsy ? "Adding..." : "Add Psychometric Question"}
                </button>
              </div>
            </form>

            {/* Student Psychometric Attempts Table */}
            <div className="db-panel">
              <div className="db-toolbar">
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 700 }}>
                    Student Psychometric Attempts
                  </h3>
                  <p style={{ fontSize: "12.5px", color: "var(--slate-500)" }}>
                    {psyAnalytics?.total_attempts ?? 0} total saved attempts
                  </p>
                </div>
              </div>

              {(psyAnalytics?.results || []).length > 0 ? (
                <div className="db-table-wrap">
                  <table className="db-table">
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Score</th>
                        <th>Answered</th>
                        <th>Unanswered</th>
                        <th>Submitted</th>
                      </tr>
                    </thead>
                    <tbody>
                      {psyAnalytics.results.map((row) => (
                        <tr key={row.attempt_id}>
                          <td>
                            <div className="db-person-name">{row.student_name}</div>
                            <div className="db-email-cell">{row.student_email}</div>
                          </td>
                          <td>
                            <strong>
                              {row.correct}/{row.total_questions}
                            </strong>{" "}
                            ({row.percentage}%)
                          </td>
                          <td>{row.answered}</td>
                          <td>{row.unanswered}</td>
                          <td>{formatSubmittedDate(row.submitted_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="db-empty">
                  <h3>No student attempts yet</h3>
                  <p>Completed psychometric assessments will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default TeacherQuestions;
