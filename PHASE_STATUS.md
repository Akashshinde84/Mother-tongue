# Atlas configured — TLS connection blocked (2026-11-08)

The owner confirmed private configuration. Safe checks verify that the password placeholder is gone, the URI uses Atlas SRV and `MONGO_DB_NAME` selects the intended `ai_mother_tongue` database. No credential value was printed. The local backend was restarted on port 8001 to load the saved environment; it no longer relies on the earlier local MongoDB configuration. Frontend remains available on port 5174.

## Executed connection diagnostics

- Short Motor ping failed with `ServerSelectionTimeoutError`.
- Retried outside restricted network execution: Atlas SRV DNS resolved three members and TCP connections to all three database ports succeeded.
- Secure TLS handshakes failed on all three members with `TLSV1_ALERT_INTERNAL_ERROR`, using both the system trust store and certifi. Certificate verification remained enabled; no insecure TLS workaround was applied. No certificate-verification error code was reported.
- This fails before MongoDB authentication, so the configured password and database permissions remain **unverified**, not proven wrong. The cause of the TLS alert is not uniquely established by this result. Atlas IP access restrictions or an intervening network/security device require investigation; changing the frontend or adding indexes cannot repair a TLS handshake.
- The owner was asked to check Atlas's project IP access list, add the current backend/operator public IP if needed, wait for Active status, confirm the cluster is running and account for VPN/network changes. No broad IP allowlist or Atlas dashboard changes were made by the agent. Official troubleshooting: https://www.mongodb.com/docs/atlas/troubleshoot-connection/ .

## Verification and safety

| Check | Observed result |
| --- | --- |
| Frontend HTTP | 200 at `http://127.0.0.1:5174/` |
| API basic health | 200 at `http://127.0.0.1:8001/api/health` |
| API database readiness after restart | 503 `database_unavailable` |
| Read-only Atlas audit | Failed safely with `database_unavailable_or_operation_failed`; no records deleted/reset |
| Existing records, duplicates and index inventory | Not accessible while TLS is blocked; counts/definitions unknown |
| Index creation / live registration / login / persisted user | Not performed or verified; no live success claim |
| Relevant isolated regression tests | **9 passed in 2.05 seconds**; auth/hash/JWT journey plus index recovery/conflict checks |

Tests used process-only `MONGO_URI`/`APP_ENV` overrides and isolated MongoDB fixtures; the private `.env` was not changed by those overrides. They do not establish live Atlas authentication or registration. No seed, reset, data deletion, unique-index build, secret disclosure or source-code workaround occurred.

Commands included a short safe Motor ping, DNS/TCP/verified-TLS diagnostics (only statuses/error categories printed), `.\.venv\Scripts\python.exe audit_database.py`, and the focused pytest command recorded below with isolated process configuration. Backend startup used the existing sanitized Uvicorn command with `FRONTEND_ORIGIN` for local port 5174. Agent changes this turn: **PHASE_STATUS.md only**; the owner supplied the private environment change.

Next: wait for the owner's Atlas/network check, retry secure ping, then run the existing read-only duplicate/index audit. Only after clean preflight should the already-authorized missing-index setup and real registration/login/persistence verification proceed. Do not disable TLS validation or claim a repaired production database while readiness is 503.

---

# Atlas environment prepared — private password required (2026-11-08)

Created `backend/.env` from the unchanged `backend/.env.example` because the private file was absent. Configured the owner-provided Atlas SRV template with the explicit `REPLACE_WITH_URL_ENCODED_ATLAS_PASSWORD` placeholder and set the intended database to `ai_mother_tongue`. No password was invented, obtained, printed or committed. All unrelated example settings were preserved. Configuration loading was verified from `backend/` using `app.config.settings` only; importing the database client or making network requests was deliberately avoided while the password is a placeholder.

Verified `.gitignore`, root `.dockerignore` and `backend/.dockerignore` contain private `.env` exclusions. The existing Dockerfile copies runtime code/log configuration only. Git's actual ignore matcher/history cannot be checked here because no Git repository exists; none was initialized. Never force-add the private file.

Executed before creating the private file:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short tests/test_index_recovery.py tests/test_phase2.py::test_complete_learning_journey
```

Result: **9 passed in 3.42 seconds**, covering isolated hashing/auth/JWT/learning flow and index readiness recovery/conflict handling. These use mock database fixtures, not the new Atlas cluster.

**Live connection, DNS/auth/TLS/network diagnosis, duplicate/index audit, index creation, actual registration/login and persisted-user verification are pending the owner's private password configuration. No live success is claimed.** No audit/seed/index-write command was executed against Atlas. Existing running processes were not restarted with placeholder credentials and still retain their earlier configuration until explicitly restarted.

The owner must replace only the Atlas password placeholder with the URL-encoded database-user password in the private file, confirm the Atlas database user's access and current backend/operator IP access-list entry, and save locally. Do not paste credentials into chat. Other copied template settings still require review: replace the template JWT signing secret privately with a strong stable value before real use, and leave both Anthropic key/model empty unless configuring AI. Existing unrelated variables were not silently changed.

After the owner confirms the password is configured, restart the backend to load the private environment, perform a short safe ping, run `audit_database.py` read-only, inspect duplicates/definitions, create only missing conflict-free indexes under the existing authorization, then verify readiness, new test-account registration/login/JWT and stored data without deleting verification records. Exact current local startup commands are in `docs/DATABASE_SETUP.md`; current ports are frontend 5174 and API 8001.

Files changed in this step: `backend/.env` (private, excluded from publication) and `PHASE_STATUS.md`. No application code or example configuration was modified. The earlier root cause remains an unconfigured/unreachable database; the current safe API error originates in `backend/app/main.py`'s PyMongo exception handler. Preparing a URI template alone does not fix authentication or establish live database readiness.

---

# Database readiness and registration repair (2026-11-08)

**Backend index diagnostics/recovery repaired and verified with isolated tests. Live Atlas setup remains blocked on private configuration; registration is not yet working against a real database.** The owner selected MongoDB Atlas and will configure `backend/.env` privately. At the latest check that file is still absent; no Atlas URI/credentials were supplied or exposed. No collections/users were deleted, no seed ran and no live indexes were created.

## Root cause and findings

- The exact registration message originated in `backend/app/database.py:require_indexes()`, called by the auth router before account writes. It checked only the cached startup `indexes_ready` flag. Startup could leave this false after either a connection failure or missing indexes, so an offline database appeared to be an index-setup problem. External index installation could also leave a running process blocked until readiness refresh/restart.
- Current backend settings still use the local MongoDB default because there is no private Atlas configuration. The read-only `backend/audit_database.py` command cannot connect. No local MongoDB service/executable was found in PATH or usual installation locations. This does **not** prove that live Atlas indexes are missing; Atlas has not been connected or inspected.
- Existing audit logic already counts malformed user/progress records and duplicate case-insensitive emails/progress owners before unique-index installation. Those protections remain. Live duplicate counts are **unknown**, not zero, because the database connection failed.
- Readiness remains separate from health: the restarted API on port 8001 returns health 200 and readiness 503 while offline. Real HTTP registration and login now return a safe 503 `database_unavailable` error instead of incorrectly implying that index setup alone will resolve an unavailable database. The frontend warning was not hidden or removed.

## Changes made

1. Made the existing write guard asynchronous and refresh index readiness when unready. Registration/login, language updates, lesson completion and quiz submission await it. Requests only inspect; they never install indexes. A repaired connection/index state can recover without a manual readiness visit.
2. Added shared expected-index definitions and a metadata-only inspector with exact `verified`, `missing` and `conflict` statuses. Readiness uses these definitions and clears stale success before a refresh that might fail. Case-level collation, partial/sparse/hidden indexes cannot satisfy the expected definitions.
3. Installer still re-audits records first, then preflights **all** existing definitions before creating anything. It creates only missing indexes, skips verified ones and reports created names. Conflicting definitions or differently named same-key indexes require operator review; no drops/replacements/renames happen automatically. MongoDB's own unique build protects races after preflight. Builds are not a cross-collection transaction; a server failure may leave a partial set of safely created indexes for a subsequent audit.
4. Audit output now includes per-index diagnostics and created names on success. Connectivity/permission errors and record/index conflicts produce separate safe statuses; raw provider/URI/error strings are not printed.
5. Added the Atlas/database troubleshooting guide and isolated regression tests. No frontend source or password compatibility logic changed.

## Actual live audit and indexes

Latest real read-only audit result:

```json
{"status":"database_unavailable_or_operation_failed","detail":"Check MongoDB connectivity, credentials, network access and index permissions.","records_deleted_or_reset":false}
```

| Item | Live result |
| --- | --- |
| Atlas connection | Not configured/verified |
| Existing users/progress/lessons/quizzes/chat_history indexes | Could not inspect while disconnected |
| Duplicate user email/progress group counts | Unknown; no deletion/merge attempted |
| Exact missing/conflicting indexes | Unknown until a successful audit |
| Indexes created | **None**; `--apply-indexes` was not run against a live database |
| Registration/login | HTTP **503 `database_unavailable`**, correctly blocked; no live success claimed |
| Basic health | HTTP **200** |
| Database readiness | HTTP **503**, correct while disconnected |

Expected setup names: `users_email_unique_ci`, `progress_user_unique`, `lessons_language_level`, `quizzes_lesson`, `revoked_token_expiry`, `conversations_owner_cursor`, `chat_history_owner_cursor`, `auth_limits_expiry`. See `docs/DATABASE_SETUP.md` for exact keys/options and production readiness requirements. These are required definitions, **not a claim that any were created live**.

## Tests executed

- Focused auth/index/production checks: **59 passed**, 17.97 seconds, before the final additional case-level-collation test.
- Final full backend suite: **140 passed**, 51.37 seconds. Includes eight new cases for blocked-to-ready registration/login recovery, offline error accuracy, stale-state clearing, precise missing-index diagnosis, all-index conflict preflight, missing-only idempotent installation, alternative-name review and case-sensitive collation rejection.
- Isolated registration flow: blocked before verified definitions, then registration 200, login 200 and readiness 200 after metadata changes. This is a mocked MongoDB/index test, **not live Atlas evidence**.
- Existing duplicate-record audit preservation tests and account/hash/API tests also passed in the full suite.
- Limited source credential scan: **116 text files, zero matches** for its high-confidence patterns; private environment values not inspected or printed. This is not a comprehensive history/staged audit.
- No frontend tests/build were rerun for this backend-only repair. Earlier frontend verification remains separately recorded below.

## Commands and running application

From `backend/`:

```powershell
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short tests/test_index_recovery.py tests/test_phase2.py tests/test_phase8.py
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
$env:FRONTEND_ORIGIN = 'http://127.0.0.1:5174'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --no-access-log --no-proxy-headers --log-config logging.json
```

Read-only code/service/configuration-file-presence checks used `rg`, `Get-Content`, `Get-Service`, `Get-Command`, `Get-ChildItem` and `Test-Path`. Source scan used `.\backend\.venv\Scripts\python.exe .phase9/verify_publication.py` from the root. HTTP checks used Python urllib and printed only paths/status/error codes, never passwords/tokens. The current agent-started API was gracefully restarted to load the fix; unrelated older services were not stopped. Frontend remains `http://127.0.0.1:5174/`, API `http://127.0.0.1:8001/`.

## Every modified file

- `backend/app/database.py`
- `backend/app/routers/auth.py`
- `backend/app/routers/lessons.py`
- `backend/app/routers/quiz.py`
- `backend/audit_database.py`
- `backend/tests/test_phase2.py` — adapt existing isolated installer test to the new metadata preflight
- `backend/tests/test_index_recovery.py` — new isolated regression tests
- `docs/DATABASE_SETUP.md` — new Atlas/audit/index/restart guide
- `README.md` — troubleshooting link and current local backend test count
- `PHASE_STATUS.md` — this evidence and unresolved live prerequisite

## Required manual Atlas configuration and next verification

The owner must select the intended Atlas database, configure a database-scoped user, allow the local backend/operator IP in Network Access, and privately set `MONGO_URI` and `MONGO_DB_NAME` in `backend/.env`. Configure a stable private `JWT_SECRET` as well. Do not use `0.0.0.0/0`, expose a URI/password in chat, or change the database name accidentally. The user explicitly chose to perform this private configuration.

Then restart the API to load the environment, run the read-only audit, review duplicate/definition conflicts and backups, and apply missing indexes only if the audit/preflight is clean. The current user request authorizes that safe setup; no repeat permission is necessary for the authorized missing indexes. Preserve all users/collections. Run `/api/ready` and real registration/login afterward. Until the private configuration exists, those live verification steps remain blocked and no successful repair of the actual Atlas database can be claimed.

---

# Phase 10 — deployment preparation and audit (2026-11-08)

**Local deployment preparation and audit executed. Production deployment is NOT complete.** No GitHub destination, Atlas/Render/Vercel resources, public URLs or external-action approval have been supplied. No repository push, cloud creation, secret upload, network access change, index/content installation or paid AI request was performed. Continue this phase after the owner supplies public repository/resource details and approves the concrete external steps; do not treat local tests as a deployed release.

## Current verified environment and prerequisites

- Workspace is still not a Git repository: `git rev-parse --show-toplevel` fails with the normal not-a-repository message. No remote/history/staging audit is possible yet. The owner was asked for the exact GitHub URL and existing account/resource readiness; secrets were explicitly excluded from the request.
- Safe configuration-presence inspection reports development mode, local MongoDB (not Atlas), no explicit JWT signing secret, no AI key and no AI model. No secret/URI value was displayed. These development defaults must not be promoted into production. Existing production settings reject missing/template signing configuration and require explicit MongoDB and HTTPS frontend origin.
- `docker info` failed because the Docker Desktop Linux engine pipe does not exist. Docker build/runtime verification is blocked; no successful image build is claimed. The user must start a functioning engine or approve a Render build to establish that result.
- The real read-only database audit failed safely because MongoDB is unavailable. No collections, records or indexes were modified. Atlas connectivity/persistence remain unverified.

## Defects fixed and deployment deliverables

The existing container bound port 8000 regardless of a hosting platform's assigned `PORT`. Added a shared Python entry point honoring the assigned port with range validation and a consistent default. Docker now uses it; its liveness probe uses the same environment port. Logging remains sanitized with default access logs disabled and proxy headers untrusted. Tested both port parsing and actual startup.

