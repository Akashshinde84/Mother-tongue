# Phase 8 final testing report

Verified locally on Windows/PowerShell, 2026-11-07. **Preparation is complete; live deployment is not verified.** MongoDB and Docker remain environmental blockers, and no live Anthropic credentials/model were exercised. Only executed successful checks below are marked PASS.

## Final executed checks

| Check | Result | Evidence / boundaries |
| --- | --- | --- |
| Full pytest suite | **PASS: 121 passed**, 52.05 seconds | Existing 105 plus 16 Phase 8 cases; real request validation/auth/password/JWT/business code with isolated mongomock collections and mocked providers; no configured real database |
| Frontend component/integration/unit suite | **PASS: 44 passed**, 0 failed | React/jsdom/Axios fixtures, config/error boundary and all previous lesson/quiz/AI/history/voice/session regressions |
| Production browser suite | **PASS: 17 passed**, 27.7 seconds | Actual headless Microsoft Edge against compiled Vite output, synthetic API routes; six workflow/auth/layout cases and 11 axe-core page audits |
| Responsive layout | **PASS at 375, 768, 1440 px** | Actual browser course page has no horizontal overflow; mobile menu tested at the actual 760px breakpoint |
| Accessibility checks | **PASS for tested WCAG 2 A/AA axe rules on 11 page states** | Landing, login, registration, dashboard, library, lesson, quiz, chat, translation, grammar, profile; no rules/findings suppressed; not a comprehensive WCAG certification or screen-reader/device audit |
| Frontend production build | **PASS** | Vite 7.3.7, 128 modules; JS 319.40 kB / 104.10 kB gzip; CSS 48.03 kB / 10.82 kB gzip |
| Built-asset secret canary | **PASS** | `npm run verify:build` builds with synthetic backend-only canaries and rejects their presence or backend secret variable names in output; no real secrets inspected/logged |
| npm audit | **PASS: 0 known findings** | Full installed frontend graph, including browser/a11y test dependencies; advisory snapshot at execution time |
| Python audit | **PASS: 0 known findings across 90 installed packages** | Full installed environment after fixes, including pip/pytest/dev tools; scan output saved under ignored `.phase8/python-audit.json` |
| pip check | **PASS: No broken requirements found** | Actual installed Python environment |
| Production config/CORS/security/logging | **PASS in pytest** | Fail-closed settings, allowed/denied preflight, throttles, body cap, sanitized 500s and logs, headers, required security/history index metadata |
| Actual host Uvicorn smoke | **PASS** | Patched app started on loopback; HTTP health/catalog 200, unauthenticated current-user 401, database readiness 503 as expected; security headers present; development mode, no data writes |
| Live MongoDB audit/index/integrity | **BLOCKED / executed command failed** | `audit_database.py` could not connect; no live record/index claims, no writes or cleanup performed |
| Backend Docker build | **BLOCKED / executed command failed** | Docker Desktop Linux engine unavailable; attempted start timed out, build returned `Docker Desktop is unable to start`; no successful image/build/runtime claim |
| Live Anthropic integration | **NOT VERIFIED** | No live provider call/credential/model access test; mocked async provider and actual SDK MockTransport tests pass |
| Remote CI, real hosting/TLS/Nginx, container OS scan | **NOT EXECUTED** | Workflow/example hosting configuration prepared, not published/run/deployed |

## Feature coverage

- **Registration/login/logout/current user:** real hashing and verification, retained legacy hash support, JWT expiry/malformed/missing/revoked tokens, duplicate accounts/case-insensitive lookup race handling, stronger new-registration password policy, invalid input, throttling, database fail-closed behavior and frontend form/navigation/session errors.
- **Lessons:** catalog/native-target selection, literal search/level filtering, ObjectIds, missing lessons, structured content, server-checked practice, repeat completion without double counting, public private-answer exclusion, persistence fixture preservation and browser lesson-to-quiz navigation.
- **Quizzes/progress:** public answer hiding, grading, invalid counts/options/empty or corrupt questions, server percentages, average calculations, duplicate-request idempotency, deliberate retry IDs, concurrency/caps, target-scoped progress, content preservation and duplicate quiz-link rejection.
- **AI tutor/translation/grammar:** input language/level/length validation, auth, async provider serialization, timeout/connection/rate/config errors, sanitized provider failures, structured grammar feedback and legacy response compatibility, shared quotas, copy/failure/pending states and compiled-browser UI workflows. Provider output in these tests is synthetic.
- **History/personalization:** user isolation, bounded server-owned context, legacy read/copy preservation, restored selection/refresh, new chat, deletion confirmation, deletion during in-flight completion without resurrection, target-language consistency and reasoned lesson recommendations from stored completion/percentage fixtures.
- **Voice:** prior browser API simulations, missing support/voices, microphone permissions/errors, language matching, capture deadlines, cleanup/retry and Unicode word comparison continue to pass. No real microphone/audio was activated or graded.
- **Production controls:** exact production origin, no cookie credential CORS, hidden docs in production configuration, required explicit secrets/database settings, generic API limits, persistent authentication limits without raw email/IP storage, safe response headers, request correlation and logs without payload/query/token/PII, 64 KiB mutation bodies, canary-free compiled assets and recoverable frontend render failure.

