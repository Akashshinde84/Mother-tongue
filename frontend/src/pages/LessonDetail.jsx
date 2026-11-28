import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getLesson } from "../data/curriculum.js";
import { recordLessonComplete, getActiveProfile } from "../services/storage.js";
import { Alert, PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";

export default function LessonDetail() {
  const { id } = useParams();
  const lesson = getLesson(id);
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [choice, setChoice] = useState({});
  const [checked, setChecked] = useState({});
  if (!lesson) return <PageHeading title="Lesson unavailable" description="Choose another lesson from the course library." />;
  const complete = () => {
    try {
      recordLessonComplete(id);
      navigate(`/quiz/${id}`);
    } catch (err) { setError(err.message); }
  };
  const speak = (text) => {
    if (!window.speechSynthesis) { setError("Speech is unavailable in this browser. Text practice is still available."); return; }
    const codes = { English:"en-US", Marathi:"mr-IN", Hindi:"hi-IN", Spanish:"es-ES", French:"fr-FR", German:"de-DE" };
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = codes[lesson.language] || "en-US";
    window.speechSynthesis.speak(utterance);
  };
  return <>
    <Link to="/lessons" className="back-link"><Icon name="back" size={17} />Back to courses</Link>
    <header className="lesson-hero"><span className="badge">{lesson.language} · {lesson.level}</span><h1 tabIndex="-1">{lesson.title}</h1><p>Take a breath, get curious, and make these words your own.</p></header>
    <div className="lesson-columns"><article className="panel lesson-content">
      <h2>{lesson.objective}</h2><p className="reading-content">{lesson.content}</p><h3>What you will learn</h3><ul>{lesson.objectives.map((item) => <li key={item}>{item}</li>)}</ul>
      <h3>Examples</h3>{lesson.examples.map((example, index) => <div className="lesson-example" key={index}><strong lang={lesson.language_code}>{example.text}</strong><p>{example.translation}</p><button type="button" className="button button-outline" onClick={() => speak(example.text)}>Listen</button></div>)}
      <h3>Practice</h3>{lesson.exercises.map((exercise) => <div className="lesson-example" key={exercise.id}><p>{exercise.prompt}</p>{exercise.type === "multiple-choice" ? exercise.options.map((option) => <label key={option} className="option-row"><input type="radio" name={exercise.id} checked={choice[exercise.id] === option} onChange={() => setChoice({ ...choice, [exercise.id]: option })} />{option}</label>) : <input aria-label={exercise.prompt} value={choice[exercise.id] || ""} onChange={(event) => setChoice({ ...choice, [exercise.id]: event.target.value })} />}
        <button type="button" className="button button-outline" onClick={() => setChecked({ ...checked, [exercise.id]: true })}>Check</button>{checked[exercise.id] && <p role="status">{String(choice[exercise.id]).toLowerCase() === String(exercise.answer).toLowerCase() ? "Correct. " : "Try again. "}{exercise.explanation}</p>}</div>)}
      <div className="lesson-finish"><Alert>{error}</Alert><h3>Ready to check your understanding?</h3><button className="button" onClick={complete}>Complete lesson & take quiz <Icon name="arrow" size={17} /></button></div>
    </article><aside><div className="panel vocabulary-panel"><span className="eyebrow">WORDS TO TAKE WITH YOU</span><h2>Your vocabulary</h2><ul className="vocabulary-list">{lesson.vocabulary.map((word, index) => <li key={word}><strong lang={lesson.language_code}>{word}</strong><p>{lesson.vocabulary_details[index].meaning}</p><button type="button" className="text-button" onClick={() => speak(word)}>Listen</button></li>)}</ul></div></aside></div>
  </>;
}
