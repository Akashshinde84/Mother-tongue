import { useEffect, useRef, useState } from "react";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import useResource from "../hooks/useResource.js";
import { useAccount } from "../context/LearningContext.jsx";
import { Alert, PageHeading } from "../components/UI.jsx";
import LanguageSelect from "../components/LanguageSelect.jsx";
import AIToolNav from "../components/AIToolNav.jsx";
import AIUsageNotice from "../components/AIUsageNotice.jsx";
import CopyButton from "../components/CopyButton.jsx";

export default function AIWriting({ mode }) {
  const grammar = mode === "grammar",
    account = useAccount(),
    catalog = useResource("/api/languages");
  const [text, setText] = useState(""),
    [source, setSource] = useState("auto"),
    [target, setTarget] = useState(""),
    [level, setLevel] = useState("beginner");
  const [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const pending = useRef(false),
    controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const language =
    target ||
    (catalog.data?.languages.some(
      (l) => l.name === account.data?.target_language,
    )
      ? account.data.target_language
      : "English");
  const clear = () => {
    setResult(null);
    setError("");
  };
  async function submit(event) {
    event.preventDefault();
    if (pending.current || !text.trim()) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setResult(null);
    controller.current = new AbortController();
    try {
      const payload = grammar
        ? { text: text.trim(), language, level }
        : {
            text: text.trim(),
            source_language: source,
            target_language: language,
          };
      const { data } = await api.post(
        `/api/ai/${grammar ? "grammar" : "translate"}`,
        payload,
        { signal: controller.current.signal, timeout: 130000 },
      );
      setResult(data);
    } catch (err) {
      if (!controller.current.signal.aborted)
        setError(
          errorMessage(err, "The AI tool is unavailable. Please try again."),
        );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="WORDS THAT CONNECT"
        title={
          grammar ? "Make your meaning clear." : "A bridge between languages."
        }
        description={
          grammar
            ? "Check a sentence, understand the correction, and try it again."
            : "Translate a phrase and bring it into your next conversation."
        }
      />
      <AIToolNav />
      <AIUsageNotice />
      <div className="ai-writing-grid">
        <section className="panel ai-writing-panel">
          <h2>{grammar ? "Your writing" : "Your text"}</h2>
          <Alert onRetry={catalog.retry}>{catalog.error}</Alert>
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset disabled={busy || catalog.loading || !!catalog.error}>
              {!grammar && (
                <div>
                  <label htmlFor="ai-source">Source language</label>
                  <select
                    id="ai-source"
                    value={source}
                    onChange={(e) => {
                      setSource(e.target.value);
                      clear();
                    }}
                  >
                    <option value="auto">Detect automatically</option>
                    {catalog.data?.languages.map((l) => (
                      <option key={l.code} value={l.name}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <LanguageSelect
                id="ai-target"
                label={grammar ? "Writing language" : "Target language"}
                value={language}
                languages={catalog.data?.languages}
                onChange={(e) => {
                  setTarget(e.target.value);
                  clear();
                }}
              />
              {grammar && (
                <div>
                  <label htmlFor="ai-level">Learning level</label>
                  <select
                    id="ai-level"
                    value={level}
                    onChange={(e) => {
                      setLevel(e.target.value);
                      clear();
                    }}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              )}
              <label htmlFor="ai-text">
                {grammar ? "Text to correct" : "Text to translate"}
              </label>
              <textarea
                id="ai-text"
                rows={7}
                maxLength={4000}
                required
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  clear();
                }}
                aria-describedby="ai-count"
              />
              <p id="ai-count" className="small muted">
                {text.length} / 4000 characters
              </p>
              <button className="button" disabled={busy || !text.trim()}>
                {busy
                  ? grammar
                    ? "Checking grammar…"
                    : "Translating…"
                  : grammar
                    ? "Check grammar"
                    : "Translate text"}
              </button>
            </fieldset>
            <Alert>{error}</Alert>
            {busy && <p role="status">Working on your text. Please wait.</p>}
          </form>
        </section>
        <section
          className="panel ai-writing-panel"
          aria-label={grammar ? "Grammar result" : "Translation result"}
          aria-live="polite"
        >
          <h2>{grammar ? "Your correction" : "Your translation"}</h2>
          {result ? (
            <>
              <div
                className="reading-content ai-result-text"
                lang={
                  catalog.data?.languages.find((l) => l.name === language)?.code
                }
              >
                {grammar ? result.corrected_text : result.translation}
              </div>
              {grammar && (
                <>
                  <h3>Why this works</h3>
                  <p className="reading-content">{result.explanation}</p>
                </>
              )}
              <CopyButton
                key={grammar ? result.corrected_text : result.translation}
                text={grammar ? result.corrected_text : result.translation}
                label={grammar ? "Copy correction" : "Copy translation"}
              />
            </>
          ) : (
            <p className="muted">
              {busy
                ? "Your result will appear here shortly."
                : "Submit your text to see the result here."}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
