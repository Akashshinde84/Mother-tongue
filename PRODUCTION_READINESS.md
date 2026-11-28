# Production deployment readiness — Phase 8

The application has production safeguards and an expanded automated verification workflow. **Do not treat this as a verified live deployment:** the configured MongoDB remains unreachable, Anthropic account access has not been verified, and the local Docker Desktop engine failed to start/build. Final executed results and remaining gates are in TEST_REPORT.md and the newest PHASE_STATUS.md entry.

## Supported runtime and dependency changes

- Python 3.12. FastAPI/Pydantic/Starlette and MongoDB drivers were updated to audited versions in `backend/requirements.txt`.
- JWT handling now uses PyJWT with **HS256 only**, required expiry/subject validation and existing token revocation. Existing correctly signed HS256 tokens and bcrypt/bcrypt_sha256 password records remain compatible; there is no password/data migration. New registrations require at least 12 characters. Existing users can still authenticate with their existing passwords.
- React 18 is retained. Vite 7 and React Router 7 declarative routes replace vulnerable older versions; existing routes remain. Node must satisfy `^20.19.0 || >=22.12.0`; verification uses Node 22.19.0. Use `npm ci` and the project lockfile.
- Passlib/bcrypt compatibility pin remains. Anthropic async Messages integration, explicit model configuration, timeout and quotas remain; live model access is still a separate check.
- Python root dependencies/critical Starlette version are pinned, but this is not a fully hashed cross-platform transitive lock or an OS-image SBOM. Rebuild and audit regularly; zero known scanner findings is not proof that no vulnerability exists.

## Environment configuration

Use private runtime environment/secret injection on the backend. Never copy real keys into examples, source, build arguments, frontend variables or logs.

| Name | Production requirement |
| --- | --- |
| `APP_ENV` | `production`; container defaults to this and fails closed without required configuration |
| `MONGO_URI` | Explicit database URI; configure access/TLS/permissions appropriate to your actual database |
| `MONGO_DB_NAME` | Existing database name; do not change it accidentally and appear to lose existing records |
| `JWT_SECRET` | Explicit, unique random secret of at least 32 characters; template values are rejected |
| `JWT_ALGORITHM` | `HS256` only |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Bounded session lifetime, default 60 |
| `FRONTEND_ORIGIN` | One exact HTTPS frontend origin, no path/query/credentials/wildcard; localhost is rejected in production |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Configure both privately, or leave both empty to disable AI; never assume a model is accessible |
| `AI_TIMEOUT_SECONDS`, `AI_MAX_OUTPUT_TOKENS` | Existing bounded provider request/output controls |
| `AI_REQUESTS_PER_MINUTE`, `AI_REQUESTS_PER_DAY`, `AI_MAX_CONCURRENT_REQUESTS` | Existing account quotas/process-local concurrency controls |
| `API_REQUESTS_PER_MINUTE` | Default 120 per peer IP per process; deployment edge must enforce aggregate limits |
| `LOGIN_IP_LIMIT`, `LOGIN_PAIR_LIMIT` | Default 30 per IP and 5 per IP/email pair in fixed 15-minute windows |
| `REGISTER_IP_LIMIT` | Default 10 registrations per IP per fixed hour |

Production disables Swagger/OpenAPI routes by default. Development retains local origins/docs. A stable signing secret is essential across workers/restarts; rotating it invalidates sessions and changes hashed throttle identifiers. New secrets must be supplied by the operator, not generated into this repository by this phase.

The frontend accepts only `VITE_API_URL` as a public `VITE_` variable. Other `VITE_` names fail the build to reduce accidental credential publication. Production defaults to `/` for a same-origin `/api` reverse proxy; a separate API origin must be explicit HTTPS without credentials, paths or queries. Development defaults to `http://localhost:8000`. Vite built-in public metadata is not a secret store. Frontend code never calls Anthropic directly.

