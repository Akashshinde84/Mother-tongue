// Browser speech is optional; no audio/transcript is sent to the application's API.
const languages = {
  en: 'en-US',
  hi: 'hi-IN',
  mr: 'mr-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  english: 'en-US',
  hindi: 'hi-IN',
  marathi: 'mr-IN',
  spanish: 'es-ES',
  french: 'fr-FR',
  german: 'de-DE'
};
export function speechLanguage(value = '') {
  return languages[(value || '').toLowerCase()] || null;
}
export function matchingVoice(voices, language) {
  if (!language) return null;
  return voices.find(v => v.lang.toLowerCase() === language.toLowerCase()) || voices.find(v => v.lang.split('-')[0].toLowerCase() === language.split('-')[0].toLowerCase()) || null;
}
export function speechCapabilities(surface = window) {
  return {
    synthesis: !!(surface.speechSynthesis?.speak && surface.SpeechSynthesisUtterance),
    recognition: surface.SpeechRecognition || surface.webkitSpeechRecognition || null,
    secure: surface.isSecureContext === true
  };
}
export function words(text) {
  return (text.normalize('NFC').toLowerCase().replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu) || []).slice(0, 100);
}
export function compareSpeech(expected, transcript) {
  const a = words(expected),
    b = words(transcript);
  // Short-text LCS preserves order and duplicate-word counts; it is not phonetics.
  const matrix = Array.from({
    length: a.length + 1
  }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) matrix[i][j] = a[i] === b[j] ? matrix[i + 1][j + 1] + 1 : Math.max(matrix[i + 1][j], matrix[i][j + 1]);
  const matched = [],
    missing = [],
    extra = [];
  let i = 0,
    j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      matched.push(a[i]);
      i++;
      j++;
    } else if (matrix[i + 1][j] >= matrix[i][j + 1]) missing.push(a[i++]);else extra.push(b[j++]);
  }
  return {
    matched,
    missing: missing.concat(a.slice(i)),
    extra: extra.concat(b.slice(j)),
    expectedCount: a.length
  };
}
export const recognitionError = code => ({
  'not-allowed': 'Microphone permission was denied. Allow microphone access in your browser settings, then retry.',
  'service-not-allowed': 'Speech recognition is blocked by your browser or device policy.',
  'audio-capture': 'No microphone is available. Check your input device and browser settings.',
  'no-speech': 'No speech was detected. Try again in a quiet place.',
  'network': 'The browser speech service could not connect. Check your connection and retry.',
  'language-not-supported': 'Your browser does not support recognition for this language.',
  'aborted': 'Listening was cancelled. You can retry.'
})[code] || 'Speech recognition is unavailable right now. You can continue with text practice.';

export function speakText(text, language, rate = 1) {
  if (!text?.trim()) return { ok: false, message: "There is no text to pronounce." };
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    return { ok: false, message: "Text-to-speech is unavailable in this browser. Read the text instead." };
  }
  try {
    const synth = window.speechSynthesis;
    const voices = synth.getVoices?.() || [];
    const voice = matchingVoice(voices, language);
    if (!voice) {
      const languageName = {
        "en-US": "English",
        "hi-IN": "Hindi",
        "mr-IN": "Marathi",
        "es-ES": "Spanish",
        "fr-FR": "French",
        "de-DE": "German"
      }[language] || language;
      return {
        ok: false,
        message: `No ${languageName} speech voice is available in this browser. Install that language's speech voice in your device settings, or choose a language with an available voice.`
      };
    }
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang;
    utterance.rate = Math.min(1.5, Math.max(0.5, rate));
    utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
    return {
      ok: true,
      message: `Playing pronunciation with a ${voice.lang} voice.`
    };
  } catch {
    return { ok: false, message: "Audio playback could not start. Try again or continue with the written text." };
  }
}
