import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import { Alert, Field } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import { readState, switchProfile } from "../services/storage.js";

export default function Login() {
  const state = readState();
  const [profileId, setProfileId] = useState(state.activeProfileId || state.profiles[0]?.id || "");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  return (
    <AuthLayout>
      <span className="eyebrow">PICK UP WHERE YOU LEFT OFF</span>
      <h1 tabIndex="-1">Welcome back.</h1>
      <p className="auth-subtitle">Choose a learner profile saved in this browser.</p>
      {state.profiles.length ? (
        <form onSubmit={(event) => { event.preventDefault(); try { switchProfile(profileId); navigate("/dashboard"); } catch (err) { setError(err.message); } }}>
          <Field id="profile-select" label="Learner profile">
            <select id="profile-select" value={profileId} onChange={(event) => setProfileId(event.target.value)}>
              {state.profiles.map((profile) => <option value={profile.id} key={profile.id}>{profile.name} — {profile.targetLanguage}</option>)}
            </select>
          </Field>
          <Alert>{error}</Alert>
          <button className="button full-width" type="submit">Continue learning <Icon name="arrow" size={18} /></button>
        </form>
      ) : (
        <Alert type="info">No local learner profiles exist yet.</Alert>
      )}
      <p className="auth-switch">New here? <Link to="/register">Create a local profile</Link></p>
    </AuthLayout>
  );
}
