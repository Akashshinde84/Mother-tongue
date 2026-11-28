# Phase 7: optional browser voice practice

## Evaluation and scope

The existing React/Vite lesson page is progressively enhanced with the browser Web Speech APIs. No paid speech API, API key, speech SDK, vector service, backend endpoint, dependency, database migration or collection change was introduced. Lessons, quizzes, saved progress, AI conversations and written exercises keep their existing behavior.

The [Web Speech API specification](https://webaudio.github.io/web-speech-api/) defines speech synthesis and recognition, including explicit consent for speech input. These APIs allow browser implementations to use local or server services. [MDN's SpeechRecognition documentation](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) describes recognition as limited availability and notes that some implementations send audio to a remote service. Therefore this application detects capabilities instead of assuming support from a browser name/version. It does not claim offline recognition, universal language support, or a local-only privacy guarantee.

## Where controls appear

Open an existing lesson at `/lessons/{id}`:

- Vocabulary terms have **Play pronunciation** buttons.
- Target-language examples have **Listen to example** buttons.
- **Listen, speak, and try again** offers a phrase selector, normal/slower replay, Stop playback, Start speaking/Retry speaking and Cancel listening.
- Practice phrases come from the lesson's actual examples and vocabulary, deduplicated and limited to 20 entries of at most 300 characters. Incomplete ellipsis templates are excluded from speaking comparisons; complete examples remain usable.

Teaching notes/translations are not incorrectly synthesized as the target language. This phase plays target words/examples, not a narrated audio course or audio recording of every explanation. Legacy lessons can use their catalog language name when no language code is present. Unknown languages show an unavailable notice and retain reading/written practice.

Locale mapping uses the existing catalog: English `en-US`, Hindi `hi-IN`, Marathi `mr-IN`, Spanish `es-ES`, French `fr-FR`, German `de-DE`. Actual capability depends on the device and browser, not catalog membership.

## Playback

`VoiceProvider` checks for `speechSynthesis` and `SpeechSynthesisUtterance`, loads voices and responds to `voiceschanged`. It chooses an exact language/region match first, then another installed voice in the same language. It never silently substitutes an unrelated-language default voice. No matching voice means disabled playback and an explanatory notice; the text stays available. Language packs/voices may need installation through the operating system or browser.

Playback begins only from an explicit click. Replay replaces the application's current utterance instead of growing a queue. Slow playback uses rate 0.8; normal uses 1. Utterances are limited to 2000 characters. Stop, error/end handlers and route cleanup release application playback state. Stale cancelled-utterance callbacks cannot reset a newer utterance. Starting microphone practice stops the application's playback so it is not intentionally recognized as the learner's speech.

## Microphone and recognition

The feature checks `SpeechRecognition` or `webkitSpeechRecognition` and requires a secure context (HTTPS or trusted localhost). It does not request microphone access on load, probe the microphone with a separate MediaRecorder/getUserMedia session, or silently start recording. A learner presses **Start speaking**, and the browser handles permission and its own microphone indicator.

The recognizer uses the target locale, a single noncontinuous session, final results only and one alternative. Capture is cancelled after 20 seconds if the browser has not ended it, on explicit cancellation, or on component/route cleanup. No automatic repeat or retry loop runs. Another request cannot start while the current recognition object is active. Playback and phrase selection are disabled during listening. A retry clears earlier feedback and begins only after another learner click.

Readable messages cover denied permission, policy/service blocking, missing microphone, no speech, network failure, unsupported recognition language and general startup failures. Browser-internal error messages are not exposed. Empty/no-final-result sessions remain unscored and invite another attempt or written learning. Unsupported browsers/insecure pages show a fallback notice, not a broken lesson.

Browsers can expose the interface yet fail for a particular language, device, network, permission, enterprise policy, or mobile environment. Interface detection is not a promise that recognition will succeed. Experimental on-device pack downloads and browser-specific configuration are not automatically invoked.

## Feedback and limitations

**This is transcription-based word matching, not phonetic pronunciation assessment.** It does not score accent, mouth/tongue position, timing, fluency, stress, intonation, intelligibility, or clinical speech characteristics. A matching transcript does not prove correct pronunciation; a mismatch may be a recognition error rather than a learner mistake. The UI states this before microphone use and beside feedback.

Comparison uses Unicode NFC, lowercase, punctuation-aware Unicode letter/mark/number tokens and normalized apostrophe variants. Accents/Devanagari marks remain meaningful. A short-text longest common subsequence compares words in order, preserving duplicates, and reports matched, missing/out-of-order and extra/out-of-order words. At most 100 tokens per side enter the comparison. There is no phonetic model, semantic equivalence, fuzzy spelling, accent stripping, translation matching, or number-word/digit conversion. For example, recognized `3` and written `three` do not automatically match. Dialect and regional voice differences can affect outcomes.

Transcription is capped at 2000 characters. Feedback shows counts and words, not a pronunciation grade. It is optional, ephemeral and unscored: it never completes lessons, submits quizzes, changes progress, adds AI usage or enters saved conversation memory. Replay plays the expected phrase, not the learner's recorded audio.

## Privacy, accessibility and retention

The application does not record an audio file, upload microphone audio to FastAPI/Anthropic, or persist transcripts to MongoDB/browser storage. The browser's own speech provider may receive audio for recognition and may use online services for synthesis; text/voice data processing by that provider is outside this application's control. This is disclosed before starting. Avoid sensitive text/speech if you do not want it processed by the browser's provider. No local-only or browser-provider-retention claim is made.

Voice state is held only in React memory and cleared on retry/phrase change/page departure. There is no new retention job, usage fee integration, environment variable, database write, automatic language-pack download, or automatic microphone consent flow.

Controls use native buttons/selects/checkboxes, explicit labels and phrase-specific accessible names, keyboard focus outlines, live status/error feedback, visible listening/cancellation states, wrapping layouts and 44px minimum action-button height. Audio is never necessary to navigate or complete existing learning. Speech results are rendered as text, not HTML. Real screen-reader/device behavior still needs manual validation.

## Verification and manual preview

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
npm run dev -- --host 127.0.0.1 --strictPort
# Open http://localhost:5173, sign in and open a lesson.
```

The normal backend/MongoDB are needed to load real authenticated lessons as before; speech itself uses no new backend API or provider credential. In a browser with a matching device voice, listen to a vocabulary word/example, replay slowly and stop. Start speaking, allow microphone access, say the expected phrase and inspect the transcript/word comparison; retry, cancel and navigate away. Repeat after denying microphone permission and on a browser/device without recognition or the needed playback voice. Test network/service failure and narrow mobile layouts. Verify written exercises and completion remain usable throughout.

Automated tests use jsdom and controlled fake browser speech objects; they validate supported/unsupported branches, final-result handling, language choice, permissions/errors, stale callbacks, capture timeout and cleanup. Pure algorithm tests cover punctuation, accents, Hindi, repeated/missing/reordered/extra words and token bounds. They do not establish real hardware capture, audible output, vendor service availability, multilingual recognition accuracy, mobile permissions, or phonetic quality. See PHASE_STATUS.md for final counts and verified limits.