Added Vercel project configuration at the correct frontend root: npm installation, production build/canary command, `dist` output, React SPA rewrites and basic security/microphone headers. The CSP currently allows HTTPS connections because the actual Render origin is unknown; tighten it to the confirmed API origin before release. Vercel routing/headers are parsed locally, not live verified.

Added a review-only Render Blueprint with backend root, Docker paths, readiness health check, manual autodeploy setting, private database/origin inputs and provider-generated signing secret. It proposes a paid Starter instance; actual cost and region need owner review before application. No region is set in this file, so Render's default applies unless the owner selects/edits it; region must be confirmed before creation. This is not an applied cloud configuration.

`docs/DEPLOYMENT.md` provides dashboard actions for GitHub/account approval, Atlas users/access lists/private URI, safe read-only audits and explicit insert/index installation, Render Docker and native alternatives, service outbound allowlisting, Vercel domains/API configuration/SPA routes, Anthropic model/budget setup, and a fresh-browser live acceptance sequence. It includes an unfilled verified-results table and rollback/data-preservation guidance. It identifies the exact actions needing approval and avoids invented credentials, domains or cloud-success claims.

## Executed verification

| Check | Observed result |
| --- | --- |
| Initial backend baseline | **121 passed**, 54.96 seconds |
| Backend after port change | **132 passed**, 56.53 seconds, including 11 assigned-port/entry-point tests |
| Python dependency consistency | **No broken requirements found** |
| Frontend unit/component/integration suite | **44 passed**, 0 failed |
| Production build and secret-canary check | **Passed**, 128 modules; no synthetic backend canaries or backend secret variable names in compiled assets |
| Production browser suite | **17 passed**, 35.8 seconds, actual headless Microsoft Edge with mocked APIs; includes 375/768/1440px and 11 accessibility page states |
| npm advisory audit | **0 known vulnerabilities** at execution |
| Python pip-audit | **No known vulnerabilities found** at execution |
| Final source credential-pattern scan | **114 text files, 0 matches**; limited high-confidence patterns, no secret values emitted; final documentation local-link checks also passed |
| Render YAML and Vercel JSON | **Parsed successfully**; root/context/output, rewrite, manual-deploy and readiness fields asserted locally; not provider-side execution/schema validation |
| Actual new entry point | **Started on PORT 8018**; `/api/health` 200, `/api/languages` 200, `/api/auth/me` 401, `/api/ready` expected 503 with offline DB; safe structured logs observed; process stopped afterward |
| Real local database audit | **Failed safely**, connectivity unavailable; no writes |
| Docker engine / container build | **Blocked** by unavailable engine; no image/build/runtime pass |
| Git history/staged-secret scan | **Unavailable**, no repository |
| GitHub push / hosted CI / Atlas / Render / Vercel / Anthropic / HTTPS integration | **Not executed or live verified** |

Backend tests use isolated MongoDB adapters and mocked Anthropic responses; browser tests use synthetic intercepted APIs. They cover auth, lessons, grading/progress, AI writing/tutoring/history, isolation and failure/limit behavior locally. They do not establish real production registration, DB durability, provider access or cloud CORS. Existing requests/ownership contracts and database data were preserved.

## Files changed in this phase

- `backend/app/serve.py` — new hosted/container entry point with validated `PORT`.
- `backend/Dockerfile` — shared entry point and assigned-port liveness probe.
- `backend/tests/test_deployment.py` — 11 meaningful hosted-port/startup-policy cases.
- `frontend/vercel.json` — Vercel build/output, SPA rewrites and security headers.
- `render.yaml` — review-only Render Docker service template; paid plan and private settings are explicitly documented.
- `docs/DEPLOYMENT.md` — complete dashboard and live-verification runbook; no fabricated final URLs.
- `docs/DEVELOPMENT.md` — deployment-runbook index link.
- `README.md` — target hosting architecture, deployment runbook/configuration links, current verified local counts and explicit undeployed resource status.
- `.gitignore`, `.dockerignore` — protect `.phase10/` local scratch artifacts.
- `PHASE_STATUS.md` — current evidence, changes and external blockers.

## Commands executed

Read-only inspection used `Get-Content`, `Get-ChildItem`, `rg`, `git rev-parse --show-toplevel`, `docker info`, and safe settings-presence checks. Official provider documentation was consulted for current dashboard/root/port/SPA/access-list conventions; sources are linked next to instructions in the runbook.

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pip_audit
.\.venv\Scripts\python.exe audit_database.py
$env:PORT = '8018'
.\.venv\Scripts\python.exe -m app.serve
```

The audit command's failure follows a successful pytest run in the same shell sequence; **pytest itself passed**. The entry point was checked with Python urllib GET requests to its four listed endpoints and then stopped. Its environment override existed only in that subprocess session.

From `frontend/`:

```powershell
npm test
npm run verify:build
npm run test:e2e
npm audit --audit-level=low
```

From the root, `.\backend\.venv\Scripts\python.exe .phase9/verify_publication.py` performed a read-only limited source/link/wording scan; Python JSON/PyYAML parsing and assertions checked deployment file paths/values. No private `.env` was read or printed. No Git mutation or external deployment command was executed.

## Required next owner participation

1. Supply the exact GitHub repository URL and whether it contains work; confirm existing accounts/projects/domains without credentials. Review the complete source/staging/history before an approved push.
2. Review/approve Atlas and Render region/tier/cost, Vercel project creation, provider integrations and network changes. The runbook identifies each dashboard action; none has been performed on the owner's behalf.
3. Enter database/JWT/Anthropic secrets privately in the relevant backend/dashboard fields. Never share them in chat or Vercel variables. Approve index/content initialization only after the read-only audit and backup review.
4. Supply actual public frontend/API URLs so exact CORS/CSP, health/readiness, direct-link refreshes and HTTPS can be checked. Resolve trusted proxy identity/shared throttle behavior without trusting arbitrary forwarded headers.
5. Approve dedicated test-account writes, live AI costs and any test conversation deletion before the real integration checks. Record persistence, logs, console, usage limits and mobile results before claiming success.

**Phase 10 remains pending external setup and live verification.** No final deployment URLs exist to report. No later-phase work or production data deletion occurred.

---

# Phase 9 — portfolio repository preparation (2026-11-07)

**Documentation, screenshots, ignore protections and verification workflow preparation are complete. Git publication remains blocked on owner confirmation of the destination. Stopped after Phase 9; no Git repository was initialized, no remote added, no commit created and nothing pushed.**

## Repository identity and publication boundary

Read-only `git rev-parse --show-toplevel` reports: `fatal: not a git repository (or any of the parent directories): .git`. Workspace is `C:\ai-mother-tongue`; Git CLI is `2.51.0.windows.1`. There is no local branch, origin URL, staging area or history to audit. Consequently, **Git-history and staged-content secret checks are unavailable, not passing**. The owner was asked for the exact GitHub URL and whether it is empty or existing; no destination has been supplied. Do not guess a remote or publish the workspace.

`docs/REPOSITORY_SETUP.md` records these details and proposes explicit inspection, initialization (new empty repository only), staging/review, commit and push commands. They are review-only. An existing remote requires inspection/integration with its history first. No force-push or history rewrite is proposed. Final publication needs a confirmed destination and reviewed staged content.

## Deliverables and every file changed

| File | Change |
| --- | --- |
| `README.md` | Replaced obsolete day/phase walkthrough with current project overview, problem statement, features, actual curriculum limits, stack, architecture/workflow Mermaid diagrams, folder map, PowerShell setup, environment names, main endpoints, testing and deployment instructions, security limitations and verification boundaries |
| `docs/DEVELOPMENT.md` | Separate maintenance index, source entry points and historical-report guidance; existing root report paths preserved |
| `docs/development/LEGACY_README.md` | Archived previous README as historical, superseded documentation; no obsolete instructions promoted to the public README |
| `docs/REPOSITORY_SETUP.md` | Repository identity, blocked checks and proposed Git commands before publication |
| `docs/screenshots/README.md` | Reproducible public screenshot capture instructions |
| `docs/screenshots/landing-desktop.png` | Actual compiled anonymous landing page, 1440 × 1000; no learner data |
| `docs/screenshots/landing-mobile.png` | Actual compiled anonymous landing page, 390 × 844; no learner data |
| `frontend/scripts/capture-portfolio.mjs` | Reusable headless capture of the public frontend only; denies API access, uses fresh browser contexts, closes its browser |
| `.gitignore` | Additional certificate/credential patterns, local database artifacts, tool caches and ignored publication scratch directory |
| `.dockerignore` | New repository-root context protection for private configuration, credentials, environments, dependencies, local data and generated files |
| `backend/.dockerignore` | Additional nested private configuration/certificate/credential and database-artifact protections; runtime Dockerfile COPY scope unchanged |
| `.github/workflows/verify.yml` | Preserved existing backend/frontend checks; added 15-minute job timeouts and cancellation of superseded runs; no deploy/publish action |
| `PHASE_STATUS.md` | This verified delivery record |

Ignored `.phase9/verify_publication.py` is local read-only verification tooling, not a publication deliverable. Application source, API contracts, dependency manifests, database records and existing technical reports were not changed. No data/index migration or seed operation ran.

## Executed checks and results

| Check | Result |
| --- | --- |
| Repository identity | Executed; no Git repository/remote present; no Git mutation |
| Working-source credential-pattern scan | **Passed limited scan: 109 text files, zero matches** for Anthropic/GitHub token shapes, AWS access IDs, private-key blocks and credentialed MongoDB URIs; emits paths/rule/line metadata only, never matched values |
| Private environment handling | Private `.env` files excluded from content inspection; none found outside excluded directories; example templates are public placeholders |
| New README/docs local link and image targets | **Passed**, zero broken targets in the public README and three new documentation pages |
| Public wording/API checks | **Passed** obsolete day/phase labels absent; quiz field is actual `submission_id`, lesson search parameter is actual `q` |
| Workflow YAML | **Parsed successfully** using available PyYAML BaseLoader; push/PR triggers, backend/frontend jobs, read-only contents permission and both job timeouts verified |
| Workflow command coverage | **Passed static check** for pytest, pip-audit, npm install/tests/build/browser checks and Docker build; this is not a GitHub-hosted workflow execution |
| Capture-script syntax | **Passed** `node --check scripts/capture-portfolio.mjs` |
| Real compiled frontend screenshots | **Passed**, headless Microsoft Edge, desktop and mobile images captured and visually inspected; no backend/provider used |
| Git history/staged secret audit | **Unavailable**, no `.git`; cannot conclude that an external repository history is clean |
| Hosted GitHub Actions / push | **Not executed**, destination unconfirmed |

The source credential-pattern scan is narrow and not a comprehensive secret or personal-data audit. Ignore-rule syntax was reviewed, but Git's ignore matcher could not be exercised here without initializing a repository. Review ignored/staged files and run a dedicated history/staging scan once the correct repository exists. No private values were written into documentation or screenshots.

The initial screenshot run encountered a local paging/resource error and then a browser screenshot protocol error. Retrying with GPU rendering disabled succeeded. Final captures remove only transient heading focus via blur; application styling is unchanged. Both images were visually checked. The temporary preview was stopped after capture.

The full application test/build/audit results below remain the **previously executed Phase 8 results**, not a fresh Phase 9 regression run: 121 backend tests, 44 frontend tests, 17 production-browser tests, build/canary and final dependency scans passed. They were not rerun for documentation/ignore/workflow-only changes. No new live database, provider, Docker or hosting pass is claimed.

## Commands used

Read-only inventory/code inspection used `Get-Location`, `Get-ChildItem`, `Get-Content`, `rg`, `git rev-parse --show-toplevel`, `git --version`, and `node --version`. Documentation and ignore/workflow files were edited directly; previous README was copied to the historical archive. Verification/capture commands, starting at the root unless noted:

```powershell
.\backend\.venv\Scripts\python.exe .phase9/verify_publication.py
# YAML parsed and assertions executed with Python/PyYAML in a read-only -c command.
# From frontend/:
npm run preview -- --host 127.0.0.1 --port 4179 --strictPort
node scripts/capture-portfolio.mjs
node --check scripts/capture-portfolio.mjs
```

The verification script checks source credential patterns, documentation links and public wording/contracts, and statically checks the workflow. It is ignored scratch tooling and does not read private environment values. Preview was terminated after capture. The README contains exact local setup, test and production-build commands; `docs/REPOSITORY_SETUP.md` contains the proposed, unexecuted Git sequence.

## Remaining blockers

- Exact owner-confirmed GitHub URL and remote state are required before Git changes. History/staging audits and actual hosted CI need that repository.
- Existing release gates remain: live MongoDB/index/integrity verification, working Docker engine/build/runtime checks, real Anthropic model access if AI is enabled, and actual HTTPS/proxy/hosting validation.
- No license was invented; the owner has not selected one. No ownership, live deployment URL, GitHub badge or contributor claim was fabricated.

Stopped after Phase 9. No publication, destructive database operation or later-phase feature work was performed.

---

# Phase 8 — production preparation and final verification (2026-11-07)

**Phase 8 implementation and local verification complete; stopped after Phase 8. Live release remains gated by unavailable MongoDB/index verification, an unavailable Docker Desktop engine, and unverified live Anthropic access if enabling AI. No deployment was performed.** TEST_REPORT.md is the final executed-results record; PRODUCTION_READINESS.md contains the deployment/configuration guide. Earlier phase sections below are historical.

## Final executed results

| Check | Result |
| --- | --- |
| Full pytest | **121 passed**, 52.05 seconds; isolated Mongo/provider fixtures, including 16 new production/security cases |
| Frontend component/integration/unit tests | **44 passed**, 0 failed |
| Real production-browser suite | **17 passed**, 27.7 seconds, actual headless Microsoft Edge; synthetic API fixtures |
| Browser accessibility | **11 page states passed** tested axe-core WCAG 2 A/AA rules after correcting contrast defects; no suppressed findings; not a WCAG certification |
| Responsive browser checks | **375, 768 and 1440 px passed**, no course-page horizontal overflow and correct mobile menu behavior |
| Production frontend build | **Passed**, Vite 7.3.7, 128 modules; JS 319.40 kB / 104.10 kB gzip; CSS 48.03 kB / 10.82 kB gzip |
| Frontend build secret-canary check | **Passed**, synthetic backend canaries and backend secret variable names absent from compiled assets |
| npm audit | **0 known vulnerabilities** in the final installed graph |
| Full Python pip-audit | **0 known vulnerabilities across 90 packages** after runtime/tooling updates |
| pip check | **No broken requirements found** |
| Actual host backend smoke | **Passed** patched Uvicorn startup on loopback; health/catalog HTTP 200, missing-auth HTTP 401, expected offline DB readiness HTTP 503; security headers present |
| Live MongoDB/index/integrity audit | **Blocked / command failed safely**; no real records/indices verified or modified |
| Backend Docker build | **Blocked / command failed**: Docker Desktop unable to start; no image/runtime/OS-scan pass claimed |
| Live provider, remote CI, real hosting/TLS/Nginx | **Not verified/executed**; mocked tests and local host/Edge checks are not live integration |

## Audit findings fixed

- Upgraded vulnerable Router/Vite packages while retaining React 18, route contracts and the existing Vite application. Node requirement is now `^20.19.0 || >=22.12.0`; verified on 22.19.0. Updated Python FastAPI/Pydantic/Starlette/Motor/PyMongo/multipart/dotenv dependencies and pip/pytest tooling. Replaced vulnerable python-jose/ECDSA usage with PyJWT HS256 and removed the replaced packages from the project environment. Existing supported HS256 token format, revocation and bcrypt/bcrypt_sha256 compatibility are retained; no user/hash migration ran.
- Initial npm audit reported four affected packages (three moderate, one high); initial root Python scan reported 27 advisory entries in four packages. A full environment scan also found installer/test-tool advisories. Final complete scans have zero known findings; none were ignored to achieve that result.
- Production settings require an explicit signing secret, explicit MongoDB configuration, exact HTTPS frontend origin and either both AI key/model or neither. Template signing secrets and unsupported JWT algorithms fail closed. Secret-bearing fields are hidden from settings repr/errors. Production API docs are disabled; a fresh-process test executes the actual production app and verifies docs/CORS behavior without connecting a database.
- Production CORS no longer appends localhost origins or enables cookie credentials. Allowed methods/headers are explicit; denied-origin behavior is tested. The frontend permits only VITE_API_URL as a VITE_ variable, rejects credential/path/query/plain-HTTP production origins and defaults to same-origin `/` when unconfigured.
- Added general bounded per-process/IP API limiting, shared atomic MongoDB login/IP and IP-email throttling, and registration/IP limits. Keyed hashes avoid storing raw email/IP in throttle metadata. Health stays cheap/available; readiness remains rate-limited. Proxy identity is server-resolved, not taken from arbitrary forwarded headers. Trusted-edge configuration and aggregate limits are documented as deployment requirements.
- Added sanitized structured request logs with correlation ID, method, route template, status and duration; no request body/query/token/email/IP/provider error/DB URI. Unexpected errors return safe 500s. API mutation bodies are capped at 64 KiB; responses include request ID, no-sniff/frame/referrer and no-store protections. Default access logging is disabled in deployment commands/image.
- Extended read-only integrity auditing for malformed lesson/quiz content, orphan quizzes, duplicate lesson/quiz links and required index verification. Duplicate quizzes now return 409 rather than an arbitrary first quiz. Production readiness requires the history cursor and authentication-throttle TTL indices in addition to existing critical indices. Only the existing explicit audited index installer can create them; none were installed live.
- New registrations require 12-character passwords; existing password login remains compatible. Login controls expose invalid/error state; added request timeout guidance and a frontend render error boundary with a recoverable accessible message.
- Real browser axe scans found low-contrast captions/body text across public/auth/workspace/lesson/tutor/profile surfaces. Corrected those colors, enlarged a tiny landing caption and fixed decorative text contrast without route/data changes. Final eleven page scans pass tested rules. Actual phone/tablet/desktop layout checks pass.
- Hardened the backend Dockerfile with production default mode, updated installer, explicit runtime-only COPY, non-root user, bytecode-disabled environment, safe log config and liveness health check. Added an illustrative same-origin Nginx configuration and a verification-only CI workflow. Neither is claimed as an executed deployment; Docker build was attempted and blocked by its engine.

## Coverage and verification boundaries

Tests cover registration/login/logout/current user, invalid/missing/expired/revoked JWTs, duplicate users and hash compatibility; catalog/preferences/lesson filtering/structured practice/completion; ObjectIds, hidden answer keys, quiz validation/server grading/idempotency/atomic counters/averages; AI tutor/translation/grammar prompts/errors/timeout/quotas; saved conversation isolation/restore/legacy preservation/deletion/bounded context; progress/recommendations; and optional speech supported/unsupported/error behavior. The new production tests add settings/CORS/body limits/logging/throttling/index readiness. The browser suite exercises compiled registration/login/lesson/quiz, AI writing/history, anonymous redirects, three widths, and eleven accessibility page states.

Backend tests use isolated mongomock collection adapters and mocked provider responses/HTTP transport. Edge tests intercept all APIs with synthetic fixtures and do not claim a real database/provider end-to-end run. Live MongoDB was retried via the audit command and remains unreachable. A real Uvicorn process started with development defaults, emitted safe offline/readiness warnings and returned the expected HTTP statuses; it was stopped afterward. That is not a production container/runtime success. No real microphone or paid provider call ran. Real screen-reader/speech-device behavior and additional browsers still need manual review.

An initial browser assertion used the wrong menu breakpoint and was corrected to 760px. Preview/axe-wrapper resource failures prevented intermediate checks from completing; direct browser-side axe now avoids that wrapper. Pre-fix contrast scans failed and final full scans passed after actual style corrections. TEST_REPORT.md preserves these distinctions; no failed/skipped check was counted as a pass. Temporary diagnostic reports/screenshots are ignored.

## Every Phase 8 file changed

New files:

- `backend/app/security.py` — bounded anonymous traffic limit, safe JSON request logs/headers/errors
- `backend/app/auth_limits.py` — persistent atomic HMAC-keyed login/registration throttles
- `backend/logging.json` — request logger configuration without default access/verbose provider logging
- `backend/tests/test_phase8.py` — 16 production/auth/rate/CORS/log/body/integrity cases, including actual production-app import/routing
- `frontend/src/components/ErrorBoundary.jsx` — accessible render-failure recovery
- `frontend/tests/production.test.js` — public-config/secret/HTTPS and timeout checks
- `frontend/playwright.config.js` — real browser production preview/report configuration
- `frontend/e2e/production.spec.js` — workflow, responsive and eleven accessibility page tests
- `frontend/scripts/verify-build.mjs` — synthetic backend secret canary build/output verification
- `deploy/nginx.conf.example` — illustrative SPA/API reverse proxy and frontend headers
- `.github/workflows/verify.yml` — verification-only backend/frontend/audit/browser/Docker workflow; not remotely executed
- `PRODUCTION_READINESS.md` — environment, throttling/proxy/CORS/logging/database/container/hosting guide and release gates
- `TEST_REPORT.md` — final executed checks, findings, versions, commands and limitations

Updated files:

- `.gitignore` — temporary phase/browser reports excluded
- `backend/.dockerignore`, `backend/Dockerfile` — runtime image isolation/hardening
- `backend/requirements.txt`, `backend/requirements-dev.txt` — patched runtime/test/audit dependencies
- `backend/.env.example` — production mode and rate limit names/defaults
- `backend/app/config.py` — fail-closed environment/origin/URI/algorithm validation and hidden secret repr
- `backend/app/auth_utils.py`, `backend/app/routers/auth.py` — PyJWT/token guards and pre-hash auth throttling
- `backend/app/database.py`, `backend/audit_database.py` — throttle collection/TTL, production index requirements and integrity reporting
- `backend/app/main.py`, `backend/app/ai_middleware.py` — CORS/docs/security middleware and generic mutation-body cap
- `backend/app/models.py` — new-registration password/email bounds
- `backend/app/routers/quiz.py` — malformed question/duplicate quiz-link rejection
- `backend/tests/conftest.py`, `backend/tests/test_phase2.py` — isolated throttle state, retained JWT tests and secure synthetic signature fixture
- `frontend/package.json`, `frontend/package-lock.json` — audited Vite/Router/browser/a11y tooling, Node requirement and verification scripts
- `frontend/vite.config.js`, `frontend/.env.example` — public environment guard, HTTPS/same-origin deployment instructions
- `frontend/src/api/client.js`, `frontend/src/api/errors.js` — same-origin production default and timeout behavior
- `frontend/src/App.jsx` — render boundary
- `frontend/src/pages/Login.jsx`, `frontend/src/pages/Register.jsx` — error association and stronger new-password controls
- `frontend/src/styles/base.css`, `public.css`, `workspace.css`, `learning.css` — verified contrast corrections
- `frontend/tests/interface.test.js` — password policy/error-boundary tests
- `README.md`, `PROJECT_CONTEXT.md`, `AI_FEATURES.md`, `CONVERSATIONS.md`, `FRONTEND_PREVIEW.md`, `PHASE_STATUS.md` — current stack, deployment, test and supersession notes

No existing collections/users/progress/content were deleted/reset/migrated. No real credentials were invented or printed. Generated dependency/build/test files are ignored except the project npm lockfile. The workspace has no Git metadata; this is the edit inventory, not a claimed Git diff.

## Commands and operation

Complete executed verification/install command details and final versions are in TEST_REPORT.md. Principal checks were:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pip_audit --format=json --desc off --output ..\.phase8\python-audit.json
.\.venv\Scripts\python.exe audit_database.py

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run verify:build
npm audit --json
npm run test:e2e

Set-Location C:\ai-mother-tongue
# This was attempted and failed because the Docker engine could not start:
docker build --pull -t ai-mother-tongue-backend:phase8 backend
```

