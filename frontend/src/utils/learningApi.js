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

export function getTopicQuestions(topicId) {
  return learningRequest(
    `/topics/${encodeURIComponent(topicId)}/questions`,
    { method: "GET" }
  );
}

export function submitTopicQuiz(topicId, answers) {
  return learningRequest(
    `/topics/${encodeURIComponent(topicId)}/quiz/submit`,
    {
      method: "POST",
      body: JSON.stringify({ answers }),
    }
  );
}

export function getStudentMastery() {
  return learningRequest("/student/mastery", { method: "GET" });
}

export function getTeacherStudentMastery() {
  return learningRequest("/teacher/student-mastery", { method: "GET" });
}
