import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import { Alert, Loading, PageHeading, ProgressBar } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
export default function Quiz() {
  const { lessonId } = useParams(),
    [quiz, setQuiz] = useState(null),
    [answers, setAnswers] = useState([]),
    [result, setResult] = useState(null),
    [error, setError] = useState(""),
    [submitting, setSubmitting] = useState(false),
    [current, setCurrent] = useState(0),
    [revision, setRevision] = useState(0);
  const pending = useRef(false),
    submissionId = useRef(""),
    storageKey = useRef("");
  const generation = useRef(0);
  useEffect(() => {
    let active = true;
    generation.current += 1;
    pending.current = false;
    setSubmitting(false);
    setQuiz(null);
    setResult(null);
    setError("");
    setCurrent(0);
    api
      .get(`/api/quizzes/${lessonId}`)
      .then(({ data }) => {
        if (!active) return;
        let subject = "session";
        try {
          subject = JSON.parse(
            atob(
              localStorage
                .getItem("token")
                .split(".")[1]
                .replace(/-/g, "+")
                .replace(/_/g, "/"),
            ),
          ).sub;
        } catch {}
        storageKey.current = `learning-attempt:${subject}:${data.id}`;
        let saved;
        try {
          saved = JSON.parse(sessionStorage.getItem(storageKey.current));
        } catch {}
        const legacyId = sessionStorage.getItem(`quiz-submission:${lessonId}`);
        submissionId.current = /^[a-f0-9]{32}$/.test(saved?.id)
          ? saved.id
          : /^[a-f0-9]{32}$/.test(legacyId)
            ? legacyId
            : crypto.randomUUID().replaceAll("-", "");
        const restored = data.questions.map((q, index) =>
          Number.isInteger(saved?.answers?.[index]) &&
          saved.answers[index] >= 0 &&
          saved.answers[index] < q.options.length
            ? saved.answers[index]
            : -1,
        );
        setQuiz(data);
        setAnswers(restored);
        sessionStorage.setItem(
          storageKey.current,
          JSON.stringify({
            id: submissionId.current,
            answers: restored,
          }),
        );
      })
      .catch((error) => {
        if (active) setError(errorMessage(error));
      });
    return () => {
      active = false;
    };
  }, [lessonId, revision]);
  const select = (index) => {
    if (submitting || result) return;
    const next = [...answers];
    next[current] = index;
    setAnswers(next);
    sessionStorage.setItem(
      storageKey.current,
      JSON.stringify({
        id: submissionId.current,
        answers: next,
      }),
    );
  };
  const submit = async () => {
    if (pending.current || result || answers.includes(-1)) return;
    const requestGeneration = generation.current;
    pending.current = true;
    setSubmitting(true);
    setError("");
    try {
      const { data } = await api.post("/api/quizzes/submit", {
        quiz_id: quiz.id,
        answers,
        submission_id: submissionId.current,
      });
      if (generation.current === requestGeneration) setResult(data);
    } catch (error) {
      if (generation.current === requestGeneration)
        setError(errorMessage(error));
    } finally {
      if (generation.current === requestGeneration) {
        pending.current = false;
        setSubmitting(false);
      }
    }
  };
  const restart = () => {
    submissionId.current = crypto.randomUUID().replaceAll("-", "");
    const next = new Array(quiz.questions.length).fill(-1);
    sessionStorage.setItem(
      storageKey.current,
      JSON.stringify({
        id: submissionId.current,
        answers: next,
      }),
    );
    setAnswers(next);
    setResult(null);
    setCurrent(0);
    setError("");
  };
  const question = quiz?.questions[current],
    answered = answers.filter((a) => a >= 0).length;
  return (
    <>
      <Link className="back-link" to={`/lessons/${lessonId}`}>
        <Icon name="back" size={17} />
        Back to lesson
      </Link>
      <PageHeading
        eyebrow="PUT YOUR KNOWLEDGE INTO PRACTICE"
        title="A little confidence check."
        description="Take your time. Every attempt is part of learning."
      />
      {!quiz ? (
        <>
          {error ? (
            <Alert onRetry={() => setRevision((v) => v + 1)}>{error}</Alert>
          ) : (
            <Loading label="Getting your quiz ready…" />
          )}
        </>
      ) : result ? (
        <section className="quiz-result panel" role="status">
          <span className="result-icon">
            <Icon name={result.passed ? "trophy" : "leaf"} size={40} />
          </span>
          <span className="eyebrow">
            {result.passed
              ? "A LITTLE WIN WORTH CELEBRATING"
              : "EVERY TRY TAKES YOU FORWARD"}
          </span>
          <h2>
            {result.passed ? "Look at you grow." : "Keep your curiosity going."}
          </h2>
          <div className="result-score">
            {result.percentage}
            <span>%</span>
          </div>
          <p>
            {result.score} of {result.total} answers correct.{" "}
            {result.passed
              ? "You passed this quiz."
              : "Revisit the lesson and give it another try."}
          </p>
          <div className="result-actions">
            <Link to="/dashboard" className="button">
              See my progress
              <Icon name="arrow" size={17} />
            </Link>
            <button
              type="button"
              className="button button-outline"
              onClick={restart}
            >
              Start a new attempt
            </button>
          </div>
          <div className="answer-review">
            <h3>Your answers, explained</h3>
            {result.review?.length ? (
              result.review.map((item, index) => (
                <article key={index} className="lesson-example">
                  <h4>
                    {index + 1}. {item.question}
                  </h4>
                  <strong>{item.is_correct ? "Correct" : "Incorrect"}</strong>
                  <p>Your answer: {item.selected_answer}</p>
                  <p>Correct answer: {item.correct_answer}</p>
                  <p>{item.explanation}</p>
                </article>
              ))
            ) : (
              <p>
                Detailed feedback is unavailable for this earlier saved attempt.
              </p>
            )}
          </div>
          <p className="small muted">{quiz.attempt_policy?.description}</p>
        </section>
      ) : (
        <div className="quiz-layout">
          <aside className="quiz-guide">
            <h3>{quiz.title}</h3>
            <p>
              {quiz.language} · {quiz.level}
            </p>
            <p className="small muted">{quiz.attempt_policy?.description}</p>
            <span className="eyebrow">YOUR PRACTICE SESSION</span>
            <h2>
              One question
              <br />
              at a time.
            </h2>
            <p>
              Choose the answer that feels right. You can go back and change it
              before submitting.
            </p>
            <div className="quiz-counter">
              <strong>{answered}</strong>
              <span>of {quiz.questions.length} answered</span>
            </div>
            <ProgressBar
              value={(answered / quiz.questions.length) * 100}
              label="Questions answered"
            />
            <nav className="question-nav" aria-label="Quiz questions">
              {quiz.questions.map((_, index) => (
                <button
                  type="button"
                  key={index}
                  disabled={submitting}
                  className={`${current === index ? "current" : ""} ${answers[index] >= 0 ? "answered" : ""}`}
                  aria-current={current === index ? "step" : undefined}
                  aria-label={`Question ${index + 1}${answers[index] >= 0 ? ", answered" : ""}`}
                  onClick={() => setCurrent(index)}
                >
                  {index + 1}
                </button>
              ))}
            </nav>
            <div className="quiz-guide-note">
              <Icon name="shield" size={19} />
              <span>
                Your score is calculated when you submit all your answers.
              </span>
            </div>
          </aside>
          <section className="panel quiz-question" aria-busy={submitting}>
            <div className="question-top">
              <span className="badge">KNOWLEDGE CHECK</span>
              <span>
                Question {current + 1} / {quiz.questions.length}
              </span>
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (current < quiz.questions.length - 1)
                  setCurrent(current + 1);
                else submit();
              }}
            >
              <fieldset key={current} disabled={submitting}>
                <legend>{question.question}</legend>
                <div className="quiz-options">
                  {question.options.map((option, index) => (
                    <label
                      className={`quiz-option ${answers[current] === index ? "selected" : ""}`}
                      key={index}
                    >
                      <input
                        type="radio"
                        name={`question-${current}`}
                        value={index}
                        checked={answers[current] === index}
                        onChange={() => select(index)}
                      />
                      <span className="option-letter" aria-hidden="true">
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span>{option}</span>
                      <span className="option-check" aria-hidden="true">
                        <Icon name="check" size={16} />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Alert>{error}</Alert>
              <div className="quiz-controls">
                <button
                  type="button"
                  className="button button-outline"
                  disabled={current === 0 || submitting}
                  onClick={() => setCurrent(current - 1)}
                >
                  <Icon name="back" size={17} />
                  Previous
                </button>
                {current < quiz.questions.length - 1 ? (
                  <button
                    className="button"
                    type="submit"
                    disabled={answers[current] < 0 || submitting}
                  >
                    Next question
                    <Icon name="arrow" size={17} />
                  </button>
                ) : (
                  <button
                    className="button"
                    type="submit"
                    disabled={answers.includes(-1) || submitting}
                  >
                    {submitting
                      ? "Checking your answers…"
                      : "Submit my answers"}
                    <Icon name="check" size={17} />
                  </button>
                )}
              </div>
              <p className="small muted">
                {answers.includes(-1)
                  ? "Answer every question before submitting."
                  : "All set. Your answers are ready to submit."}
              </p>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
