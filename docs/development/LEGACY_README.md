> Phase 8 production setup and verification are in [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md) and [TEST_REPORT.md](TEST_REPORT.md). Use the current requirements/lockfile; older day-by-day dependency/auth examples below are historical. Production configuration fails closed, new passwords require 12 characters, and no live deployment is claimed.

> Phase 7 adds optional browser voice controls to lesson details. [VOICE_FEATURES.md](VOICE_FEATURES.md) covers supported-device detection, microphone permissions, transcription limits, privacy and preview steps. No paid speech API or new backend configuration is required.

> Phase 6 persistent chat, safe legacy recovery, recommendations and retention are documented in [CONVERSATIONS.md](CONVERSATIONS.md). Read the newest PHASE_STATUS.md entry for verified results and blockers.

> Phase 5 AI setup, routes, usage policy, provider compatibility and verification limits are documented in [AI_FEATURES.md](AI_FEATURES.md). Set both ANTHROPIC_API_KEY and ANTHROPIC_MODEL privately; the old day-by-day AI instructions below are historical.

# Current implementation

See [PHASE_STATUS.md](PHASE_STATUS.md) for verified phase results and [CURRICULUM.md](CURRICULUM.md) for Phase 4 content, retry policy, and safe installation. The day-by-day sections below describe the original scaffold; later phase reports take precedence.

# AI Mother Tongue Learning Platform — 5-Day Build

A full-stack app: **React (Vite) frontend + FastAPI backend + MongoDB**, with Claude-powered chat, translation, and grammar correction.

```
ai-mother-tongue/
├── backend/            FastAPI API
│   ├── app/
│   │   ├── main.py         # entrypoint, CORS, router mounting
│   │   ├── config.py       # env-based settings
│   │   ├── database.py     # MongoDB (Motor) connection
│   │   ├── models.py       # Pydantic request/response schemas
│   │   ├── auth_utils.py   # password hashing + JWT
│   │   └── routers/
│   │       ├── auth.py     # register/login/me
│   │       ├── lessons.py  # list/get/complete lessons
│   │       ├── quiz.py     # get quiz, submit + grade
│   │       ├── ai.py       # Claude: chat, translate, grammar
│   │       └── progress.py # dashboard stats
│   ├── seed.py          # sample lesson + quiz data
│   ├── tests/            # pytest smoke tests
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
└── frontend/            React app
    └── src/
        ├── App.jsx          # routes + protected-route logic
        ├── api/client.js    # axios instance w/ JWT header
        └── pages/           # Login, Register, Dashboard, Lessons, LessonDetail, Quiz, Chat
```

---

## Day 1 — Planning & Project Setup

**What's here:** the folder structure above, `backend/app/config.py`, `backend/app/database.py`, and `backend/app/main.py`.

Why it's structured this way:
- **`config.py`** centralizes every environment variable (Mongo URI, JWT secret, Anthropic API key) behind one `settings` object, so nothing else in the app reads `os.environ` directly. That's what makes deploying to Render/Vercel painless later — you just set env vars, no code edits.
- **`database.py`** creates a single Motor (async MongoDB) client and exposes named collections (`users`, `lessons`, `quizzes`, `progress`, `chat_history`) that every router imports.

**Setup:**
```bash
git init
mkdir -p backend frontend      # (already scaffolded for you here)
cd backend && python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env           # fill in MONGO_URI, JWT_SECRET, ANTHROPIC_API_KEY

cd ../frontend && npm install
```
Get a free MongoDB instance at MongoDB Atlas if you don't want to run Mongo locally, and paste the connection string into `backend/.env` as `MONGO_URI`.

---

## Day 2 — Backend: Auth, Lessons, Quiz APIs

**Files:** `app/auth_utils.py`, `app/routers/auth.py`, `app/routers/lessons.py`, `app/routers/quiz.py`, `app/routers/progress.py`, `seed.py`.

How auth works:
1. `POST /api/auth/register` hashes the password with bcrypt (`passlib`) and stores the user in MongoDB.
2. `POST /api/auth/login` verifies the password and returns a JWT (`create_access_token`), valid for 60 minutes by default.
3. Every protected route (lesson-complete, quiz submit, chat, dashboard) takes `current_user=Depends(get_current_user)` — FastAPI decodes the JWT from the `Authorization: Bearer <token>` header and raises 401 automatically if it's missing/invalid.

Lessons & quiz:
- Lessons are plain documents in MongoDB (`title`, `language`, `level`, `content`, `vocabulary`). `GET /api/lessons` supports `?language=` and `?level=` filters.
- Each quiz is linked to a lesson via `lesson_id`. Submitting a quiz (`POST /api/quizzes/submit`) grades it server-side (never trust the client for scoring) and updates the user's `progress` document.

