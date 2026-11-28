import { useAccount } from "../context/LearningContext.jsx";
import { getProgress } from "../services/progress.js";
import { PageHeading, ProgressBar } from "../components/UI.jsx";

export default function Progress() {
  const { data: profile } = useAccount();
  const progress = getProgress();
  if (!progress) return <PageHeading title="No profile selected" />;
  const badges = [
    ["First steps", (progress.completedLessons || 0) >= 1],
    ["Quiz explorer", (progress.quizzesTaken || 0) >= 1],
    ["Perfect start", (progress.averageScore || 0) >= 80],
  ];
  return <>
    <PageHeading eyebrow="YOUR ACHIEVEMENTS" title="Look at your progress." description="Every result below comes from actual local learning activity." />
    <section className="stats-grid"><article className="stat-card"><span className="stat-value">{progress.completedLessons}</span><h3>Completed lessons</h3></article><article className="stat-card"><span className="stat-value">{progress.remainingLessons}</span><h3>Remaining lessons</h3></article><article className="stat-card"><span className="stat-value">{progress.quizzesTaken}</span><h3>Quizzes attempted</h3></article><article className="stat-card"><span className="stat-value">{progress.averageScore}%</span><h3>Average score</h3></article></section>
    <section className="panel"><h2>Course completion</h2><ProgressBar value={progress.completion} label="Course completion" /><p>{progress.completion}% complete in {profile.targetLanguage}</p><p>Experience points: {progress.xp} · Active learning days: {progress.streak}</p></section>
    <section className="panel"><h2>Achievement badges</h2><div className="course-grid">{badges.map(([name, earned]) => <article className="panel" key={name}><strong>{earned ? "Earned" : "Locked"}</strong><h3>{name}</h3></article>)}</div></section>
    <section className="panel"><h2>Recent activity</h2>{progress.activities.length ? progress.activities.map((activity, index) => <p key={index}>{activity.type === "quiz" ? `Quiz: ${activity.score}%` : `Completed lesson: ${activity.lessonId}`} — {new Date(activity.date).toLocaleString()}</p>) : <p className="muted">No recorded activity yet.</p>}</section>
  </>;
}
