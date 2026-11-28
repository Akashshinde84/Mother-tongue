import { useState } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import AuthLayout from "../components/AuthLayout.jsx";
import { Alert, Field } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
export default function Login() {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [submitting, setSubmitting] = useState(false),
    [visible, setVisible] = useState(false);
  const navigate = useNavigate(),
    [params] = useSearchParams();
  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/api/auth/login", {
        email,
        password,
      });
      localStorage.setItem("token", data.access_token);
      navigate("/dashboard");
    } catch (error) {
      setError(errorMessage(error, "Could not sign in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <AuthLayout>
      <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
      <h1 tabIndex="-1">Welcome back.</h1>
      <p className="auth-subtitle">Your next little breakthrough is waiting.</p>
      {params.has("expired") && (
        <Alert type="info">
          Your session expired. Sign in again to continue.
        </Alert>
      )}
      {params.has("registered") && (
        <Alert type="success">
          Your account is ready. Sign in to begin your journey.
        </Alert>
      )}
      <form onSubmit={submit} aria-busy={submitting}>
        <Field id="login-email" label="Email address">
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={error ? true : undefined}
          />
        </Field>
        <Field id="login-password" label="Password">
          <div className="password-field">
            <input
              id="login-password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              maxLength={1024}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={error ? "login-error" : undefined}
              aria-invalid={error ? true : undefined}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
              onClick={() => setVisible(!visible)}
            >
              <Icon name="eye" size={19} />
            </button>
          </div>
        </Field>
        <div id="login-error">
          <Alert>{error}</Alert>
        </div>
        <button
          className="button full-width"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Signing you in…" : "Continue learning"}
          <Icon name="arrow" size={18} />
        </button>
      </form>
      <p className="auth-switch">
        New here? <Link to="/register">Create your account</Link>
      </p>
    </AuthLayout>
  );
}
