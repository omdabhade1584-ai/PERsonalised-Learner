import React, { useEffect, useState } from "react";

function Dashboard() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const role = localStorage.getItem("role");
  const token = localStorage.getItem("access_token");

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("role");
    localStorage.removeItem("email");

    window.location.href = "/login";
  };

  useEffect(() => {
    const fetchDashboard = async () => {
      if (!token || !["student", "teacher", "admin"].includes(role)) {
        window.location.href = "/login";
        return;
      }

      try {
        const response = await fetch(
          `http://127.0.0.1:8000/${role}/dashboard`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.status === 401 || response.status === 403) {
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to load dashboard");
        }

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        setError("Cannot connect to the backend. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [role, token]);

  if (loading) {
    return <p>Loading dashboard...</p>;
  }

  if (error) {
    return (
      <div style={{ padding: "40px" }}>
        <p>{error}</p>
        <button onClick={handleLogout}>Back to Login</button>
      </div>
    );
  }

  return (
    <div style={{ padding: "40px" }}>
      <h1>Welcome to {user.role} Dashboard</h1>

      <p>Email: {user.email}</p>
      <p>Role: {user.role}</p>

      <p>Authentication verified successfully.</p>

      <button onClick={handleLogout}>Logout</button>
    </div>
  );
}

export default Dashboard;