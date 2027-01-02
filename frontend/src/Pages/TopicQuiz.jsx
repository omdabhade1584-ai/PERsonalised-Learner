import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBrain,
  IconCheck,
  IconCheckCircle,
  IconRefresh,
  IconSparkles,
} from "../components/Icons";
import { clearAuthSession } from "../utils/psychometricApi";
import { getTopicQuestions, submitTopicQuiz } from "../utils/learningApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

function getMasteryTone(status) {
  if (status === "mastered") {
    return { badge: "db-badge--success", fill: "db-progress-fill--emerald", label: "Mastered" };
  }
  if (status === "developing") {
    return { badge: "db-badge--indigo", fill: "", label: "Developing" };
  }
  if (status === "weak") {
    return { badge: "db-badge--warning", fill: "db-progress-fill--amber", label: "Weak — Needs Revision" };
  }
  return { badge: "db-badge--neutral", fill: "", label: "Not Started" };
}

function TopicQuiz() {
  const { topicId } = useParams();
  const navigate = useNavigate();

  const [quizData, setQuizData] = useState(null);
  const [quizType, setQuizType] = useState("practice");
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);
  const startedAtRef = useRef(0);

  useEffect(() => {
    let active = true;

    const fetchQuestions = async () => {
      if (!topicId) {
        if (active) {
          setError("No topic ID was provided.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await getTopicQuestions(topicId, true);
        if (active) {
          setQuizData(data);
          setAnswers({});
          setResult(null);
          startedAtRef.current = Date.now();
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401 || err.status === 403) {
          clearAuthSession();
          navigate("/login", { replace: true });
          return;
        }
        setError(err.message || "Unable to load topic quiz.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchQuestions();

    return () => {
      active = false;
    };
  }, [topicId, navigate, reloadTick]);

  const handleSelectOption = (questionId, optIndex) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optIndex }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const elapsedTotal = startedAtRef.current
      ? Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
      : 0;
    const answerEntries = Object.entries(answers);
    const perQuestionSeconds =
      answerEntries.length > 0
        ? Math.round((elapsedTotal / answerEntries.length) * 10) / 10
        : 0;
    const formatted = answerEntries.map(([questionId, optIndex]) => ({
      question_id: questionId,
      selected_option_index: optIndex,
      time_spent_seconds: perQuestionSeconds,
    }));

    if (formatted.length === 0) {
      setError("Please answer at least one question before submitting.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const data = await submitTopicQuiz(topicId, formatted, quizType);
      setResult(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err.message || "Failed to evaluate quiz.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePracticeAgain = () => {
    setLoading(true);
    setError("");
    setResult(null);
    setReloadTick((t) => t + 1);
  };

  if (loading) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>Loading Unit Quiz</h2>
          <p>Preparing syllabus practice questions...</p>
        </div>
      </div>
    );
  }

  if (error && !quizData) {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconAlertCircle size={24} />
          </div>
          <h2>Unable to load quiz</h2>
          <p>{error}</p>
          <div className="db-state-actions">
            <button
              type="button"
              className="db-btn db-btn--primary"
              onClick={handlePracticeAgain}
            >
              <IconRefresh size={15} />
              Try Again
            </button>
            <Link to="/subjects" className="db-btn db-btn--secondary">
              Back to Subjects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const topic = quizData?.topic;
  const questions = quizData?.questions || [];
  const answeredCount = Object.keys(answers).length;

  // Result view with BKT update breakdown
  if (result) {
    const tone = getMasteryTone(result.bkt?.status);
    const prevPct = Math.round((result.bkt?.previous_p_know ?? 0) * 1000) / 10;
    const nextPct = Number(result.bkt?.mastery_percentage ?? 0);
    const deltaPct = Math.round((nextPct - prevPct) * 10) / 10;

    return (
      <div className="psy-page">
        <header className="psy-header">
          <div className="psy-header-inner">
            <div className="psy-header-left">
              <Link to="/subjects" className="psy-back-btn">
                <IconArrowLeft size={15} />
                Subjects
              </Link>
              <Logo size="sm" />
            </div>
            <span className="db-role-pill">BKT Mastery Updated</span>
          </div>
        </header>

        <main className="psy-main">
          <section className="psy-result-hero">
            <div>
              <span className="db-hero-eyebrow">
                <IconSparkles size={13} />
                {topic?.subject_code} · Bayesian Knowledge Tracing
              </span>
              <h1>{result.topic_title}</h1>
              <p>
                Quiz score: <strong>{result.score.correct}/{result.score.total}</strong>{" "}
                ({result.score.percentage}%) · Mastery moved from{" "}
                <strong>{prevPct}%</strong> to <strong>{nextPct}%</strong>{" "}
                ({deltaPct >= 0 ? `+${deltaPct}` : deltaPct}%)
              </p>
            </div>
            <div className="psy-score-ring">
              <span className="psy-score-pct">{nextPct}%</span>
              <span className="psy-score-caption">P(Know)</span>
            </div>
          </section>

          <div className="db-card" style={{ marginBottom: "24px" }}>
            <div className="db-subject-top">
              <div>
                <h3 className="db-subject-title">Updated Topic Mastery</h3>
                <p className="db-subject-meta">
                  BKT parameters: P(T)={result.bkt.p_learn}, P(G)={result.bkt.p_guess},
                  P(S)={result.bkt.p_slip} · Next difficulty:{" "}
                  <strong>{result.bkt.next_target_difficulty || "medium"}</strong>{" "}
                  ({result.bkt.quiz_type || quizType})
                </p>
              </div>
              <span className={`db-badge ${tone.badge}`}>
                <span className="db-badge-dot" />
                {tone.label}
              </span>
            </div>
            <div className="db-progress-row">
              <span>Knowledge mastery probability</span>
              <strong>{nextPct}%</strong>
            </div>
            <div className="db-progress-track">
              <div
                className={`db-progress-fill ${tone.fill}`}
                style={{ width: `${Math.min(100, Math.max(0, nextPct))}%` }}
              />
            </div>
          </div>

          <section className="db-section">
            <h2 className="db-section-title">Answer Review & Explanations</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {result.review.map((item, idx) => (
                <div className="db-card" key={item.question_id}>
                  <div className="psy-q-top" style={{ marginBottom: "10px" }}>
                    <span className="psy-q-number">Question {idx + 1}</span>
                    <span
                      className={`db-badge ${
                        item.is_correct ? "db-badge--success" : "db-badge--warning"
                      }`}
                    >
                      {item.is_correct ? "Correct" : "Incorrect"}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "16px", marginBottom: "8px" }}>
                    {item.question}
                  </h3>
                  {item.feedback ? (
                    <p style={{ fontSize: "13.5px", color: "var(--slate-600)" }}>
                      <strong>Targeted Feedback:</strong> {item.feedback}
                    </p>
                  ) : (
                    item.explanation && (
                      <p style={{ fontSize: "13.5px", color: "var(--slate-600)" }}>
                        <strong>Explanation:</strong> {item.explanation}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "12px",
              marginTop: "24px",
              flexWrap: "wrap",
            }}
          >
            <Link to="/student-dashboard" className="db-btn db-btn--secondary">
              <IconArrowLeft size={15} />
              Back to Dashboard
            </Link>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="db-btn db-btn--secondary"
                onClick={handlePracticeAgain}
              >
                <IconRefresh size={15} />
                Practice Again
              </button>
              <Link to="/subjects" className="db-btn db-btn--primary">
                Next Unit
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="psy-page">
      <header className="psy-header">
        <div className="psy-header-inner">
          <div className="psy-header-left">
            <Link to="/subjects" className="psy-back-btn">
              <IconArrowLeft size={15} />
              Subjects
            </Link>
            <div>
              <h2 className="psy-header-title">{topic?.title || "Unit Quiz"}</h2>
              <p className="psy-header-sub">
                {topic?.subject_code} · {topic?.subject_name}
              </p>
            </div>
          </div>
          <span className="db-badge db-badge--indigo">
            <IconBrain size={14} />
            {answeredCount}/{questions.length} answered
          </span>
        </div>
      </header>

      <main className="psy-main" style={{ maxWidth: "880px" }}>
        <div
          className="lrn-form-card"
          style={{
            marginBottom: "18px",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <span className="db-badge db-badge--indigo">
              Adaptive target: {quizData?.adaptive?.target_difficulty || "medium"}
            </span>
            <span style={{ fontSize: "12.5px", color: "var(--slate-500)" }}>
              Current P(Know):{" "}
              <strong>
                {Math.round((quizData?.adaptive?.current_p_know ?? 0.25) * 100)}%
              </strong>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label
              htmlFor="quiz-mode-select"
              style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--slate-600)" }}
            >
              Session Mode:
            </label>
            <select
              id="quiz-mode-select"
              className="lrn-select"
              style={{ width: "auto" }}
              value={quizType}
              onChange={(e) => setQuizType(e.target.value)}
            >
              <option value="pre_test">Pre-Test (Pilot)</option>
              <option value="practice">Adaptive Practice</option>
              <option value="post_test">Post-Test (Pilot)</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="psy-alert" role="alert" style={{ marginBottom: "18px" }}>
            <IconAlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {questions.length === 0 ? (
          <div className="db-panel">
            <div className="db-empty">
              <div className="db-empty-icon">
                <IconBrain size={22} />
              </div>
              <h3>No practice questions yet</h3>
              <p>Your teacher hasn’t added questions for this unit yet.</p>
              <Link to="/subjects" className="db-btn db-btn--secondary">
                Back to Subjects
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {questions.map((q, qIndex) => {
              const selected = answers[q.id];
              return (
                <div className="psy-q-card" key={q.id}>
                  <div className="psy-q-top">
                    <span className="psy-q-number">
                      Question {qIndex + 1} of {questions.length}
                    </span>
                    <span className="db-badge db-badge--neutral">{q.difficulty}</span>
                  </div>
                  <h2 className="psy-q-text" style={{ fontSize: "18px" }}>
                    {q.question}
                  </h2>
                  <div className="psy-options" role="radiogroup" aria-label={`Question ${qIndex + 1}`}>
                    {q.options.map((opt, optIdx) => {
                      const isSelected = selected === optIdx;
                      return (
                        <button
                          type="button"
                          key={optIdx}
                          role="radio"
                          aria-checked={isSelected}
                          className={`psy-option ${isSelected ? "selected" : ""}`}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                        >
                          <span className="psy-option-key">
                            {OPTION_LETTERS[optIdx] || optIdx + 1}
                          </span>
                          <span className="psy-option-text">{opt}</span>
                          {isSelected && (
                            <span className="psy-option-check">
                              <IconCheck size={18} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              <Link to="/subjects" className="db-btn db-btn--secondary">
                Cancel
              </Link>
              <button
                type="submit"
                className="db-btn db-btn--primary"
                disabled={submitting || answeredCount === 0}
              >
                {submitting ? (
                  <>
                    <span className="spinner" />
                    Evaluating with BKT...
                  </>
                ) : (
                  <>
                    <IconCheckCircle size={16} />
                    Submit Quiz & Update Mastery
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

export default TopicQuiz;
