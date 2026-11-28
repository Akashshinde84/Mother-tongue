> Phase 8 update (2026-11-07): production hardening and security dependency upgrades are implemented. Current stack uses React 18/Vite 7/Router 7, updated FastAPI/Pydantic/MongoDB drivers and PyJWT HS256. Read PRODUCTION_READINESS.md, TEST_REPORT.md and the latest PHASE_STATUS.md entry; older stack/test descriptions below are historical. Live DB/index, Docker and provider verification remain release gates.

> Phase 7 update (2026-11-07): optional lesson/vocabulary/example playback and microphone transcription-based word practice are implemented with browser feature detection. See VOICE_FEATURES.md and the Phase 7 PHASE_STATUS.md entry. Voice feedback is unscored word matching, not phonetic assessment; no voice data is persisted by the app.

> Phase 6 update (2026-11-07): persistent owned conversations, safe legacy recovery, authenticated history/deletion APIs, server-owned bounded context, progress-aware tutoring and deterministic recommendations are implemented. CONVERSATIONS.md and the current PHASE_STATUS.md entry supersede earlier chat/history descriptions. Live MongoDB/provider verification remains unavailable.

> Phase 5 update (2026-11-07): async configurable Anthropic integration, bounded authenticated AI tools, persistent usage limits, frontend translation/grammar and enhanced tutor are implemented. Read AI_FEATURES.md and the Phase 5 PHASE_STATUS.md entry. Live provider access is unverified; no API key is configured.

> Phase 4 update (2026-11-07): structured multilingual curriculum, language preferences, filters, practice, post-submission review, scoped progress, and insert-only seeding are implemented. See PHASE_STATUS.md and CURRICULUM.md for current contracts and verified limits. Historical descriptions below may be superseded.

# AI Mother Tongue — Project Context

> Historical source snapshot. Phase 1 and Phase 2 have since changed authentication,
> quiz submission, progress, database lifecycle/index setup, frontend sessions, and
> tests. Read `PHASE_STATUS.md` for the current verified behavior and the pending
> live-database audit. In particular, hashing is fixed, public quizzes no longer
> expose answers, and new quiz submissions require an idempotency ID. Live indexes
> have not been installed because the configured MongoDB remains unavailable.

> Phase 3 has now redesigned the existing React interface and added landing/profile
> views, reusable UI components, responsive styles, and DOM-based interface tests.
> See `FRONTEND_PREVIEW.md` and the Phase 3 section of `PHASE_STATUS.md`. The source
> inventory and frontend descriptions below remain a historical baseline.

Analysis date: 7 November 2026. This report describes the source code present in this workspace, not a production deployment. Existing source files were not changed for this analysis.

## 1. Project overview

**AI Mother Tongue Learning Platform** is a small full-stack language-learning MVP. Its browser application supports account registration and login, reading lessons and vocabulary, marking lessons complete, answering multiple-choice quizzes, viewing aggregate progress, and sending messages to an AI tutor. The backend also exposes translation and grammar-correction endpoints, which have no corresponding frontend controls.

The frontend package is named `ai-mother-tongue-frontend`, version `0.1.0`. The README describes a five-day build. That is documentation organization, not evidence of completed testing or deployment.

## 2. Problem statement and objectives

Inferred from implemented behavior, the project aims to give learners one place to study a target language, practice through quizzes and AI messages, and track activity. Users supply a native language and a target language; these personalize the AI tutor prompt and appear on the dashboard.

Current scope is a demonstrable MVP rather than a comprehensive learning system. There is no formal requirements document, adaptive curriculum, proficiency assessment, or evidence of measured learning outcomes. Lessons are not automatically translated into the user's native language, and the lesson list is not personalized to the user's target language.

## 3. Technology stack

| Layer | Actual technologies and role |
| --- | --- |
| Browser UI | JavaScript ES modules, React 18, JSX, plain CSS, HTML5 |
| Routing | React Router DOM 6, `BrowserRouter`, declarative routes |
| Frontend tooling | Vite 5 and `@vitejs/plugin-react`; npm scripts |
| HTTP client | Axios with a bearer-token request interceptor |
| API server | Python, FastAPI, Uvicorn; async route functions |
| Validation/settings | Pydantic 2, pydantic-settings, email-validator, python-dotenv |
| Persistence | MongoDB through Motor's asynchronous client and PyMongo/BSON utilities |
| Authentication | python-jose JWTs, Passlib bcrypt hashing, FastAPI OAuth2 bearer extraction |
| AI integration | Anthropic Python SDK, synchronous Messages API calls |
| Tests | pytest-style tests using FastAPI `TestClient`/HTTPX |
| Packaging | Backend Dockerfile based on Python 3.12 slim |

