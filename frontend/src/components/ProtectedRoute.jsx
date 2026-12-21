
import React from "react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("access_token");
  const role = localStorage.getItem("role");

  // Check login
  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  // Admin can access every role's dashboard
  if (role === "admin") {
    return children;
  }

  // Check user role
  if (!allowedRoles.includes(role)) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
export default ProtectedRoute;
