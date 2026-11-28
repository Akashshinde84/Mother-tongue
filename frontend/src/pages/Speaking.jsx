import { useRef, useState } from "react";
import { useAccount } from "../context/LearningContext.jsx";
import { CURRICULUM } from "../data/curriculum.js";
import { PageHeading } from "../components/UI.jsx";

export default function Speaking() {
  const { data: profile } = useAccount();
  const lesson = CURRICULUM.find((item) => item.language === profile?.targetLanguage);
  const expected = lesson?.vocabulary[0] || "";
  const [recognized, setRecognized] = useState("");
  const [message, setMessage] = useState("");
  const [speed, setSpeed] = useState(1);
  const recognitionRef = useRef(null);
  const languageCodes = { English:"en-US", Marathi:"mr-IN", Hindi:"hi-IN", Spanish:"es-ES", French:"fr-FR", German:"de-DE" };
  const speak = () => {
    if (!window.speechSynthesis) { setMessage("Text-to-speech is unavailable. Use the text alternative."); return; }
    const utterance = new SpeechSynthesisUtterance(expected);
    utterance.lang = languageCodes[profile?.targetLanguage] || "en-US";
    utterance.rate = speed;
    window.speechSynthesis.speak(utterance);
  };
  const listen = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setMessage("Speech recognition is unavailable in this browser. Compare the written text instead."); return; }
    const recognition = new Recognition();
    recognition.lang = languageCodes[profile?.targetLanguage] || "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => setRecognized(event.results[0][0].transcript);
    recognition.onerror = (event) => setMessage(`Speech recognition error: ${event.error}.`);
    recognition.onend = () => setMessage("Listening finished.");
    recognitionRef.current = recognition;
    recognition.start();
  };
  const stop = () => recognitionRef.current?.stop();
  const normalize = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").trim();
  const score = recognized ? Math.round(normalize(recognized) === normalize(expected) ? 100 : (normalize(recognized).split(/\s+/).filter((word) => normalize(expected).includes(word)).length / Math.max(normalize(expected).split(/\s+/).length, 1)) * 100) : null;
  return <><PageHeading eyebrow="PRONUNCIATION PRACTICE" title="Give the words your voice." description="Browser speech tools are optional. Matching is basic text comparison, not phonetic assessment." /><section className="panel"><h2>Practice: {expected}</h2><label>Speaking speed<input type="range" min="0.5" max="1.5" step="0.1" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} /></label><div className="result-actions"><button type="button" className="button" onClick={speak}>Replay</button><button type="button" className="button button-outline" onClick={listen}>Start microphone</button><button type="button" className="button button-outline" onClick={stop}>Stop</button></div><p role="status">{message}</p><label>Recognized text<input value={recognized} onChange={(event) => setRecognized(event.target.value)} /></label>{score !== null && <p>Text match score: {Math.round(score)}%. This does not assess pronunciation accuracy.</p>}</section></>;
}