There is no TypeScript, Redux, ORM, migration framework, vector database, local ML model, or frontend component library in the source. Python 3.12 is the Docker target and was used for the project-local environment during the preceding run setup. No Node version constraint or Python project metadata is declared.

## 4. Architecture and workflow

```text
Browser: React SPA
  -> shared Axios client -> FastAPI routers
                             -> Pydantic request validation
                             -> JWT/current-user dependency for protected routes
                             -> Motor -> MongoDB collections
                             -> Anthropic Messages API for AI routes
```

### Bootstrap and requests

1. `frontend/index.html` supplies the root element and loads `src/main.jsx`.
2. `main.jsx` mounts `App` inside React StrictMode and imports global CSS.
3. `App.jsx` defines navigation and routes. Its guard checks only whether a token exists in browser local storage.
4. `src/api/client.js` sends requests to a hardcoded local API origin and attaches the current token to every request when present.
5. `backend/app/main.py` creates FastAPI, installs CORS middleware, and mounts five router modules. Importing these modules initializes shared settings, the MongoDB client, and the optional Anthropic client.
6. Protected routes decode the JWT, read its subject, and fetch the current user from MongoDB on every request.

### Main user journey

Registration stores a password hash and profile, then the UI redirects to login. Login returns a token, which is stored locally before navigating to the dashboard. The dashboard independently fetches the current profile and progress. Lessons are fetched as a complete list. Opening a lesson displays its text and vocabulary. Clicking completion updates progress first, then navigates to that lesson's quiz. Quiz submission grades answers on the server and updates aggregate counters. Returning to the dashboard triggers fresh progress reads.

Chat maintains a message list in component state. Each send calls the backend with only the new message. The backend creates a language tutor prompt, calls Anthropic, writes the exchange to MongoDB, and returns a reply. Stored history is neither retrieved by the UI nor supplied to subsequent model calls.

## 5. Source folder structure

Generated dependencies, virtual environments, caches, lockfile contents, and build artifacts are excluded from the analysis below.

```text
/
|-- README.md                         Five-day walkthrough and proposed deployment
|-- PROJECT_CONTEXT.md                This code-based handoff report
|-- backend/
|   |-- Dockerfile                    Python container and Uvicorn command
|   |-- requirements.txt              Direct Python dependency pins
|   |-- .env.example                  Environment variable template; values omitted
|   |-- seed.py                       Destructive sample lesson/quiz seeder
|   |-- routers/                      Empty directory; not the API implementation
|   |-- tests/
|   |   `-- test_health.py             Four API smoke/integration tests
|   `-- app/
|       |-- __init__.py               Empty Python package marker
|       |-- main.py                   App, CORS, router registration, health routes
|       |-- config.py                 Settings class and singleton
|       |-- database.py               Shared client, database, five collections
|       |-- models.py                 Request/response schemas
|       |-- auth_utils.py             Password and token utilities/current user
|       `-- routers/
|           |-- __init__.py           Empty Python package marker
|           |-- auth.py               Registration, login, current profile
|           |-- lessons.py            Read lessons and record completion
|           |-- quiz.py               Retrieve quiz and grade submission
|           |-- progress.py           Aggregate progress response
|           `-- ai.py                 Tutor, translation, grammar endpoints
`-- frontend/
    |-- index.html                    HTML shell, title, root element
    |-- package.json                  Scripts and direct dependency ranges
    |-- vite.config.js                React plugin and development port
    `-- src/
        |-- main.jsx                  React entrypoint
        |-- App.jsx                   Navigation, auth guard, route table
        |-- index.css                 Shared layout and element styles
        |-- api/client.js             Axios instance and token injection
        `-- pages/
            |-- Register.jsx          Profile/password form
            |-- Login.jsx             Token acquisition
            |-- Dashboard.jsx         Profile and aggregate statistics
            |-- Lessons.jsx           Lesson cards
            |-- LessonDetail.jsx      Content/vocabulary and completion action
            |-- Quiz.jsx              Radio answers, submission, result
            `-- Chat.jsx              In-memory chat and send action
```

