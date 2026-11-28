import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import AuthLayout from "../components/AuthLayout.jsx";
import { Alert, Field } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import LanguageSelect from "../components/LanguageSelect.jsx";
import useResource from "../hooks/useResource.js";
export default function Register() {
  const [form, setForm] = useState({
      name: "",
      email: "",
      password: "",
      native_language: "",
      target_language: "",
    }),
    [error, setError] = useState(""),
    [submitting, setSubmitting] = useState(false),
    [visible, setVisible] = useState(false);
  const navigate = useNavigate();
  const catalog = useResource("/api/languages");
  const update = (field) => (event) =>
    setForm({
      ...form,
      [field]: event.target.value,
    });
  const submit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await api.post("/api/auth/register", form);
      navigate("/login?registered=1");
    } catch (error) {
      setError(
        errorMessage(error, "Could not create your account. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <AuthLayout>
      <span className="eyebrow">EVERY JOURNEY BEGINS SOMEWHERE</span>
      <h1 tabIndex="-1">
        Make yourself
        <br />
        at home.
      </h1>
      <p className="auth-subtitle">
        A few details, and a whole new world of words.
      </p>
      <Alert onRetry={catalog.retry}>{catalog.error}</Alert>
      <form onSubmit={submit} aria-busy={submitting}>
        <Field id="register-name" label="Your name">
          <input
            id="register-name"
            name="name"
            autoComplete="name"
            maxLength={100}
            placeholder="What should we call you?"
            required
            value={form.name}
            onChange={update("name")}
          />
        </Field>
        <Field id="register-email" label="Email address">
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            value={form.email}
            onChange={update("email")}
          />
        </Field>
        <Field
          id="register-password"
          label="Create a password"
          hint="Use at least 12 characters. Choose a unique password."
        >
          <div className="password-field">
            <input
              id="register-password"
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={1024}
              required
              aria-describedby="register-password-hint"
              placeholder="Make it your own"
              value={form.password}
              onChange={update("password")}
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
        <div className="form-columns">
          <LanguageSelect
            id="native-language"
            label="My native language"
            value={form.native_language}
            onChange={update("native_language")}
            languages={catalog.data?.languages}
            disabled={catalog.loading || !!catalog.error}
          />
          <LanguageSelect
            id="target-language"
            label="I want to learn"
            value={form.target_language}
            onChange={update("target_language")}
            languages={catalog.data?.languages}
            disabled={catalog.loading || !!catalog.error}
          />
        </div>
        <p className="small muted">
          Starter lessons cover English, Spanish, and Hindi. Teaching notes are
          currently in English; other catalog languages may have no lessons yet.
        </p>
        <Alert>{error}</Alert>
        <button
          type="submit"
          className="button full-width"
          disabled={submitting || catalog.loading || !!catalog.error}
        >
          {submitting ? "Creating your space…" : "Start my learning journey"}
          <Icon name="arrow" size={18} />
        </button>
      </form>
      <p className="auth-switch">
        Already part of the journey? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