Actual host smoke used loopback port 8018 with `--no-access-log --no-proxy-headers --log-config logging.json`; expected health/catalog 200, missing auth 401 and offline readiness 503 were executed over HTTP and security headers checked. The temporary frontend preview on 4179 and backend smoke server were stopped after verification. No deployment services were published. Some package/network/build/browser commands used approved execution outside the sandbox. Docker Desktop startup was attempted and timed out; manual engine assistance was requested once, not assumed to have occurred.

For ongoing local development with existing private configuration:

```powershell
# Backend terminal
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 --no-access-log --no-proxy-headers --log-config logging.json

# Frontend terminal
Set-Location C:\ai-mother-tongue\frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

For production, follow PRODUCTION_READINESS.md: supply real private environment, restore/audit the actual database and install only reviewed indices, complete Docker/image/runtime/readiness checks on a working engine, configure real HTTPS and trusted proxy identity, and verify provider access if AI is enabled. Current tests do not remove those release gates. **Stopped after Phase 8; no Phase 9 or deployment work performed.**

---

# Phase 7 — optional voice-based learning (2026-11-07)

**Implemented and frontend tests/build verified. Stopped after Phase 7.** Real-device microphone/audible-output/browser-vendor service behavior remains unverified; all speech-specific automated tests simulate browser APIs. Earlier phase sections below remain historical.

## Delivered

- Evaluated browser Web Speech synthesis/recognition first using the Web Speech API specification and browser API documentation. Chose progressive enhancement without a paid speech service, SDK dependency, backend route, voice API key, or database change.
- Added optional target-language pronunciation buttons for lesson vocabulary and example sentences. Speech uses an exact locale voice or a same-language regional fallback; it never defaults to an unrelated language. Available voices load at mount and via `voiceschanged`; no installed matching voice yields a readable unavailable state and disabled playback.
- Added lesson speaking practice with a selectable real example/word, normal/slower Listen/replay, Stop playback, Start/Retry speaking and Cancel listening. Up to 20 short phrases (300 characters each) are drawn from actual examples/vocabulary; incomplete ellipsis templates are excluded from recognition comparisons. Teaching-note translations are not incorrectly read as target-language examples.
- Detects standard or prefixed SpeechRecognition. Microphone practice requires a secure context and explicit user button press; no automatic permission request or capture occurs. Recognition is one-shot/final-results-only in the lesson locale, with no automatic restart and a 20-second cancellation timer.
- Blocks overlapping recognition starts and disables playback/phrase changes during capture. Starting recognition stops app playback. Cancellation, API errors, deadline and navigation detach handlers/abort capture. Owned utterances are cancelled on navigation and stale callbacks are ignored.
- Shows safe permission/policy/missing-device/network/no-speech/unsupported-language/startup messages and fallback text when features are absent. Written learning and completion continue to work without speech APIs, device voices, microphone permission, or a working recognition service.
- Compares recognized text with expected practice text using Unicode-aware normalized word sequences and longest common subsequence alignment. Feedback lists matching, missing/out-of-order and additional/out-of-order words. Case/punctuation/apostrophe variants are normalized; accents and Hindi marks are retained. Duplicate words/order are respected. It is not a phonetic, accent or fluency evaluation, and numeric/semantic equivalents are not invented.
- Feedback is unscored and ephemeral; no transcript/audio is persisted or sent to application/Anthropic APIs. Browser speech services may process audio/text remotely and may need network access; that limitation is disclosed before microphone use. Replay plays the expected phrase, not a recorded learner utterance.
- Added accessible labels, phrase-specific button names, live statuses/errors, keyboard focus styles, wrapped mobile-friendly actions and 44px minimum action-button height. Reading/written exercises remain the fallback.

## Verification

| Check | Result and scope |
| --- | --- |
| Frontend automated tests | **41 passed**, 0 failed; 28 prior tests plus 8 new speech DOM cases and 5 algorithm/capability cases; existing Router future warnings |
| Production build | **Passed**, Vite 5.4.21; 122 modules; JS 303.84 kB / 98.24 kB gzip; CSS 48.07 kB / 10.86 kB gzip |
| Backend | Unchanged; not rerun for this frontend-only phase. Last Phase 6 result: 105 passed |
| Database/content preservation | No migration, seed, index change, collection deletion or live database write performed |
| Real browser microphone/audible/mobile QA | Not performed; manual preview checklist in VOICE_FEATURES.md |

Speech tests cover absent APIs, standard/prefixed recognition, secure/insecure contexts, no automatic mic start, dynamically loaded voices, exact/regional voice selection, missing-language-voice fallback, slow playback/cancel/navigation cleanup, final transcription, count/missing-word feedback, retries, permission errors without raw browser details, cancellation/stale callbacks, constructor/start failure, the 20-second capture deadline, playback error recovery, and no application POST for voice practice. Pure tests cover normalization, Hindi/accents, repeated/reordered/extra/missing words, 100-token comparison bounds and safe error mapping. All existing UI/auth/session/lesson/quiz/AI/conversation tests continue to pass. No failed test was skipped.

## Limitations and privacy

Web Speech interface availability does not guarantee an installed voice, recognition language, service/network access, permission, or working hardware. No hardcoded browser-version support promise is made. Local-only recognition/experimental language pack installs are not assumed or automatically requested. The implementation makes no offline recognition guarantee.

Voice playback covers short target-language material, not a narrated complete audio course. Transcripts are capped at 2000 characters and comparison at 100 tokens per side; utterances at 2000 characters. Recognized digits may differ from written number words, dialect/ASR errors may cause mismatches, and a matching transcript does not establish accurate pronunciation. All feedback remains separate from progress/quiz scoring.

The app does not record audio files or upload/save voice data to FastAPI/MongoDB/browser storage. This does not assert anything about the browser speech vendor's own processing/retention. Existing live MongoDB/Anthropic blockers are not solved or retested by this browser-only phase. Browser-specific hardware, permissions, real audio quality, screen-reader/mobile layout and vendor language coverage still require manual validation.

## Every file changed

New:

- `frontend/src/voice/speech.js` — locale/capability/voice selection helpers, safe recognition errors and bounded Unicode word comparison
- `frontend/src/voice/VoiceContext.jsx` — shared lesson playback lifecycle and pronunciation button
- `frontend/src/components/VoicePractice.jsx` — optional microphone practice, replay/retry/error/privacy/feedback UI
- `frontend/tests/voice.test.js` — capability/language/algorithm/error unit tests
- `VOICE_FEATURES.md` — evaluation references, implementation, limits, privacy and manual preview

Updated:

- `frontend/src/pages/LessonDetail.jsx` — actual vocabulary/example audio controls and optional speaking-practice section
- `frontend/src/styles/learning.css` — accessible responsive voice actions and feedback styling
- `frontend/tests/interface.test.js` — isolated browser speech mocks and eight supported/unsupported/error/cleanup cases
- `README.md`, `PROJECT_CONTEXT.md`, `FRONTEND_PREVIEW.md`, `PHASE_STATUS.md` — current phase documentation and verified results

No backend source, dependency manifest, lockfile, existing content/progress/user record or environment file changed. Generated ignored build output is not source. The workspace has no Git metadata; this is an edit inventory, not a claimed Git diff.

## Commands and preview

Source/config/report inspection used PowerShell Get-Content and existing repository files; edits used apply_patch and UTF-8 Python writes. Browser API evaluation consulted the official community specification and MDN (linked in VOICE_FEATURES.md). Used the already-installed Babel parser/generator via `node --input-type=module` to format the new speech modules, lesson component and unit test without installing a formatter/dependency.

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
npm run dev -- --host 127.0.0.1 --strictPort
# Open http://localhost:5173, sign in and open a lesson.
```

