import { useState } from "react";
import { useAccount } from "../context/LearningContext.jsx";
import { LANGUAGES } from "../data/curriculum.js";
import { readState, switchProfile, updateActiveProfile, writeState, signOutProfile } from "../services/storage.js";
import { Alert, PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";

export default function Profile() {
  const { data: user, setData } = useAccount();
  const [state, setState] = useState(readState());
  const [draft, setDraft] = useState(user || {});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const save = (event) => {
    event.preventDefault();
    try {
      const updated = updateActiveProfile({ name: draft.name, nativeLanguage: draft.nativeLanguage, targetLanguage: draft.targetLanguage, level: draft.level || "beginner", dailyGoal: Number(draft.dailyGoal) || 15 });
      setData(updated); setState(readState()); setMessage("Your local profile is saved.");
    } catch (err) { setError(err.message); }
  };
  const switcher = (id) => { const profile = switchProfile(id); setData(profile); setDraft(profile); setState(readState()); setMessage("Learner profile switched."); };
  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(readState(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "ai-mother-tongue-progress.json"; link.click(); URL.revokeObjectURL(url);
  };
  const importProgress = (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { try { const imported = JSON.parse(String(reader.result)); if (!Array.isArray(imported.profiles)) throw new Error("Invalid progress file."); writeState(imported); setState(imported); setData(imported.profiles.find((profile) => profile.id === imported.activeProfileId) || null); setMessage("Progress imported successfully."); } catch (err) { setError(err.message); } };
    reader.readAsText(file);
  };
  const signOut = () => { signOutProfile(); setData(null); window.location.hash = "/login"; };
  return <>
    <PageHeading eyebrow="YOUR SPACE, YOUR WAY" title="A little more you." description="Learner profiles, language choices, and local progress controls." />
    <div className="profile-columns"><section className="panel account-details"><div className="section-label"><Icon name="user" /><span>YOUR LOCAL PROFILES</span></div>
      {state.profiles.map((profile) => <button type="button" key={profile.id} className={`profile-prompt ${profile.id === state.activeProfileId ? "active" : ""}`} onClick={() => switcher(profile.id)}><strong>{profile.name}</strong><small>{profile.nativeLanguage} → {profile.targetLanguage}</small></button>)}
      <form onSubmit={save} className="language-settings"><h3>Edit active profile</h3><label>Name<input value={draft.name || ""} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Native language<select value={draft.nativeLanguage || "English"} onChange={(event) => setDraft({ ...draft, nativeLanguage: event.target.value })}>{LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.name}</option>)}</select></label>
        <label>Target language<select value={draft.targetLanguage || "English"} onChange={(event) => setDraft({ ...draft, targetLanguage: event.target.value })}>{LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.name}</option>)}</select></label>
        <label>Learning level<select value={draft.level || "beginner"} onChange={(event) => setDraft({ ...draft, level: event.target.value })}><option>beginner</option><option>intermediate</option><option>advanced</option></select></label>
        <label>Daily goal (minutes)<input type="number" min="5" max="180" value={draft.dailyGoal || 15} onChange={(event) => setDraft({ ...draft, dailyGoal: event.target.value })} /></label>
        <button className="button" type="submit">Save profile</button>
      </form><Alert type="success">{message}</Alert><Alert>{error}</Alert>
    </section><section className="panel preferences-panel"><h2>Browser storage</h2><p className="muted">Profiles and progress are stored only in this browser. They are not encrypted or synced to a server.</p>
      <button type="button" className="button" onClick={exportProgress}>Export progress JSON</button><label className="button button-outline">Import progress JSON<input type="file" accept="application/json" onChange={importProgress} /></label>
      <button type="button" className="logout-button" onClick={signOut}>Sign out</button>
    </section></div>
  </>;
}
