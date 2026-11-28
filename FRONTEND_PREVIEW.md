# Phase 3 frontend preview

The existing React/Vite application has been redesigned locally. It has not been published or deployed. No backend API contract or database data was changed in Phase 3.

## Open the app

The existing development server returned HTTP 200 at `http://localhost:5173` during verification. Open that address, then refresh to load the current design.

If the server is not running, use Windows PowerShell:

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

Use the Vite Local URL. Port 5173 is deliberate because the backend already allows that frontend origin. If it is occupied, reuse or stop the previous development-server terminal before starting another instance.

The API origin remains configurable through `VITE_API_URL`. Without an override, the app uses the original local backend origin. To use a different backend for this PowerShell session:

```powershell
$env:VITE_API_URL = 'http://localhost:8000'
npm run dev -- --host 127.0.0.1 --strictPort
```

Use only a public API origin in frontend configuration. Private credentials never belong in `VITE_` variables.

## Pages to review

| Address | What to review |
| --- | --- |
| `/` | New public introduction, custom multilingual illustration, how-it-works section, toolkit, and calls to action |
| `/login` | Accessible labels, password visibility, pending state, account-created and session-expired notices |
| `/register` | Existing five-field registration flow, browser validation, normalized API errors, success redirect |
| `/dashboard` | Personalized greeting and language, actual completion/quiz counters, average percentage, course suggestions, progress indicator |
| `/lessons` | Course cards, real language/level filters, search, no-match state, empty library state |
| `/lessons/<actual-lesson-id>` | Actual lesson content and vocabulary, completion action, quiz navigation, tutor link |
| `/quiz/<actual-lesson-id>` | One question at a time, native radio groups, Previous/Next navigation, answer progress, server result, explicit new attempt |
| `/chat` | Starter prompts, serialized sends, typing state, error recovery, multiline composer, AI response display |
| `/profile` | Actual registered account details, clearly disclosed read-only account fields, larger reading text/reduced-motion preferences |
| `/courses`, `/settings` | Convenience aliases for the existing lessons page and profile preferences |

Authenticated pages retain the existing session guard. Follow the lesson links returned by the API instead of inventing IDs. Unknown routes provide a recovery page.

Account profile details are read from `/api/auth/me`. There is no backend profile-update/password-change endpoint, so the interface does not pretend to save account edits. Reading settings save only in this browser. Course-level completion percentages, streaks, daily targets, study times, and historic charts are not fabricated: the current APIs do not supply them.

The dashboard displays a dash before any percentage-scored attempt exists, rather than inventing an average. Legacy attempts remain identified as excluded from the percentage average. The lesson-completion progress indicator uses the API completion count and the current actual lesson-library size.

## Responsive and keyboard review

In Chrome or Edge Developer Tools, use the device toolbar to review these viewport sizes:

- **Mobile:** 360 × 800 and 390 × 844. Check stacked content, the navigation disclosure, visible form labels, full quiz options, and the chat composer.
- **Tablet:** 768 × 1024. Check two-column lesson cards, compact learning layouts, and natural text wrapping.
- **Desktop:** 1280 × 800 and 1440 × 900. Check the sidebar, dashboard columns, course cards, and tutor side panel.

Check for horizontal overflow, overlapping text, clipped focus outlines, and long account/course names. Test at 200% browser zoom as well. Avoid publishing screenshots containing real account names/email addresses without redaction.

Keyboard checks:

1. Tab from the top of the page and activate “Skip to content”/“Skip to form.”
2. Navigate all links, form fields, password visibility controls, and submit actions with Tab/Enter.
3. On mobile, open navigation, press Escape, and verify focus returns to its toggle.
4. In quizzes, use native radio keyboard navigation and the Previous/Next controls. Submit only after answering every question.
5. In chat, Enter sends and Shift+Enter adds a line; composition events do not send prematurely.
6. Save reading preferences, navigate to a lesson/chat, and confirm the larger text/reduced-motion behavior.

## Verification performed

- `npm test`: **17 passed**. Includes DOM-based React navigation/form/API-flow tests and session tests.
- `npm run build`: **passed**, 111 modules transformed.
- Backend regression suite: **44 passed**, no backend application changes.
- HTTP preview: root, landing module, and profile module returned **200** on the existing server.
- Responsive CSS contract checks verify mobile/tablet breakpoints, reduced-motion support, and fixed-size radio controls excluded from full-width text-input styling.

DOM tests use synthetic responses only inside `frontend/tests/interface.test.js`; production pages have no demo-data mode or fallback statistics. DOM simulation verifies behavior, not actual browser layout. It cannot certify viewport rendering, contrast ratios, or screen-reader announcements.

## Explicit limits

No screenshots were captured. The browser automation host was unavailable, and the native Chrome fallback ended because Computer Use could not determine the current browser URL confidently enough to enforce policy. No alternate browser-control method was used after that block. The responsive/browser-rendered checks above remain manual verification instructions, not claimed passes.

