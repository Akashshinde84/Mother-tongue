# AI Mother Tongue

A full-stack language-learning application combining structured lessons, practical quizzes, optional voice practice, and a personalized AI tutor.

Built with **React 18 · FastAPI · MongoDB · Anthropic**. Learning progress and conversations persist in MongoDB rather than browser-only state.

## The problem

Language learners often switch between disconnected vocabulary lists, translation tools, and chat interfaces. AI Mother Tongue brings these activities into one workflow: choose a target language, study a short lesson, practice, receive feedback, and continue with recommendations informed by saved progress.

Native-language preferences guide tutoring prompts. They do not imply that every lesson or interface is translated into that language.

## Features

- **Accounts and sessions:** registration, login, profile and language preferences, token revocation on logout, and expired-session handling.
- **Structured learning:** searchable lessons filtered by language and level, vocabulary, examples, explanations, and practice exercises.
- **Server-graded quizzes:** hidden answer keys, percentage scores, explanations after submission, deliberate retries, and idempotent submission handling.
- **Persistent progress:** completed lessons, quiz averages, level summaries, and explainable lesson recommendations.
- **AI tools:** contextual tutoring, translation, and grammar correction with explanations and copy controls. Calls have timeouts, bounded context, and usage limits.
- **Conversation history:** authenticated retrieval, refresh restoration, conversation selection, new chats, and owner-controlled deletion.
- **Optional voice practice:** browser text-to-speech and speech recognition, word-match feedback, and accessible fallbacks.
- **Responsive interface:** landing, authentication, dashboard, lessons, quiz, tutor, writing tools, and profile screens with loading, empty, and failure states.

### Curriculum and scope

The bundled curriculum contains **six beginner lessons and six quizzes across English, Spanish, and Hindi**, with two lessons per language. The catalog also lists Marathi, French, and German; catalog availability does not imply bundled content. Intermediate and advanced filters exist, but no starter lessons at those levels are included. Teaching explanations are in English.

Speech recognition compares recognized words with expected text; it does **not** assess phonetic pronunciation, accents, or fluency. Browser speech services may require internet access. AI tools require a separately configured Anthropic account and model; the application remains usable without AI.

## Preview

![Desktop landing page](docs/screenshots/landing-desktop.png)

<details>
<summary>Mobile interface</summary>

<img src="docs/screenshots/landing-mobile.png" alt="Actual landing page at a mobile viewport" width="320">

</details>

These captures show the actual compiled frontend. The landing page requires no account or synthetic learner progress. See [capture instructions](docs/screenshots/README.md).

## Technology

| Layer | Implementation |
| --- | --- |
| Frontend | React 18, React Router 7, Axios, JavaScript, CSS |
| Build and browser testing | Vite 7, Node test runner, jsdom, Playwright, axe-core |
| Backend | Python 3.12, FastAPI, Uvicorn, Pydantic 2 |
| Database | MongoDB, asynchronous Motor client, PyMongo/BSON |
| Authentication | PyJWT with HS256, Passlib with bcrypt/bcrypt_sha256 compatibility |
| AI | Anthropic asynchronous Messages API; explicitly configured model |
| Verification and delivery | pytest, mongomock, pip-audit, npm audit, Dockerfile, GitHub Actions |

Dependency requirements live in [requirements.txt](backend/requirements.txt), [requirements-dev.txt](backend/requirements-dev.txt), and the frontend [manifest](frontend/package.json) and [lockfile](frontend/package-lock.json). Use Node **22.19.0** for the documented workflow; the frontend requires `^20.19.0 || >=22.12.0`.

## Architecture

```mermaid
flowchart LR
    Learner[Browser learner] --> UI[React SPA / Vite build]
    UI -->|Axios / bearer JWT| API[FastAPI routers]
    API --> Guards[Validation / ownership / rate limits]
    Guards --> DB[(MongoDB)]
    Guards --> AI[Bounded asynchronous AI service]
    AI --> Provider[Anthropic Messages API]
    UI -. optional .-> Speech[Browser Web Speech APIs]
```