The first speech test run passed 39 cases; two additional deadline/playback-error cases brought final verification to 41. The final build succeeded after those changes. Some Vite/esbuild checks used approved execution outside the sandbox. No real microphone was activated by the agent and no external speech account or credential was created.

Use the existing backend startup/configuration to load real lessons; speech itself needs no new API/backend service. VOICE_FEATURES.md and FRONTEND_PREVIEW.md contain manual supported/unsupported, allow/deny, network, retry, narrow-screen and navigation checks. **Stopped after Phase 7; no next-phase work or deployment performed.**

---

# Phase 6 — persistent conversations and personalized learning (2026-11-07)

**Implemented, isolated tests/build verified, stopped after Phase 6.** Live MongoDB and Anthropic verification remain blocked/unverified. This entry supersedes the previous phases' statements that chat is view-only or not restored.

## Completed behavior

- Reviewed existing chat writes and collection handles: one `chat_history` document per user/reply pair, no conversation ID, with level/created_at only on newer Phase 5 records. The read-only live audit was retried and failed to connect; actual stored records/counts could not be inspected. No live migration or data rewrite was attempted.
- Added an owned `conversations` collection with ordered complete exchanges, explicit IDs, UTC creation/update/turn timestamps, selected level and fixed target language.
- Implemented authenticated, cursor-paginated list and detail APIs, explicit deletion and server-derived recommendations. Ownership predicates apply to every read/continuation/copy/delete; guessed foreign IDs return 404. Response fields exclude owners, leases and arbitrary stored metadata.
- Preserved legacy records through a read adapter: old ObjectId records appear as recovered single-exchange conversations; missing time is visibly marked as estimated from ObjectId creation, not invented as an exact message timestamp. Missing target is inferred from the current profile until continuation. Reading is read-only. Continuing creates one idempotent copy linked to the original record without overwriting it. Lists deduplicate both formats. No bulk migration exists.
- Frontend restores selected history after refresh/remount, offers conversation selection, older-page loading, New chat and explicit confirm/cancel deletion controls. Only the account-scoped selected ID is stored in the browser; transcripts reload through authenticated APIs. New chat starts an empty draft and persists on the first submitted message.
- Server memory uses only the last three stored exchanges, each role message truncated to 1000 characters; the current message stays bounded to 4000. Client-supplied history remains accepted for compatibility but is ignored. Conversation growth stops at 100 saved exchanges; another send receives 409 and requires a new chat.
- Added an expiring MongoDB per-conversation lease to serialize sends across workers. Saving requires the lease ID and undeleted owner document. Stale/in-flight requests cannot overwrite a newer lease or resurrect deleted transcripts. Phase 5 per-account quotas/output limits/timeout and local concurrency guards remain.
- Personalization reads actual target-language completion and valid linked quiz percentages. Recommendations prioritize quiz averages below 60%, then unfinished lessons after lower levels, then completed readings with a real quiz and no saved percentage attempt. Up to three reasons are displayed on dashboard/tutor. Per-lesson performance uses all valid saved percentage attempts; raw legacy point scores are excluded. No invented proficiency or achievements are assigned.
- Tutor prompts include bounded verified progress, short suggested practice, native language, level and the conversation's fixed target. A profile target change affects new conversations/current recommendations while existing conversation context keeps its original target.
- Defined indefinite retention until explicit owner deletion. Deletion removes transcript/title content, retains a metadata-only tombstone to block recovery/resurrection, and deletes the linked raw legacy source only on that explicit request. Repeat DELETE can finish a partial legacy-source cleanup. Other conversations/users/lessons/progress/usage are preserved. Paid replies that fail to save remain visible with a warning and are not silently retried.
- Added optional nonunique owner/cursor indexes to the existing explicit audited index-install command; none were installed on a real database. No new dependencies, vector database, embeddings, summarizer or automatic retention job were introduced.

## Verified results

| Check | Final result |
| --- | --- |
| Full backend regression + new tests | **105 passed**, 157 retained Starlette/python-jose deprecation warnings |
| Frontend behavior/session tests | **28 passed**, 0 failed; jsdom/Axios fixtures, existing Router future warnings |
| Production build | **Passed**, Vite 5.4.21; 119 modules; JS 295.23 kB / 95.25 kB gzip; CSS 47.19 kB / 10.68 kB gzip |
| Read-only live database audit | Failed safely: MongoDB unreachable; no migration/index/content writes run |
| Live provider, live persistence, browser visual QA | Unverified; no API key or reachable live DB used and no screenshot claim |

Ten new backend cases cover persisted ordered turns/timestamps, owner isolation for list/read/send/delete, legacy reads and idempotent copy preservation, explicit idempotent deletion with raw-source cleanup, deletion during an AI request, 100-exchange/busy guards, ignoring forged client memory, actual progress/quiz recommendations and fixed conversation target, cursor pagination/ID/auth validation, and level progression. Phase 5 tests were updated to assert server-owned memory and the new persistence destination while retaining timeout/error/quota coverage. Frontend tests add refresh-equivalent remount restoration, selection/new drafts, confirmation/cancellation/deletion, and displayed recommendation reasons; existing navigation/forms/AI writing/session tests still pass.

An initial targeted test expected `40%` rather than the correctly formatted `40.0%` and was corrected. The first complete regression run revealed that the in-memory Mongo adapter needed `create_index` for the new optional indexes; the adapter was extended, and the final full suite passed. These were corrected test/harness mismatches, not ignored failures.

## Migration, retention and remaining limits

See CONVERSATIONS.md for the exact data/API contracts, safe lazy-copy behavior, inferred timestamp/language rules, deletion semantics and recommendation algorithm. Actual records must still be inspected after MongoDB is available before any administrator-led bulk work. Non-ObjectId legacy records remain stored for manual review and are not listed by this API. There is no automatic normalization of malformed imported data.

Saved conversations have no TTL or automatic purge. The per-conversation cap does not establish a total-account storage quota. Explicit deletion removes application-visible content, not independent backups or provider-retained data. New failed requests can leave an empty saved conversation. A paid retry is a fresh request/reservation, not an idempotent provider replay. Conversation-lease contention can consume a usage reservation without calling the provider. Five-minute expired leases recover after crashes; process-local Phase 5 concurrency guards are not distributed locks, whereas conversation leases and account quotas are MongoDB-based. List ordering uses ObjectId creation order rather than last activity; hidden tombstones can produce an empty page with an older cursor. All these behaviors are documented.

## Every file changed in Phase 6

New:

- `backend/app/conversation_store.py` — bounded owned storage, public field mapping, UTC handling and legacy adapter/copy
- `backend/app/personalization.py` — deterministic scoped progress and quiz-based recommendations
- `backend/app/routers/conversations.py` — authenticated history, pagination, deletion and recommendations
- `backend/tests/test_phase6.py` — isolated preservation/isolation/context/personalization tests
- `frontend/src/components/Recommendations.jsx` — shared reasoned recommendation cards
- `CONVERSATIONS.md` — data review/migration, APIs, retention/deletion, context/cost limits and preview

Updated:

- `backend/app/models.py` — optional conversation ID on chat request/response
- `backend/app/database.py` — additive collection handle and explicitly installed optional cursor indexes
- `backend/app/main.py` — conversation router registration
- `backend/app/routers/ai.py` — server-owned memory, atomic leases, persisted turns and progress-aware tutor prompts
- `backend/tests/conftest.py` — isolated collection, cursor sorting/limits, deletion and index adapter support
- `backend/tests/test_phase5.py` — retained AI regressions adapted to persistent server-owned chat
- `frontend/src/pages/Chat.jsx` — history restoration, selection/new/delete, fixed conversation language and bounded-context notice
- `frontend/src/pages/Dashboard.jsx` — personalized recommendation panel
- `frontend/src/hooks/useResource.js` — ignores responses after cancellation to prevent stale history switches
- `frontend/src/styles/learning.css` — responsive conversation controls and recommendations
- `frontend/tests/interface.test.js` — persistent chat fixtures and UI coverage
- `README.md`, `PROJECT_CONTEXT.md`, `AI_FEATURES.md`, `FRONTEND_PREVIEW.md`, `PHASE_STATUS.md` — current behavior, preview, verification and supersession notes

No dependency manifests or lockfiles changed. Generated build output is ignored. No real database documents were modified/deleted by this implementation turn; deletion tests run only in isolated memory. The workspace has no Git metadata, so this is the edit inventory rather than a claimed Git diff.

## Commands used

