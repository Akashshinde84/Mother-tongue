import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { matchingVoice, speakText, speechCapabilities } from './speech.js';
const Context = createContext(null);
export const useVoice = () => useContext(Context);
export function VoiceProvider({
  children
}) {
  const [voices, setVoices] = useState([]),
    [speaking, setSpeaking] = useState(false),
    [listening, setListening] = useState(false),
    [status, setStatus] = useState('');
  const active = useRef(null),
    generation = useRef(0);
  const capabilities = speechCapabilities();
  function stop() {
    generation.current++;
    if (active.current) {
      try {
        window.speechSynthesis?.cancel();
      } catch {}
    }
    active.current = null;
    setSpeaking(false);
  }
  useEffect(() => {
    if (!capabilities.synthesis) return;
    const synth = window.speechSynthesis;
    const update = () => {
      try {
        setVoices(synth.getVoices?.() || []);
      } catch {
        setVoices([]);
      }
    };
    update();
    synth.addEventListener?.('voiceschanged', update);
    return () => {
      synth.removeEventListener?.('voiceschanged', update);
      generation.current++;
      if (active.current) {
        try {
          synth.cancel();
        } catch {}
      }
      active.current = null;
    };
  }, [capabilities.synthesis]);
  function speak(text, language, rate = 1) {
    if (!capabilities.synthesis || listening || !text.trim() || text.length > 2000) return;
    stop();
    const request = ++generation.current;
    const result = speakText(text, language, rate);
    setStatus(result.message);
    setSpeaking(result.ok);
    active.current = result.ok ? text : null;
    if (!result.ok) return;
    window.setTimeout(() => {
      if (generation.current === request) {
        setSpeaking(false);
        if (active.current === text) setStatus("Playback finished.");
        active.current = null;
      }
    }, Math.min(5000, 300 + text.length * 80));
  }
  return <Context.Provider value={{
    ...capabilities,
    voices,
    speak,
    stop,
    speaking,
    listening,
    setListening,
    status
  }}>{children}</Context.Provider>;
}
export function PronunciationButton({
  text,
  language,
  label = 'Play pronunciation',
  rate = 1
}) {
  const voice = useVoice();
  if (!voice) return null;
  const available = voice.synthesis && text.trim() && text.length <= 2000;
  return <button className="voice-button" type="button" disabled={!available || voice.listening} onClick={() => voice.speak(text, language, rate)} aria-label={`${label}: ${text}`} title={available ? `Listen in ${language}` : 'Text-to-speech is unavailable. Reading still works.'}>{label}</button>;
}