```mermaid
flowchart TD
    Account[Register / log in] --> Preferences[Native and target language]
    Preferences --> Lessons[Search by language and level]
    Lessons --> Practice[Read / vocabulary / practice / optional voice]
    Practice --> Complete[Record lesson completion]
    Complete --> Quiz[Submit quiz answers]
    Quiz --> Grade[Server grades and stores percentage attempt]
    Grade --> Progress[Progress and recommendations]
    Progress --> Lessons
    Preferences --> Tutor[AI tutor / translation / grammar]
    Tutor --> History[Owned saved conversations]
    History --> Tutor
```

Grading and progress updates run on the server. Atomic MongoDB updates and attempt identifiers prevent accidental double-counting. Tutor context uses bounded server-owned history, not authoritative memory supplied by the browser. No vector database is used.

### Repository layout

```text
backend/
  app/                 Configuration, database lifecycle, services, models
    routers/           Authentication, catalog, learning, progress, AI/history
  tests/               Isolated API, security, provider, and persistence tests
  audit_database.py    Read-only audit; explicit index installation option
  seed.py              Validated insert-only curriculum installer
  Dockerfile           Non-root production API image
frontend/
  src/components/      Shared layouts, controls, learning and voice components
  src/pages/           Routed learning and account screens
  src/api/             Configurable client and session/error handling
  src/voice/           Optional browser speech integration
  tests/               Node/jsdom unit, component, and integration tests
  e2e/                 Production-browser tests with synthetic API fixtures
deploy/                Illustrative reverse-proxy configuration
docs/                  Screenshots and contributor/development documentation
.github/workflows/     Automated verification; no automatic deployment
```

## Local setup

Prerequisites: **Python 3.12**, **Node 22.19.0 with npm**, and a reachable **MongoDB** instance. MongoDB may be local or privately configured Atlas. No account, database credential, or API key is bundled.

These are Windows PowerShell commands, starting at the repository root. Keep existing private configuration; copy examples only when the destination does not exist.

### Backend

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip==26.3
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `backend/.env` locally. Configure your actual MongoDB URI and existing database name, a unique random signing secret of at least 32 characters, and the frontend origin. Leave **both** Anthropic fields empty to disable AI, or supply a real key and an exact model ID available to your account. Replace example placeholders; never commit this file. Run backend commands from `backend/` so its `.env` is found.

Inspect the configured database before enabling writes:

```powershell
.\.venv\Scripts\python.exe audit_database.py
```

Resolve reported conflicts and back up existing data before explicitly installing required indexes:

```powershell
.\.venv\Scripts\python.exe audit_database.py --apply-indexes
```

This creates indexes after auditing; it does not delete collections or repair conflicting records automatically. Startup does not seed data or create indexes. Missing required indexes keep readiness false and affected writes unavailable.

If registration reports missing index setup, first verify database connectivity. The [database readiness troubleshooting guide](docs/DATABASE_SETUP.md) explains Atlas configuration, duplicate checks, exact index definitions and safe explicit installation. Updated backend guards recover after verified setup; environment changes still require an API restart.

### Optional starter curriculum

```powershell
.\.venv\Scripts\python.exe seed.py --validate-only
.\.venv\Scripts\python.exe seed.py
# After reviewing the read-only plan:
.\.venv\Scripts\python.exe seed.py --apply
```

The current seeder inserts only missing, deterministic records. It refuses conflicting content and never deletes or overwrites existing content, users, or progress. See [curriculum and attempt policy](CURRICULUM.md).

### Start the API

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers --log-config logging.json
```

Development API docs: `http://localhost:8000/docs`. Liveness: `/api/health`; database/index readiness: `/api/ready`. A healthy process does not prove database readiness.

### Frontend: another terminal, from the repository root