Source review used PowerShell `Get-Content`, searches and UTF-8 file inspection/writes; edits used apply_patch and existing Python. Verification commands:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe -m pytest tests/test_phase5.py tests/test_phase6.py -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
```

Optional formatting was attempted with `npm exec --yes --package=prettier@3.6.2 -- prettier --write src/pages/Chat.jsx src/pages/Dashboard.jsx src/components/Recommendations.jsx src/hooks/useResource.js src/styles/learning.css tests/interface.test.js`; its automatic approval review timed out before execution. An offline retry (`npm exec --offline --yes --package=prettier@3.6.2 -- prettier --write ...`) failed because the formatter was not cached. Formatting was not treated as a functional pass or an unsafe-action rejection. Final tests/build subsequently completed successfully; no dependency was installed to work around this optional tooling issue.

Some Node/esbuild checks used approved execution outside the sandbox. Tool scheduling/approval caused delays; only completed verification is reported above. No secret values were read/printed or invented, and no paid provider calls or real index/seed/deletion operations were made.

## Run and preview

Keep the existing private MongoDB/JWT/Anthropic configuration; Phase 6 adds no environment variable. Live operation requires restoring MongoDB and configuring a usable provider key/model from Phase 5. In separate PowerShell terminals:

```powershell
# Terminal 1
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Terminal 2
Set-Location C:\ai-mother-tongue\frontend
npm run dev -- --host 127.0.0.1 --strictPort
# Open http://localhost:5173, sign in, then /chat.
```

Manual preview instructions are in CONVERSATIONS.md and FRONTEND_PREVIEW.md. **Stopped after Phase 6; no next-phase work or deployment was performed.**

---

# Phase 5 — reliable AI learning tools (2026-11-07)

**Implementation and mocked verification complete. Stopped after Phase 5.** No usable Anthropic key is configured, so live provider/model access remains unverified. Earlier phase sections below are historical; this is the current phase result.

## Delivered and preserved

- Inspected the original synchronous Anthropic integration, hardcoded model, request schemas, config, app/database lifecycle, frontend chat, navigation, and test harness.
- Replaced blocking requests with `AsyncAnthropic`, explicit HTTP timeout plus wall-clock deadline, bounded output, async client closure and zero automatic retries. Removed the hardcoded model. Both a private API key and explicitly selected `ANTHROPIC_MODEL` are required; no default model is assumed valid.
- Checked official model/SDK documentation and the installed SDK interface. Retained `anthropic==0.28.0` and `httpx==0.27.0`: their async Messages integration works with Python 3.12.6, accepts configured string model IDs, and passes a real-SDK MockTransport serialization/parsing test. This establishes basic SDK compatibility, not live access to any model or support for every newer provider feature. Official references and configuration guidance are in AI_FEATURES.md.
- Added safe errors for missing configuration, provider auth/model errors, timeout, provider rate limiting, connection failures, empty/truncated output and malformed grammar JSON. No raw provider exception messages, keys, or submitted private text are returned in those errors.
- Validated nonblank 1–4000 character input, catalog languages, learning levels, six bounded prior chat turns (1000 characters each, user/assistant only), and 64 KiB POST bodies before JSON parsing, including chunked bodies.
- Tutor prompts use canonical native language, target language and selected level, with short level-appropriate practice, corrections, native-language help and follow-up. Browser sends recent context. Grammar prompts preserve meaning, request correction in the selected writing language and explanations in the native language. Untrusted text boundaries are included; no model tool execution is provided.
- Retained the professional tutor UI and added level selection, context and availability/usage notice. New protected `/translate` and `/grammar` pages reuse the catalog and UI components, expose source/target or writing-language/level selection, and display plain-text output with accessible labels/statuses, responsive layouts, loading, copy feedback and manual-copy fallback. Results clear when inputs change; drafts survive errors; synchronous guards prevent duplicate submits and page exit aborts browser requests.
- Added persistent shared quotas across all AI tools: default 10 attempts/minute, 100/UTC day/account, atomic MongoDB reservations. Failed provider attempts count; invalid input, missing configuration, quota rejections and blocked overlaps do not. Default one active request per user and four per process prevent local overlap/overload. Quotas are shared across workers; concurrency guards are per process, explicitly documented.
- Kept original POST routes and response keys compatible: chat `reply`, translation `translation`, grammar formatted `result`. Grammar adds validated `corrected_text`/`explanation`; chat adds UTC timestamp and `history_saved`. A successful paid chat reply is still returned if history persistence fails, with a visible warning instead of discarding the reply.
- Added authenticated `/api/ai/capabilities` for configuration presence, limits and timeout. It never calls the provider or claims live model validation; `live_verified` remains false.

## Data and environment

No private `.env` was present and no usable key was configured at inspection; only boolean presence was printed. No credentials were created or exposed. The `.env.example` documents names and nonsecret defaults, including a blank model selection. Configure a model available to your own account using Anthropic's official Claude API model list; do not reuse the removed hardcoded model without checking it.

`ai_usage` is a new additive collection with one native-unique `_id` document per account: current minute/day buckets and counts only. Conditional bucket resets and atomic limit checks survive restarts; no new explicit index or migration is needed. Existing user/lesson/progress records and seed behavior are unchanged. New chat inserts retain existing fields and add level/UTC creation time. Translation/grammar text is not persisted by the application. No collection deletion, real database writes, index installation, seed execution, or existing-document migration was performed in this phase.

MongoDB was unavailable in the previous phase; live database connectivity/persistence was not reverified here. All tests patch collection handles to isolated in-memory fixtures. No live Anthropic request or paid test was made. Prompt quality, real model access/billing, live MongoDB quotas/history, browser layout and real clipboard permissions remain unverified. Account-wide quotas are not cross-account budget enforcement or account-farming prevention; see AI_FEATURES.md for exact operational limits.

## Final verification evidence

| Check | Result |
| --- | --- |
| Full backend tests | **95 passed**, 114 existing Starlette/python-jose deprecation warnings; includes 37 Phase 5 cases plus all 58 previous tests |
| Frontend tests | **25 passed**, 0 failures; jsdom + Axios fixtures, existing Router future warnings |
| Production build | **Passed** — Vite 5.4.21, 118 modules; JS 290.95 kB / 94.03 kB gzip; CSS 46.70 kB / 10.57 kB gzip |
| Dependency compatibility | `pip check`: **No broken requirements found**; Python 3.12.6, Anthropic 0.28.0, HTTPX 0.27.0 |
| Real SDK request format | **Passed** using installed SDK + HTTPX MockTransport, no network |
| Live provider/model | **Unverified**, no usable private API key/model configuration |
| Live persistence and browser visual QA | Not performed; prior MongoDB blocker retained, manual preview steps documented |

Provider tests cover successful chat context/history/storage, translation languages, structured and legacy grammar output, authentication, blank/long/invalid input, missing configuration, private-error sanitization across 400/401/403/404/429/500, timeout/connection failures, malformed/empty/truncated responses, persisted quota windows/reset and shared endpoint limits, per-process concurrency, async deadline cancellation, failed-attempt charging, quota DB fail-closed behavior, chat-save failure handling, oversized bodies and actual SDK request parsing. Existing auth/quiz/progress/content tests still pass.

Frontend tests cover explicit translation source/target payloads, grammar language/level and separate explanation, successful copy and permission failure, pending guards and retained drafts on 429, clearing stale results, tutor level/recent history, new route protection/navigation, and all previous interface/session regressions. Final suites/build have no failures.

## Every file changed in Phase 5

New:

- `backend/app/ai_service.py` — async provider wrapper, safe errors, persistent quotas and local concurrency guard
- `backend/app/ai_middleware.py` — bounded AI POST body reader before JSON parsing
- `backend/tests/test_phase5.py` — isolated/mocked provider and SDK compatibility tests
- `frontend/src/components/AIToolNav.jsx` — shared AI tool navigation
- `frontend/src/components/AIUsageNotice.jsx` — configuration/limit notice
- `frontend/src/components/CopyButton.jsx` — clipboard success/failure UI
- `frontend/src/pages/AIWriting.jsx` — translation and grammar interfaces
- `AI_FEATURES.md` — configuration, official sources, contracts, limits, preservation, preview and verification boundaries

Updated:

- `backend/.env.example` — model and AI limit/timeout configuration names/defaults
- `backend/app/config.py` — bounded environment settings
- `backend/app/models.py` — AI text/language/level/history validation, structured grammar and additive chat response
- `backend/app/database.py` — additive usage collection handle
- `backend/app/main.py` — AI request-body middleware
- `backend/app/routers/ai.py` — three retained APIs plus capabilities, improved prompts/feedback/history behavior
- `backend/tests/conftest.py` — isolated usage collection
- `frontend/src/App.jsx` — protected translation/grammar routes
- `frontend/src/components/AppLayout.jsx` — new navigation entries
- `frontend/src/pages/Chat.jsx` — level, bounded context, cancellation, usage notice and persistence warning
- `frontend/src/styles/learning.css` — responsive writing tools/navigation/result styling
- `frontend/tests/interface.test.js` — AI fixtures and UI behavior tests
- `README.md`, `PROJECT_CONTEXT.md`, `FRONTEND_PREVIEW.md`, `PHASE_STATUS.md` — current phase pointers, preview instructions and verified results

No dependency manifests/lockfiles were changed and no packages were added. Ignored generated build output is not source. As recorded earlier, this workspace has no Git metadata; this is the edit inventory, not a claimed Git diff.

## Commands used

Read-only PowerShell inspections used `Get-Content`, `Get-Item`, `rg` and `rg --files`; source edits used apply_patch/UTF-8 Python writes. A config probe printed SDK signatures/versions and boolean key/private-env presence only. Official Anthropic documentation and tagged SDK source were consulted. Executed verification/formatting commands:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pytest tests/test_phase5.py -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
npm exec --yes --package=prettier@3.6.2 -- prettier --write src/App.jsx src/components/AppLayout.jsx src/components/AIToolNav.jsx src/components/AIUsageNotice.jsx src/components/CopyButton.jsx src/pages/Chat.jsx src/pages/AIWriting.jsx src/styles/learning.css tests/interface.test.js
```

Some frontend/esbuild subprocess commands used approved execution outside the sandbox. No automatic provider calls, real account changes or publications were made.

## Run and remaining manual setup

Set `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` privately in the backend environment, keep MongoDB/auth configuration from earlier phases, and restart. Optional limits are documented in AI_FEATURES.md and `.env.example`. Do not place credentials in frontend variables.

```powershell
# Terminal 1
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Terminal 2
Set-Location C:\ai-mother-tongue\frontend
npm run dev -- --host 127.0.0.1 --strictPort
# Open http://localhost:5173 and sign in.
```

Configuration presence is not live verification. Live testing requires reachable MongoDB, valid account credentials, and an accessible Anthropic model/key. In their absence, safe error states and mock tests are the verified outcome. No Phase 6 work or deployment was performed.

---

# Phase 1 — Environment and startup verification

> Current status: Phase 3 interface implementation and verification are recorded
> below. Phase 2 live database inspection/index installation remains blocked.
> Earlier phase sections are retained as historical evidence.

Verified on 7 November 2026, Windows/PowerShell, in `C:\ai-mother-tongue`.

**Outcome:** Phase 1 code and setup repairs are complete. Database-backed verification remains blocked by unavailable MongoDB; live AI verification requires private configuration. Phase 2 has not started.

## Scope and preservation

- Read `PROJECT_CONTEXT.md` completely and inspected the current frontend/backend source, tests, configuration, README, Dockerfile, and folder inventory.
- The report's architecture and feature gaps match the current code. Its password-hashing failure is now fixed in the project dependency configuration. This status file supersedes the report's old setup/testing results.
- Did not run `seed.py`, insert user records, create indexes, modify documents, or delete collections. The only direct database diagnostic was a read-only ping; the existing lessons test attempts a read.
- Retained the existing React pages, route behavior, API contracts, bcrypt hash format, and MongoDB data model. Product defects such as exposed quiz answers and incomplete AI UI remain for a separately authorized phase.
- No environment secret values or credentials are included here. No private `.env` file was created or overwritten.

## Files changed in this phase

| File | Change |
| --- | --- |
| `backend/requirements.txt` | Pin `bcrypt==4.0.1` alongside existing Passlib 1.7.4, with compatibility comment |
| `backend/requirements-dev.txt` | New development dependency entrypoint including application requirements and pytest 8.3.5 |
| `backend/tests/test_password_hashing.py` | New regression tests for ASCII/Unicode hash roundtrips, wrong-password rejection, and existing standard bcrypt hash verification |
| `frontend/src/api/client.js` | Support public `VITE_API_URL` configuration, preserving the previous localhost fallback |
| `frontend/.env.example` | Document public frontend API-origin configuration; explicitly exclude private keys |
| `.gitignore` | Exclude local secrets, virtual environments, dependencies, caches, builds, logs, IDE state, and database artifacts; retain example environment templates |
| `backend/.dockerignore` | Exclude secrets, environments, caches, logs, and database artifacts from the backend Docker build context |
| `PHASE_STATUS.md` | This verification report, command record, blockers, and run instructions |

The existing `PROJECT_CONTEXT.md`, README, Dockerfile, application auth code, and original tests were not modified. Generated environment/build artifacts were created or updated by installation, test, and build commands and are ignored. No deliberate frontend package or lockfile update was needed.

## Compatibility and dependencies

| Check | Verified result |
| --- | --- |
| Python interpreters | Python 3.12.6 available; project `.venv` uses it. System default Python is 3.13.7, so use the explicit project interpreter |
| Node/npm | Node 22.19.0, npm 10.9.3 |
| Vite Node requirement | Installed Vite declares Node `^18.0.0 || >=20.0.0`; installed Node satisfies it |
| Frontend direct dependencies | `npm ls --depth=0` succeeds: React/React DOM 18.3.1, React Router DOM 6.30.6, Axios 1.21.0, Vite 5.4.21, React plugin 4.7.0 |
| Backend environment repair | `.venv` lacked pip; `ensurepip --upgrade` restored pip 24.2 |
| Backend installation | Updated requirements and pytest installed successfully into `.venv` |
| Dependency consistency | `python -m pip check`: no broken requirements |
| npm audit | Command returned zero reported vulnerabilities in this environment; this is the command's result, not a guarantee of package security |

### Password-hashing root cause and fix

Passlib 1.7.4's bcrypt backend initialization fails with the previously resolved bcrypt 5.0.0. The error occurs in Passlib's compatibility self-check, even when the supplied password is short. It is not evidence that the user's password exceeded the bcrypt limit.

Pinned bcrypt 4.0.1, retained Passlib and the existing bcrypt scheme, and verified the application helpers can hash and verify passwords. Existing standard bcrypt hashes remain readable without database migration or password resets. Tests use synthetic data only. Bcrypt's inherent 72-byte password behavior is unchanged; improved long-password policy is outside this phase.

## Environment and database findings

- No `backend/.env` file exists. Effective settings use the local MongoDB default, not MongoDB Atlas.
- A read-only MongoDB ping with a three-second server-selection timeout failed with connection refused at the local MongoDB port.
- No `mongod` or `mongosh` executable was found on PATH, and no MongoDB Windows service was found by the service check. This does not prove MongoDB is absent elsewhere on disk.
- Docker CLI exists, but its Linux engine was unavailable. No containers or database volumes were created or changed.
- No Anthropic API key is configured. No live AI call was made, and the hardcoded model identifier remains unverified.
- JWT signing still uses the source's development fallback. Configure a private signing secret before real use. Changing it invalidates previously issued tokens but does not change user records or password hashes.
- Frontend environment configuration now supports `VITE_API_URL`; its default continues to match the existing local backend origin. `VITE_` values are public browser configuration, never a place for private keys.

## Verification results

| Verification | Result |
| --- | --- |
| Full pytest suite, original plus new tests | **6 passed, 1 failed** in 36.70 seconds |
| Original root test | Passed |
| Original health test | Passed |
| Original protected route without token | Passed |
| Original public lessons test | Failed: real MongoDB connection refused / server-selection timeout |
| New ASCII password roundtrip / wrong-password check | Passed |
| New Unicode password roundtrip / wrong-password check | Passed |
| New existing-standard-bcrypt compatibility test | Passed |
| Additional standalone hash/verify check | Correct password accepted; wrong password rejected |
| Frontend production build | Passed; 100 modules transformed |
| Existing frontend HTTP server | HTTP 200 on port 5173; current API client module served successfully |
| Existing API HTTP server | Health HTTP 200 on port 8000 |
| Frontend/API CORS | Health response allows `http://localhost:5173`; login preflight returned 200 |
| Fresh FastAPI startup | Passed on port 8001; health and OpenAPI returned HTTP 200 |
| Fresh Vite startup | Passed on port 5174; HTML and transformed React entry module returned HTTP 200 |
| Actual browser login/learning journey | Not verified; database unavailable |
| Live Anthropic integration | Not verified; key absent |