No root orchestration script, Compose file, CI workflow, hosting configuration, `.gitignore`, or `.dockerignore` was found in the inspected project inventory.

## 6. Feature implementation and working status

“Implemented” below means code exists; it does not imply a successful complete user journey.

| Feature | Code status | Verification/qualification |
| --- | --- | --- |
| Registration | UI and API implemented | Hashing fails with the dependency combination installed during setup; MongoDB also required |
| Login and profile | UI/API/token flow implemented | Missing-token rejection verified; actual account login not tested |
| Client route protection/logout | Implemented | Token presence only; logout removes local token and reloads login |
| Lessons/vocabulary | List/detail UI and public read API implemented | Requires populated MongoDB; end-to-end read not verified |
| Language/level filtering | Backend implemented | Exact-match query parameters; no UI filters |
| Lesson completion | Protected API and button implemented | Deduplicates lesson IDs but does not verify lesson existence |
| Quiz and grading | UI and API implemented | Correct answers exposed; repeated submissions counted; DB flow unverified |
| Dashboard progress | UI and API implemented | Average is raw correct-answer count per attempt, not a percentage |
| AI tutor | UI and protected API implemented | No configured key during preceding setup; provider/model success unverified |
| Translation | Protected API only | No frontend page/control; external call unverified |
| Grammar correction | Protected API only | Output format requested by prompt, not parsed or validated |
| Chat persistence | Insert implemented | No history retrieval, timestamps in stored records, or conversation memory |
| Health/root | Implemented | Direct TestClient checks returned 200 |
| Speech | Absent | Optional idea mentioned in README only |

## 7. Frontend functionality

### Routes

| Browser path | Component | Access behavior |
| --- | --- | --- |
| `/login` | `Login` | Public |
| `/register` | `Register` | Public |
| `/dashboard` | `Dashboard` | Token-presence guard |
| `/lessons` | `Lessons` | Token-presence guard |
| `/lessons/:id` | `LessonDetail` | Token-presence guard |
| `/quiz/:lessonId` | `Quiz` | Token-presence guard |
| `/chat` | `Chat` | Token-presence guard |
| Any other path | Redirect | Dashboard if token exists; otherwise login |

`Nav` shows Dashboard, Lessons, AI Chat, and Logout when a token exists. Public pages remain accessible while logged in. There is no shared authentication context, token refresh, token expiry inspection, or response interceptor that handles 401s.

`Register` collects name, email, password, native language, and target language as free text. Browser required fields and email input validation complement backend validation, but there is no client password-length rule. Both auth pages display the API's `detail` directly; FastAPI validation errors can be arrays of objects, which are unsuitable as direct React children and may cause rendering failures.

`Dashboard` issues two independent requests without error handlers. `Lessons` does not send the backend's optional filters and initially shows the empty-state message before loading resolves. `LessonDetail` and `Quiz` show loading until data exists but provide no explicit failure state. Completion and quiz submission have no error handling or in-flight disabling.

`Quiz` initializes all answers to `-1`, allows unanswered submission, and keeps the submit button active after a result. `Chat` blocks whitespace-only messages, appends user messages immediately, clears the input, and shows a generic failure bubble on error. Sending is not disabled while a request is pending, so overlapping requests can produce replies out of order and an inaccurate single loading flag. Refreshing or leaving the page clears displayed chat.

CSS uses a centered, maximum-width container and global styles for inputs, buttons, cards, navigation, and chat bubbles. The broad input selector also styles quiz radio inputs with full width and text-field spacing. There are no explicit responsive breakpoints, accessibility audit, UI tests, or internationalization framework.

## 8. Backend functionality and API contract

All paths below are relative to the API origin. Authentication is a bearer JWT where marked. Request bodies are JSON, including login; this is not an OAuth2 password-form login implementation.

