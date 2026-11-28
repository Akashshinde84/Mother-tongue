> Phase 8 adds general API/authentication throttling, production configuration/CORS/logging safeguards and updated backend dependencies/JWT handling. Provider configuration and mocked/live verification boundaries remain as described; see PRODUCTION_READINESS.md and TEST_REPORT.md for current deployment requirements.

> Phase 6 supersedes the conversation portions of this Phase 5 document: browser-supplied history is ignored, MongoDB conversations provide context, history now restores after refresh, and owned retrieval/deletion APIs exist. See CONVERSATIONS.md for current memory, migration, personalization and retention behavior. Provider configuration, validation, timeouts and shared quotas below remain applicable.

# Phase 5 AI learning tools

## Setup and provider verification

The original hardcoded `claude-sonnet-5` selection was removed. **There is no assumed default model.** Configure `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` privately on the backend. Select an exact **Claude API** model ID available to your account from [Anthropic's model overview](https://platform.claude.com/docs/en/models/overview). Its current list includes `claude-haiku-5-5`, but documented existence does not establish account access, suitability, future availability, or a successful integration. No model or key was invented or installed into a private environment file.

Verified locally: Python 3.12.6, `anthropic==0.28.0`, `httpx==0.27.0`; `pip check` passes. The retained SDK exposes async Messages, explicit timeouts/retry settings, async context management and string model IDs. A test uses the **actual installed SDK** with HTTPX MockTransport to check model/request serialization and text response parsing. It is not a live provider test and does not validate every current model feature. No SDK upgrade is required for the basic Messages operations used here; newer SDK features such as a Models API helper are not assumed available.

References: [version 0.28.0 client source](https://github.com/anthropics/anthropic-sdk-python/blob/v0.28.0/src/anthropic/_client.py), [current Python SDK documentation](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python), and [official SDK repository](https://github.com/anthropics/anthropic-sdk-python). New SDK releases should be assessed separately against the project's pinned HTTPX/FastAPI/Pydantic requirements.

No usable Anthropic key or private backend `.env` was present at verification. **Live model access, billing, language quality, and provider behavior remain unverified.** MongoDB must also be reachable for authentication and persistent usage reservation. The frontend does not contain API keys or directly contact Anthropic.

Environment variable names (example defaults are in `backend/.env.example`):

- `ANTHROPIC_API_KEY`
- `ANTHROPIC_MODEL`
- `AI_TIMEOUT_SECONDS`
- `AI_MAX_OUTPUT_TOKENS`
- `AI_REQUESTS_PER_MINUTE`
- `AI_REQUESTS_PER_DAY`
- `AI_MAX_CONCURRENT_REQUESTS`

Keep existing database/auth/CORS configuration. After setting private values, restart the backend:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Separate terminal
Set-Location C:\ai-mother-tongue\frontend
npm run dev -- --host 127.0.0.1 --strictPort
```

Sign in at `http://localhost:5173` and open AI tutor, Translation, or Grammar coach from navigation. `GET /api/ai/capabilities` is authenticated and checks **configuration presence only**; it does not make a paid call or claim live verification. A successful actual tool request is needed to establish provider access.

## Request and response contracts

All three original POST paths remain authenticated. Existing required fields and response keys remain compatible; new fields are additive.

| Endpoint | Body | Response |
| --- | --- | --- |
| `/api/ai/chat` | `message`, optional `level` (default beginner), optional `history` | `reply`, UTC `timestamp`, `history_saved` |
| `/api/ai/translate` | `text`, `target_language`, optional `source_language` (default `auto`) | `translation` |
| `/api/ai/grammar` | `text`, optional `language` (account target by default), optional `level` | `corrected_text`, `explanation`, legacy formatted `result` |
| `GET /api/ai/capabilities` | None | configuration presence, limits, timeout and explanatory message; never keys or raw provider diagnostics |

Texts/messages accept 1–4000 characters and reject whitespace-only input. Language selections use the existing catalog's names/codes; translation source also accepts `auto`. Levels are beginner/intermediate/advanced. Chat accepts at most six prior user/assistant messages, each at most 1000 characters; system roles cannot be supplied. The browser sends only recent visible turns, and truncates long prior turns. Current input remains up to 4000 characters. The backend enforces a 64 KiB AI POST body cap before JSON parsing, including chunked bodies.

Tutor prompts include canonical native/target language and explicitly selected level. They ask for short, level-appropriate target-language practice, native-language help, gentle correction and a follow-up. Unknown legacy profile languages fall back to English for AI prompt context until a catalog preference is selected. Grammar preserves the supplied text's meaning/language, uses the selected writing language and asks for explanations in the native language. User text/history is treated as untrusted learning material; prompt boundaries reduce role confusion but are not a guarantee against all prompt injection. No external tools, code execution, or secret access are given to the model.

Grammar requests require JSON with nonempty, bounded `corrected_text` and `explanation`. Malformed JSON, empty output, truncated/max-token responses and excessive output receive a safe 502 response; raw content is not echoed in errors. Frontend rendering uses React text nodes, not HTML interpretation. Translation/correction results support clipboard copy with a manual-copy fallback message. Editing source text/language/level clears stale results. Forms keep drafts on errors, show loading, and guard overlapping submissions; leaving a page aborts the browser request. Browser cancellation cannot guarantee that a provider already processing a request avoids a charge.

## Timeouts and error policy

Each provider call uses `AsyncAnthropic`, an explicit HTTP timeout and an `asyncio.wait_for` wall-clock deadline (default 30 seconds). The client is closed through its async context manager after every request. SDK automatic retries are disabled to avoid hidden repeated spend. Output is bounded to 800 tokens by default. Browser AI requests have a 130-second timeout to accommodate the configurable maximum 120-second provider deadline plus normal application overhead.

- Missing key/model or provider authentication/model-access errors: **503**, administrator-facing configuration guidance without revealing details.
- Timeout: **504**, retry guidance.
- Provider rate limit: **429**, safe message and `Retry-After`.
- Connection/provider errors or invalid output: **502**, safe generic message.
- Invalid user input: **422**, existing normalized validation format; oversized body **413**.
- Unavailable quota database: **503**, no provider call. Limits fail closed.

Raw provider error strings, API keys, submitted text, or credentials are never added to error responses/logging by this integration. No automatic retry is performed. Explicit retries may incur another provider charge and consume another reservation.

## Usage limits, data and preservation

Limits default to **10 attempts per fixed UTC minute and 100 per UTC day per authenticated account**, shared across all AI tools. MongoDB `ai_usage` stores one document per user keyed by its native unique `_id`, with minute/day bucket identifiers and counters. Conditional resets and an atomic conditional increment reserve both counters before any provider call. Multiple application workers share those quotas; no extra index installation is required. Failed provider calls count. Invalid input, missing configuration, blocked overlapping requests and quota rejection do not reserve a provider attempt. A reservation made immediately before a process interruption remains counted.

The application also allows only one active AI request per user and at most four active AI requests **per process** by default. This in-memory concurrency guard is intentionally not a distributed lock; multiple workers multiply the concurrency ceiling, while persistent account quotas still apply. There is no cross-account spending ceiling or IP-based signup throttling in this phase. Use provider account budgets and deployment-level traffic controls when operating publicly; per-account limits alone do not stop account farming. Fixed windows can allow a burst spanning a boundary. Clocks should be synchronized across workers. Malformed pre-existing `ai_usage` records are not automatically migrated or repaired.

Existing users, lessons, progress, and chat records are preserved. No collections are reset, no seeds run, and no existing content is rewritten. `ai_usage` is additive and stores counters only, not prompts. New successful chats continue to append to `chat_history`, now with level and UTC creation time; translation/grammar text/results are not stored by this application. If chat-history insertion fails after an AI success, the response is returned with `history_saved=false` to avoid encouraging a second paid call. The browser displays that warning. Chat history is not reloaded on page entry and no new retrieval/deletion endpoint was added. No retention policy or data cleanup is silently installed. The provider receives submitted text, bounded recent chat history and language/level context; users should avoid sensitive material.

## Verification and live preview

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
```

Tests use isolated mongomock data, mocked async providers and an SDK MockTransport. They do not access paid APIs or real collections. For manual preview after configuring services: send two chat turns at different levels, translate between selected languages, correct text, try both copy controls, change input after a result, test narrow-screen navigation, and verify readable configuration/limit errors. No browser screenshot or live-provider success is claimed by this phase. See PHASE_STATUS.md for final counts and changed files.
