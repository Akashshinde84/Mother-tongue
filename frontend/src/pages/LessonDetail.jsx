import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/client.js";
import { errorMessage } from "../api/errors.js";
import useResource from "../hooks/useResource.js";
import { Alert, Loading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import PracticeExercise from "../components/PracticeExercise.jsx";
import VoicePractice from '../components/VoicePractice.jsx';
import { VoiceProvider, PronunciationButton } from '../voice/VoiceContext.jsx';
import { speechLanguage } from '../voice/speech.js';
export default function LessonDetail() {
  const {
      id
    } = useParams(),
    resource = useResource(`/api/lessons/${id}`),
    progress = useResource("/api/progress/me"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    navigate = useNavigate();
  const lesson = resource.data;
  const voiceLanguage = lesson && (speechLanguage(lesson.language_code) || speechLanguage(lesson.language));
  const phrases = lesson ? [...new Set([...(lesson.examples || []).map(item => item.text), ...lesson.vocabulary].filter(text => typeof text === 'string' && text.trim() && text.length <= 300 && !text.includes('…') && !text.includes('...')))].slice(0, 20) : [];
  const complete = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api.post(`/api/lessons/${id}/complete`);
      navigate(`/quiz/${id}`);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return <VoiceProvider key={id}>
      <Link to="/lessons" className="back-link">
        <Icon name="back" size={17} />
        Back to courses & lessons
      </Link>
      <Alert onRetry={resource.retry}>{resource.error}</Alert>
      {resource.loading ? <Loading label="Opening your lesson…" /> : lesson && <>
            <header className="lesson-hero">
              <span className="badge">
                {lesson.language} · {lesson.level}
              </span>
              <h1 tabIndex="-1">{lesson.title}</h1>
              {progress.data?.completed_lesson_ids?.includes(id) && <span className="badge">Completed</span>}
              <p>Take a breath, get curious, and make these words your own.</p>
              <span className="lesson-decoration" aria-hidden="true">
                {lesson.language.slice(0, 1)}
                <Icon name="spark" size={35} />
              </span>
            </header>
            <div className="lesson-columns">
              <article className="panel lesson-content">
                <div className="section-label">
                  <Icon name="book" size={20} />
                  <span>YOUR LESSON</span>
                </div>
                <h2>
                  A little understanding
                  <br />
                  goes a long way.
                </h2>
                <div className="reading-content">{lesson.content}</div>
                <p className="small muted">
                  Teaching notes: {lesson.instruction_language || "English"}
                </p>
                {!!lesson.objectives?.length && <section>
                    <h3>What you will learn</h3>
                    <ul>
                      {lesson.objectives.map(item => <li key={item}>{item}</li>)}
                    </ul>
                  </section>}
                {lesson.explanation && <section className="lesson-explanation">
                    <h3>How it works</h3>
                    <p>{lesson.explanation}</p>
                  </section>}
                {!!lesson.examples?.length && <section>
                    <h3>Examples in context</h3>
                    {lesson.examples.map((example, index) => <div className="lesson-example" key={index}>
                        <strong lang={lesson.language_code}>
                          {example.text}
                        </strong>
                        <p>{example.translation}</p>
                        <PronunciationButton text={example.text} language={voiceLanguage} label="Listen to example" />
                        {example.note && <p className="small muted">{example.note}</p>}
                      </div>)}
                  </section>}
                {!!lesson.exercises?.length && <section>
                    <h3>Practice your new words</h3>
                    <p className="muted">
                      Check and retry freely. These exercises do not change your
                      quiz average.
                    </p>
                    {lesson.exercises.map(exercise => <PracticeExercise key={`${id}-${exercise.id}`} lessonId={id} exercise={exercise} language={lesson.language_code} />)}
                  </section>}
                <VoicePractice key={id} phrases={phrases} language={voiceLanguage} />
                <div className="lesson-reflection">
                  <Icon name="chat" />
                  <p>
                    Try saying a new phrase aloud. Then put it into a sentence
                    of your own.
                  </p>
                </div>
                <div className="lesson-finish">
                  <Alert>{error}</Alert>
                  <h3>Ready to put it into practice?</h3>
                  <p>
                    Mark this lesson complete, then check your understanding
                    with a quiz. Lesson completion records your reading; passing
                    a quiz is a separate achievement.
                  </p>
                  <button className="button" onClick={complete} disabled={busy}>
                    {busy ? "Saving your progress…" : "Complete lesson & take quiz"}
                    <Icon name="arrow" size={17} />
                  </button>
                </div>
              </article>
              <aside>
                <div className="panel vocabulary-panel">
                  <span className="eyebrow">WORDS TO TAKE WITH YOU</span>
                  <h2>Your vocabulary.</h2>
                  {lesson.vocabulary.length ? <ul className="vocabulary-list">
                      {lesson.vocabulary.map((word, index) => <li key={`${index}-${word}`}>
                          <span>{String(index + 1).padStart(2, "0")}</span>
                          <div>
                            <strong lang={lesson.language_code}>{word}</strong>
                            <PronunciationButton text={word} language={voiceLanguage} />
                            {lesson.vocabulary_details?.[index] && <>
                                <p>
                                  {lesson.vocabulary_details[index].meaning}
                                </p>
                                {lesson.vocabulary_details[index].transliteration && <small>
                                    {lesson.vocabulary_details[index].transliteration}
                                  </small>}
                                <p className="small">
                                  {lesson.vocabulary_details[index].example}
                                  <br />
                                  {lesson.vocabulary_details[index].example_translation}
                                </p>
                              </>}
                          </div>
                          <Icon name="leaf" size={17} />
                        </li>)}
                    </ul> : <p className="muted">
                      This lesson has no separate vocabulary list.
                    </p>}
                  <p className="small muted">
                    Revisit these words whenever you need a little reminder.
                  </p>
                </div>
                <div className="lesson-tutor">
                  <Icon name="spark" size={25} />
                  <h3>Let’s use your new words.</h3>
                  <p>Your AI tutor is a place to try, ask, and practice.</p>
                  <Link to="/chat" className="text-link">
                    Start a conversation
                    <Icon name="arrow" size={17} />
                  </Link>
                </div>
              </aside>
            </div>
          </>}
    </VoiceProvider>;
}
