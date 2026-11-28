import { Link } from "react-router-dom";
import { useAccount } from "../context/LearningContext.jsx";
import { CURRICULUM } from "../data/curriculum.js";
import { getProgress } from "../services/progress.js";
import { PageHeading, ProgressBar } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import Illustration from "../components/Illustration.jsx";

export default function Dashboard() {
  const { data: profile } = useAccount();
  const progress = getProgress() || {};
  const lessons = CURRICULUM.filter((lesson) => lesson.language === profile?.targetLanguage);
  const recommended = lessons.find((lesson) => !(profile?.completedLessons || []).includes(lesson.id)) || lessons[0];
  return <>
    <PageHeading eyebrow="YOUR LEARNING JOURNEY" title={`Good to see you, ${profile?.name || "learner"}.`} description="Make a little time for something that opens up your world." />
    <section className="welcome-banner">
      <div><span className="badge badge-light"><Icon name="leaf" size={14} />Your {profile?.targetLanguage} journey</span>
        <h2>Big connections start<br />with small conversations.</h2><p>One lesson. One new word. One step closer to feeling at home in another language.</p>
        <Link to="/chat" className="button button-lime">Practice with the local assistant <Icon name="arrow" size={17} /></Link>
      </div><Illustration compact />
    </section>
    <section className="stats-grid" aria-label="Your learning statistics">
      {[["book", progress.completedLessons || 0, "Lessons completed"], ["trophy", progress.quizzesTaken || 0, "Quizzes taken"], ["chart", `${progress.averageScore || 0}%`, "Average quiz score"], ["spark", progress.xp || 0, "Experience points"]].map(([icon, value, label]) =>
        <article className="stat-card" key={label}><span className={`stat-icon stat-${icon}`}><Icon name={icon} /></span><span className="stat-value">{value}</span><h3>{label}</h3></article>)}
    </section>
    <div className="dashboard-columns">
      <section><div className="section-heading"><div><span className="eyebrow">MAKE YOUR NEXT DISCOVERY</span><h2>{recommended ? recommended.title : "Your next lesson"}</h2></div><Link className="text-link" to="/lessons">View all <Icon name="arrow" size={17} /></Link></div>
        {recommended && <Link className="panel course-card" to={`/lessons/${recommended.id}`}><strong>{recommended.title}</strong><p>{recommended.objective}</p><span>Open beginner lesson →</span></Link>}
      </section>
      <aside className="dashboard-aside"><div className="panel journey-panel"><span className="eyebrow">A VIEW OF YOUR JOURNEY</span><h2>Look how far you’re growing.</h2>
        <div className="progress-summary"><strong>{progress.completedLessons || 0}</strong><span>of {progress.totalLessons || 0} lessons completed</span></div>
        <ProgressBar value={progress.completion || 0} label="Course completion" /><p className="muted">Daily goal: {profile?.dailyGoal || 15} minutes · Streak: {progress.streak || 0} active days</p>
      </div></aside>
    </div>
  </>;
}
