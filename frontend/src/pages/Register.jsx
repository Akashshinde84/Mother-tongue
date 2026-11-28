import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import { Alert, Field } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import { LANGUAGES } from "../data/curriculum.js";
import { createProfile } from "../services/storage.js";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    native_language: "English",
    target_language: "English",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const submit = (event) => {
    event.preventDefault();
    try {
      createProfile({
        name: form.name,
        nativeLanguage: form.native_language,
        targetLanguage: form.target_language,
        level: "beginner",
      });
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <AuthLayout>
      <span className="eyebrow">EVERY JOURNEY BEGINS SOMEWHERE</span>
      <h1 tabIndex="-1">Make yourself<br />at home.</h1>
      <p className="auth-subtitle">Create a learner profile in this browser.</p>
      <form onSubmit={submit}>
        <Field id="register-name" label="Learner name">
          <input id="register-name" name="name" autoComplete="name" maxLength={100} required value={form.name} onChange={update("name")} />
        </Field>
        <div className="form-columns">
          <Field id="native-language" label="Native language">
            <select id="native-language" value={form.native_language} onChange={update("native_language")}>
              {LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.nativeName} ({language.name})</option>)}
            </select>
          </Field>
          <Field id="target-language" label="Language to learn">
            <select id="target-language" value={form.target_language} onChange={update("target_language")}>
              {LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.nativeName} ({language.name})</option>)}
            </select>
          </Field>
        </div>
        <p className="small muted">Profiles and progress are stored locally in this browser. No password or account server is used.</p>
        <Alert>{error}</Alert>
        <button type="submit" className="button full-width">Start learning <Icon name="arrow" size={18} /></button>
      </form>
      <p className="auth-switch">Already have a local profile? <Link to="/login">Choose it</Link></p>
    </AuthLayout>
  );
}