| Method/path | Auth | Input | Output/behavior |
| --- | --- | --- | --- |
| `GET /` | Public | None | Service label and `status` |
| `GET /api/health` | Public | None | Static healthy status; no dependency checks |
| `POST /api/auth/register` | Public | `name`, `email`, `password`, `native_language`, `target_language` | `UserOut`; checks duplicate email then inserts hashed password; duplicate returns 400 |
| `POST /api/auth/login` | Public | `email`, `password` | `access_token`, `token_type`; invalid credentials return 401 |
| `GET /api/auth/me` | Required | Bearer token | Current `UserOut` |
| `GET /api/lessons` | Public | Optional `language`, `level` query parameters | Full array of lessons, including content/vocabulary; no pagination |
| `GET /api/lessons/{lesson_id}` | Public | BSON ObjectId string | `LessonOut`; missing lesson returns 404 |
| `POST /api/lessons/{lesson_id}/complete` | Required | Path string | Adds ID to completion set; returns message; no existence check |
| `GET /api/quizzes/{lesson_id}` | Public | Lesson ID string | `QuizOut`, including each `correct_index`; missing quiz returns 404 |
| `POST /api/quizzes/submit` | Required | `quiz_id`, `answers` integer array | `score`, `total`, `passed`; 404 if absent, 400 if answer count mismatches |
| `GET /api/progress/me` | Required | None | `lessons_completed`, `quizzes_taken`, `average_score`; zeros if no document |
| `POST /api/ai/chat` | Required | `message` | `reply`, generated response `timestamp`; inserts exchange after provider response |
| `POST /api/ai/translate` | Required | `text`, `target_language` | `translation` string |
| `POST /api/ai/grammar` | Required | `text` | `result` string |

FastAPI also supplies generated `/docs`, `/redoc`, and `/openapi.json`. Most unspecified successful routes use the default 200 response, including registration. Pydantic handles malformed request bodies with validation errors. Missing bearer tokens return 401. Invalid tokens are caught as JWT errors, but invalid ObjectId strings are not consistently caught.

CORS permits the configured frontend origin plus two hardcoded local origins, allows credentials, and permits all methods and headers. No middleware implements rate limits, structured audit logs, request IDs, or broad exception translation. MongoDB exceptions generally propagate as server errors.

## 9. Database structure

These are inferred application document shapes, not enforced MongoDB schemas. MongoDB supplies `_id` ObjectIds. Related entity IDs are otherwise stored as strings. No indexes, validators, migrations, or foreign-key enforcement are defined.

| Collection | Fields written/read by the application |
| --- | --- |
| `users` | `_id`; `name`, `email`, `password` (hash, not plaintext by design), `native_language`, `target_language` |
| `lessons` | `_id`; `title`, `language`, `level`, `content`, `vocabulary` array of strings |
| `quizzes` | `_id`; `lesson_id` string; `questions` array of objects containing `question`, `options` string array, `correct_index` integer |
| `progress` | `_id`; `user_id` string; optional `completed_lessons` string array; `quizzes_taken` integer; `total_score` accumulated raw correct-answer count |
| `chat_history` | `_id`; `user_id` string, `message`, `reply`; no stored timestamp or conversation ID |

Intended relationships: one profile to one progress record and many chat records; one lesson to a quiz through `lesson_id`. These cardinalities are conventions rather than unique constraints. Completion uses `$addToSet`, with `$setOnInsert` to initialize counters for new records. Quiz submission may create a progress document without a completion array; the reader handles that with defaults.

`backend/seed.py` deletes **all** lesson and quiz documents, then inserts one beginner Spanish greetings lesson and one two-question quiz. It does not clear users, progress, or chat history. Rerunning it creates new IDs and can leave prior completion references stale. It is not an additive or production-safe migration. The analysis did not run it.

## 10. Important classes and functions

| File | Components | Responsibilities |
| --- | --- | --- |
| `backend/app/config.py` | `Settings`, `settings` | Typed configuration loaded from environment and relative `.env` file |
| `backend/app/database.py` | `client`, `db`, collection handles, `get_db()` | Shared Motor client/database; helper currently unused by routes |
| `backend/app/auth_utils.py` | `hash_password`, `verify_password`, `create_access_token`, `get_current_user` | Hashing, JWT expiry/signing, token decoding and user lookup |
| `backend/app/models.py` | `UserRegister`, `UserLogin`, `UserOut`, `Token` | Auth input/output; email validation and registration password minimum |
| `backend/app/models.py` | `LessonOut`, `QuizQuestion`, `QuizOut`, `QuizSubmission`, `QuizResult` | Lesson and quiz contracts; public quiz schema includes answers |
| `backend/app/models.py` | `ChatMessage`, `ChatReply`, `TranslateRequest`, `GrammarCheckRequest`, `ProgressOut` | AI contracts; `ProgressOut` is defined but unused and includes a field not returned by the progress route |
| `backend/app/routers/auth.py` | `user_helper`, `register`, `login`, `get_me` | Serializes user IDs, omits password from responses, handles auth routes |
| `backend/app/routers/lessons.py` | `lesson_helper`, `list_lessons`, `get_lesson`, `complete_lesson` | Lesson serialization/filtering/read and completion upsert |
| `backend/app/routers/quiz.py` | `quiz_helper`, `get_quiz_for_lesson`, `submit_quiz` | Quiz serialization, retrieval, grading, progress updates |
| `backend/app/routers/progress.py` | `my_progress` | Computes completion count and mean raw quiz score |
| `backend/app/routers/ai.py` | `ask_claude`, `chat`, `translate`, `grammar_check`, `MODEL` | Provider call, prompts, reply extraction and chat logging |
| `backend/seed.py` | `seed` | Clears/repopulates demonstration content |
| `frontend/src/App.jsx` | `isAuthed`, `ProtectedRoute`, `Nav`, `App` | Token-presence checks, navigation, route definitions |
| `frontend/src/pages/*.jsx` | Named page components and local handlers | Each page owns its own request/state lifecycle |

