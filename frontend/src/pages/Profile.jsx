import { useState } from "react";
import { useAccount, usePreferences } from "../context/LearningContext.jsx";
import { Alert, Loading, PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import LanguageSettings from "../components/LanguageSettings.jsx";
export default function Profile() {
  const account = useAccount(),
    { preferences, save } = usePreferences(),
    [draft, setDraft] = useState(preferences),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const user = account.data;
  const submit = (event) => {
    event.preventDefault();
    try {
      save(draft);
      setError("");
      setMessage("Your reading preferences are saved on this browser.");
    } catch {
      setMessage("");
      setError(
        "This browser could not save your preferences. Check your browser storage settings.",
      );
    }
  };
  return (
    <>
      <PageHeading
        eyebrow="YOUR SPACE, YOUR WAY"
        title="A little more you."
        description="Your learning profile and a few small comforts for the journey."
      />
      <Alert onRetry={account.retry}>{account.error}</Alert>
      {account.loading ? (
        <Loading label="Opening your profile…" />
      ) : (
        user && (
          <section className="profile-banner">
            <span className="profile-avatar">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <div>
              <span className="eyebrow">A CURIOUS MIND, A GROWING WORLD</span>
              <h2>{user.name}</h2>
              <p>
                Learning {user.target_language} · Native language:{" "}
                {user.native_language}
              </p>
            </div>
            <Icon name="leaf" size={52} />
          </section>
        )
      )}
      <div className="profile-columns">
        <section className="panel account-details">
          <div className="section-label">
            <Icon name="user" />
            <span>YOUR ACCOUNT</span>
          </div>
          <h2>
            The person behind
            <br />
            the progress.
          </h2>
          {user && (
            <dl className="profile-details">
              <div>
                <dt>Name</dt>
                <dd>{user.name}</dd>
              </div>
              <div>
                <dt>Email address</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>Native language</dt>
                <dd>{user.native_language}</dd>
              </div>
              <div>
                <dt>Learning language</dt>
                <dd>{user.target_language}</dd>
              </div>
            </dl>
          )}
          <p className="small muted">
            Name, email, and password changes are not available yet. You can
            update your language choices below.
          </p>
          {user && <LanguageSettings user={user} />}
        </section>
        <section className="panel preferences-panel" id="preferences">
          <div className="section-label">
            <Icon name="settings" />
            <span>READING & ACCESSIBILITY</span>
          </div>
          <h2>Find your comfort zone.</h2>
          <p className="muted">
            Small adjustments to help you feel at home. These preferences apply
            only on this browser.
          </p>
          <form onSubmit={submit}>
            <label className="preference-option">
              <span>
                <strong>Larger reading text</strong>
                <small>
                  A little more room for lesson text and conversations.
                </small>
              </span>
              <input
                type="checkbox"
                checked={draft.largeText}
                onChange={(event) => {
                  setDraft({
                    ...draft,
                    largeText: event.target.checked,
                  });
                  setMessage("");
                }}
              />
            </label>
            <label className="preference-option">
              <span>
                <strong>Reduce motion</strong>
                <small>Keep transitions and animated indicators still.</small>
              </span>
              <input
                type="checkbox"
                checked={draft.reduceMotion}
                onChange={(event) => {
                  setDraft({
                    ...draft,
                    reduceMotion: event.target.checked,
                  });
                  setMessage("");
                }}
              />
            </label>
            <Alert type="success">{message}</Alert>
            <Alert>{error}</Alert>
            <button type="submit" className="button">
              Save preferences
              <Icon name="check" size={17} />
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
