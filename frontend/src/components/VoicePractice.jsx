import { useEffect, useId, useRef, useState } from 'react';
import { useVoice, PronunciationButton } from '../voice/VoiceContext.jsx';
import { compareSpeech, matchingVoice, recognitionError } from '../voice/speech.js';
import { Alert } from './UI.jsx';
export default function VoicePractice({
  phrases,
  language
}) {
  const voice = useVoice(),
    id = useId();
  const [index, setIndex] = useState(0),
    [transcript, setTranscript] = useState(''),
    [error, setError] = useState(''),
    [status, setStatus] = useState(''),
    [slow, setSlow] = useState(false);
  const recognition = useRef(null),
    timer = useRef(null),
    received = useRef(false);
  const expected = phrases[index] || '';
  const feedback = transcript ? compareSpeech(expected, transcript) : null;
  const canRecognize = voice.recognition && voice.secure && language && expected;
  function cleanup() {
    clearTimeout(timer.current);
    const instance = recognition.current;
    recognition.current = null;
    if (instance) {
      instance.onresult = null;
      instance.onerror = null;
      instance.onend = null;
      instance.onstart = null;
      try {
        instance.abort();
      } catch {}
    }
  }
  useEffect(() => () => {
    cleanup();
    voice.setListening(false);
  }, []);
  function cancel() {
    cleanup();
    voice.setListening(false);
    setStatus('Listening cancelled. You can retry.');
  }
  function start() {
    if (!canRecognize || recognition.current) return;
    voice.stop();
    setTranscript('');
    setError('');
    setStatus('Starting microphone…');
    received.current = false;
    voice.setListening(true);
    try {
      const instance = new voice.recognition();
      recognition.current = instance;
      instance.lang = language;
      instance.continuous = false;
      instance.interimResults = false;
      instance.maxAlternatives = 1;
      instance.onstart = () => {
        if (recognition.current === instance) setStatus('Listening. Say the practice text.');
      };
      instance.onresult = event => {
        if (recognition.current !== instance) return;
        const result = Array.from(event.results).filter(item => item.isFinal).map(item => item[0]?.transcript || '').join(' ').trim().slice(0, 2000);
        if (result) {
          received.current = true;
          setTranscript(result);
          setStatus('Recognized text is ready.');
        }
      };
      instance.onerror = event => {
        if (recognition.current !== instance) return;
        setError(recognitionError(event.error));
        cleanup();
        voice.setListening(false);
        setStatus('Listening stopped.');
      };
      instance.onend = () => {
        if (recognition.current !== instance) return;
        if (!received.current) setStatus('No transcription returned. Try again or continue reading.');
        cleanup();
        voice.setListening(false);
      };
      timer.current = setTimeout(() => {
        cleanup();
        voice.setListening(false);
        setStatus('Listening timed out after 20 seconds. Retry when ready.');
      }, 20000);
      instance.start();
    } catch {
      cleanup();
      voice.setListening(false);
      setError('Could not start the microphone. Check permissions and use HTTPS or localhost.');
      setStatus('');
    }
  }
  return <section className="voice-practice" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`}>Listen, speak, and try again</h3>
    <p className="small muted">Optional voice practice. Word matching compares a transcription with the text; it does not measure phonetic accuracy, accent, or pronunciation quality. Recognition may mishear correct speech.</p>
    <p className="small muted">Your browser may use online voice services for playback or recognition and may send microphone audio to its speech provider. Start only if you are comfortable with that. This app does not record, upload, or save your audio or transcript.</p>
    {!voice.synthesis ? <p>Speech playback is not supported in this browser. Read the text instead.</p> : !matchingVoice(voice.voices, language) && <p>No matching language voice is currently available on this device. Install a device voice or continue reading.</p>}
    {!voice.recognition ? <p>Speech recognition is not supported in this browser. Written practice remains available.</p> : !voice.secure && <p>Microphone practice needs HTTPS or localhost. Written practice remains available.</p>}
    {!language && <p>Voice practice is unavailable for this lesson language.</p>}
    {phrases.length ? <>
      <label htmlFor={`${id}-phrase`}>Practice word or sentence</label><select id={`${id}-phrase`} value={index} disabled={voice.listening} onChange={e => {
        setIndex(Number(e.target.value));
        setTranscript('');
        setError('');
        setStatus('');
        voice.stop();
      }}>{phrases.map((phrase, i) => <option value={i} key={i}>{phrase}</option>)}</select>
      <p className="voice-expected" lang={language}>{expected}</p>
      <label className="voice-slow"><input type="checkbox" checked={slow} onChange={e => setSlow(e.target.checked)} />Slower playback</label>
      <div className="voice-actions"><PronunciationButton text={expected} language={language} label="Listen / replay" rate={slow ? .8 : 1} /><button className="voice-button" type="button" disabled={!voice.speaking} onClick={() => {
          voice.stop();
          setStatus('Playback stopped.');
        }}>Stop playback</button><button className="voice-button" type="button" onClick={start} disabled={!canRecognize || voice.listening}>{transcript ? 'Retry speaking' : 'Start speaking'}</button><button className="voice-button" type="button" onClick={cancel} disabled={!voice.listening}>Cancel listening</button></div>
      <p role="status" aria-live="polite">{status || voice.status}</p><Alert>{error}</Alert>
      {feedback && <div className="voice-feedback" aria-live="polite"><h4>Recognized text</h4><p lang={language}>{transcript}</p><p>Matching words in order: {feedback.matched.length} of {feedback.expectedCount}</p><p>Matched: {feedback.matched.join(', ') || 'None'}</p><p>Missing or out of order: {feedback.missing.join(', ') || 'None'}</p><p>Additional or out of order: {feedback.extra.join(', ') || 'None'}</p><p className="small muted">This feedback is unscored and does not change lesson completion or quiz results.</p></div>}
    </> : <p>No short practice phrases are available for this lesson.</p>}
  </section>;
}
