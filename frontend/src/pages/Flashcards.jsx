import { useState } from "react";
import { useAccount } from "../context/LearningContext.jsx";
import { CURRICULUM } from "../data/curriculum.js";
import { PageHeading } from "../components/UI.jsx";

export default function Flashcards() {
  const { data: profile } = useAccount();
  const words = CURRICULUM.filter((lesson) => lesson.language === profile?.targetLanguage).flatMap((lesson) => lesson.vocabulary_details.map((detail, index) => ({ word: lesson.vocabulary[index], meaning: detail.meaning })));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (!words.length) return <PageHeading title="No flashcards available" />;
  const card = words[index % words.length];
  return <><PageHeading eyebrow="VOCABULARY PRACTICE" title="Turn a word over." description={`${index + 1} of ${words.length} cards`} /><section className="panel flashcard" role="button" tabIndex="0" onClick={() => setFlipped(!flipped)} onKeyDown={(event) => (event.key === "Enter" || event.key === " ") && setFlipped(!flipped)}><span className="eyebrow">{flipped ? "ENGLISH MEANING" : profile?.targetLanguage}</span><h2>{flipped ? card.meaning : card.word}</h2><p>Tap or press Enter to flip</p></section><div className="result-actions"><button type="button" className="button button-outline" onClick={() => { setIndex((index - 1 + words.length) % words.length); setFlipped(false); }}>Previous</button><button type="button" className="button" onClick={() => { setIndex((index + 1) % words.length); setFlipped(false); }}>Next</button></div></>;
}