Default-port startup attempts found 8000 and 5173 already in use by the earlier project run. Existing HTTP services responded correctly. Fresh processes were therefore verified on 8001/5174 and stopped afterward; the existing default-port servers were left alone. Restart your existing backend before testing the repaired dependency in a previously running process, since it may have cached the old bcrypt module.

HTTP endpoint/module checks and CORS preflight establish local service connectivity, not a browser end-to-end test. The health route does not check MongoDB or Anthropic readiness. Test warnings included Pydantic class-Config deprecation, a Starlette/AnyIO compatibility deprecation, and sandbox restrictions preventing pytest cache creation. These did not cause the test failure. Pip also warned that an old temporary bcrypt directory could not be removed; installation and verification still succeeded. No unrelated directory cleanup was performed.

## Remaining blockers and phase boundary

1. **MongoDB:** start/configure an existing local instance, or privately configure an Atlas connection. Neither is currently available to this app. The existing lessons integration test and real account flows cannot pass until connectivity is restored. Database contents could not be inspected because connection failed; no assumption is made that the database is empty.
2. **Private environment setup:** configure the database connection and a private JWT signing secret; add an Anthropic key only if live AI features are required. Do not paste credentials into chat or source files.
3. **AI:** after configuring a key, validate an accessible Anthropic model identifier. Current model availability has not been established.

Existing application gaps identified in the context report remain: answer indexes in public quiz responses, unchecked IDs/completion references, non-atomic progress counters, weak frontend error handling, API-only translation/grammar, and no chat history retrieval. They are not Phase 1 setup fixes and were not changed. No deployment or Phase 2 feature work was performed.

## Commands used

Source inspection used PowerShell `Get-Content`, `Get-ChildItem`, and `rg --files` with dependency/environment/cache exclusions. Configuration diagnostics imported `Settings` and printed only existence/presence booleans and local/Atlas classification, never private values. The database diagnostic called `MongoClient(..., serverSelectionTimeoutMS=3000).admin.command('ping')` without reading or writing documents.

Principal compatibility, repair, and verification commands (run from the indicated folder):

```powershell
# Root / system inspection
py -0p
node --version
npm --version
Get-Command mongod,mongosh,docker -ErrorAction SilentlyContinue
Get-Service -Name '*Mongo*' -ErrorAction SilentlyContinue
docker info --format '{{.ServerVersion}}'
Get-NetTCPConnection -State Listen -LocalPort 8000,5173 -ErrorAction SilentlyContinue

# Backend folder
.\.venv\Scripts\python.exe --version
.\.venv\Scripts\python.exe -m pip --version
py -3.12 -m pip --python C:\ai-mother-tongue\backend\.venv\Scripts\python.exe check
.\.venv\Scripts\python.exe -m ensurepip --upgrade
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt --index-url https://pypi.org/simple
.\.venv\Scripts\python.exe -m pytest -q --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
# Default port busy; fresh verification used:
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001

# Frontend folder
npm ls --depth=0
npm audit --json
npm run build
npm run dev -- --host 127.0.0.1 --strictPort
# Default port busy; fresh verification used:
npm run dev -- --host 127.0.0.1 --port 5174 --strictPort

# HTTP checks from any folder
Invoke-WebRequest http://localhost:5173 -UseBasicParsing
Invoke-WebRequest http://localhost:5173/src/api/client.js -UseBasicParsing
Invoke-WebRequest http://localhost:8000/api/health -Headers @{Origin='http://localhost:5173'} -UseBasicParsing
Invoke-WebRequest http://localhost:8000/api/auth/login -Method Options -Headers @{Origin='http://localhost:5173'; 'Access-Control-Request-Method'='POST'; 'Access-Control-Request-Headers'='authorization,content-type'} -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:8001/api/health -Headers @{Origin='http://localhost:5173'} -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:8001/openapi.json -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:5174 -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:5174/src/main.jsx -UseBasicParsing
```

Node package metadata was also read locally to check declared engine requirements. A standalone synthetic hash/verify command confirmed the installed Passlib and bcrypt versions and printed only verification booleans. Some build/install commands required execution outside the sandbox for subprocess/network access. No destructive database command was executed.

## Exact Windows PowerShell run instructions

Stop existing development-server terminals with Ctrl+C first if their ports are occupied. Use the existing local environment; do not recreate it unnecessarily.

Backend terminal:

```powershell
Set-Location C:\ai-mother-tongue\backend
# Only on a fresh checkout where .venv does not exist:
if (-not (Test-Path .venv\Scripts\python.exe)) { py -3.12 -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# Create a private environment file only if absent; never overwrite one.
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
# Privately configure MONGO_URI / MONGO_DB_NAME, JWT_SECRET, and
# ANTHROPIC_API_KEY if using AI. Do not retain example credentials.
# Ensure your configured MongoDB instance is running and reachable.
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Frontend terminal:

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm ci
# Optional: set a public API origin for this shell; default already matches.
$env:VITE_API_URL = 'http://localhost:8000'
npm run dev -- --host 127.0.0.1 --strictPort
```

Open `http://localhost:5173`. OpenAPI documentation: `http://localhost:8000/docs`.

Verification terminal:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pytest -q --tb=short
Set-Location C:\ai-mother-tongue\frontend
npm run build
```

The full test suite will continue to fail its lessons integration test until the configured MongoDB is reachable. Do not run the destructive seeder to solve a connection failure or populate an unknown database.

---

# Phase 2 — Correctness, sessions, quizzes, and database safety

Verified on 7 November 2026. **Implementation and isolated tests are complete; live database inspection, index installation, and real-record verification are blocked by unavailable MongoDB.** No Phase 3 work was started. The Phase 1 test failure above is historical: the current suite uses isolated database fixtures and does not depend on local MongoDB.

## Source review and migration boundary

Read the context report, Phase 1 results, and current backend/frontend source before editing. The report correctly identified the original security/correctness gaps. The current code now differs as described below; the context report has a historical-snapshot notice rather than silently claiming its old findings remain current.

A read-only connection/record-inspection attempt failed because the configured local MongoDB refused the connection. Running `audit_database.py` from `backend` also failed safely. Therefore **no actual existing records could be inspected**. Database field descriptions below are inferred from the prior source, not a claim about live data. The connection remains local, with no verified Atlas configuration.

No collections/documents were deleted, reset, seeded, or migrated. No live indexes were created. No user account was created in the configured database. All successful user journeys below used synthetic, in-memory test data. The destructive `seed.py` was not run or modified.

Database changes are prepared behind an explicit, read-only-first audit workflow. Startup only pings MongoDB and verifies index definitions; it never creates indexes or rewrites records. Registration, login, completion, and quiz writes fail closed until the required indexes are verified, preventing operation without uniqueness guarantees. After database recovery, restart the API or call readiness to refresh index verification.

## Implemented behavior

### Authentication and sessions

- New passwords use Passlib's `bcrypt_sha256` scheme to avoid bcrypt's silent 72-byte truncation. Existing ordinary bcrypt hashes still verify. The Phase 1 bcrypt compatibility pin remains in effect.
- Existing stored password strings are not mass-rehashed or rewritten. Corrupt/unrecognized hashes reject login instead of crashing. Legacy bcrypt retains its inherent truncation behavior until a future deliberate password change; no reset-password API was introduced here.
- CPU-heavy hashing/verification runs in a thread pool, keeping it off the async event loop. Missing accounts perform a synthetic verification to reduce timing differences.
- Registration validates nonblank profile fields, limits input sizes, handles duplicate prechecks and insertion races with 409 responses, and relies on a case-insensitive unique email index for database enforcement.
- Email lookups use matching MongoDB collation rather than rewriting existing email addresses. Existing case-colliding accounts block index installation for manual review; none are merged/deleted automatically.
- JWTs require expiry and a valid ObjectId subject. Missing, malformed, expired, incorrectly signed, missing-claim, invalid-subject, deleted-user, and malformed-expiry cases reject safely with 401 responses and bearer challenge headers.
- New JWTs have a random token ID so separate logins in the same second remain separate sessions. Older valid tokens without that additional claim are still accepted when their configured signing secret matches.
- `POST /api/auth/logout` revokes the current token by storing its SHA-256 digest and expiry. Current-user authentication checks revocation. Logout does not revoke other login sessions.
- A new `revoked_tokens` collection holds only token digests and expiration metadata, not raw tokens or user passwords. Its TTL index expires session-revocation metadata after token expiry.
- The known development signing-secret fallback was removed. Without a configured secret, an ephemeral development key is generated in memory and a warning is logged; restarting invalidates those sessions. Configure a private, stable `JWT_SECRET` of at least 32 characters for real use and multiple workers. A too-short configured secret fails validation, with input values hidden from configuration errors.
- Frontend route checks reject expired/malformed local tokens. Mounted protected routes check expiry periodically; authenticated 401 responses clear the matching session and redirect with an expiry notice. A stale failed request cannot clear a newer token. Logout calls the API and clears local state after confirmed revocation.
- Auth validation errors are normalized to strings/field messages; object arrays are no longer rendered directly. Auth forms disable their submit buttons while pending.

### Lessons, quizzes, and progress

- Lesson/quiz document IDs are validated before use in the relevant database query. Missing lessons cannot be marked complete. Valid completion uses an atomic `$addToSet`, so repeated completion does not increment progress.
- Public quiz responses and their response schema omit `correct_index`. Explicit field allowlisting prevents stored answer keys from leaking through responses. Grading uses stored answers on the server.
- Empty/malformed quiz content returns a controlled 409. Requests validate the exact answer count, strict integer option indexes, valid ranges, nonempty questions, and a maximum of 1,000 submitted answers/questions. Unanswered `-1`, boolean, string, or out-of-range choices are rejected and do not increment counters.
- Submissions now require `submission_id`: a 32-character lowercase hexadecimal idempotency key. The frontend generates/stores a stable key per lesson in session storage; rerenders, retry clicks, and refreshes reuse that key. A deliberate “Start a new attempt” action generates a new key.
- The result, original answers, and quiz ID are stored in the same progress document as the counters. One conditional `find_one_and_update` with `$set` and `$inc` commits them atomically. Replaying an identical request returns the original result without counting twice. Reusing a key for different answers/quiz returns 409.
- Distinct intended attempts use separate keys and atomic increments. This supports standalone MongoDB without introducing a multi-document transaction requirement.
- To keep the embedded idempotency history bounded, the code allows 500 saved Phase 2 submissions per user. Existing results remain replayable at the limit; new attempts return a controlled 409. A future explicit archival/storage migration must preserve idempotency semantics before raising/removing this bound. No automatic pruning/reset is performed.
- Quiz results include a percentage; passing remains 60% or more. Progress averages **per-attempt percentages**, so quizzes of different lengths are comparable.
- Legacy attempt counts/raw totals remain intact. New percentage counters are separate, and the UI explicitly identifies earlier attempts excluded from the percentage average.
- Stale/invalid legacy lesson references remain stored but do not inflate the displayed count: progress counts distinct referenced lessons that actually exist. Malformed stored progress shapes return a controlled conflict requiring administrator review.
- Lessons, lesson detail, dashboard, and quiz pages now show normalized request failures instead of silent or unhandled errors. Pending/result quiz states prevent repeated UI submissions and answer edits while committing. Stale lesson/quiz load responses are ignored after route changes.

### Backend quality and lifecycle

- Added structured validation/HTTP/database errors with stable `detail` and `code` fields. Field-validation responses omit submitted input values, including passwords. Database exceptions return safe 503/409 responses without private connection diagnostics.
- FastAPI lifespan reopens the shared Motor client, verifies connectivity/index metadata, and closes it on shutdown. All running router collection references follow the active database module, including AI chat-history logging.
- `GET /api/health` remains basic process health. **New `GET /api/ready`** requires both a working MongoDB ping and all expected index definitions; failure returns 503.
- `audit_database.py` is read-only by default and prints aggregate counts/conflict findings, not names, email addresses, passwords, tokens, or connection strings. Index installation requires an explicit flag and a clean audit; concurrent uniqueness conflicts fail rather than deleting conflicting records.
- Added isolated API/auth/quiz/progress/index/lifecycle tests using a development-only `mongomock` stand-in and async collection adapters. Original smoke tests now run within the isolated fixture as well.

## Migration requirements — review before applying

**No automatic data migration is necessary or safe to infer. Do not run the seeder.**

| Area | Prepared change | Required handling of existing records |
| --- | --- | --- |
| Users/email | Unique `users_email_unique_ci` index on `email`, collation `en`, strength 2 | Audit invalid/missing emails and collated duplicates first. Resolve identity conflicts manually without deleting/merging accounts automatically. Existing email strings and IDs stay unchanged |
| Passwords | New hashes use `bcrypt_sha256`; existing bcrypt accepted | No mass rewrite or forced reset. Existing hashes remain stored exactly as they are |
| Progress identity | Unique `progress_user_unique` index on `user_id` | Duplicate/malformed progress records block setup; inspect and reconcile with a data-preserving plan. No silent summation or overwriting |
| Percentage scores | Optional `percentage_quizzes_taken`, `total_percentage_score` | Missing fields read as zero. Add fields only on new submissions. Keep legacy `quizzes_taken` and `total_score`; old raw totals cannot be converted accurately because attempt denominators/history were never stored |
| Idempotency | Optional `submission_results.<submission_id>` entries containing quiz ID, answers, result | Added lazily on successful new submissions. Keep results and counters together to make retries atomic. Existing unrelated fields remain unchanged |
| Token revocation | New `revoked_tokens` collection, `_id` token digest, `expires_at` timestamp; TTL index `revoked_token_expiry` | No account/password migration. Expired revocation metadata can expire after the corresponding token is already invalid |
| Read indexes | `quizzes_lesson` on `lesson_id`; `lessons_language_level` on language/level | Nonunique supporting indexes; no lesson/quiz content changes |

The audit intentionally refuses to guess how to merge duplicate identities or convert historical scores. A conflict report contains counts only; any needed record-level investigation must happen privately in an authorized database session. Some indexes may build before a later build fails; that does not modify records. Review conflicts and rerun after resolving them. Stop old backend processes before using Phase 2; mixed old/new versions must not write progress concurrently.

## Verification evidence

Final backend command:

```powershell
.\.venv\Scripts\python.exe -m pytest -q -s -p no:cacheprovider --tb=short
```

**44 passed, 0 failed**, in 15.48 seconds. These are isolated application tests, not a live MongoDB integration certification. The mock adapter simulates simple case-insensitive email equality; real MongoDB collation, TTL behavior, driver behavior, and index builds remain unverified. Concurrent tests exercise application replay logic with locked in-memory atomic updates; MongoDB atomicity follows the single-document operation design and still needs a live integration run.

The synthetic journey printed:

```text
register 200 -> login 200 -> me 200 -> completion 200
-> quiz 2/2 (100%) -> progress 100%
-> logout 200 -> revoked token 401
```

Additional assertions cover duplicate accounts/insertion races, legacy and long passwords, malformed/expired tokens, absent subjects/users, independent login sessions, validation-error sanitization, invalid IDs, nonexistent completions, answer count/index/type failures, empty/missing quizzes, replay mismatches, duplicate and distinct concurrent attempts, 75% averaging across 100%/50% attempts with legacy totals preserved, stale completion references, the saved-attempt bound, safe database errors, index preflight rejection, index definitions, readiness, and lifecycle cleanup.

| Other verification | Result |
| --- | --- |
| `python -m pip check` | No broken requirements |
| `npm test` | 4 tests passed, 0 failed: local expiry, expiry redirect, normalized errors, Axios 401 handling |
| `npm run build` | Passed; 102 modules transformed |
| Fresh Uvicorn startup on port 8002 | Passed with database-unavailable and ephemeral-key warnings |
| Fresh runtime `/api/health` | 200 |
| Fresh runtime `/api/ready` with MongoDB offline | 503, as intended |
| Fresh runtime `/api/auth/me` without token | 401 |
| Fresh runtime malformed lesson ID | 422 |
| Fresh runtime empty registration body | 422 with string `detail` |
| Read-only database audit | Failed safely: configured MongoDB unreachable |
| Live index installation | Not attempted |
| Live record-based registration/login/quiz/progress | Not verified |
| Browser-rendered end-to-end journey | Not run; frontend behavioral helpers/interceptors and production bundle verified |

The original unrestricted pytest discovery initially encountered inaccessible cache directories left by Phase 1. Added `pytest.ini` to scope discovery to `tests` and excluded those temporary directories from Git/Docker contexts; did not remove them. Node tests initially hit sandbox `spawn EPERM`; rerunning outside the sandbox passed. Final test output contains deprecation warnings from installed Starlette/AnyIO and python-jose internals; no test failures remain. The temporary port-8002 verification process was stopped after checks.

## Every file changed in Phase 2

- `.gitignore` — ignore temporary pytest cache directories.
- `backend/.dockerignore` — exclude those cache directories from image context.
- `backend/requirements-dev.txt` — add test-only `mongomock`.
- `backend/pytest.ini` — scope test discovery and ignore generated environment/cache paths.
- `backend/audit_database.py` — explicit read-only audit / safe index setup CLI.
- `backend/app/validation.py` — shared ObjectId validation.
- `backend/app/config.py` — safe signing-key fallback/validation, bounded token lifetime, modern settings config, hidden invalid input values.
- `backend/app/database.py` — lifecycle handles, index checks/audit/setup, safe progress initialization.
- `backend/app/auth_utils.py` — long-password-safe new hashes, legacy verification, robust JWT checks, revocation lookup, distinct tokens.
- `backend/app/models.py` — request validation, public quiz schema, submission ID, result percentages, progress fields.
- `backend/app/main.py` — lifespan, structured errors, readiness, local CORS compatibility.
- `backend/app/routers/auth.py` — duplicate protection, safe login, logout revocation, thread-pool hashing.
- `backend/app/routers/lessons.py` — validated IDs, existence checks, idempotent completion.
- `backend/app/routers/quiz.py` — public answer filtering, validation, atomic idempotent grading.
- `backend/app/routers/progress.py` — percentages, legacy accounting, existing-lesson counting, malformed-state handling.
- `backend/app/routers/ai.py` — follow current lifecycle-managed chat-history handle.
- `backend/tests/conftest.py` — isolated synthetic database fixtures/adapters.
- `backend/tests/test_phase2.py` — API/security/progress/concurrency/index/lifecycle regression coverage.
- `backend/tests/test_password_hashing.py` — long-password truncation regression test.
- `frontend/package.json` — Node test script; no new runtime dependency.
- `frontend/src/api/errors.js` — normalized error strings.
- `frontend/src/api/session.js` — local expiry checks and session clearing/redirect.
- `frontend/src/api/client.js` — authenticated 401 interceptor; optional public API-origin configuration preserved.
- `frontend/src/App.jsx` — session guard, expiry timer, confirmed API logout.
- `frontend/src/pages/Login.jsx` — normalized errors, expiry notice, pending submit state.
- `frontend/src/pages/Register.jsx` — normalized errors and pending submit state.
- `frontend/src/pages/Dashboard.jsx` — error handling, percentage units, legacy-average explanation.
- `frontend/src/pages/Lessons.jsx` — loading/failure handling; remove destructive seeding instruction from empty state.
- `frontend/src/pages/LessonDetail.jsx` — safe loading/completion feedback and stale-load protection.
- `frontend/src/pages/Quiz.jsx` — stable submission IDs, pending/result guards, intentional retakes, error handling, stale-load protection.
- `frontend/tests/session.test.js` — frontend session/error/interceptor tests.
- `PROJECT_CONTEXT.md` — mark original report as historical and point to current status.
- `PHASE_STATUS.md` — this phase's current implementation, evidence, migration boundary, and blockers.

No production dependency version, existing lockfile, database seed, or private environment file was deliberately changed in Phase 2. Build/environment outputs are generated and ignored.

## Commands and next steps

Commands used beyond source reads/edits:

```powershell
# Backend folder
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt --index-url https://pypi.org/simple
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pytest -q -s -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8002