## Traffic controls, CORS and identity

Implementation references: [FastAPI CORS](https://fastapi.tiangolo.com/tutorial/cors/), [FastAPI container deployment](https://fastapi.tiangolo.com/deployment/docker/) and [PyJWT claim validation](https://pyjwt.readthedocs.io/en/stable/usage.html).

Production CORS permits only the configured origin, the routes' actual methods, and Authorization/Content-Type headers. It does not append development origins. Cookie credentials are disabled because the retained API uses bearer tokens. CORS is a browser policy, not authentication; every private endpoint still validates its JWT and record ownership.

General traffic limiting is a bounded 10,000-entry in-memory map per process. Basic liveness and preflight are exempt; database readiness remains rate-limited. Auth throttling uses atomic MongoDB fixed-window counters and native unique IDs; it is shared across workers and fails closed if MongoDB is unavailable. Both successful and failed attempts count. Unknown/known accounts use the same login error and hashing path. The login pair key includes IP to avoid a global account lockout from another IP; distributed account attacks still need edge/account protection. Registration duplicates retain the existing 409 contract.

Throttle records contain keyed hashes, counters and expiry only, not raw email/IP. Expiry cleanup uses an explicitly installed TTL index. General limits are best-effort process-local controls, not DDoS prevention or a cross-account spending cap. Shared NAT users can share an IP limit. Fixed windows permit bursts around boundaries. Set edge limits and capacity for your deployment.

The app reads the server-resolved peer address and never directly trusts an arbitrary X-Forwarded-For header. Container defaults disable Uvicorn proxy headers. **Behind a reverse proxy, explicitly configure Uvicorn's trusted proxy addresses and edge forwarding policy**; otherwise every user may appear as the proxy and share one throttle bucket. Never use a wildcard trusted proxy configuration on a publicly reachable backend. Keep the backend private to the trusted edge. Proxy trust, TLS and firewall setup require operator-specific addresses, not invented values in code.

## MongoDB integrity and safe index setup

Restore connectivity first, select the existing database, back up through your normal database administration process, then run the read-only audit:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe audit_database.py
# Review conflicts and invalid/orphaned/duplicate content before considering:
.\.venv\Scripts\python.exe audit_database.py --apply-indexes
```

The default command does not modify data. It reports counts/shapes, invalid users/progress/lessons/quizzes, orphan quizzes, duplicate lesson/quiz links and required index verification without listing personal records. Duplicate quizzes now produce 409 on public lesson-quiz retrieval rather than silently selecting one. No automatic content deletion/merge or destructive seed is run. A clean uniqueness audit is required before explicit index creation; content integrity is separately reported and must also be reviewed before release.

Production readiness requires the case-insensitive unique email index, unique progress owner index, token-revocation TTL, lesson/quiz query indexes, conversation/history owner cursor indexes and authentication-limit TTL. New indices are installed only through the explicit command above. Missing indices keep `/api/ready` at 503; `/api/health` remains basic liveness. AI usage and conversation retention semantics remain documented in AI_FEATURES.md/CONVERSATIONS.md. The Phase 8 database audit could not establish live index/integrity status because MongoDB was unreachable.

## Logging, errors and frontend safeguards

Use `backend/logging.json` and disabled default access logging. Application request logs contain generated request ID, method, **route template**, status and elapsed milliseconds. They exclude IP/email, query strings, tokens, prompts, transcripts, passwords, raw provider exceptions and database URIs. Unexpected failures log only exception class and correlation ID, then return a safe generic 500. Responses include X-Request-ID, no-sniff/frame/referrer protections and API no-store caching. Configure platform/reverse-proxy log retention and redaction too; app logging cannot control a provider's independent logging.

API mutation bodies are bounded to 64 KiB before JSON parsing. Inputs retain server-side Pydantic validation, ObjectId checks, public quiz answer hiding, server grading and ownership rules. The default Axios timeout is 15 seconds with readable retry errors; AI calls retain their longer explicit bounded timeout. A frontend render boundary offers an accessible reload state instead of exposing internal error text. Password/login controls have labels, hints and invalid-state associations; native keyboard/voice fallbacks remain.

The existing bearer token is still in localStorage. This preserves the current authentication contract but retains XSS exposure; use HTTPS, a restrictive frontend CSP and no untrusted script injection. A future HttpOnly-cookie migration requires a separate CSRF/auth design and should not be silently mixed into this deployment phase. No account verification/recovery service is invented here.

## Frontend hosting and HTTPS

Build and deploy only `frontend/dist`, never serve the Vite development server as production hosting. Configure SPA fallback for existing React routes and `/api` reverse proxying. `deploy/nginx.conf.example` shows same-origin routing, body/time limits and frontend security headers behind a separate HTTPS terminator; it is an example, not an executed Nginx/TLS deployment. Supply actual host/certificate/upstream/trusted-proxy configuration. The example disables access logging to avoid recording request URLs/IPs. Configure your TLS edge's HSTS and logging policies.

The example CSP disallows external scripts and object embedding. Inline styles remain allowed for existing React style attributes; if deploying a separate API origin, add only that exact origin to connect-src. Microphone policy permits the site's optional speaking practice; camera/geolocation are disabled. Real speech hardware/vendor service behavior remains a manual check and never becomes a phonetic accuracy claim.

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm ci
npm test
$env:VITE_API_URL = '/'
npm run build
npm run test:e2e
```

Local browser tests use installed Microsoft Edge by default; set `PLAYWRIGHT_CHANNEL=chromium` and install that Playwright browser for CI/Linux. Tests use synthetic API fixtures and never production users or paid providers. Development previews may reuse an existing server at 127.0.0.1:4179; CI starts its own. Do not confuse mocked browser/API checks with live end-to-end integration.

## Backend container

```powershell
Set-Location C:\ai-mother-tongue
docker build --pull -t ai-mother-tongue-backend:phase8 backend
```

The image uses Python 3.12 slim, an updated installer, an explicit runtime source/log-config copy, a non-root UID, disabled bytecode, stdout-safe logs, and a liveness health check. Private `.env`, tests, user data, seed tooling and credentials are not copied. Default runtime is production: supply real environment privately; missing settings should fail, not fall back to deployment defaults. No seeds or schema migrations run at container startup. Configure an orchestrator readiness probe for `/api/ready` in addition to liveness. Run with a read-only root filesystem, dropped capabilities, resource limits and private network access where your platform permits.

**The local Docker build command failed because Docker Desktop's daemon could not start. No image, container health check, Linux runtime or OS-layer vulnerability scan is reported as verified.** Re-run the build and container smoke/readiness checks on a functioning Docker host before deploying. Pin/scan the resolved base image digest as part of your release process.

For local backend testing with existing private configuration:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip_audit
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers --log-config logging.json
```

## Release gates

The workflow `.github/workflows/verify.yml` prepares backend tests/audit/Docker build and frontend install/audit/unit/build/Chromium checks. It has not been executed remotely in this phase; local results are in TEST_REPORT.md. The workflow runs tests without private accounts and does not deploy/publish anything. Review/pin action/base-image digests for your release policy and keep dependency auditing current.

Before live release, establish actual MongoDB connectivity, audit records and required indices; execute a successful Docker build/start/health/readiness check and image scan; configure real HTTPS, proxy trust and secrets; verify Anthropic model access if enabling AI; exercise the actual integrated signup/login/lesson/quiz/progress/chat/writing/history flow against a nonproduction database. Verify backup/restore, monitoring and retention appropriate to your deployment. No such live account/database/provider verification is implied by synthetic tests.

Stopped after Phase 8. No deployment, external publication, destructive migration, collection reset or next-phase feature work was authorized/performed.
