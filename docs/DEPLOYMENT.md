# Production deployment runbook

Target: **GitHub → Render API + Vercel frontend → MongoDB Atlas**, with backend-only Anthropic access.

**Current status: not deployed.** No repository URL, cloud project identifiers, approved resource creation, private database configuration or live application URLs have been supplied. Local checks do not establish live success. See the newest [status entry](../PHASE_STATUS.md) for executed results.

## 1. Confirm ownership and approve the release

1. Sign in to your own GitHub, Render, Vercel, MongoDB Atlas and Anthropic accounts. Enable MFA where available. Do not share passwords, tokens, connection strings or recovery codes in chat.
2. Supply the exact intended GitHub URL and say whether it already contains work. This workspace currently has no `.git`. Follow the review-only [repository preparation commands](REPOSITORY_SETUP.md); existing repository history must be inspected before integration. Run history/staged secret checks after that repository exists.
3. Review the exact files/commit to publish. Approve GitHub publication before pushing. Connecting an existing repository may trigger automatic builds: review provider integration permissions and disable automatic release behavior until ready.
4. Review the proposed Atlas region/tier, Render instance/region, Vercel account plan and Anthropic spending limits. **Obtain approval before clicking Create, Deploy, Apply Blueprint, enabling billing, changing network access or installing production indexes/content.** Dashboard actions below are instructions for the owner; no resource has been created automatically.
5. Use a staging database for rehearsal. Existing user/content data is not automatically migrated into a new Atlas cluster. If migration is needed, plan a separate backup/restore and maintenance window; never run a destructive reset or assume starter content transfers user progress.

## 2. Create or select Atlas securely