# Frontend folder
npm test
npm run build
```

Read-only diagnostics also used PyMongo `ping` with a short timeout and HTTPX GET/POST requests for the fresh runtime checks listed above. No secret/configuration values were printed. Install/build/Node test subprocesses required running outside the sandbox. No destructive database commands were issued.

To continue **only the blocked Phase 2 live checks**, privately start an existing local MongoDB instance or configure its connection in `backend/.env`. Configure a stable signing secret privately as well; do not send credentials in chat. Then run:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# Read-only first. Review the aggregate report before applying anything.
.\.venv\Scripts\python.exe audit_database.py

# Only after a clean report and review of the migration requirements above:
.\.venv\Scripts\python.exe audit_database.py --apply-indexes

# Stop any old backend process first, then start the updated API.
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In separate terminals:

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

```powershell
Invoke-RestMethod http://localhost:8000/api/health
Invoke-RestMethod http://localhost:8000/api/ready
```

Readiness must return 200 after connectivity/index setup. Do not treat health 200 alone as readiness. Use an explicitly designated synthetic test account/content for any live write verification; none has been created in the configured database by this work. The seeder must not be used against unknown/populated data.

**Remaining Phase 2 blockers:** real record inspection, duplicate/conflict review if present, actual index installation, and live registration/login/completion/grading/progress evidence. No Phase 3 work has started. Live AI remains outside this phase and still requires private provider configuration. Local-storage bearer tokens still need normal production XSS/HTTPS controls; production rate limiting and broader deployment hardening were not claimed as completed.

---

# Phase 3 — Modern learning interface

Verified on 7 November 2026. **The interface redesign is implemented, DOM-tested, and production-built. Browser-rendered visual QA is not verified because browser/computer automation was blocked.** Local preview instructions are in `FRONTEND_PREVIEW.md`. No Phase 4 work has started.

## Scope and preservation

- Continued the existing React 18/Vite 5 application. Retained Axios, React Router, the configured API client, all existing functional paths, bearer-session handling, backend contracts, and server-side grading.
- Added a public `/` landing page and protected `/profile` page. `/courses` redirects to the existing `/lessons`; `/settings` redirects to profile preferences. Unknown paths offer a recovery view.
- No backend application code, database records, indexes, or private environment files were changed. No seeding, schema migration, account creation in the configured database, deployment, or cloud publishing was performed.
- New interface tests use synthetic responses inside test code only. There is no production demo-data mode, fake streak, invented study-time estimate, simulated course-completion percentage, or hardcoded dashboard metric.

## Design and reusable structure

The design uses warm ivory backgrounds, deep teal actions/navigation, muted sage surfaces, peach accents, serif editorial headings, and system sans-serif UI text. No external font service, stock-image dependency, icon package, or component framework was introduced. Hand-authored SVG illustrations and icons render locally and are marked decorative where appropriate.

Reusable pieces live under `frontend/src/components`: desktop/mobile application shell, auth layout, brand, page headings, alerts, loading indicators, empty states, form fields, progress bars, course cards, icons, and the multilingual book illustration. `useResource` centralizes cancelable GET requests, loading/error state, and retry behavior. `LearningContext` shares the actual current-user resource and browser-local reading preferences.

CSS is divided into `base`, `workspace`, `public`, `learning`, and `responsive` styles, imported by the existing `src/index.css`. Responsive refinements cover 1190, 980, 760, and 480-pixel breakpoints, with wide-desktop adjustments. Mobile navigation is a disclosure with expanded state and Escape/focus return; it is not an inaccessible simulated dialog.

## Pages and actual behavior

| Page | Delivered behavior and data source |
| --- | --- |
| Landing | Introduction, custom illustration, how-it-works narrative, toolkit, and meaningful calls to action. No invented social proof/pricing/customer statistics |
| Login | Existing JSON login contract, associated field labels, autocomplete, password visibility, pending state, normalized errors, registration-success and expired-session notices |
| Registration | Existing five fields/API contract, associated labels, required/email/password constraints, pending state, normalized backend errors, success redirect to login |
| Dashboard | Current profile/language from `/api/auth/me`; actual counters/percentage average from `/api/progress/me`; target-language suggestions and real library size from `/api/lessons` |
| Courses/lessons | Actual API lesson cards with derived vocabulary counts, search, dynamically derived language/level filters, loading/retry/no-match/empty-library states |
| Lesson details | Actual title/content/vocabulary, native reading layout, vocabulary panel, tutor link, existing completion POST and quiz navigation |
| Quiz | One question at a time, semantic fieldset/legend and native radios, Previous/Next/direct-question controls, actual answered-count progress, server result, deliberate retakes |
| AI tutor | Actual chat POST, starter prompts, serialized sends, pending state, restored draft on failure, normalized errors, Enter/Shift+Enter/IME-aware composer |
| Profile/settings | Actual registered profile values; clear read-only disclosure because there is no profile-update API; working larger reading-text/reduced-motion preferences saved only on this browser |

No API endpoint was invented for unavailable account editing or password changes. Those controls are not presented as working. Larger reading text applies to lesson text and tutor messages; reduced motion also respects the operating-system preference.

Quiz submission continues to include the Phase 2 idempotency key. The redesign scopes session-stored attempts by user and quiz, saves answer selections for a refresh, reuses a valid legacy Phase 2 key when appropriate, and generates a new key only for a deliberate new attempt. Generation checks prevent a late result from replacing the state of another quiz route. The backend remains the authority for scoring, validation, replay, and progress updates.

The original full-width-input CSS bug is fixed: generic text-input styles explicitly exclude radio/checkbox controls. Quiz radios remain native 18 × 18 controls within clickable options; selected state is indicated by both color and a check mark.

Accessibility work includes skip links to focusable main landmarks, route heading focus, associated labels, visible focus outlines, keyboard-compatible links/buttons, native radio behavior, fieldsets/legends, expanded-state navigation controls, live status/error messages, descriptive icon-only controls, reduced-motion handling, and no color-only quiz answer state. This is implementation/testing evidence, not a claim of a full WCAG or screen-reader certification.

## Verified tests and limits

| Check | Result |
| --- | --- |
| `npm test` | **17 passed, 0 failed**: 13 new interface tests plus 4 existing session tests |
| `npm run build` | **Passed**, 111 modules transformed; approximately 276.5 kB JS / 45.1 kB CSS before gzip |
| Existing backend regression suite | **44 passed, 0 failed**; backend application untouched |
| Existing local preview root | HTTP 200 at `http://localhost:5173` |
| Landing/profile module delivery | Both HTTP 200 on the existing Vite server |
| Responsive CSS contract checks | Passed: breakpoint coverage, reduced motion, radio controls isolated from text-input width styling |
| Actual mobile/tablet/desktop rendering | **Not visually verified** |
| Screenshots | Not captured; preview instructions supplied instead |
| Live MongoDB/Anthropic journey | Not newly verified; Phase 2/private-provider configuration blockers remain |

The new tests mount the actual React application in jsdom with a test-only Axios adapter. They exercise:

- Landing/auth navigation, protected-route redirects, required/associated fields, and password visibility.
- Registration/login payloads and successful navigation; readable validation failures and re-enabled submit state.
- Dashboard display of deliberately distinctive API fixture values and the absence of fake metrics on an outage; retry recovery.
- Lesson search, language filters, no-match state, clearing filters, actual completion route, quiz answers/results, and distinct keys for intentional retakes.
- Chat serialization while pending, API response rendering, error feedback, and draft restoration.
- Account data display, browser-local preference persistence, disclosure of unavailable profile editing, mobile navigation expanded state, Escape, and focus restoration.

DOM tests simulate behavior without a rendering engine. CSS assertions do not measure actual overflow, element positions, contrast, zoom behavior, or screen-reader announcements. Those remain manual checks in `FRONTEND_PREVIEW.md`.

Browser QA was attempted through the available Computer Use capability. Browser discovery reported its access host unavailable. The first native Chrome window was minimized; the fallback window attempt stopped because Computer Use could not confidently establish the current URL for policy enforcement. No further browser/computer automation or alternate browser-control method was attempted. This is why no screenshots or claimed visual passes are supplied.

