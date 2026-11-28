> Phase 8 production readiness now requires conversation/history owner cursor indexes and the new authentication-limit TTL alongside earlier required indexes. Explicit audited installation remains the only index-write path. See PRODUCTION_READINESS.md for current production settings and TEST_REPORT.md for verification.

# Phase 6: persistent conversations and personalized learning

## Data review and migration

The existing application writes one `chat_history` document per successful user/reply pair with a string `user_id`. Phase 5 added `level` and UTC `created_at`; older records have neither timestamps nor conversation IDs. The live read-only database audit failed to connect again in Phase 6. Actual record shapes/counts could not be audited, so no live migration, index build, content rewrite, or deletion was run.

This phase uses an additive `conversations` collection. Each conversation contains an ObjectId, owner string ID, title, target language, selected level, creation/update timestamps, a turn count and an ordered `turns` array. A turn is a complete user/reply pair with a UTC creation time. New chats persist only when the first message is submitted; the New chat button opens a local empty draft and does not make a paid request.

Existing ObjectId-based records are exposed as individual **Recovered conversation** entries through a read adapter. Missing timestamps are explicitly marked as estimated from ObjectId creation time; they are not represented as known message times. A legacy conversation's target language is inferred from the owner's current preference because the old records did not store it. Continuing that conversation makes an idempotent `$setOnInsert` copy under the original ObjectId, including the original pair and a `legacy_source` link. The original record remains unchanged. Subsequent turns append only to the new conversation. Reading history makes no migration writes; there is no bulk migration. Legacy non-ObjectId records remain stored for administrator review and are not listed by the ObjectId API. Other malformed imported shapes may require manual review; this is not an automatic cleanup tool.

Copies and original legacy sources are deduplicated in the list. Owner predicates are required for every list/read/copy/send/delete operation; another user's ID returns 404, even if guessed. Conversation IDs are always validated. API responses whitelist public fields and never expose owner IDs, internal leases, unrelated document fields, API credentials or database errors.

## APIs

All endpoints require an authenticated user:

| Method/path | Behavior |
| --- | --- |
| `GET /api/ai/conversations?limit=20&before=<ObjectId>` | List metadata, at most 50 per page; returns `items` and `next_cursor` |
| `GET /api/ai/conversations/{id}` | Restore all saved turns, bounded for new conversations |
| `POST /api/ai/chat` | Retains `message`/`level`; optional `conversation_id` continues an owned conversation; omission starts one |
| `DELETE /api/ai/conversations/{id}` | Explicit owner deletion, idempotent on an existing tombstone |
| `GET /api/ai/recommendations` | Deterministic target-language recommendations and scoped progress summary; no AI provider call |

Chat responses retain `reply`, UTC `timestamp`, `history_saved`, and add/use `conversation_id`. Old clients may still submit the bounded `history` field for compatibility, but it is **ignored**: server-owned stored turns are the only memory sent to the provider. The frontend stores only the selected conversation ID (or `new`) under an account-specific browser key; transcript content is restored from the authenticated API after refresh. Initial selection restores that key or the newest available conversation. Stale/forbidden IDs show an error and allow New chat rather than sending from an unknown context. Selection, New chat, Load older conversations and explicit delete confirmation are available in the retained tutor UI.

Lists use stable descending ObjectId cursor order, not mutable last-message order. Queries fetch metadata without full transcript arrays; legacy and new streams merge under the same ID cursor. Tombstones are skipped, so a page can be empty but still have a next cursor; Load older continues scanning. An old conversation can be selected even when not on the first page. Optional owner/cursor indexes for both collections are added to the existing explicitly invoked `audit_database.py --apply-indexes` workflow; they are not silently installed and do not alter old uniqueness requirements. Application correctness does not depend on those performance indexes. Run the read-only audit first and restore MongoDB before any live setup.

## Bounded memory and concurrency