1. In Atlas select the correct organization and project, or create the owner-approved project. Open **Database / Clusters** and choose **Build a Database / Create** only after confirming the selected region, plan and cost. Reuse an existing appropriate deployment instead of creating a second database accidentally.
2. Choose a region near the approved Render region. Configure backups/restore appropriate to the selected tier before storing real users. Do not load sample datasets or replace existing collections.
3. Open **Database & Network Access → Database Users** (some interfaces show **Database Access**). Add a password/SCRAM database user distinct from your Atlas dashboard login. Generate/store its password privately. Give it `readWrite` on the intended application database only, and restrict cluster access where supported. Do not use an organization/project administrator credential in the app. See [Atlas database users](https://www.mongodb.com/docs/atlas/security-add-mongodb-users/).
4. Open **Network Access / IP Access List**. Add your current operator IP as a temporary `/32` entry for audit/setup. Do not add `0.0.0.0/0`. Later add the actual Render service outbound CIDR ranges, not guessed addresses or the frontend's IP. Atlas access-list controls are documented [here](https://www.mongodb.com/docs/atlas/security/ip-access-list/).
5. Open the cluster's **Connect → Drivers → Python**. Copy the connection string directly into your private backend configuration or Render secret field. Substitute the database user's credentials privately; percent-encode reserved username/password characters. Preserve TLS/SRV options and use the intended `MONGO_DB_NAME`. Never paste the completed URI into an issue, README, build argument or Vercel variable. See [Atlas connection setup](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/).

### Safe initialization from the operator machine

Set the intended Atlas connection privately in `backend/.env`, leaving the frontend origin as your local development origin for this operator-only setup, or use securely injected process settings. Do not overwrite existing `.env` blindly. Use a stable private signing secret; examples are not production credentials.

From `backend/`:

```powershell
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe seed.py --validate-only
.\.venv\Scripts\python.exe seed.py
```

The first command verifies connectivity and reports integrity/index counts without printing user records. The last command is a read-only curriculum plan. Review the database name, report and backup first. Only after explicit approval:

```powershell
.\.venv\Scripts\python.exe audit_database.py --apply-indexes
.\.venv\Scripts\python.exe seed.py --apply
```

Neither command deletes collections or overwrites content. Index creation can change uniqueness enforcement and consume resources; conflicts require review, not deletion. Seeder IDs/content conflicts fail safely. Production requires additional history/auth index checks, so repeat the audit with `APP_ENV=production` and the final required production configuration after it exists. Missing indexes keep `/api/ready` at 503.

## 3. Establish the two public origins

Use the actual stable Vercel production domain and Render service URL, not guessed examples. The frontend needs the Render URL at build time; the backend needs the exact Vercel origin at runtime.

Resolve this in two approved deployments if necessary: create the Vercel project to learn its stable domain, create/configure Render with that origin, then set Vercel's API URL and redeploy. An initial frontend-only deployment can show the landing page but is not an integrated release. Alternatively, if the stable Vercel domain is already known, configure Render first.

Use one stable Vercel production origin. Dynamic preview domains are not automatically trusted by backend CORS. Do not solve preview failures with wildcard CORS or by pointing arbitrary previews at production data. Use a separate staging backend/database if previews need authenticated access.

## 4. Deploy FastAPI on Render

### Dashboard configuration

1. Select **New → Web Service** and connect only the owner-confirmed GitHub repository/branch. Review the GitHub integration permissions before granting access.
2. Set **Root Directory** to `backend`. Select **Docker** runtime. Set **Dockerfile Path** to `./Dockerfile` and **Docker Build Context** to `.` relative to that root. Do not set the root to `backend/app`. [Render monorepo rules](https://render.com/docs/monorepo-support) describe root-relative paths.
3. Docker builds use the Dockerfile; leave native **Build Command** and **Start Command** overrides empty. The image installs `requirements.txt` and starts `python -m app.serve`. The entry point binds `0.0.0.0` and reads Render's `PORT`, defaulting to 8000 outside a hosting platform.
4. Set **Health Check Path** to `/api/ready`. This intentionally blocks promotion if MongoDB or required indexes are unavailable. `/api/health` is basic liveness only.
5. Select the approved region and instance type; review the actual price before creation. Set **Auto-Deploy** off during setup. The optional root [render.yaml](../render.yaml) expresses the same Docker configuration with a **paid Starter plan**, manual deployments and private required inputs. Do not apply it without approval. No region is preselected in the template. See [Docker on Render](https://render.com/docs/docker) and [Blueprint reference](https://render.com/docs/blueprint-spec).
6. Open **Environment** and enter the configuration below privately. For manual service creation generate a signing secret locally in a password manager and paste directly into Render. Blueprint creation can use Render's `generateValue` for `JWT_SECRET`. Preserve it across workers/redeployments; do not regenerate on each startup.
7. After approving resource creation, save/create the service. Open **Connect → Outbound**, copy every service outbound CIDR and add those ranges to the Atlas access list after approval. These are shared regional ranges, not exclusive addresses. A first deployment may remain unready until this is configured. [Render outbound IP instructions](https://render.com/docs/outbound-ip-addresses).
8. Inspect build/deploy logs for a successful image build, listening port and readiness, without copying secrets or user data. Use **Manual Deploy → Deploy latest commit** after configuration is ready. Record the actual commit and `https://…onrender.com` URL privately until confirmed, then add public application URLs to the result table below.

### Environment fields

| Name | Configuration |
| --- | --- |
| `APP_ENV` | `production` |
| `MONGO_URI` | Private Atlas driver URI; never frontend/build-time configuration |
| `MONGO_DB_NAME` | Exact intended existing application database |
| `JWT_SECRET` | Unique strong stable secret, at least 32 characters; no development/template value |
| `JWT_ALGORITHM` | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Review session lifetime; application default is 60 |
| `FRONTEND_ORIGIN` | Exact stable Vercel HTTPS origin, no path, wildcard, query or credentials |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL` | Both private/configured, or both omitted to disable AI |
| `AI_TIMEOUT_SECONDS`, `AI_MAX_OUTPUT_TOKENS` | Review provider latency/output bounds |
| `AI_REQUESTS_PER_MINUTE`, `AI_REQUESTS_PER_DAY`, `AI_MAX_CONCURRENT_REQUESTS` | Review account quotas and process concurrency |
| `API_REQUESTS_PER_MINUTE`, `LOGIN_IP_LIMIT`, `LOGIN_PAIR_LIMIT`, `REGISTER_IP_LIMIT` | Review traffic/auth throttles and expected shared-IP use |
| `PORT` | Hosting platform supplied; do not replace its assigned value |

For a **native Python** service instead of Docker, the same root uses build command `python -m pip install --upgrade pip==26.3 && python -m pip install -r requirements.txt` and start command `python -m app.serve`. Explicitly select a currently supported Python 3.12 patch version in Render's runtime settings and validate it; the prepared Blueprint uses Docker/Python 3.12 instead. The generic Render FastAPI guide uses a different module layout; use this project's entry point. [FastAPI on Render](https://render.com/docs/deploy-fastapi).

### Proxy identity limitation to verify

The entry point deliberately retains `proxy_headers=False`; user-supplied forwarded headers do not become trusted identity. Render's proxy may therefore appear as a shared client address for throttles. Verify actual multi-client behavior before release. Configure an explicitly documented trusted-edge policy or edge limits after confirming Render's ingress forwarding guarantees; **outbound Atlas CIDRs are not ingress proxy trust addresses**. Do not blindly trust `*` or arbitrary `X-Forwarded-For`. No unverified proxy trust change has been introduced.

## 5. Configure Anthropic privately

1. In the owner-approved Anthropic workspace/project, review billing, access and spending controls before enabling paid requests.
2. Create a dedicated API key and paste it only into Render's `ANTHROPIC_API_KEY` secret field. Keep it out of Vercel and GitHub source. Set provider-side budget/alerts appropriate to the account.
3. Set `ANTHROPIC_MODEL` to an exact Messages-compatible model ID available to that account. Do not use a guessed or obsolete hardcoded name. Consult the current [model overview](https://platform.claude.com/docs/en/models/overview) and [Models API](https://platform.claude.com/docs/en/api/models); the pinned SDK's basic Messages path is mock-tested, not live-verified with every current model.
4. Save/redeploy after approval. `/api/ai/capabilities` reports configuration availability; it does not prove account/model access. Verify a small approved live tutor request, translation and grammar correction before calling AI operational. If access fails, keep both fields empty until resolved; other features remain usable.

## 6. Deploy React on Vercel

1. Select **Add New → Project → Import Git Repository**, choose the confirmed repository and review integration permissions.
2. Choose **Vite** as Framework Preset and set **Root Directory** to `frontend`. The included `frontend/vercel.json` must be at this selected project root.
3. Use **Install Command** `npm ci`, **Build Command** `npm run verify:build`, **Output Directory** `dist`. Select Node **22.x**, checking the build log satisfies the repository's Node minimum. See [Vercel Node configuration](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
4. Under **Environment Variables**, add **only** `VITE_API_URL` for the approved Production environment, set to the actual HTTPS Render origin with no `/api` suffix. All application paths already begin `/api`. Do not select `/` for this separate-origin architecture and do not add MongoDB/JWT/Anthropic secrets. Explicitly decide whether preview environments should have API access.
5. Review the project, domain, environment scope and any plan cost. After approval click **Deploy**. Environment changes require a new frontend build/redeployment; changing the Render environment alone cannot change compiled JS.
6. In **Settings → Domains**, confirm the stable production HTTPS domain and copy that exact origin to Render's `FRONTEND_ORIGIN`. Redeploy the backend after approval if it changed. Avoid redirecting between multiple frontend origins during authentication.
7. Verify `/`, `/login`, `/register`, `/dashboard`, `/lessons`, `/chat`, `/translate`, `/grammar` and `/profile` by direct navigation and refresh. Protected pages should redirect anonymous users to login, not return a Vercel 404. The included catch-all rewrite serves `/index.html`; assets remain real static files. See [Vercel Vite SPA guidance](https://vercel.com/docs/frameworks/frontend/vite).

The supplied headers include a CSP, frame protection, referrer policy and microphone permission. `connect-src` currently permits HTTPS APIs because the actual backend origin is unknown. After confirming it, narrow this directive to `'self'` plus that exact Render origin and verify browser speech behavior. It must not use a guessed domain. Headers/rewrites are locally parsed only until Vercel executes them.

## 7. Live verification after approval

No automated test should create production users, submit quizzes, delete conversations or spend provider credit without explicit approval. Use a dedicated owner-approved verification account and preserve its records unless a separate cleanup is approved. Never use a real learner's account as a test fixture.

### Read-only API checks

From PowerShell, enter the actual public URLs (not secrets):

```powershell
$ApiOrigin = Read-Host 'Verified HTTPS Render origin'
$WebOrigin = Read-Host 'Verified HTTPS Vercel production origin'
Invoke-RestMethod "$ApiOrigin/api/health"
Invoke-RestMethod "$ApiOrigin/api/ready"
Invoke-WebRequest "$ApiOrigin/api/languages" -UseBasicParsing
Invoke-WebRequest "$ApiOrigin/api/lessons" -UseBasicParsing
Invoke-WebRequest "$ApiOrigin/api/lessons" -Method Options -Headers @{
  Origin = $WebOrigin
  'Access-Control-Request-Method' = 'GET'
  'Access-Control-Request-Headers' = 'authorization'
} -UseBasicParsing
```

Expect health/readiness 200 and exact `Access-Control-Allow-Origin` for the approved frontend. Test a disallowed origin and confirm it is not allowed; bearer credentials are still required regardless of CORS. `/api/auth/me` without a token should return 401; production `/docs` should return 404. Do not print tokens from authenticated commands. Avoid high-volume rate tests against production.

### Fresh-browser acceptance sequence

1. Open a fresh private session and the production Vercel URL. Inspect the browser **Network**, **Console** and **Security** panels: HTTPS throughout, no mixed content, no credential-bearing bundles, no unexpected errors.
2. After approving test writes, register the dedicated account, log in and verify the current profile. Invalid credentials should give a readable generic error. Log out and confirm protected access is removed; log back in. Test expired-session handling without sharing tokens.
3. Choose an included target language. Filter/search lessons, open a lesson, use practice, mark complete and submit its quiz. Confirm hidden answer keys before submission, percentage grading/review afterward, and intentional retry behavior. Verify actual dashboard counts and recommendations, not invented demo values.
4. Refresh, log out/in and reopen the same account: completion, attempts and preferences should persist. With separate approval restart/redeploy the API and verify persistence again; frontend refresh alone does not prove restart persistence.
5. After approving paid calls, send a short tutor message, refresh and restore it, start/select another conversation, translate and correct a sentence. Check loading/error states and bounded quotas. Do not test owner-deletion controls unless deletion of that designated test conversation is approved. Use a second approved account to check history isolation; never guess real user IDs.
6. Inspect Render's sanitized application logs and provider usage dashboard for expected statuses, correlation IDs and costs without copying personal text or secrets. Ensure timeouts/provider errors are safe and client controls prevent overlapping submissions. Exercise throttling in staging, not by stressing the public service.
7. Verify 375px, 768px and desktop layouts, direct-route refreshes, keyboard forms/menu, labels/errors and optional microphone allow/deny/unsupported states. Word matching must not be described as phonetic assessment.
8. Record the exact commit, public URLs, date, browser/device, passing checks and failures below. Only after those checks should the public README claim a verified live deployment.

## Results to complete with observed evidence

| Item | Verified result |
| --- | --- |
| GitHub repository / deployed commit | Not supplied / not published |
| Vercel production URL | Not supplied / not deployed |
| Render API URL | Not supplied / not deployed |
| Atlas connectivity and production indexes | Not verified |
| HTTPS / exact production CORS / SPA refreshes | Not verified live |
| Signup/login / lessons/quizzes/progress | Local mocked tests only; live not verified |
| AI tools / saved history / cross-user isolation | Local mocked tests only; live not verified |
| Persistence across API restart | Not verified live |
| Production responsive/browser/log review | Not verified live |

Rollback means selecting a previously verified frontend/backend commit/build and preserving database data and signing configuration. Do not drop collections or rotate keys as an accidental rollback side effect. Changes that require restoring data need a separately approved backup/restore plan. Configure backup testing, monitoring, budget alerts and retention before onboarding real users.