The first interface test run had one test-selector failure: the decorative AI pill was included in the link's text. The navigation selector was corrected and the pill made decorative for accessibility. A Windows shell encoding issue in newly written punctuation/multilingual illustration text was corrected before final verification. Neither remains a known failure.

## Dependencies and known limitations

- Added **jsdom 26.1.x as a development-only test dependency** and updated the npm lockfile. No production runtime dependency was added or changed deliberately.
- Formatting used a temporary npm-executed Prettier tool; it was not added to project dependencies.
- A registry-backed `npm audit --json` reports **4 vulnerable dependency entries: 3 moderate and 1 high**, associated with the retained Vite/esbuild and React Router stack. They are not jsdom findings. The suggested fixes involve major Vite/Router changes; no forced major upgrade was applied because this phase explicitly retains the current stack. This audit result supersedes earlier historical zero-finding output. Keep development servers local and plan a separate compatibility/security upgrade review.
- React Router future-behavior warnings remain in test output. Existing backend Starlette/python-jose deprecation warnings remain. Tests/builds pass despite those warnings.
- Profile editing/password changes, per-course completion histories, streaks, and timed study analytics are still unsupported by existing APIs. The design does not fabricate them.
- Chat follows the existing backend's single-message context behavior and page-local conversation display. Live replies require the existing private provider configuration. The frontend does not invent tutor replies.
- Real authentication/learning data still require a reachable database and the explicit Phase 2 audit/index setup. Unavailable services produce error states rather than fallback demonstration data.

## Every file changed in Phase 3

| File | Change |
| --- | --- |
| `frontend/index.html` | Updated title, description, and theme metadata |
| `frontend/package.json` | Added test-only jsdom dependency; existing scripts/framework retained |
| `frontend/package-lock.json` | Locked the new development dependency tree |
| `frontend/src/App.jsx` | Shared protected layout, landing/profile views, convenience aliases, focus/title handling, recovery route |
| `frontend/src/index.css` | Entry point for organized stylesheets |
| `frontend/src/components/AppLayout.jsx` | New responsive application shell, real account context, navigation, confirmed logout |
| `frontend/src/components/AuthLayout.jsx` | New shared authentication layout/illustration |
| `frontend/src/components/Icon.jsx` | New local SVG icon set |
| `frontend/src/components/Illustration.jsx` | New custom multilingual learning illustration |
| `frontend/src/components/UI.jsx` | New reusable visual/state/form/course components |
| `frontend/src/context/LearningContext.jsx` | New shared account resource and browser-local preference provider |
| `frontend/src/hooks/useResource.js` | New cancelable resource-loading/retry hook |
| `frontend/src/pages/Landing.jsx` | New public introduction page |
| `frontend/src/pages/Login.jsx` | Redesigned accessible login flow |
| `frontend/src/pages/Register.jsx` | Redesigned accessible registration flow |
| `frontend/src/pages/Dashboard.jsx` | Personalized, actual-data learning dashboard |
| `frontend/src/pages/Lessons.jsx` | Searchable/filterable lesson-card library |
| `frontend/src/pages/LessonDetail.jsx` | Reading/vocabulary/completion layout |
| `frontend/src/pages/Quiz.jsx` | Interactive quiz presentation preserving server/idempotency contracts |
| `frontend/src/pages/Chat.jsx` | Tutor conversation experience and reliable composer |
| `frontend/src/pages/Profile.jsx` | New account display and local reading settings |
| `frontend/src/styles/base.css` | Tokens, typography, shared controls/forms/states |
| `frontend/src/styles/workspace.css` | Sidebar/dashboard/cards/library/lesson styles |
| `frontend/src/styles/public.css` | Landing/authentication styles |
| `frontend/src/styles/learning.css` | Quiz/chat/profile/preference styles |
| `frontend/src/styles/responsive.css` | Desktop/tablet/mobile refinements and reduced-motion support |
| `frontend/tests/interface.test.js` | New DOM-based interface/contract/accessibility-behavior tests |
| `FRONTEND_PREVIEW.md` | Exact preview commands, page map, responsive/keyboard review instructions and verification limits |
| `PROJECT_CONTEXT.md` | Historical-snapshot notice pointing to Phase 3 |
| `PHASE_STATUS.md` | Current implementation, changed-file list, tests, and limits |

The existing API client, session/error helpers, backend application, and database contents were preserved. Generated build output is ignored; no screenshot artifacts were invented.

## Commands used and preview

```powershell
# Frontend directory
npm install --save-dev jsdom@26.1.0
npm test
npm run build
npm ls --depth=0
npm audit --json
npm exec --yes --package=prettier@3.6.2 -- prettier --write "src/components/*.jsx" "src/context/*.jsx" "src/hooks/*.js" "src/pages/*.jsx" src/App.jsx src/index.css "src/styles/*.css" tests/interface.test.js index.html

# Backend directory: unchanged regression suite
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

# HTTP-only preview verification
Invoke-WebRequest http://localhost:5173 -UseBasicParsing -TimeoutSec 5
Invoke-WebRequest http://localhost:5173/src/pages/Landing.jsx -UseBasicParsing -TimeoutSec 5
Invoke-WebRequest http://localhost:5173/src/pages/Profile.jsx -UseBasicParsing -TimeoutSec 5
```

Some Node/build/network operations required execution outside the sandbox. Source review and local formatting/encoding checks also used PowerShell/Python and the existing Babel toolchain. No secret values were read or printed, and no third-party messages or publications were sent.

For preview, open **`http://localhost:5173`** or start the retained app:

```powershell
Set-Location C:\ai-mother-tongue\frontend
npm ci
npm run dev -- --host 127.0.0.1 --strictPort
```

The public landing/auth pages can be reviewed without MongoDB. Authenticated data flows require the unchanged Phase 2 setup. Use `FRONTEND_PREVIEW.md` for page-by-page and viewport/keyboard checks. **Stop at Phase 3; no next-phase work or deployment has been performed.**
# Phase 4 — multilingual lesson experience (2026-11-07)

**Implementation complete; isolated tests and production build pass. Live MongoDB verification/content installation remains blocked by the unavailable configured local database. Stopped after Phase 4.** Earlier phase entries below are historical.

## Delivered

- Structured six-language catalog with native display names, canonical selections and beginner/intermediate/advanced levels. Registration uses selects; Profile can persist native/target changes without resetting progress. Existing unknown language values remain readable; only edited fields change.
- Six authored beginner lessons: English, Spanish and Hindi greetings/introductions/thanks and numbers 1–5. Six quizzes, 18 multiple-choice questions and 12 practice exercises. Vocabulary meanings, Hindi reading aids, objectives, examples, explanations and server-checked exercises render alongside legacy lesson content.
- MongoDB-backed library defaults to the account target, supports all-language browsing, literal search, level filters, completed-only filtering, completed badges and real level progress. Dashboard completion is target-scoped; quiz statistics explicitly remain account-wide.
- Quiz grading stays server-side. Public quiz responses exclude correct indexes and explanations; submission returns a saved review with correct/selected answers and explanations. Explicit quiz/lesson language or level mismatches are rejected. Existing quizzes without metadata remain compatible.
- Retake policy: at least 60% passes; deliberate new attempt IDs each count in the percentage average, identical request retries count once, 500 saved scored attempts maximum per account across quizzes. Saved review BSON is capped at 16,000 bytes per attempt. The browser retains pending IDs/answers, and the result screen offers a deliberate new attempt. Practice is unscored/unlimited, and reading completion is independent of passing.
- Seeder replaced with a read-only default and explicit insert-only application. Deterministic IDs and version keys prevent duplicate reruns. Full preflight detects existing content drift/identity conflicts before writes; existing content/users/progress are never overwritten or cleared. Interrupted installs can fill missing records on rerun. No real seed operation was applied this phase.

## Data inspection and migration requirements

Read PROJECT_CONTEXT.md, previous PHASE_STATUS.md entries, repository configuration and current application/test sources before changes. Ran the existing database audit; configured local MongoDB remains unreachable, so actual records could not be inspected. No schema migration, existing-record normalization, database index installation, collection deletion or real content writes were run.

Changes are additive and old lesson/vocabulary/quiz/progress formats have fallbacks. Unknown saved languages remain readable; invalid/stale completion references stay stored but are excluded from displayed counts. Historical cached quiz results can lack review. No migration is required to read those supported legacy formats. Before installing starter content against a real database, restore connectivity, audit existing records and review the seeder's read-only plan. Any discovered conflicting/corrupt legacy records require specific administrator review, not automatic cleanup. See CURRICULUM.md for precise contracts and recovery behavior.

## Verified results

| Check | Final result and scope |
| --- | --- |
| Backend regression + Phase 4 tests | **58 passed**, 76 dependency deprecation warnings; isolated mongomock collections, not live MongoDB |
| Frontend tests | **20 passed**, 0 failed; React/jsdom with Axios fixture adapter; existing Router v7 future warnings |
| Frontend production build | **Passed**, Vite 5.4.21; 114 modules; JS 284.92 kB (92.40 kB gzip), CSS 45.95 kB (10.40 kB gzip) |
| Offline curriculum validator | **Passed**: 6 lessons, 6 quizzes, database_accessed=false |
| Live database audit | **Blocked**: configured local MongoDB unreachable; no Atlas configuration verified |
| Browser visual QA/live persistence | Not performed; preview steps are in FRONTEND_PREVIEW.md |

Backend evidence covers registration/login/current user/logout regressions; canonical preference updates and validation; language/code/script filters and escaped search; public answer hiding; server-side practice and Hindi variants; repeated completion; 100% then 0% quiz attempts yielding 50% average; identical submission replay preserving the original feedback after content edits; target-scoped progress; metadata mismatch rejection; seeder read-only/idempotent behavior, preflight drift/collision rejection, interrupted-install recovery, and exact preservation of synthetic existing users/content/progress. The only test fixture deletion simulates an interrupted installation in isolated memory; it never accesses real collections.

Frontend evidence covers catalog registration, profile preference updates, target defaults, search/level/completion filters, structured lesson/practice UI, completion navigation, percentage scores, feedback appearing only after submission, new retry IDs, API statistics, and previous navigation/auth/session/chat/accessibility regressions. Initial regression assertions were updated for additive response fields, the new target default, and changed empty-state copy; the final suites have no failures.

## Every Phase 4 source/document file changed

New files:

- `backend/app/catalog.py` — catalog, canonicalization and compatible language queries
- `backend/app/curriculum.py` — versioned six-lesson content bundle and validator
- `backend/app/routers/languages.py` — catalog endpoint
- `backend/tests/test_phase4.py` — isolated Phase 4 tests
- `frontend/src/components/LanguageSelect.jsx` — shared catalog/legacy-aware selector
- `frontend/src/components/LanguageSettings.jsx` — persistent profile language preferences
- `frontend/src/components/PracticeExercise.jsx` — server-checked exercise form
- `CURRICULUM.md` — curriculum references/scope, data additions, APIs, safe seed instructions, retry policy

Updated files:

- `backend/app/main.py` — mounts language router
- `backend/app/models.py` — validated language settings, structured lesson models, public practice model, feedback/progress additions
- `backend/app/routers/auth.py` — validated language preference update
- `backend/app/routers/lessons.py` — search/levels/language filtering, safe public structured content, practice checking
- `backend/app/routers/quiz.py` — content integrity, post-submit feedback snapshots and attempt policy
- `backend/app/routers/progress.py` — actual completed IDs and scoped level totals
- `backend/seed.py` — safe additive installer replacing the destructive seed implementation
- `backend/tests/test_phase2.py` — retains journey assertions while checking additive response fields
- `frontend/src/hooks/useResource.js` — deferred resources and shared-account response updates
- `frontend/src/components/UI.jsx` — completed course badge
- `frontend/src/pages/Register.jsx` — catalog selections
- `frontend/src/pages/Profile.jsx` — language settings
- `frontend/src/pages/Lessons.jsx` — multilingual level paths/search/completion filters
- `frontend/src/pages/LessonDetail.jsx` — structured teaching content and practice
- `frontend/src/pages/Quiz.jsx` — submitted answer review and retry-policy display
- `frontend/src/pages/Dashboard.jsx` — scoped completion and completed recommendations
- `frontend/src/styles/learning.css` — new learning/practice/review layouts
- `frontend/tests/interface.test.js` — updated API fixtures and Phase 4 UI coverage
- `README.md`, `PROJECT_CONTEXT.md`, `FRONTEND_PREVIEW.md`, `PHASE_STATUS.md` — current behavior, operational instructions and verification boundaries

No runtime or development dependencies were added. Generated ignored build output is not source. The workspace has no Git repository metadata, so this list records edits rather than claiming a Git diff.

## Commands used

Read-only PowerShell source/document inspection used `Get-Content`, `rg`, and `rg --files`; edits used apply_patch and UTF-8 Python file writes. Executed verification commands:

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe seed.py --validate-only
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
npm exec --yes --package=prettier@3.6.2 -- prettier --write src/components/LanguageSelect.jsx src/components/LanguageSettings.jsx src/components/PracticeExercise.jsx src/components/UI.jsx src/hooks/useResource.js src/pages/Register.jsx src/pages/Profile.jsx src/pages/Lessons.jsx src/pages/LessonDetail.jsx src/pages/Quiz.jsx src/pages/Dashboard.jsx src/styles/learning.css tests/interface.test.js
```

`git status --short` confirmed there is no Git repository in this workspace. Some Node/esbuild operations required approved execution outside the sandbox. No credentials or environment values were printed.

## Run/seed after MongoDB is available

Use the existing backend environment configuration and Phase 2 audited indexes; do not invent credentials. Open separate PowerShell terminals:

```powershell
# Backend
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# Frontend (second terminal)
Set-Location C:\ai-mother-tongue\frontend
npm run dev -- --host 127.0.0.1 --strictPort
# Open http://localhost:5173
```

CURRICULUM.md contains the exact read-only plan and explicit `--apply` commands. Restore MongoDB connectivity before expecting authenticated persistence or applying content. Existing frontend API URL configuration is retained. Intermediate/advanced curriculum, full native-language translations, audio/speech grading, and an administrator attempt-retention workflow remain outside this phase. Existing dependency audit findings from Phase 3 were not force-upgraded. **No Phase 5 work or deployment was performed.**

---