## Defects corrected and failed attempts resolved

The original dependency audit reported four npm packages with findings (three moderate, one high). The pinned Python-runtime audit reported 27 advisory entries in four root packages; a later full-environment scan also identified pip/pytest tooling advisories. Dependencies were upgraded and the old python-jose/ECDSA path removed in favor of PyJWT. Final audits show zero known findings; no advisory was ignored to obtain that result.

Actual browser accessibility scans discovered low-contrast muted text in authentication stories, navigation captions, sidebar notes, progress/lesson/profile panels, tutor hints, landing captions/footer and decorative library text. Shared colors were darkened and tiny landing text enlarged. The final 11 page scans passed without excluding those elements/rules.

The first responsive test assumed a mobile menu at 768px; the application intentionally switches at 760px. The assertion was corrected, and all three widths now pass. A preview startup timeout and an axe-wrapper worker out-of-memory prevented two intermediate runs from completing. The production preview was started explicitly/reused locally, and the audit now injects direct `axe-core` into the browser instead of the heavier wrapper. Those incomplete/failed runs were not counted as passes. A pre-fix scan of all pages failed on contrast, and the final full run passed after correcting the actual styles.

No user data was used to debug failures. Final test suites have no ignored failures/skips; browser logs have only non-failing color-environment warnings.

## Versions verified

- Python 3.12.6; FastAPI 0.162.0; Starlette 1.10.0; Pydantic 2.14.3; Motor 3.7.1; PyMongo 4.19.0; PyJWT 2.15.1; pytest 9.0.3; pip 26.3; pip-audit 2.10.1.
- Node 22.19.0; npm 10.9.3; React/ReactDOM 18.3.1; Router DOM 7.18.5; Vite 7.3.7; React plugin 4.7.0; Axios 1.21.0; jsdom 26.1.0; Playwright 1.65.0; axe-core 4.14.0.

## Commands executed

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe -m pytest tests/test_phase8.py -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short
.\.venv\Scripts\python.exe -m pip check
.\.venv\Scripts\python.exe -m pip_audit --format=json --desc off --output ..\.phase8\python-audit.json
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8018 --no-access-log --no-proxy-headers --log-config logging.json

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
npm run verify:build
npm audit --json
npm ls --depth=0
npm run test:e2e
# Diagnostic/pre-fix accessibility runs:
npm run test:e2e -- --grep accessibility
# Explicit local production preview used by the browser tests:
npm run preview -- --host 127.0.0.1 --port 4179 --strictPort

Set-Location C:\ai-mother-tongue
docker version
docker desktop start --timeout 60
docker build --pull -t ai-mother-tongue-backend:phase8 backend
```

Dependency changes were executed using pip/npm installs for the versions above, pip uninstall for replaced `python-jose`/`ecdsa`, and npm removal of the replaced axe wrapper. Source/config review used PowerShell/Python/rg and official FastAPI/PyJWT documentation. Some network/build/browser commands used approved execution outside the sandbox. No real secret values were printed or invented. Temporary reports/screenshots are ignored; no external message/publication/deployment occurred.

## Release decision

**Code/test preparation complete; live release remains gated.** Restore MongoDB, inspect existing integrity and required indices without resetting data, configure real private deployment settings, complete a successful Docker build/container/readiness/image scan on a working engine, and verify real Anthropic access if enabling AI. Run an actual integrated workflow against a nonproduction database before switching live traffic. See PRODUCTION_READINESS.md for exact behavior/configuration and PHASE_STATUS.md for the complete file inventory. Stop after Phase 8.
