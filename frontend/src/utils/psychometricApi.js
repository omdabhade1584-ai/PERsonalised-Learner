const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

export const DIMENSION_LABELS = {
  logical_reasoning: "Logical Reasoning",
  numerical_ability: "Numerical Ability",
  verbal_reasoning: "Verbal Reasoning",
  abstract_reasoning: "Abstract Reasoning",
  problem_solving: "Problem Solving",
};

export function formatDimensionLabel(dimension) {
  if (!dimension) return "General";
  if (DIMENSION_LABELS[dimension]) return DIMENSION_LABELS[dimension];
  return dimension
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// PyMongo returns naive UTC ISO strings (e.g. "2026-12-26T08:07:44.703000").
// Append "Z" when no timezone offset is present so JS parses it as UTC.
export function parseUtcDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const text = String(value).trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(text);
  const parsed = new Date(hasTimezone ? text : `${text}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatSubmittedDate(value) {
  const date = parseUtcDate(value);
  if (!date) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function clearAuthSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("role");
  localStorage.removeItem("email");
  localStorage.removeItem("name");
}

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("access_token");

  if (!token) {
    const error = new Error("Please sign in to continue.");
    error.status = 401;
    throw error;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });
  } catch {
    const error = new Error(
      "Cannot connect to the backend server. Make sure FastAPI is running on http://127.0.0.1:8000."
    );
    error.status = 0;
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const detail =
      data && typeof data.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}.`;
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function startPsychometricAssessment(durationMinutes = 60) {
  return apiRequest("/psychometric/assessment/start", {
    method: "POST",
    body: JSON.stringify({ duration_minutes: durationMinutes }),
  });
}

export function submitPsychometricAssessment(attemptId, answers) {
  return apiRequest("/psychometric/assessment/submit", {
    method: "POST",
    body: JSON.stringify({
      attempt_id: attemptId,
      answers,
    }),
  });
}

export function getPsychometricResult(attemptId) {
  return apiRequest(
    `/psychometric/assessment/result/${encodeURIComponent(attemptId)}`,
    {
      method: "GET",
    }
  );
}

export function getPsychometricHistory() {
  return apiRequest("/psychometric/assessment/history", {
    method: "GET",
  });
}

export function createPsychometricQuestion(payload) {
  return apiRequest("/psychometric/questions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getTeacherPsychometricResults() {
  return apiRequest("/teacher/psychometric-results", {
    method: "GET",
  });
}
