import { useState } from "react";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import { Alert } from "./UI.jsx";

export default function PracticeExercise({ lessonId, exercise, language }) {
  const [answer, setAnswer] = useState(""),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    if (busy || !answer.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post(`/api/lessons/${lessonId}/practice`, {
        exercise_id: exercise.id,
        answer,
      });
      setResult(data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="practice-exercise" onSubmit={submit}>
      <label htmlFor={`practice-${exercise.id}`}>{exercise.prompt}</label>
      {exercise.hint && <p className="small muted">Hint: {exercise.hint}</p>}
      <input
        id={`practice-${exercise.id}`}
        lang={language}
        value={answer}
        maxLength={500}
        required
        disabled={busy}
        onChange={(e) => {
          setAnswer(e.target.value);
          setResult(null);
        }}
      />
      <button
        className="button button-outline"
        disabled={busy || !answer.trim()}
      >
        {busy ? "Checking…" : "Check answer"}
      </button>
      <Alert>{error}</Alert>
      {result && (
        <div role="status" className="practice-feedback">
          <strong>{result.correct ? "Correct!" : "Try again."}</strong>
          <p>Answer: {result.correct_answer}</p>
          <p>{result.explanation}</p>
        </div>
      )}
    </form>
  );
}
