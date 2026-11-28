# Phase 4 curriculum and content operations

## Scope and language accuracy

`backend/app/catalog.py` defines English (`en`), Hindi (`hi`), Marathi (`mr`), Spanish (`es`), French (`fr`), and German (`de`). Catalog membership does not mean lessons have been installed. The starter bundle in `backend/app/curriculum.py` contains **six beginner lessons**, two each for English, Spanish, and Hindi: greetings/introduction/thanks, then standalone counting from one to five. Each has objectives, vocabulary meanings, explanations, two examples, two practice exercises, and a three-question quiz. No LLM generates this bundle. Intermediate/advanced paths are supported but have no new authored content in this phase; existing lessons remain available.

Teaching notes, exercise prompts, explanations, and translations are **English**, regardless of the native language preference. Native language is saved for the existing tutor workflow; this phase does not claim full interface localization. Hindi uses Devanagari with informal Roman reading aids, accepts the documented Roman answers, and accepts both पाँच and पांच for five. These aids are not audio or pronunciation assessment. Spanish numbers cover standalone counting, not agreement with following nouns. English examples intentionally repeat English as the translation. Curriculum structure is validated automatically; linguistic correctness is not proven by those tests. Native-speaker pedagogical review remains recommended before expanding the material.

Original short teaching notes and questions use these reference checks:

- [British Council: meeting new people](https://learnenglish.britishcouncil.org/free-resources/speaking/a1/meeting-new-people)
- [Cambridge Dictionary: three](https://dictionary.cambridge.org/dictionary/english/three)
- [Babbel: hello in Spanish](https://www.babbel.com/learn-spanish/newcomer/hello-in-spanish)
- [SpanishDictionary: numbers](https://www.spanishdict.com/guide/numbers)
- [Michigan State University Basic Hindi: greetings](https://openbooks.lib.msu.edu/basichindi/chapter/greetings/)
- [Michigan State University Basic Hindi textbook PDF](https://openbooks.lib.msu.edu/basichindi/open/download?type=pdf)

## Persistent data and compatibility

MongoDB remains the source for lesson content, quizzes, user preferences, completion, and saved scored attempts. The Python bundle is only an installer source. Nothing is silently seeded on application startup.

New lesson fields are additive: `language_code`, `instruction_language`, `position`, `objectives`, `explanation`, `vocabulary_details`, `examples`, `exercises`, `seed_key`, `curriculum_version`, and `references`. Legacy `vocabulary` stays a string list and older lessons render with fallbacks. Practice records store accepted answers privately; public lesson responses explicitly exclude them. Practice feedback is unscored and not stored as an individual attempt.

New quiz records include `language`, `level`, version identity, and per-question `explanation`. Legacy quizzes derive missing language/level from their linked lesson. Explicit metadata mismatches or orphaned references prevent new grading. Public quiz responses omit answer keys and explanations. Authenticated submission returns a saved answer review; older cached results may have no review. The review snapshot is preserved on replay even if content later changes.

No migration or normalization of existing documents is run. Existing unknown language preferences remain readable and can be retained when editing another preference; new selections must use the catalog. Existing invalid/stale completion references remain stored but do not inflate displayed completion. Records could not be inspected live because the configured local MongoDB is unreachable. Audit and review the actual database before installing content; do not interpret fixture tests as a live migration audit.

## Attempt and completion policy

- Reading completion is an idempotent `$addToSet`, separate from passing a quiz.
- Passing requires at least 60%. Percentages and explanations are calculated on the server.
- Every deliberate **Start a new attempt** creates a new submission ID and affects the percentage average. All languages contribute to the account-wide quiz totals/average.
- An identical retry with the same submission ID returns the saved result once; changing answers while reusing an ID returns 409. The browser retains the pending ID/answers in session storage for recovery.
- Limit: **500 saved scored attempts per account across all quizzes**, including legacy saved attempts. Limit responses are explicit; replay remains possible. Feedback snapshots over 16,000 BSON bytes are rejected before saving to bound growth. No automatic deletion or retention reset is performed.
- Practice exercises can be checked/retried freely without affecting quiz totals. Checks normalize case, whitespace, Unicode NFC, and trailing sentence punctuation; they do not apply fuzzy spelling or accent removal.

## Safe installation (PowerShell)

```powershell
Set-Location C:\ai-mother-tongue\backend
.\.venv\Scripts\python.exe seed.py --validate-only
.\.venv\Scripts\python.exe audit_database.py
.\.venv\Scripts\python.exe seed.py --language es
# After reviewing the read-only plan and existing-record audit:
.\.venv\Scripts\python.exe seed.py --language es --apply
# Omit --language to plan/install all three starter languages.
```

Default execution is read-only. `--validate-only` never accesses MongoDB. Installation derives deterministic ObjectIds from versioned seed keys, preflights every selected record, and only uses `$setOnInsert` for missing records. Repeating an installation inserts zero duplicates. Any pre-existing identity collision, duplicate key ownership, or content drift aborts preflight without overwriting existing documents. Additional existing fields are retained. A partial interruption can be completed by rerunning. This is not a multi-document transaction: a concurrent content change may stop installation after some safe inserts, which remain preserved. It never clears collections or writes users/progress. Back up real data as part of normal database administration.

## API additions

| Method/path | Behavior |
| --- | --- |
| `GET /api/languages` | Static structured catalog, levels, instruction language; no database needed |
| `PATCH /api/auth/languages` | Authenticated, validated native/target preference update; only supplied fields change |
| `GET /api/lessons?language=es&level=beginner&q=word` | Canonical name/code matching, literal escaped title/content/vocabulary search, level/position ordering |
| `POST /api/lessons/{id}/practice` | Authenticated `{exercise_id, answer}` check, returns feedback |
| `GET /api/progress/me?language=es` | Existing global quiz statistics plus completed IDs, scoped lesson totals/completions, and three level counts |

Existing lesson, quiz, completion, authentication, and tutor routes remain. No new dependencies or destructive index operations were introduced.
