import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Logo from "../components/Logo";
import {
  IconAlertCircle,
  IconArrowLeft,
  IconArrowRight,
  IconBrain,
  IconCheck,
  IconCheckCircle,
  IconClipboardCheck,
  IconClock,
  IconSparkles,
} from "../components/Icons";
import {
  DIMENSION_LABELS,
  clearAuthSession,
  formatDimensionLabel,
  parseUtcDate,
  startPsychometricAssessment,
  submitPsychometricAssessment,
} from "../utils/psychometricApi";
import "../styles/dashboard.css";
import "./PsychometricAssessment.css";

const OPTION_LETTERS = ["A", "B", "C", "D"];

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function getDifficultyBadgeClass(difficulty) {
  if (difficulty === "easy") return "db-badge--success";
  if (difficulty === "hard") return "db-badge--warning";
  return "db-badge--indigo";
}

function PsychometricAssessment() {
  const navigate = useNavigate();

  // "intro" | "loading" | "in_progress" | "submitting" | "expired"
  const [phase, setPhase] = useState("intro");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [attempt, setAttempt] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [error, setError] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const autoSubmitTriggeredRef = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const handleAuthRedirect = useCallback(() => {
    clearAuthSession();
    navigate("/login", { replace: true });
  }, [navigate]);

  const handleStart = async () => {
    setError("");
    setPhase("loading");
    autoSubmitTriggeredRef.current = false;

    try {
      const data = await startPsychometricAssessment(durationMinutes);

      if (!data?.questions || data.questions.length === 0) {
        throw new Error("No questions were returned for this assessment.");
      }

      const expiry = parseUtcDate(data.expires_at);
      const initialRemaining = expiry
        ? Math.max(0, Math.floor((expiry.getTime() - Date.now()) / 1000))
        : durationMinutes * 60;

      setAttempt(data);
      setAnswers({});
      setCurrentIndex(0);
      setRemainingSeconds(initialRemaining);
      setPhase("in_progress");
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        handleAuthRedirect();
        return;
      }
      setError(err.message || "Unable to start assessment. Please try again.");
      setPhase("intro");
    }
  };

  const handleSubmit = useCallback(
    async (isAutoSubmit = false) => {
      if (!attempt) return;

      setShowConfirmModal(false);
      setError("");
      setPhase("submitting");

      const formattedAnswers = Object.entries(answersRef.current).map(
        ([questionId, selectedOptionIndex]) => ({
          question_id: questionId,
          selected_option_index: selectedOptionIndex,
        })
      );

      try {
        await submitPsychometricAssessment(attempt.attempt_id, formattedAnswers);
        navigate(`/psychometric-result/${attempt.attempt_id}`, { replace: true });
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          handleAuthRedirect();
          return;
        }
        const message = err.message || "Unable to submit assessment.";
        if (message.toLowerCase().includes("expired") || isAutoSubmit) {
          setError(message);
          setPhase("expired");
          return;
        }
        setError(message);
        setPhase("in_progress");
      }
    },
    [attempt, handleAuthRedirect, navigate]
  );

  // Countdown timer driven by backend expires_at timestamp
  useEffect(() => {
    if (phase !== "in_progress" || !attempt?.expires_at) return;

    const expiryDate = parseUtcDate(attempt.expires_at);
    if (!expiryDate) return;

    const tick = () => {
      const secsLeft = Math.max(
        0,
        Math.floor((expiryDate.getTime() - Date.now()) / 1000)
      );
      setRemainingSeconds(secsLeft);

      if (secsLeft <= 0 && !autoSubmitTriggeredRef.current) {
        autoSubmitTriggeredRef.current = true;
        handleSubmit(true);
      }
    };

    tick();
    const intervalId = setInterval(tick, 1000);
    return () => clearInterval(intervalId);
  }, [phase, attempt, handleSubmit]);

  // Warn before accidentally closing/refreshing during an active attempt
  useEffect(() => {
    if (phase !== "in_progress") return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [phase]);

  const questions = useMemo(() => attempt?.questions || [], [attempt]);
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const progressPct =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const timerClass =
    remainingSeconds <= 60
      ? "psy-timer psy-timer--danger"
      : remainingSeconds <= 300
      ? "psy-timer psy-timer--warning"
      : "psy-timer";

  const handleSelectOption = (questionId, optionIndex) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleClearOption = (questionId) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  // Loading / Submitting states
  if (phase === "loading" || phase === "submitting") {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="spinner-lg" />
          <h2>
            {phase === "loading"
              ? "Preparing your assessment"
              : "Submitting your responses"}
          </h2>
          <p>
            {phase === "loading"
              ? "Fetching shuffled questions and starting your timer..."
              : "Calculating your overall and dimension-wise scores..."}
          </p>
        </div>
      </div>
    );
  }

  // Expired state
  if (phase === "expired") {
    return (
      <div className="db-state-screen">
        <div className="db-state-card">
          <div className="db-empty-icon">
            <IconClock size={24} />
          </div>
          <h2>Assessment Time Expired</h2>
          <p>
            {error ||
              "The time limit for this attempt has ended, so it can no longer be submitted."}
          </p>
          <div className="db-state-actions">
            <button
              className="db-btn db-btn--primary"
              onClick={() => {
                setAttempt(null);
                setError("");
                setPhase("intro");
              }}
            >
              Start New Attempt
            </button>
            <Link to="/student-dashboard" className="db-btn db-btn--secondary">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Intro / Instructions screen
  if (phase === "intro") {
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
            <span className="db-role-pill">Psychometric Assessment</span>
          </div>
        </header>

        <main className="psy-main">
          <div className="psy-intro-wrap">
            <div className="psy-intro-card">
              <div className="psy-intro-banner">
                <span className="db-hero-eyebrow">
                  <IconSparkles size={13} />
                  Aptitude & Reasoning Prototype
                </span>
                <h1>Psychometric Assessment</h1>
                <p>
                  Discover your strengths across five core cognitive dimensions.
                  Questions are fetched live and shuffled uniquely for each
                  attempt.
                </p>
              </div>

              <div className="psy-intro-body">
                {error && (
                  <div className="psy-alert" role="alert">
                    <IconAlertCircle size={18} />
                    <span>{error}</span>
                  </div>
                )}

                <div>
                  <h3 style={{ fontSize: "14px", marginBottom: "10px" }}>
                    Dimensions Covered
                  </h3>
                  <div className="psy-dim-chips">
                    {Object.values(DIMENSION_LABELS).map((label) => (
                      <span className="db-badge db-badge--indigo" key={label}>
                        <span className="db-badge-dot" />
                        {label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="psy-rules">
                  <div className="psy-rule">
                    <IconClock size={18} />
                    <span>
                      The countdown timer starts immediately when you begin and
                      is verified by the server.
                    </span>
                  </div>
                  <div className="psy-rule">
                    <IconBrain size={18} />
                    <span>
                      Navigate freely between questions and update or clear
                      answers before submitting.
                    </span>
                  </div>
                  <div className="psy-rule">
                    <IconCheckCircle size={18} />
                    <span>
                      Correct answers remain hidden until after submission.
                    </span>
                  </div>
                  <div className="psy-rule">
                    <IconClipboardCheck size={18} />
                    <span>
                      Your score and dimension-wise breakdown are saved so you
                      can review them later.
                    </span>
                  </div>
                </div>

                <div className="psy-duration-row">
                  <label htmlFor="psy-duration">Select assessment duration</label>
                  <select
                    id="psy-duration"
                    className="psy-duration-select"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>

                <div className="psy-intro-actions">
                  <Link
                    to="/student-dashboard"
                    className="db-btn db-btn--secondary"
                  >
                    <IconArrowLeft size={15} />
                    Cancel
                  </Link>
                  <button
                    type="button"
                    className="db-btn db-btn--primary"
                    onClick={handleStart}
                  >
                    Start Assessment
                    <IconArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Active Assessment UI
  const selectedForCurrent = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  return (
    <div className="psy-page">
      <header className="psy-header">
        <div className="psy-header-inner">
          <div className="psy-header-left">
            <div>
              <h2 className="psy-header-title">Psychometric Assessment</h2>
              <p className="psy-header-sub">
                Question {currentIndex + 1} of {totalQuestions} · {answeredCount}{" "}
                answered
              </p>
            </div>
          </div>

          <div className="psy-header-right">
            <div className={timerClass} aria-live="polite" title="Time remaining">
              <IconClock size={17} />
              <span>{formatTime(remainingSeconds)}</span>
            </div>
            <button
              type="button"
              className="db-btn db-btn--primary"
              onClick={() => setShowConfirmModal(true)}
            >
              Submit
            </button>
          </div>
        </div>
      </header>

      <main className="psy-main">
        {error && (
          <div
            className="psy-alert"
            role="alert"
            style={{ marginBottom: "18px" }}
          >
            <IconAlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="psy-layout">
          {/* Left: Active Question */}
          <section>
            <div className="psy-progress-strip">
              <div className="psy-progress-meta">
                <span>
                  Completion: <strong>{progressPct}%</strong> ({answeredCount}/
                  {totalQuestions} answered)
                </span>
                <span>
                  <strong>{unansweredCount}</strong> remaining
                </span>
              </div>
              <div className="db-progress-track">
                <div
                  className="db-progress-fill"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {currentQuestion && (
              <div className="psy-q-card">
                <div className="psy-q-top">
                  <span className="psy-q-number">
                    Question {currentIndex + 1} of {totalQuestions}
                  </span>
                  <div className="psy-q-tags">
                    <span className="db-badge db-badge--indigo">
                      {formatDimensionLabel(currentQuestion.dimension)}
                    </span>
                    <span
                      className={`db-badge ${getDifficultyBadgeClass(
                        currentQuestion.difficulty
                      )}`}
                    >
                      {currentQuestion.difficulty}
                    </span>
                  </div>
                </div>

                <h1 className="psy-q-text">{currentQuestion.question}</h1>

                <div
                  className="psy-options"
                  role="radiogroup"
                  aria-label="Answer options"
                >
                  {currentQuestion.options.map((optionText, optIndex) => {
                    const isSelected = selectedForCurrent === optIndex;
                    return (
                      <button
                        type="button"
                        key={optIndex}
                        role="radio"
                        aria-checked={isSelected}
                        className={`psy-option ${isSelected ? "selected" : ""}`}
                        onClick={() =>
                          handleSelectOption(currentQuestion.id, optIndex)
                        }
                      >
                        <span className="psy-option-key">
                          {OPTION_LETTERS[optIndex] || optIndex + 1}
                        </span>
                        <span className="psy-option-text">{optionText}</span>
                        {isSelected && (
                          <span className="psy-option-check">
                            <IconCheck size={18} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="psy-q-footer">
                  <div className="psy-nav-group">
                    <button
                      type="button"
                      className="db-btn db-btn--secondary"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
                    >
                      <IconArrowLeft size={15} />
                      Previous
                    </button>

                    {selectedForCurrent !== undefined && (
                      <button
                        type="button"
                        className="psy-clear-btn"
                        onClick={() => handleClearOption(currentQuestion.id)}
                      >
                        Clear selection
                      </button>
                    )}
                  </div>

                  {currentIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      className="db-btn db-btn--primary"
                      onClick={() =>
                        setCurrentIndex((idx) =>
                          Math.min(totalQuestions - 1, idx + 1)
                        )
                      }
                    >
                      Next Question
                      <IconArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="db-btn db-btn--primary"
                      onClick={() => setShowConfirmModal(true)}
                    >
                      Review & Submit
                      <IconCheckCircle size={16} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Right: Question Navigator */}
          <aside className="psy-side-card" aria-label="Question navigator">
            <h3 className="psy-side-title">Question Navigator</h3>

            <div className="psy-counts">
              <div className="psy-count-box">
                <div className="psy-count-num psy-count-num--answered">
                  {answeredCount}
                </div>
                <div className="psy-count-label">Answered</div>
              </div>
              <div className="psy-count-box">
                <div className="psy-count-num psy-count-num--unanswered">
                  {unansweredCount}
                </div>
                <div className="psy-count-label">Unanswered</div>
              </div>
            </div>

            <div className="psy-palette">
              {questions.map((question, idx) => {
                const isAnswered = answers[question.id] !== undefined;
                const isCurrent = idx === currentIndex;
                const cls = [
                  "psy-palette-btn",
                  isAnswered ? "answered" : "",
                  isCurrent ? "current" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <button
                    type="button"
                    key={question.id}
                    className={cls}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Go to question ${idx + 1}${
                      isAnswered ? ", answered" : ", unanswered"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="psy-legend">
              <span className="psy-legend-item">
                <span className="psy-legend-dot psy-legend-dot--current" />
                Current
              </span>
              <span className="psy-legend-item">
                <span className="psy-legend-dot psy-legend-dot--answered" />
                Answered
              </span>
              <span className="psy-legend-item">
                <span className="psy-legend-dot" />
                Unanswered
              </span>
            </div>

            <button
              type="button"
              className="db-btn db-btn--primary psy-submit-full"
              onClick={() => setShowConfirmModal(true)}
            >
              <IconCheckCircle size={16} />
              Submit Assessment
            </button>
          </aside>
        </div>
      </main>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="psy-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
        >
          <div className="psy-modal">
            <h3 id="submit-modal-title">Submit your assessment?</h3>
            <p>
              You have answered <strong>{answeredCount}</strong> out of{" "}
              <strong>{totalQuestions}</strong> questions.
              {unansweredCount > 0 ? (
                <>
                  {" "}
                  There {unansweredCount === 1 ? "is" : "are"}{" "}
                  <strong>{unansweredCount}</strong> unanswered{" "}
                  {unansweredCount === 1 ? "question" : "questions"}. Unanswered
                  items will be marked as skipped.
                </>
              ) : (
                " Every question has an answer selected."
              )}
            </p>
            <div className="psy-modal-actions">
              <button
                type="button"
                className="db-btn db-btn--secondary"
                onClick={() => setShowConfirmModal(false)}
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                className="db-btn db-btn--primary"
                onClick={() => handleSubmit(false)}
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PsychometricAssessment;
