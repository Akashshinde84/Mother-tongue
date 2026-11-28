import { Link } from "react-router-dom";
import useResource from "../hooks/useResource.js";
import { useAccount } from "../context/LearningContext.jsx";
import {
  Alert,
  CourseCard,
  EmptyState,
  Loading,
  PageHeading,
  ProgressBar,
} from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";
import Illustration from "../components/Illustration.jsx";
import Recommendations from '../components/Recommendations.jsx';
export default function Dashboard() {
  const account = useAccount(),
    progress = useResource(
      account.loading
        ? null
        : `/api/progress/me?language=${encodeURIComponent(account.data?.target_language || "")}`,
    ),
    lessons = useResource("/api/lessons");
  const user = account.data,
    p = progress.data;
  const recommended = (lessons.data || [])
    .filter(
      (l) =>
        !user?.target_language ||
        l.language.toLowerCase() === user.target_language.toLowerCase(),
    )
    .slice(0, 2);
  const available = p?.scoped_lessons_total;
  const firstName = user?.name?.split(" ")[0];
  return (
    <>
      <PageHeading
        eyebrow="YOUR LEARNING JOURNEY"
        title={
          firstName
            ? `Good to see you, ${firstName}.`
            : "A little progress, every day."
        }
        description="Make a little time for something that opens up your world."
      >
        <Link to="/lessons" className="button button-outline">
          Explore lessons
          <Icon name="arrow" size={17} />
        </Link>
      </PageHeading>
      <Alert onRetry={account.retry}>{account.error}</Alert>
      <section className="welcome-banner">
        <div>
          <span className="badge badge-light">
            <Icon name="leaf" size={14} />
            {user?.target_language
              ? `Your ${user.target_language} journey`
              : "A world of new words"}
          </span>
          <h2>
            Big connections start
            <br />
            with small conversations.
          </h2>
          <p>
            One lesson. One new word. One step closer to feeling at home in
            another language.
          </p>
          <Link to="/chat" className="button button-lime">
            Practice with your AI tutor
            <Icon name="arrow" size={17} />
          </Link>
        </div>
        <Illustration compact />
      </section>
      <Alert onRetry={progress.retry}>{progress.error}</Alert>
      {progress.loading ? (
        <Loading label="Loading your real progress…" />
      ) : (
        p && (
          <section className="stats-grid" aria-label="Your learning statistics">
            {[
              [
                "book",
                p.lessons_completed,
                "Lessons completed",
                "Across all your languages.",
              ],
              [
                "trophy",
                p.quizzes_taken,
                "Quizzes taken",
                "Scored attempts across all languages.",
              ],
              [
                "chart",
                p.percentage_quizzes_taken ? `${p.average_score}%` : "—",
                "Average quiz score",
                p.percentage_quizzes_taken
                  ? "Percentage average across all languages."
                  : "Your first quiz will start the story.",
              ],
            ].map(([icon, value, label, copy]) => (
              <article className="stat-card" key={label}>
                <span className={`stat-icon stat-${icon}`}>
                  <Icon name={icon} />
                </span>
                <span className="stat-value">{value}</span>
                <h3>{label}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </section>
        )
      )}
      <div className="dashboard-columns">
        <section>
          <div className="section-heading">
            <div>
              <span className="eyebrow">MAKE YOUR NEXT DISCOVERY</span>
              <h2>
                {user?.target_language
                  ? `Explore ${user.target_language}`
                  : "Your next lesson"}
              </h2>
            </div>
            <Link className="text-link" to="/lessons">
              View all
              <Icon name="arrow" size={17} />
            </Link>
          </div>
          <Alert onRetry={lessons.retry}>{lessons.error}</Alert>
          {lessons.loading ? (
            <Loading label="Finding your lessons…" />
          ) : (
            !lessons.error &&
            (recommended.length ? (
              <div className="course-grid dashboard-courses">
                {recommended.map((lesson, index) => (
                  <CourseCard
                    key={lesson.id}
                    lesson={lesson}
                    index={index}
                    completed={p?.completed_lesson_ids?.includes(lesson.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title="A fresh start awaits"
                description={
                  user?.target_language
                    ? `No ${user.target_language} lessons are available yet. Explore the full lesson library.`
                    : "The lesson library is waiting for its first chapter."
                }
              >
                <Link className="button button-outline" to="/lessons">
                  Browse all lessons
                </Link>
              </EmptyState>
            ))
          )}
        </section>
        <aside className="dashboard-aside">
          <Recommendations/>
          <div className="panel journey-panel">
            <span className="eyebrow">A VIEW OF YOUR JOURNEY</span>
            <h2>
              Look how far
              <br />
              you’re growing.
            </h2>
            {p && available !== undefined ? (
              <>
                <div className="progress-summary">
                  <strong>{p.scoped_lessons_completed}</strong>
                  <span>
                    of {available} {user?.target_language} lessons completed
                  </span>
                </div>
                <ProgressBar
                  value={
                    available
                      ? (p.scoped_lessons_completed / available) * 100
                      : 0
                  }
                  label="Available lessons completed"
                />
                <p className="muted">
                  Your pace is the right pace. Keep going.
                </p>
                {p.legacy_quizzes_taken > 0 && (
                  <p className="small muted">
                    {p.legacy_quizzes_taken} earlier quiz attempts are preserved
                    and excluded from your percentage average.
                  </p>
                )}
              </>
            ) : (
              <p className="muted">
                Your journey overview appears when your lessons and progress are
                available.
              </p>
            )}
            <Icon name="leaf" size={52} />
          </div>
          <Link to="/profile" className="profile-prompt">
            <span className="stat-icon">
              <Icon name="settings" />
            </span>
            <span>
              <strong>Make it feel like you</strong>
              <small>Adjust your reading preferences</small>
            </span>
            <Icon name="arrow" size={17} />
          </Link>
        </aside>
      </div>
    </>
  );
}
