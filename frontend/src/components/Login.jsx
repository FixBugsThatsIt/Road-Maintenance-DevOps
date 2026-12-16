import { useState } from "react";
import { apiUrl } from "../api";
import "./Auth.css";

function Login({ onRegister, onBack, onLoginSuccess, notice }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setIsSuccess(false);

    try {
      const response = await fetch(apiUrl("/api/auth/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setIsSuccess(true);
        setMessage("Login successful!");
        onLoginSuccess(data.user);
      } else {
        setMessage(data.message || "Invalid login credentials");
      }
    } catch (error) {
      console.error("Login error:", error);
      setMessage("Unable to connect to server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>
          Smart<span>Road.</span>
        </h1>

        <h2>Welcome Back!</h2>
        <p className="auth-subtitle">Login to your SmartRoad account.</p>

        {notice && <div className="auth-notice">{notice}</div>}

        <form onSubmit={handleLogin}>
          <div className="auth-field">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {message && (
          <p className={`auth-message ${isSuccess ? "success" : "error"}`}>
            {message}
          </p>
        )}

        <p className="auth-switch">
          Don&apos;t have an account?{" "}
          <span onClick={onRegister} className="auth-link">
            Register
          </span>
        </p>

        <button type="button" className="auth-back-button" onClick={onBack}>
          ← Back to Home
        </button>
      </div>
    </div>
  );
}

export default Login;
