import { Link } from "react-router-dom";
import Icon from "./Icon.jsx";
export function Brand({ light = false }) {
  return (
    <Link
      to="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="Mother Tongue home"
    >
      <span className="brand-mark">
        <Icon name="book" size={24} />
      </span>
      <span>
        mother<span className="brand-thin">tongue</span>
        <small>LEARN. CONNECT. BELONG.</small>
      </span>
    </Link>
  );
}
export function PageHeading({ eyebrow, title, description, children }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 tabIndex="-1">{title}</h1>
        {description && (
          <p className="muted heading-description">{description}</p>
        )}
      </div>
      {children && <div className="heading-action">{children}</div>}
    </div>
  );
}
export function Alert({ children, type = "error", onRetry }) {
  if (!children) return null;
  return (
    <div
      className={`alert alert-${type}`}
      role={type === "error" ? "alert" : "status"}
    >
      <Icon name={type === "success" ? "check" : "info"} />
      <div>{children}</div>
      {onRetry && (
        <button type="button" className="text-button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
export function Loading({ label = "Loading your learning space…" }) {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" />
      <span>{label}</span>
    </div>
  );
}
export function EmptyState({ icon = "book", title, description, children }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Icon name={icon} size={30} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
export function ProgressBar({ value, label }) {
  const safe = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(safe)}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <span
        style={{
          width: `${safe}%`,
        }}
      />
    </div>
  );
}
export function CourseCard({ lesson, index = 0, completed = false }) {
  return (
    <article className="course-card">
      <div className={`course-art art-${index % 4}`} aria-hidden="true">
        <span className="course-glyph">
          {lesson.language?.slice(0, 1) || "A"}
          <i>あ</i>
        </span>
        <span className="course-orbit" />
        <Icon name="spark" size={23} />
        <span className="art-caption">A WORLD OF NEW WORDS</span>
      </div>
      <div className="course-body">
        <div className="course-meta">
          <span className="badge">{lesson.language}</span>
          <span className="level">{lesson.level}</span>
        </div>
        {completed && (
          <span className="completion-badge">
            <Icon name="check" size={14} />
            Completed
          </span>
        )}
        <h3>
          <Link to={`/lessons/${lesson.id}`}>{lesson.title}</Link>
        </h3>
        <p>{lesson.content}</p>
        <div className="course-footer">
          <span>
            <Icon name="book" size={15} />
            {lesson.vocabulary?.length || 0} vocabulary words
          </span>
          <Link
            to={`/lessons/${lesson.id}`}
            className="round-link"
            aria-label={`Open ${lesson.title}`}
          >
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function Field({ id, label, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <small id={`${id}-hint`} className="field-hint">
          {hint}
        </small>
      )}
    </div>
  );
}
