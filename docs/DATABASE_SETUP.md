# Resolve database readiness and registration setup

The registration warning is a backend write-protection response, not a frontend display defect. Account writes require verified uniqueness/query indexes. A database that is disconnected cannot be declared index-ready.

The configured default is local MongoDB. To use Atlas, privately configure `backend/.env`; a browser or Vercel environment variable cannot configure the backend database. The audit must run from `backend/`, using the same settings/database as the running API.

## Atlas prerequisites

1. Select your intended existing Atlas project/cluster. Preserve the database name and existing records; creating a different empty database is not a user-data migration.
2. Under Database Access / Database Users, create/select a dedicated database user with `readWrite` on the intended application database, restricted to the relevant cluster. This is separate from your Atlas website login. Do not use organization-wide administrator credentials.
3. Under Network Access / IP Access List, allow the current operator/backend IP. Use a temporary operator entry where appropriate. Do not allow `0.0.0.0/0`. A deployed Render backend needs its actual outbound CIDRs; a local backend needs your current public IP instead.
4. Under Connect → Drivers, obtain the Python driver URI and enter it directly into your private `backend/.env` as `MONGO_URI`. Encode reserved credential characters correctly and preserve Atlas TLS/SRV options. Set `MONGO_DB_NAME` to the intended database. Never paste the completed URI/password in chat, source or screenshots.
5. Use the supported variables in `backend/.env.example` as a guide. Configure a private stable `JWT_SECRET` for persistent sessions. Keep both AI key/model empty if not enabling AI. Do not copy placeholder signing secrets into production. See [the cloud runbook](DEPLOYMENT.md) for production-only settings.

No actual database URI or password belongs in this document. Atlas resources/network changes require owner approval; none is performed by these instructions automatically.

To create the private file without overwriting an existing one, from `backend/`:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit it locally before restarting: replace the MongoDB/signing placeholders and leave **both** Anthropic fields empty unless you have configured AI. Do not commit `.env` or share its contents.

## Audit first; apply explicitly

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe audit_database.py
```

Read-only output includes user/progress counts, duplicate email/progress group counts, invalid record counts, content integrity, exact expected index names and per-index `verified`, `missing` or `conflict` status. Only metadata/counts are printed, not emails, hashes, credentials or document contents.

If connectivity fails, there is no index inventory to report: fix URI, user permissions and network access first. If duplicates/invalid user or progress records are present, the installer refuses changes. Same-name incorrect definitions or differently named same-key indexes require explicit operator review; the script never drops, renames or replaces them. Do not delete or merge conflicting user records to bypass this check.

After reviewing the report and backing up existing data, explicit missing-index setup is:

```powershell
.\.venv\Scripts\python.exe audit_database.py --apply-indexes
.\.venv\Scripts\python.exe audit_database.py
```

The current user request authorizes safe missing-index creation after conflict checks. For other operators/environments obtain the relevant owner authorization first. The script re-audits before applying, preflights existing definitions, skips verified indexes, reports created names and verifies readiness afterward. Concurrent conflicting writes can still make MongoDB reject a build. Multiple index builds are not one transaction; if an operation fails, rerun the read-only audit to inspect any already-created indexes. No collection reset, seed, user migration or data merge is involved.

| Collection | Expected index | Definition |
| --- | --- | --- |
| `users` | `users_email_unique_ci` | Unique `email`, English collation strength 2, no case-level/sparse/partial exception |
| `progress` | `progress_user_unique` | Unique `user_id` |
| `lessons` | `lessons_language_level` | `language` ascending, `level` ascending |
| `quizzes` | `quizzes_lesson` | `lesson_id` ascending |
| `revoked_tokens` | `revoked_token_expiry` | TTL `expires_at`, zero-second expiration |
| `conversations` | `conversations_owner_cursor` | `user_id` ascending, `_id` descending |
| `chat_history` | `chat_history_owner_cursor` | `user_id` ascending, `_id` descending |
| `auth_limits` | `auth_limits_expiry` | TTL `expires_at`, zero-second expiration |

The installer prepares all eight indexes. History and auth-limit indexes additionally gate production readiness. TTLs concern expired token/throttle metadata, not users or learning content. No new content/chat retention TTL is introduced.

## Restart changed configuration and verify

Environment values are loaded when the API starts. Restart the API after adding/changing `.env`, and restart older processes to load the repaired backend code. Updated write guards recheck an unready state automatically after index setup; visiting `/api/ready` also refreshes the readiness state. Requests never install indexes automatically.

For the current local frontend on port 5174, from `backend/`:

```powershell
$env:FRONTEND_ORIGIN = 'http://127.0.0.1:5174'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --no-access-log --no-proxy-headers --log-config logging.json
```

In another terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:8001/api/ready
```

Expect HTTP 200 with `database: reachable` and `indexes: verified`. Offline or missing/conflicting indexes must return 503. Basic `/api/health` can remain 200 while the database is unavailable.

Open `http://127.0.0.1:5174/register`, register your intended test account, then log in. A real account creation is a persistent database write; use an approved test identity and keep its password private. Existing-account registration should return a conflict, not create a duplicate. Do not delete verification accounts automatically. A passing isolated test suite does not prove that a live Atlas registration has succeeded.
