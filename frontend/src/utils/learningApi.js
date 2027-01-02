const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "") ||
  "http://127.0.0.1:8000";

async function learningRequest(path, options = {}) {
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

export function listSubjects() {
  return learningRequest("/subjects", { method: "GET" });
}

export function createSubject(payload) {
  return learningRequest("/subjects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listSubjectTopics(subjectId) {
  return learningRequest(
    `/subjects/${encodeURIComponent(subjectId)}/topics`,
    { method: "GET" }
  );
}

export function createTopic(payload) {
  return learningRequest("/topics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function addTopicMaterial(topicId, payload) {
  return learningRequest(
    `/topics/${encodeURIComponent(topicId)}/materials`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function createTopicQuestion(payload) {
  return learningRequest("/topic-questions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listTeacherTopicQuestions(topicId = "") {
  const query = topicId
    ? `?topic_id=${encodeURIComponent(topicId)}`
    : "";
  return learningRequest(`/teacher/topic-questions${query}`, { method: "GET" });
}

export function getTopicQuestions(topicId, adaptive = true) {
  return learningRequest(
    `/topics/${encodeURIComponent(topicId)}/questions?adaptive=${adaptive}`,
    { method: "GET" }
  );
}

export function submitTopicQuiz(topicId, answers, quizType = "practice") {
  return learningRequest(
    `/topics/${encodeURIComponent(topicId)}/quiz/submit`,
    {
      method: "POST",
      body: JSON.stringify({ answers, quiz_type: quizType }),
    }
  );
}

export function getStudentMastery() {
  return learningRequest("/student/mastery", { method: "GET" });
}

export function getKnowledgeGraph() {
  return learningRequest("/student/knowledge-graph", { method: "GET" });
}

export function getHybridRecommendations(topK = 8) {
  return learningRequest(
    `/student/recommendations/hybrid?top_k=${encodeURIComponent(topK)}`,
    { method: "GET" }
  );
}

export function getTeacherStudentMastery() {
  return learningRequest("/teacher/student-mastery", { method: "GET" });
}

export function getTeacherPilotAnalytics() {
  return learningRequest("/teacher/analytics/pilot", { method: "GET" });
}

export async function downloadPilotCsv() {
  const token = localStorage.getItem("access_token");
  const response = await fetch(
    `${API_BASE_URL}/teacher/analytics/export-csv`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!response.ok) {
    throw new Error("Unable to export pilot study CSV.");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "personalised_learner_pilot_log.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function updateAdminUserStatus(email, status) {
  return learningRequest(
    `/admin/users/${encodeURIComponent(email)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}