- At most **100 saved exchanges per conversation**. When full, the API rejects another send with 409 and asks for a new chat; existing turns stay readable.
- Only the **last three complete exchanges** (six role messages) are sent as prior context, each message truncated to 1000 characters. The current message is separately limited to 4000 characters. No summarization, embeddings, vector database or full-transcript replay is used.
- Phase 5 authenticated shared minute/day quotas, output token cap, input/body caps, timeout and safe provider errors remain. A conversation created before a provider failure may be an empty saved conversation and can be deleted. An explicit retry is a new quota reservation, not an idempotent paid replay. Conversation-lease contention can consume a reservation but never starts another provider call.
- A conditional MongoDB lease serializes sends per conversation across workers and expires after five minutes after a process crash. Saving requires the same lease ID and an undeleted document. A stale worker cannot overwrite another lease or resurrect a deleted chat. Local per-user/global concurrency guards also remain from Phase 5.
- If the provider succeeds but a database save fails or the conversation was deleted meanwhile, the paid reply is returned as `history_saved=false`. The UI keeps the visible reply and warns; that unsaved reply is absent after refresh and not used as server memory. There is no automatic paid retry.

Conversation target language is fixed at creation/copy time. Changing the profile target affects new chats and current recommendations, while an existing chat continues using its own target. The learner's current native language and explicitly selected level remain prompt context. This avoids reinterpreting an old conversation under a different target language.

## Personalized learning

`backend/app/personalization.py` reads the owner's progress and current target-language lessons/quizzes. It counts valid stored percentage attempts linked to existing content; legacy raw-score-only attempts do not become invented percentages. Per-lesson quiz performance is the average of all valid saved percentage attempts, not a claimed chronological latest score. No missing timestamps are fabricated.

Up to three recommendations are selected in this order:

1. Review lessons whose saved percentage average is below 60%.
2. Continue unfinished lessons when available lower-level lessons are completed; sort by level, authored position, then title.
3. Check the quiz for a completed reading with no saved percentage attempt.

Completed readings and passed quizzes remain distinct. Recommendations never mark anything complete or unlock data through fabricated metrics. They use the current target language and include a reason, completion state and percentage average when known. Empty libraries/all-satisfied paths return no invented lesson. A quiz-check recommendation requires an actual linked quiz. The dashboard and tutor display these server-derived reasons. The tutor receives only bounded numeric progress and the three short suggested lesson titles/reasons, alongside target/native language and selected level; it is instructed not to invent achievements. Personalized suggestions are heuristics, not a proficiency assessment.

## Retention and deletion

**Saved conversations remain indefinitely until explicitly deleted by their owner.** No TTL, scheduled purge, automatic archival, or cleanup runs. The 100-exchange limit bounds each new conversation, not total account storage. Users can create more conversations through quota-limited chat submissions; there is no overall storage quota in this phase. Legacy raw records remain unchanged until explicit deletion of their recovered conversation. The provider's retention/billing rules and independent database backups are outside this application's deletion controls.

Deletion removes the embedded transcript and replaces its title with a generic label. It retains only metadata/tombstone fields needed to block in-flight saves and recovery resurrection. For a recovered conversation, its linked raw `chat_history` record is also deleted **only because the owner explicitly requested deletion**. Repeating DELETE can finish legacy-source cleanup after a partial database failure. Deletion does not remove lessons, progress, quiz attempts, users, AI usage counters or other conversations. Tombstones are hidden from retrieval/list output and cannot be continued. This is application-level content deletion, not a claim of physical erasure from backups or MongoDB storage pages.

## Verification and preview

Use the existing Phase 5 private provider/database configuration and normal PowerShell startup commands. No new dependencies were added. Mocked tests never touch configured real collections or paid APIs. Live MongoDB and live provider integration remain unverified because MongoDB is unreachable and no provider credential was supplied.

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe -m pytest -q -p no:cacheprovider --tb=short

Set-Location C:\ai-mother-tongue\frontend
npm test
npm run build
```

For manual preview after services are available: open `/chat`, send two messages, refresh, switch between conversations, start a new chat, then cancel and confirm deletion. Check that old records show recovered labels/estimated times and remain unchanged on read. Switch the profile target and compare existing-chat language with new-chat/recommendation language. Dashboard recommendations should change only with actual lessons/completion/quiz percentages. See PHASE_STATUS.md for completed checks and remaining verification limits.
