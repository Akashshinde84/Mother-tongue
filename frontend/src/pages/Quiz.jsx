import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getLesson } from "../data/curriculum.js";
import { recordQuizResult } from "../services/storage.js";
import { PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";

export default function Quiz() {
  const { lessonId } = useParams();
  const lesson = getLesson(lessonId);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  if (!lesson) return <PageHeading title="Quiz unavailable" description="Choose a lesson first." />;
  const quiz = lesson.quiz;
  const question = quiz.questions[current];
  const submit = () => {
    const correct = quiz.questions.filter((item, index) => answers[index] === item.answer).length;
    const percentage = Math.round(correct / quiz.questions.length * 100);
    const review = quiz.questions.map((item, index) => ({ ...item, selected: answers[index], correct: answers[index] === item.answer }));
    recordQuizResult({ lessonId, quizId: quiz.id, percentage, correct, total: quiz.questions.length, review });
    setResult({ percentage, correct, total: quiz.questions.length, review });
  };
  if (result) return <section className="quiz-result panel" role="status"><span className="eyebrow">QUIZ RESULT</span><h1>{result.percentage}%</h1><p>{result.correct} of {result.total} answers correct.</p><div className="answer-review">{result.review.map((item, index) => <article className="lesson-example" key={item.id}><h3>{index + 1}. {item.prompt}</h3><strong>{item.correct ? "Correct" : "Incorrect"}</strong><p>Your answer: {item.selected || "Not answered"}</p><p>Correct answer: {item.answer}</p><p>{item.explanation}</p></article>)}</div><div className="result-actions"><Link className="button" to="/dashboard">See my progress</Link><button type="button" className="button button-outline" onClick={() => { setAnswers([]); setCurrent(0); setResult(null); }}>Retry quiz</button></div></section>;
  return <>
    <Link className="back-link" to={`/lessons/${lessonId}`}><Icon name="back" size={17} />Back to lesson</Link>
    <PageHeading eyebrow="PUT YOUR KNOWLEDGE INTO PRACTICE" title="A little confidence check." description="Take your time. Every attempt is part of learning." />
    <div className="quiz-layout"><aside className="quiz-guide"><h3>{quiz.title}</h3><p>{quiz.language} · {quiz.level}</p><p>Question {current + 1} of {quiz.questions.length}</p></aside><section className="panel"><h2>{question.prompt}</h2>{question.options.map((option) => <label className="option-row" key={option}><input type="radio" name={`q-${current}`} checked={answers[current] === option} onChange={() => setAnswers((previous) => { const next = [...previous]; next[current] = option; return next; })} />{option}</label>)}
      <div className="quiz-navigation"><button type="button" className="button button-outline" disabled={current === 0} onClick={() => setCurrent(current - 1)}>Previous</button>{current < quiz.questions.length - 1 ? <button type="button" className="button" disabled={!answers[current]} onClick={() => setCurrent(current + 1)}>Next</button> : <button type="button" className="button" disabled={answers.length < quiz.questions.length} onClick={submit}>Submit score</button>}</div></section></div>
  </>;
}
