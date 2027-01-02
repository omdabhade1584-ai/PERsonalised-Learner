import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./Pages/Home";
import Login from "./components/login";
import TeacherLogin from "./Pages/TeacherLogin";
import AdminLogin from "./Pages/AdminLogin";
import Register from "./components/Register";
import ForgotPassword from "./Pages/ForgotPassword";
import ResetLinkSent from "./Pages/ResetLinkSent";
import ProtectedRoute from "./components/ProtectedRoute";
import StudentDashboard from "./Pages/StudentDashboard";
import StudentSubjects from "./Pages/StudentSubjects";
import TopicQuiz from "./Pages/TopicQuiz";
import LearningPath from "./Pages/LearningPath";
import TeacherDashboard from "./Pages/TeacherDashboard";
import TeacherSubjects from "./Pages/TeacherSubjects";
import TeacherQuestions from "./Pages/TeacherQuestions";
import AdminDashboard from "./Pages/AdminDashboard";
import PsychometricAssessment from "./Pages/PsychometricAssessment";
import PsychometricResult from "./Pages/PsychometricResult";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login portalRole="student" />} />
        <Route path="/teacher-login" element={<TeacherLogin />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-link-sent" element={<ResetLinkSent />} />

        {/* Student Dashboard */}
        <Route
          path="/student-dashboard"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/subjects"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <StudentSubjects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/topics/:topicId/quiz"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <TopicQuiz />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learning-path"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <LearningPath />
            </ProtectedRoute>
          }
        />

        {/* Psychometric Assessment */}
        <Route
          path="/psychometric-assessment"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <PsychometricAssessment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/psychometric-result/:attemptId"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <PsychometricResult />
            </ProtectedRoute>
          }
        />

        {/* Teacher Dashboard */}
        <Route
          path="/teacher-dashboard"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/subjects"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherSubjects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/teacher/questions"
          element={
            <ProtectedRoute allowedRoles={["teacher"]}>
              <TeacherQuestions />
            </ProtectedRoute>
          }
        />

        {/* Admin Dashboard */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
