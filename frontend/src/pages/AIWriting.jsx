import { useState } from "react";
import { useAccount } from "../context/LearningContext.jsx";
import { LANGUAGES } from "../data/curriculum.js";
import { translateText } from "../services/translation.js";
import { correctGrammar } from "../services/grammar.js";
import { updateActiveProfile } from "../services/storage.js";
import { PageHeading } from "../components/UI.jsx";
import CopyButton from "../components/CopyButton.jsx";

export default function AIWriting({ mode }) {
  const grammar = mode === "grammar";
  const { data: profile } = useAccount();
  const [text, setText] = useState("");
  const [source, setSource] = useState("English");
  const [target, setTarget] = useState(profile?.targetLanguage || "English");
  const [result, setResult] = useState(null);
  const run = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    if (grammar) {
      const data = correctGrammar(text, target);
      setResult({ type: "grammar", text: data.correctedText, explanations: data.explanations });
    } else {
      const data = translateText(text, source, target);
      setResult({ type: "translation", text: data.text, found: data.found });
      if (data.found) updateActiveProfile({ translationHistory: [{ source, target, text, result: data.text, date: new Date().toISOString() }, ...(profile.translationHistory || [])].slice(0, 50) });
    }
  };
  const swap = () => { setSource(target); setTarget(source); setText(result?.text || text); setResult(null); };
  return <>
    <PageHeading eyebrow="WORDS THAT CONNECT" title={grammar ? "Make your meaning clear." : "A bridge between languages."} description={grammar ? "Basic supported rule-based checks only." : "Dictionary and lesson-dataset translations only. Arbitrary paragraphs are not translated."} />
    <div className="ai-writing-grid"><section className="panel ai-writing-panel"><h2>{grammar ? "Your writing" : "Your text"}</h2><form onSubmit={run}>
      {!grammar && <><label htmlFor="source">Source language</label><select id="source" value={source} onChange={(event) => setSource(event.target.value)}>{LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.name}</option>)}</select></>}
      <label htmlFor="language">{grammar ? "Writing language" : "Target language"}</label><select id="language" value={target} onChange={(event) => setTarget(event.target.value)}>{LANGUAGES.map((language) => <option key={language.code} value={language.name}>{language.name}</option>)}</select>
      <label htmlFor="text">{grammar ? "Text to correct" : "Text to translate"}</label><textarea id="text" rows={7} value={text} onChange={(event) => setText(event.target.value)} />
      <button className="button" type="submit">{grammar ? "Check grammar" : "Translate"}</button>{!grammar && <button type="button" className="button button-outline" onClick={swap}>Swap languages</button>}
    </form></section><section className="panel ai-writing-panel" aria-live="polite"><h2>{grammar ? "Your correction" : "Your translation"}</h2>
      {result ? result.type === "grammar" ? <><p>{result.text}</p><h3>What changed</h3><ul>{result.explanations.map((item) => <li key={item}>{item}</li>)}</ul><CopyButton text={result.text} /></> : result.found ? <><p>{result.text}</p><CopyButton text={result.text} /></> : <p className="muted">This exact word or phrase is unavailable in the supported local datasets. Try one of the lesson vocabulary words.</p> : <p className="muted">Submit your text to see the local result.</p>}
    </section></div>
  </>;
}