`LessonOut.level` is a string with a comment describing expected levels, not an enum. AI inputs have no nonempty or maximum-length constraints. Quiz schemas do not constrain option count, answer range, or nonzero question count. `ProgressOut` is not applied as a response model.

## 11. Algorithms, models, and integrations

### Authentication

Passlib is configured with bcrypt. JWT creation copies the supplied payload, adds an expiry using UTC time and configured duration, and signs it with the configured algorithm/secret. Login places the user ID in `sub`. Verification decodes it and retrieves the user by ObjectId. There is no refresh token, revocation list, session table, reset-password flow, email verification, or role authorization.

The OAuth2 bearer dependency advertises the login URL in OpenAPI, but the route accepts JSON rather than the form submission expected by Swagger's OAuth2 password authorization flow. Manual bearer/API requests match the actual code; the generated authorization dialog may not.

### Quiz scoring and progress

For each question, an exact integer match between the submitted option index and stored `correct_index` adds one point. Complexity is linear in question count. A quiz passes when `score / total >= 0.6`. Unanswered `-1` choices normally score zero. No penalty, weighting, normalization, or adaptive selection exists.

Progress uses the length of unique completed lesson IDs. Its average equals accumulated correct-answer counts divided by attempts, rounded to two decimal places. Quizzes of different lengths are therefore not directly comparable. Quiz counter updates use read-then-`$set`, which can lose updates during concurrent submissions.

### AI integration

`backend/app/routers/ai.py` hardcodes `MODEL` to `claude-sonnet-5`. This is a source literal, not a verified claim that the identifier is available or supported. The comment asserting model currency is not external verification. No provider call was made during this analysis.

The shared helper calls `client.messages.create` with a system prompt, one user message, and a maximum output budget of 500 tokens. It concatenates text blocks from the returned content. Chat requests short, gentle tutoring in the target language, with native-language hints. Translation requests translation-only output. Grammar requests a corrected sentence and one-sentence explanation in a text format. These are prompt instructions, not output guarantees.

The SDK client is synchronous despite async route declarations, so network calls block the event loop. A missing client/key yields HTTP 500; caught provider `APIError`s yield 502 including the error description. There is no application-level streaming, memory, retrieval augmentation, embeddings, fine-tuning, custom training, output validation, cost tracking, or explicit retry/timeout policy. Any SDK defaults are not configured by this project.

## 12. Installation and execution

Prerequisites: Python 3.12 (matching Docker), a usable Node.js/npm installation, and reachable MongoDB. AI endpoints additionally require an Anthropic key and an accessible model. Use separate terminals from the project root.

### Backend on Windows PowerShell

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Configure the local environment file privately before use.
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

The settings file path is relative to the working directory; start in `backend` when relying on `backend/.env`. Shell activation is optional when using the explicit interpreter path. If virtual-environment creation/pip fails due to execution restrictions, resolve the environment restrictions rather than editing application code.

The declared requirements currently allow an incompatible bcrypt release; see the confirmed hashing failure below. Installation and successful API startup alone do not establish working registration.

Optional demonstration seeding, only against a disposable database because it deletes lesson/quiz collections:

```powershell
cd backend
.\.venv\Scripts\python.exe seed.py
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`; API documentation is at `http://localhost:8000/docs`. The frontend currently calls `http://localhost:8000` directly. Prefer the localhost frontend origin with existing CORS settings; using another hostname requires matching configuration.

