import test from 'node:test';
import assert from 'node:assert/strict';
import { compareSpeech, words, matchingVoice, speechLanguage, speechCapabilities, recognitionError, speakText } from '../src/voice/speech.js';
test('speech capability detection does not assume microphone or TTS support', () => {
  assert.deepEqual(speechCapabilities({}), {
    synthesis: false,
    recognition: null,
    secure: false
  });
  const Recognition = class {};
  assert.equal(speechCapabilities({
    webkitSpeechRecognition: Recognition,
    isSecureContext: true
  }).recognition, Recognition);
  assert.equal(speechLanguage('Hindi'), 'hi-IN');
  assert.equal(speechLanguage(undefined), null);
  assert.equal(speechLanguage('unknown'), null);
});
test('voice selection uses matching language only, with a regional fallback', () => {
  const voices = [{
    lang: 'en-US'
  }, {
    lang: 'es-MX'
  }, {
    lang: 'es-ES'
  }];
  assert.equal(matchingVoice(voices, 'es-ES'), voices[2]);
  assert.equal(matchingVoice(voices, 'es-AR'), voices[1]);
  assert.equal(matchingVoice(voices, 'hi-IN'), null);
});
test('word comparison ignores case and punctuation but preserves accents and Hindi marks', () => {
  assert.deepEqual(compareSpeech('Hola, Ana!', 'hola ana').missing, []);
  assert.equal(compareSpeech('नमस्ते। मेरा नाम आशा है।', 'नमस्ते मेरा नाम आशा है').matched.length, 5);
  assert.equal(compareSpeech('café', 'cafe\u0301').matched.length, 1);
  assert.equal(compareSpeech('sí', 'si').matched.length, 0);
  assert.deepEqual(words('I’m learning.'), ["i'm", 'learning']);
});
test('comparison reports missing and extra words with duplicates and order', () => {
  const result = compareSpeech('hello hello my name is Ana', 'hello my name Ana today');
  assert.deepEqual(result.matched, ['hello', 'my', 'name', 'ana']);
  assert.deepEqual(result.missing, ['hello', 'is']);
  assert.deepEqual(result.extra, ['today']);
  assert.equal(compareSpeech('one two', 'two one').matched.length, 1);
  assert.equal(compareSpeech('', '').expectedCount, 0);
  assert.equal(words('word '.repeat(1000)).length, 100);
});
test('speech errors use useful messages without raw browser details', () => {
  assert.match(recognitionError('not-allowed'), /permission was denied/);
  assert.match(recognitionError('network'), /could not connect/);
  assert.match(recognitionError('private internal error'), /continue with text/);
});

test('text-to-speech does not claim playback when a matching language voice is missing', () => {
  let spoken = false;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  class Utterance {
    constructor(text) { this.text = text; }
  }
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      SpeechSynthesisUtterance: Utterance,
      speechSynthesis: {
        getVoices: () => [{ lang: 'en-US' }],
        cancel() {},
        speak() { spoken = true; },
      },
    },
  });
  try {
    const result = speakText('नमस्कार', 'mr-IN');
    assert.equal(result.ok, false);
    assert.match(result.message, /No Marathi speech voice is available/);
    assert.equal(spoken, false);
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else delete globalThis.window;
  }
});
