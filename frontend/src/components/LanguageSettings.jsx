import { useEffect, useState } from "react";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import useResource from "../hooks/useResource.js";
import { useAccount } from "../context/LearningContext.jsx";
import LanguageSelect from "./LanguageSelect.jsx";
import { Alert } from "./UI.jsx";

export default function LanguageSettings({ user }) {
  const account = useAccount(),
    catalog = useResource("/api/languages");
  const [selection, setSelection] = useState({
    native_language: user.native_language,
    target_language: user.target_language,
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [success, setSuccess] = useState("");
  useEffect(() => {
    setSelection({
      native_language: user.native_language,
      target_language: user.target_language,
    });
  }, [user.native_language, user.target_language]);
  const changes = Object.fromEntries(
    Object.entries(selection).filter(([key, value]) => value !== user[key]),
  );
  const submit = async (event) => {
    event.preventDefault();
    if (busy || !Object.keys(changes).length) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.patch("/api/auth/languages", changes);
      account.setData(data);
      setSuccess(
        "Language choices saved. Your earlier lessons and scores are preserved.",
      );
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={submit}
      className="language-settings"
      aria-label="Learning language settings"
      aria-busy={busy}
    >
      <h3>Your language choices</h3>
      <p className="small muted">
        Changing your target filters your learning library. It does not reset
        your progress. Teaching notes currently use English.
      </p>
      <Alert onRetry={catalog.retry}>{catalog.error}</Alert>
      <LanguageSelect
        id="profile-native"
        label="Native language"
        value={selection.native_language}
        onChange={(event) => {
          setSelection({ ...selection, native_language: event.target.value });
          setSuccess("");
        }}
        languages={catalog.data?.languages}
        disabled={busy || catalog.loading || !!catalog.error}
      />
      <LanguageSelect
        id="profile-target"
        label="Target language"
        value={selection.target_language}
        onChange={(event) => {
          setSelection({ ...selection, target_language: event.target.value });
          setSuccess("");
        }}
        languages={catalog.data?.languages}
        disabled={busy || catalog.loading || !!catalog.error}
      />
      <Alert>{error}</Alert>
      <Alert type="success">{success}</Alert>
      <button
        type="submit"
        className="button button-outline"
        disabled={
          busy ||
          catalog.loading ||
          !!catalog.error ||
          !Object.keys(changes).length
        }
      >
        {busy ? "Saving languages…" : "Save language choices"}
      </button>
    </form>
  );
}