Live account/learning flows still require the Phase 2 MongoDB audit/index setup and valid private backend configuration. AI replies require the provider configuration. When those services are unavailable, the UI shows actual errors rather than sample learning data. See `PHASE_STATUS.md` for the full phase record and migration boundary.


## Phase 4 preview additions

With MongoDB configured and starter content installed using CURRICULUM.md, register with native/target catalog selections. In Profile, change languages and verify earlier progress remains. Courses defaults to the target; try search, all languages, all three level filters, and completed-only. Level cards show actual scoped API counts, including zero-content paths. Open a starter lesson to check vocabulary meanings, examples and unscored practice. Complete it twice to confirm completion counts once. Submit the quiz to reveal percentage and answer explanations, then start a deliberate new attempt. Returning to the dashboard shows target-language lesson completion and account-wide quiz statistics.

Teaching notes use English. There is no new intermediate/advanced starter content. Current Phase 4 verification uses jsdom/API fixtures and a production build; visual layout and a live persistent-data journey were not browser-verified. MongoDB was unreachable; no real seeding was performed.


## Phase 5 AI tools

Authenticated routes: `/chat`, `/translate`, `/grammar`; all are linked in sidebar and AI tool navigation. Tutor adds a learning-level selector and bounded recent context. Translation provides automatic or explicit source and a target-language selection. Grammar provides writing language and level, then displays corrected text separately from explanation. Both writing tools support copying, loading, readable errors, draft preservation and prevention of overlapping submits. Editing input clears the old result.

Use AI_FEATURES.md for private provider configuration and usage limits. No key/model access has been live-verified. With missing configuration, a safe availability message/error is expected; do not substitute invented keys. The frontend tests use fixtures and are not screenshots or live translations. When services are configured, review keyboard navigation, the clipboard permission fallback, long multilingual output wrapping, and the existing 480/760/980px responsive layouts. Browser cancellation may not cancel a provider request already in progress.


## Phase 6 persistent tutor preview

On `/chat`, send a message, refresh, and confirm the saved transcript returns. Select an earlier conversation, choose New chat to create an empty draft, and send its first message to persist it. Load older conversations using the cursor control. Check recovered legacy labels/estimated timestamps. Delete offers an explicit confirmation and cancel control; deleting one conversation must leave others and lesson/quiz progress intact. Switch your profile target: new chats and recommendation cards follow it, while an existing conversation keeps its original target. Recommendations appear on both dashboard and tutor with server-derived reasons.

Transcripts stay on the server until explicitly deleted; only the selected conversation ID is saved in this browser. The provider sees at most three recent exchanges, not the whole transcript. Live preview still requires MongoDB and privately configured Anthropic access. jsdom tests verify refresh-equivalent remount, selection/new-chat, confirmed deletion, context IDs and recommendations using fixtures; no screenshot or live-persistence result is claimed. See CONVERSATIONS.md for exact retention/deletion and legacy-copy rules.


## Phase 7 optional voice preview

Open a real lesson. Vocabulary terms and examples have pronunciation playback buttons; Listen, speak, and try again selects short target-language phrases. Try normal/slower replay, Stop playback, microphone permission allow/deny, recognized-word comparison, Retry speaking and Cancel listening. Navigate away while listening to check cleanup. Repeat without browser speech support or without a matching installed language voice; lesson reading, written exercises and completion must still work.

Use HTTPS or localhost for microphone practice. Browsers may send audio/text through their own online speech services; the app does not save or upload audio/transcripts. Word comparison is unscored and does not measure phonetic correctness. Real device/microphone/audible playback remain manual checks; 41 frontend tests use jsdom/mock browser speech and pure word-comparison tests. See VOICE_FEATURES.md for exact limits, algorithm and fallback behavior.


## Phase 8 production verification

The frontend now uses audited Vite 7/Router 7 with retained React 18/routes. Run `npm test`, `npm run verify:build`, then `npm run test:e2e` from frontend. The last command uses installed Edge locally or a Playwright Chromium channel configured for CI, serves compiled output on 127.0.0.1:4179, and mocks all APIs with synthetic data. It validates actual registration/login/lesson/quiz/AI writing/history screens, three responsive widths, and axe checks on eleven page states. It does not use live MongoDB/Anthropic accounts or activate a real microphone. Tests now include corrected text contrast, production URL/secrets guards, timeouts and recoverable rendering errors.

The production API defaults to same-origin `/`; configure a real reverse proxy for `/api`, or set only `VITE_API_URL` to an explicit HTTPS API origin. Do not serve the development server as production. Backend settings/logging/container configuration and unresolved live-release gates are documented in PRODUCTION_READINESS.md. Final executed counts/results are in TEST_REPORT.md; CI/Nginx/Docker runtime are not claimed verified merely because configuration files exist.