```powershell
Set-Location frontend
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. The frontend's only public environment setting is `VITE_API_URL`. No backend key or database credential belongs in a `VITE_` variable.

## Configuration names

Backend settings are defined in [config.py](backend/app/config.py) and [the example template](backend/.env.example). Names only:

| Purpose | Variables |
| --- | --- |
| Runtime/database | `APP_ENV`, `MONGO_URI`, `MONGO_DB_NAME` |
| Hosting port | `PORT` (platform supplied; default used locally) |
| Authentication | `JWT_SECRET`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` |
| AI provider | `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` |
| AI limits | `AI_TIMEOUT_SECONDS`, `AI_MAX_OUTPUT_TOKENS`, `AI_REQUESTS_PER_MINUTE`, `AI_REQUESTS_PER_DAY`, `AI_MAX_CONCURRENT_REQUESTS` |
| CORS and traffic | `FRONTEND_ORIGIN`, `API_REQUESTS_PER_MINUTE`, `LOGIN_IP_LIMIT`, `LOGIN_PAIR_LIMIT`, `REGISTER_IP_LIMIT` |
| Public frontend | `VITE_API_URL` |

`PLAYWRIGHT_CHANNEL` is an optional browser-test setting. See [production configuration](PRODUCTION_READINESS.md) for validation rules.

## Main API endpoints

JSON requests use bearer authentication where marked. Development OpenAPI provides request/response schemas; production disables documentation routes.

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health`, `/api/ready` | Public | Liveness; database/index readiness |
| POST | `/api/auth/register`, `/api/auth/login` | Public | Account creation; access token |
| GET | `/api/auth/me` | Required | Current account |
| PATCH | `/api/auth/languages` | Required | Language preferences |
| POST | `/api/auth/logout` | Required | Revoke current token |
| GET | `/api/languages` | Public | Language and level catalog |
| GET | `/api/lessons` | Public | Optional `language`, `level`, `q` search filters |
| GET | `/api/lessons/{lesson_id}` | Public | Lesson content and exercises |
| POST | `/api/lessons/{lesson_id}/practice` | Required | Check practice responses |
| POST | `/api/lessons/{lesson_id}/complete` | Required | Idempotent completion |
| GET | `/api/quizzes/{lesson_id}` | Public | Questions without answer keys |
| POST | `/api/quizzes/submit` | Required | Server grading and percentage attempt |
| GET | `/api/progress/me` | Required | Progress; optional language/level scope |
| GET | `/api/ai/capabilities` | Required | AI availability and limits |
| POST | `/api/ai/chat` | Required | Tutor reply and saved exchange |
| POST | `/api/ai/translate`, `/api/ai/grammar` | Required | Translation; correction/explanation |
| GET | `/api/ai/conversations` | Required | Cursor-paginated owned conversations |
| GET, DELETE | `/api/ai/conversations/{conversation_id}` | Required | Read/delete an owned conversation |
| GET | `/api/ai/recommendations` | Required | Progress-informed recommendations |

ObjectIds, request sizes, input lengths, answer counts, and option indexes are validated. Quizzes require a `submission_id` containing 32 lowercase hexadecimal characters: the same ID replays the saved result; a deliberate new attempt uses a new ID. See [curriculum details](CURRICULUM.md), [AI behavior](AI_FEATURES.md), and [conversation ownership and retention](CONVERSATIONS.md).

## Testing

From the repository root, run backend tests without a real database or paid provider:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pip_audit
```

In another terminal, from the repository root:

```powershell
Set-Location frontend
npm test
npm audit --audit-level=low
npm run verify:build
# Default browser: locally installed Microsoft Edge.
npm run test:e2e
```