`npm run build` creates a production frontend build; `npm run preview` serves the build locally. There is no combined start command. A development run in the preceding conversation verified that the frontend served HTTP 200 and the API health endpoint returned healthy; that did not verify database-backed or AI functionality.

## 13. Environment variables

Names only; no configuration values, credentials, or private environment-file contents are reproduced.

| Name | Used by |
| --- | --- |
| `MONGO_URI` | MongoDB connection |
| `MONGO_DB_NAME` | Database selection |
| `JWT_SECRET` | Token signing/verification |
| `JWT_ALGORITHM` | JWT algorithm configuration |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry duration |
| `ANTHROPIC_API_KEY` | Anthropic client initialization |
| `FRONTEND_ORIGIN` | Backend CORS origin |

All seven are represented by settings fields in `backend/app/config.py` and names in the example template. `VITE_API_URL` is suggested in README but is **not implemented or read** by the frontend. The AI model is also not configurable through an environment variable.

The settings module supplies defaults, including an insecure development signing-secret fallback; values are intentionally omitted here. Production configuration must supply its own secret. There is no explicit startup validation requiring database connectivity or an AI key.

## 14. Dependencies and requirements

### Direct frontend declarations (`frontend/package.json`)

| Dependency | Declared range |
| --- | --- |
| `axios` | `^1.7.2` |
| `react` | `^18.3.1` |
| `react-dom` | `^18.3.1` |
| `react-router-dom` | `^6.24.0` |
| `@vitejs/plugin-react` (development) | `^4.3.1` |
| `vite` (development) | `^5.3.1` |

Scripts are `dev` (`vite`), `build` (`vite build`), and `preview` (`vite preview`). No test, lint, formatting, or typecheck scripts are defined. A package lock exists following the preceding install; generated lockfile contents and transitive dependency inventory were excluded from this review.

### Direct backend pins (`backend/requirements.txt`)

```text
fastapi==0.111.0
uvicorn[standard]==0.30.1
motor==3.4.0
pymongo==4.7.2
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
python-multipart==0.0.9
pydantic==2.7.1
email-validator==2.2.0
pydantic-settings==2.2.1
python-dotenv==1.0.1
httpx==0.27.0
anthropic==0.28.0
```

Top-level pins do not lock all transitive dependencies. In particular, bcrypt is selected transitively rather than pinned independently. `pytest` is required to use the test suite but is not declared in this requirements file. `python-multipart` is installed although login currently uses JSON rather than form parsing. There is no separate development requirements file or Python lockfile in the source inventory.

## 15. Bugs, limitations, and missing work

### Confirmed by direct execution during this analysis

- **Password hashing fails in the installed environment.** Calling `hash_password` with a short synthetic password raised an error while Passlib initialized its bcrypt backend. The preceding installation selected bcrypt 5.0.0 with Passlib 1.7.4; output included missing bcrypt version metadata and a 72-byte error during Passlib's internal compatibility check. This prevents the intended registration hashing path in that environment. The analysis did not change dependencies or source to fix it.
- Root and health responses succeed even without a working database because they do not query MongoDB. They must not be treated as readiness checks.

### Defects/risk visible directly in code

- Public quiz responses expose `correct_index`, defeating answer secrecy despite server-side grading.
- Malformed ObjectId strings in lesson retrieval, quiz submission, or a signed token's subject can raise uncaught exceptions instead of a controlled client error.
- Lesson completion accepts arbitrary strings and nonexistent lesson IDs, allowing completion counts to be inflated.
- Empty quiz documents cause division by zero. Answer values and stored correct indexes lack range validation.
- Unlimited repeated quiz submissions increase attempt counters. No attempt records or deduplication exist.
- Read-modify-write quiz counters are not atomic; concurrent submissions can overwrite totals.
- Duplicate email protection is an application check without a unique index, allowing races. Progress also lacks a unique user index.
- Tokens persist in local storage and are accessible to injected browser scripts. Client guards do not detect expiry, and no centralized 401 recovery is implemented.
- Registration validation errors can reach React as object arrays instead of displayable strings.
- Synchronous AI calls block async processing. Prompt instructions alone do not ensure grammar/translation response format.
- A chat provider response can be lost to the client if subsequent database logging fails. Stored exchanges have no timestamp or retrieval route.
- Backend configuration is instantiated on import; configuration changes require process restart. Database client lifecycle/close handling is absent.
- Hardcoded frontend API URL prevents configuration-only deployment to a remote API. BrowserRouter hosting also needs an SPA fallback.
- No pagination, input size limits, rate limiting, login throttling, or dedicated database error handling exists.
- The Dockerfile copies the entire backend context; no `.dockerignore` was found to exclude local secrets, caches, or environments when building an image.
- Broad input CSS is unsuitable for radio buttons; labels are generally not explicitly linked through `htmlFor`/IDs.

