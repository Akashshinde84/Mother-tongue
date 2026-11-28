# Contributor and maintenance notes

The public [README](../README.md) describes current behavior and setup. Historical investigation and delivery records are kept separate from that overview; older statements can be superseded by newer verified results.

## Start here

- [Current verification and implementation log](../PHASE_STATUS.md): newest entry first; includes completed work and remaining blockers.
- [Executed test report](../TEST_REPORT.md): results, fixtures, failures and boundaries of verification.
- [Production configuration and deployment guide](../PRODUCTION_READINESS.md): runtime validation, indexes, proxy trust, release gates.
- [Cloud dashboard deployment runbook](DEPLOYMENT.md): GitHub, Atlas, Render, Vercel, Anthropic, approval points and live acceptance steps.
- [Original project inventory](../PROJECT_CONTEXT.md): historical baseline with later update notices; not an authoritative current API specification.
- [Archived original README](development/LEGACY_README.md): historical reference only. Its setup, dependency, seeding and API descriptions are superseded; do not execute its obsolete instructions.

Existing root-level technical reports retain their paths for IDE handoffs and existing links. New maintenance documentation belongs under `docs/`; chronological delivery notes belong in `PHASE_STATUS.md`, rather than the public README.

## Source entry points

| Area | Important files |
| --- | --- |
| Application lifecycle / errors / routing | `backend/app/main.py` |
| Validated environment / CORS | `backend/app/config.py` |
| Collections / atomic operations / index auditing | `backend/app/database.py`, `backend/audit_database.py` |
| Password/token compatibility | `backend/app/auth_utils.py`, `backend/app/routers/auth.py` |
| Traffic controls / safe logs | `backend/app/security.py`, `backend/app/auth_limits.py`, `backend/logging.json` |
| Curriculum / seeding | `backend/app/catalog.py`, `backend/app/curriculum.py`, `backend/seed.py` |
| Lessons / grading / progress | `backend/app/routers/lessons.py`, `quiz.py`, `progress.py` |
| Provider / memory / recommendations | `backend/app/ai_service.py`, `conversation_store.py`, `personalization.py` |
| Frontend routes / shared account state | `frontend/src/App.jsx`, `frontend/src/context/LearningContext.jsx` |
| HTTP / sessions / errors | `frontend/src/api/` |
| Voice feature detection and feedback | `frontend/src/voice/`, `frontend/src/components/VoicePractice.jsx` |

## Focused behavior guides

[Curriculum and quiz retries](../CURRICULUM.md), [AI limits and configuration](../AI_FEATURES.md), [history migration and retention](../CONVERSATIONS.md), [voice limitations](../VOICE_FEATURES.md), and [manual preview flows](../FRONTEND_PREVIEW.md).

## Contribution checks

Use the installation and testing commands in the README. Preserve public API contracts and old password compatibility. Database tests use isolated adapters; never point tests at real user collections. Never reset collections to make tests pass. Review existing records and back up the database before index/schema work. Run the seed plan before explicitly requesting insert-only application.

Run backend pytest, frontend tests, production build/canary verification, and browser tests for behavioral changes. CI also audits dependencies and builds the backend image. Document actual execution separately from checks that were blocked, mocked, or only planned. Browser speech requires additional device testing; automated word matching is not phonetic assessment.

No project license has been selected in this workspace. Do not add a license or attribution claim on behalf of the owner without a decision.

## Repository publication

See [repository identity and proposed Git commands](REPOSITORY_SETUP.md). Do not initialize, replace remotes, rewrite history, or push to a guessed destination. Secret scans are a useful check, not proof that a repository contains no private information. Review all staged content and the destination before publishing.
