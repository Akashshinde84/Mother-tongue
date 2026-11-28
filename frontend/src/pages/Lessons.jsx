import { useState } from "react";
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
const LEVELS = ["beginner", "intermediate", "advanced"];
export default function Lessons() {
  const account = useAccount(),
    catalog = useResource("/api/languages");
  const [search, setSearch] = useState(""),
    [selection, setSelection] = useState(null),
    [level, setLevel] = useState(""),
    [completedOnly, setCompletedOnly] = useState(false);
  const language =
    selection === null ? account.data?.target_language || "" : selection;
  const params = new URLSearchParams();
  if (language) params.set("language", language);
  if (level) params.set("level", level);
  if (search.trim()) params.set("q", search.trim());
  const resource = useResource(
    account.loading ? null : `/api/lessons${params.size ? "?" + params : ""}`,
  );
  const progress = useResource(
    account.loading
      ? null
      : `/api/progress/me${language ? "?language=" + encodeURIComponent(language) : ""}`,
  );
  const completed = new Set(progress.data?.completed_lesson_ids || []);
  const all = resource.data || [],
    filtered = all.filter(
      (lesson) => !completedOnly || completed.has(lesson.id),
    );
  const languages = catalog.data?.languages || [];
  const legacy = language && !languages.some((item) => item.name === language);
  const reset = () => {
    setSearch("");
    setSelection("");
    setLevel("");
    setCompletedOnly(false);
  };
  return (
    <>
      <PageHeading
        eyebrow="CURIOSITY LOOKS GOOD ON YOU"
        title="A world of lessons."
        description={
          language
            ? `Your ${language} learning path. Explore at your own pace.`
            : "Choose a language and follow your curiosity."
        }
      />
      <section className="library-banner">
        <Icon name="globe" size={45} />
        <div>
          <h2>A new perspective, one lesson at a time.</h2>
          <p>
            Read, try an exercise, then check your understanding. Teaching notes
            currently use English.
          </p>
        </div>
        <span aria-hidden="true">Aa あ</span>
      </section>
      <Alert onRetry={account.retry}>{account.error}</Alert>
      <Alert onRetry={catalog.retry}>{catalog.error}</Alert>
      <div className="library-filters">
        <div className="search-field">
          <Icon name="search" />
          <label className="sr-only" htmlFor="lesson-search">
            Search lessons
          </label>
          <input
            id="lesson-search"
            type="search"
            maxLength={100}
            placeholder="Find your next discovery…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="language-filter">
            Filter by language
          </label>
          <select
            id="language-filter"
            value={language}
            onChange={(event) => setSelection(event.target.value)}
            disabled={catalog.loading || !!catalog.error}
          >
            <option value="">All languages</option>
            {legacy && (
              <option value={language}>{language} (current language)</option>
            )}
            {languages.map((item) => (
              <option key={item.code} value={item.name}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor="level-filter">
            Filter by level
          </label>
          <select
            id="level-filter"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
          >
            <option value="">All levels</option>
            {LEVELS.map((item) => (
              <option value={item} key={item}>
                {item[0].toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <label className="completed-filter">
        <input
          type="checkbox"
          checked={completedOnly}
          disabled={!progress.data}
          onChange={(event) => setCompletedOnly(event.target.checked)}
        />
        Show completed lessons only
      </label>
      <Alert onRetry={progress.retry}>{progress.error}</Alert>
      {progress.data && (
        <section
          className="level-path"
          aria-label="Curriculum progress by level"
        >
          {(progress.data.level_progress || []).map((item) => (
            <button
              type="button"
              key={item.level}
              aria-pressed={level === item.level}
              onClick={() => setLevel(level === item.level ? "" : item.level)}
            >
              <strong>
                {item.level[0].toUpperCase() + item.level.slice(1)}
              </strong>
              <span>
                {item.completed_lessons} / {item.total_lessons} completed
              </span>
              <ProgressBar
                label={`${item.level} lessons completed`}
                value={
                  item.total_lessons
                    ? (item.completed_lessons / item.total_lessons) * 100
                    : 0
                }
              />
            </button>
          ))}
        </section>
      )}
      <Alert onRetry={resource.retry}>{resource.error}</Alert>
      {account.loading || resource.loading ? (
        <Loading label="Opening your learning path…" />
      ) : (
        !resource.error && (
          <>
            <div className="library-count" role="status">
              {filtered.length} {filtered.length === 1 ? "lesson" : "lessons"}{" "}
              to explore
              {(search || selection !== null || level || completedOnly) && (
                <button type="button" className="text-button" onClick={reset}>
                  Clear filters
                </button>
              )}
            </div>
            {filtered.length ? (
              [
                ...LEVELS,
                ...new Set(
                  filtered
                    .map((item) => item.level)
                    .filter((item) => !LEVELS.includes(item)),
                ),
              ]
                .filter((item) =>
                  filtered.some((lesson) => lesson.level === item),
                )
                .map((group) => (
                  <section className="level-section" key={group}>
                    <div className="section-heading">
                      <h2>{group[0].toUpperCase() + group.slice(1)}</h2>
                      <span className="small muted">
                        {filtered.filter((item) => item.level === group).length}{" "}
                        lessons
                      </span>
                    </div>
                    <div className="course-grid">
                      {filtered
                        .filter((item) => item.level === group)
                        .map((lesson, index) => (
                          <CourseCard
                            key={lesson.id}
                            lesson={lesson}
                            index={index}
                            completed={completed.has(lesson.id)}
                          />
                        ))}
                    </div>
                  </section>
                ))
            ) : (
              <EmptyState
                icon="search"
                title={
                  completedOnly
                    ? "Your completed lessons will appear here"
                    : "No lessons match this learning path"
                }
                description="Try another language, level, or search. Beginner starter content covers English, Spanish, and Hindi."
              >
                <button
                  className="button button-outline"
                  type="button"
                  onClick={reset}
                >
                  Show all lessons
                </button>
              </EmptyState>
            )}
          </>
        )
      )}
    </>
  );
}