### Implemented versus planned or absent

The README's checked feature list describes code availability, not proven operational status. Translation and grammar cannot be demonstrated through the current frontend. Speech is explicitly an optional README proposal. Streaks/history review are mentioned as future possibilities but not implemented. Production hosting is suggested, not established.

Other absent capabilities include profile editing, password reset, administrative content management, account deletion, lesson authoring APIs, progress reset, detailed attempt history, structured language catalogs, adaptive recommendations, pronunciation assessment, and curriculum expansion beyond the one seeded Spanish lesson. These are possible extensions, not promised requirements.

## 16. Testing and deployment status

### Tests present

`backend/tests/test_health.py` defines four tests:

1. Root returns 200 and an OK status.
2. Health returns 200 and the expected body.
3. Public lessons returns a list.
4. Current-user route without a token returns 401.

The lessons test performs a real MongoDB read without fixtures or mocks. The suite is therefore not isolated and cannot fully pass in an environment without a reachable database. There are no tests for valid authentication, password hashing, duplicate users, completion validation, grading, concurrency, progress calculation, or AI behavior. No frontend tests or CI pipeline were found.

During this analysis, direct `TestClient` calls verified root (200), health (200), and missing-token current-user access (401). A separate synthetic hashing check failed as described above. The full pytest suite, frontend production build, browser end-to-end flow, database integration, and live provider integration were **not run** during this report. No data was seeded or user records created. The preceding run setup found no local MongoDB listener and no configured AI key; this is a setup observation, not a statement about future environment state.

To run the existing tests after preparing dependencies and a disposable database:

```powershell
cd backend
.\.venv\Scripts\python.exe -m pip install pytest
.\.venv\Scripts\python.exe -m pytest
```

### Deployment artifacts and claims

`backend/Dockerfile` installs requirements into Python 3.12 slim, copies the backend, exposes port 8000, and starts Uvicorn on all interfaces with a fixed port. It does not provide database hosting, seed execution, a dependency-aware health check, or a dynamic hosting-platform port override.

README proposes Render for the backend, Vercel for the frontend, and MongoDB Atlas for persistence. No deployment URL, deployment manifest, infrastructure code, published build, or confirmed hosted environment was found. Before deployment, configure a real signing secret and database, reconcile frontend API configuration and CORS, configure SPA rewrites, validate the provider model, and ensure build context excludes private environment files. Deployment was not performed as part of this analysis.

## 17. Suggested development priorities

1. **Restore and prove authentication:** select compatible hashing dependencies or migrate hashing implementation, test hash/verify, and add isolated registration/login tests. Keep secrets out of commits and image contexts.
2. **Protect quiz correctness:** remove answer indexes from public response schemas, validate IDs and answer ranges, reject empty quizzes, and verify lesson existence before completion.
3. **Make progress reliable:** use atomic counter increments and unique indexes; decide whether progress means raw points or normalized percentages; store individual attempts if analytics are needed.
4. **Improve failure handling:** add safe API error responses, frontend loading/error states, normalized validation messages, submit disabling, and centralized expired-session handling.
5. **Make AI behavior explicit:** validate the configured model against the actual provider environment, make model selection configurable, use asynchronous requests, and add bounded requests, structured outputs, and mocked provider tests.
6. **Complete product flows deliberately:** add translation/grammar UI if desired; implement history retrieval and timestamps before advertising persistent conversations; supply conversation context only after defining retention and size limits.
7. **Improve reproducibility and delivery:** declare test dependencies, lock compatible versions, add source exclusion files and CI, parameterize the frontend API origin, and verify container/build/SPA deployment behavior.
8. **Expand learning content and usability:** add language/level filters, seed content safely without deleting existing lessons, improve radio styling and accessible labels, then consider speech and personalized curricula.

For the next assistant: treat the source paths above as authoritative, preserve the distinction between code presence and verified behavior, and start with the confirmed hashing incompatibility and quiz answer exposure before adding new features.
