import { useState } from "react";
import { Link } from "react-router-dom";
import { useAccount } from "../context/LearningContext.jsx";
import { CURRICULUM, LANGUAGES } from "../data/curriculum.js";
import { PageHeading } from "../components/UI.jsx";
import Icon from "../components/Icon.jsx";

export default function Lessons() {
  const { data: profile } = useAccount();
  const [language, setLanguage] = useState(profile?.targetLanguage || "English");
  const [search, setSearch] = useState("");
  const completed = new Set(profile?.completedLessons || []);
  const lessons = CURRICULUM.filter((lesson) => lesson.language === language && lesson.title.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageHeading eyebrow="CURIOSITY LOOKS GOOD ON YOU" title="A world of lessons." description="Explore a complete beginner path at your own pace." />
    <div className="library-filters">
      <div className="search-field"><Icon name="search" /><label className="sr-only" htmlFor="lesson-search">Search lessons</label><input id="lesson-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find your next discovery…" /></div>
      <select aria-label="Target language" value={language} onChange={(event) => setLanguage(event.target.value)}>{LANGUAGES.map((item) => <option key={item.code} value={item.name}>{item.name}</option>)}</select>
    </div>
    <section className="level-section"><div className="section-heading"><h2>Beginner</h2><span className="small muted">{lessons.length} lessons</span></div>
      <div className="course-grid">{lessons.map((lesson) => <Link className="panel course-card" key={lesson.id} to={`/lessons/${lesson.id}`}><span className="badge">{completed.has(lesson.id) ? "Completed" : "Beginner"}</span><h3>{lesson.title}</h3><p>{lesson.objective}</p><span className="text-link">Open lesson <Icon name="arrow" size={17} /></span></Link>)}</div>
    </section>
  </>;
}