**Run it & seed sample data:**
```bash
cd backend
uvicorn app.main:app --reload      # http://localhost:8000/docs for interactive API docs
python seed.py --validate-only     # validates six beginner lessons without MongoDB
python seed.py --language es        # read-only plan; no writes
python seed.py --language es --apply # inserts missing Spanish starter content only
```

**Test with the seeded data:**
```bash
curl -X POST http://localhost:8000/api/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Ana","email":"ana@test.com","password":"secret123","native_language":"English","target_language":"Spanish"}'

curl -X POST http://localhost:8000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ana@test.com","password":"secret123"}'
```

---

## Day 3 — Frontend: Login, Register, Dashboard, Lessons, Chat, Quiz UI

**Files:** everything in `frontend/src/pages/` plus `App.jsx` and `api/client.js`.

- **`api/client.js`** is a shared axios instance. An interceptor reads the JWT from `localStorage` and attaches it as `Authorization: Bearer ...` on every request — so individual pages never touch auth headers directly.
- **`App.jsx`** implements a minimal `ProtectedRoute` wrapper: if there's no token in `localStorage`, the user is redirected to `/login`.
- Each page (`Login`, `Register`, `Dashboard`, `Lessons`, `LessonDetail`, `Quiz`, `Chat`) is a self-contained component that calls one or two backend endpoints with `useEffect`/event handlers — no extra state-management library needed for an MVP this size.

**Run it:**
```bash
cd frontend
npm run dev     # http://localhost:5173
```
Make sure the backend is running on port 8000 first (`api/client.js` points at `http://localhost:8000`).

**Flow to test manually:** Register → Login → Dashboard → Lessons → open a lesson → Mark Complete & Take Quiz → Submit → see score on Dashboard.

---

## Day 4 — AI Integration: Chatbot, Translation, Grammar Correction

**File:** `app/routers/ai.py`, wired into the `Chat.jsx` page.

All three AI features share one helper, `ask_claude(system_prompt, user_text)`, which calls the Anthropic Messages API:
- **`POST /api/ai/chat`** — a tutoring persona built from the logged-in user's `target_language`/`native_language`, so replies are personalized automatically. Every exchange is logged to `chat_history` for future review/streak features.
- **`POST /api/ai/translate`** — takes `{ text, target_language }`, returns just the translation (system prompt explicitly forbids extra commentary, which keeps the frontend simple).
- **`POST /api/ai/grammar`** — returns a corrected sentence plus a one-line explanation in a fixed format so the frontend can parse it if needed.

**To enable:** put a real key in `backend/.env` as `ANTHROPIC_API_KEY`. Without it, these three routes return a clear 500 error rather than failing silently.

*(Optional speech, per your roadmap):* the cleanest add-on is the Web Speech API in the browser for both speech-to-text (dictate into the chat input) and text-to-speech (read AI replies aloud) — no backend change needed. I can wire that into `Chat.jsx` if you want it next.

---

## Day 5 — Testing, Deployment, Documentation, Presentation

**Testing:**
```bash
cd backend
pip install pytest
pytest              # runs tests/test_health.py — extend with auth/lesson/quiz tests
```

**Deployment:**
- **Backend → Render:** push `backend/` as its own repo (or root dir), Render auto-detects the `Dockerfile`. Set `MONGO_URI`, `JWT_SECRET`, `ANTHROPIC_API_KEY`, `FRONTEND_ORIGIN` as environment variables in the Render dashboard.
- **Frontend → Vercel:** import the `frontend/` folder as a Vercel project (framework preset: Vite). Update `frontend/src/api/client.js`'s `baseURL` to your deployed Render URL before building, or better, read it from `import.meta.env.VITE_API_URL` and set that as a Vercel env var.
- **Database → MongoDB Atlas:** free tier is enough for an MVP; whitelist Render's outbound IP or use `0.0.0.0/0` for a hackathon demo.

**Documentation:** this README doubles as your project doc — it maps 1:1 to the roadmap so you can walk through it day-by-day in a presentation.

**Presentation flow suggestion:** Register/Login → Dashboard (empty state) → open a Lesson → Quiz → Dashboard (progress updated) → AI Chat practicing the target language → Translate/Grammar-check a sentence live.

---

## MVP Feature Checklist (from your roadmap)
- [x] Login / Register (JWT auth)
- [x] Lessons (list, detail, mark complete)
- [x] AI Chat (Claude-powered tutor persona)
- [x] Translation (Claude-powered)
- [x] Quiz (server-graded, tied to lessons)
- [x] Progress Tracking (lessons completed, quizzes taken, average score)