For Playwright-managed Chromium:

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chromium'
npx playwright install chromium
npm run test:e2e
```

Browser tests exercise the compiled frontend with synthetic API fixtures: authentication, lessons/quizzes, AI tools/history, responsive layouts, and accessibility. Backend tests use isolated MongoDB adapters and mocked providers. Neither replaces live integration testing.

The latest verification includes **140 backend tests passing**, including index recovery/conflict handling. The preceding frontend verification passed **44 frontend tests and 17 production-browser tests**, plus the production build and secret-canary check. These are local results, not a hosted CI badge. See the newest [verification record](PHASE_STATUS.md) and earlier [test report](TEST_REPORT.md) for evidence and boundaries. [GitHub Actions](.github/workflows/verify.yml) runs checks on pushes and pull requests, including dependency audits and a backend Docker build; remote execution remains unverified.

## Deployment

The prepared target is **Vercel (frontend), Render (API), MongoDB Atlas and Anthropic**, deployed from an owner-confirmed GitHub repository. Follow the [dashboard-by-dashboard deployment runbook](docs/DEPLOYMENT.md) for private configuration, safe initialization, approval points and live acceptance checks. [Render configuration](render.yaml) and [Vercel SPA configuration](frontend/vercel.json) are prepared but have not been applied to a cloud account.

| Production resource | Verified status |
| --- | --- |
| GitHub repository / deployed commit | Destination not supplied; no push performed |
| Vercel frontend URL | Not deployed / no verified URL |
| Render API URL | Not deployed / no verified URL |
| Atlas database / live Anthropic access | Not configured or verified in this workspace |

The Render template proposes a paid Starter instance; review the region, plan and actual dashboard cost before approving creation. The API reads the hosting platform's `PORT` through `python -m app.serve`; the Docker health check uses the same port. Render readiness should use `/api/ready`. Local validation does not prove these cloud settings have executed.

Deploy the static frontend and Python API separately or behind a same-origin HTTPS reverse proxy.

1. Supply private backend configuration. Production requires explicit MongoDB configuration, a strong stable signing secret, and an exact HTTPS frontend origin. Configure both AI key/model or neither.
2. Back up the intended database, audit records, resolve conflicts, and explicitly install required indexes. Preserve the existing database name and records.
3. Build the API image from the repository root:

   ```powershell
   docker build --pull -t ai-mother-tongue-api:latest backend
   ```

   Supply runtime settings through your platform's secret mechanism. The image runs as a non-root user and contains runtime code, not `.env`, tests, or seeds. Configure `/api/ready` separately from the image's liveness check.

4. Build the frontend from `frontend/`:

   ```powershell
   npm ci
   $env:VITE_API_URL = Read-Host 'Actual HTTPS Render API origin'
   npm run verify:build
   ```

   Publish only `frontend/dist`. Vercel → Render requires the actual HTTPS API origin at build time and matching backend CORS/CSP. Use `/` only for the alternative same-origin `/api` reverse-proxy architecture.

5. Configure TLS, SPA fallback, API routing, trusted proxy handling, aggregate rate limits, safe logs, monitoring, and backups. See [Nginx example](deploy/nginx.conf.example) and [production guide](PRODUCTION_READINESS.md).
6. Exercise real signup/login, learning, grading/progress, history isolation, and AI model access against a nonproduction database before release.

**Deployment status:** no live deployment is claimed. Live MongoDB integrity/index verification and Anthropic access remain unverified. The attempted local Docker build was blocked by an unavailable Docker Desktop engine. Remote CI and production proxy/TLS behavior need verification.

## Security and limitations

Ignore rules protect private configuration, environments, dependencies, generated artifacts, and local database files. They do not remove secrets from Git history; audit history and staging before publication.

JWTs currently use browser localStorage, retaining XSS exposure. Account recovery/email verification and a cookie/CSRF authentication design are not implemented. Application rate limits do not replace edge protection or provider spending controls. Conversations are retained until owner deletion, with no automatic expiry. Voice support varies by browser and device.

## Development documentation

See [contributor and maintenance notes](docs/DEVELOPMENT.md) for code entry points, historical handoff reports, verification boundaries, and publication preparation. Future work includes broader reviewed curricula, live infrastructure verification, account recovery, more browser/device testing, and stronger reproducible dependency/image locking.
