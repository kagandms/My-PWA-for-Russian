Planning-only audit complete. No implementation changes were made.

## A. CURRENT REPOSITORY AUDIT

- Branch: `main`
- HEAD: `0c3e24a` — `chore: finalize repository after roadmap completion`
- Working tree: clean; `main...origin/main`
- Baseline: `npm test` → **264 passed, 0 failed**

Relevant modules:

- Home/card registry and all screens: [`index.html:94`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:94)
- Routing and session-count modal: [`js/app.js:236`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/app.js:236), [`js/app.js:597`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/app.js:597)
- Vocabulary identity/runtime: [`js/data.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/data.js:1), [`js/vocabulary-repository.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/vocabulary-repository.js:1)
- Learning attempts/mastery: [`js/learning-progress.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/learning-progress.js:1), [`js/adaptive-mastery.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/adaptive-mastery.js:1)
- Error Notebook: [`js/error-notebook-core.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/error-notebook-core.js:1), [`js/error-notebook.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/error-notebook.js:1)
- Production: [`js/production-core.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/production-core.js:1), [`js/production-mode.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/production-mode.js:1)
- Speaking/STT: [`js/speaking-core.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/speaking-core.js:1), [`js/speaking-mode.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/speaking-mode.js:1)
- TRKI: [`js/trki-repository.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/trki-repository.js:1), [`js/trki-mode.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/trki-mode.js:1)
- Categories: [`js/categories.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/categories.js:1), [`js/word-categories.js:1`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/word-categories.js:1)
- Responsive layout/cache: [`css/style.css:513`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/css/style.css:513), [`sw.js:5`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/sw.js:5)

Current home cards include Quiz, Typed Recall, Production, Bugünkü Çalışmam, Speaking, TRKI Speaking, Analytics, Error Notebook, Grammar Lab, TRKI B1/B2, TRKI Listening, Categories and Prefixes.

Current vocabulary data:

- 2,136 lexical units
- 2,293 senses
- 2,011 currently eligible senses
- 2,339 legacy dictionary rows
- 2,339 legacy rows each have exactly three sentences: 7,017 total
- All canonical `sense.examples` arrays currently contain zero examples
- Current categories are source-line-derived, not persisted:
  - 1,744 assigned
  - 595 fallback `Kategorize Edilmemiş`

Current TRKI data:

- 3 catalogued sources
- 8 TRKI exercises
- 5 verified/objectively eligible
- 3 candidate
- All bundled exercises are synthetic fixtures
- Listening has one synthetic B1 package
- TRKI Speaking reuses the existing Speaking engine

Important storage finding: localStorage persistence exists, but [`js/storage.js:6`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/storage.js:6) does not currently back up every learning namespace, including Error Notebook, skill progress, grammar progress and adaptive mastery.

## B. REQUIREMENT-BY-REQUIREMENT GAP ANALYSIS

### 1. Simplify Home Screen

Current state:

- The unwanted cards are directly registered in [`index.html:113`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:113), [`index.html:143`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:143), [`index.html:155`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:155), and [`index.html:167`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:167).
- Their underlying screens and routing remain implemented.

Gap:

- Remove only home-card registrations.
- Preserve routes, stores, tests, data and scripts.
- Replace scattered TRKI cards with one TRKI hub card.

Affected files:

- `index.html`
- `js/app.js`
- Existing runtime tests

Data implications: no migration.

Risk: low.

Dependency: TRKI hub decision in Requirement 7.

### 2. Error Notebook Across Modes

Current state:

- Typed Recall already creates neutral verified mismatch events.
- Speaking already records final-transcript mismatch/target-absence observations.
- TRKI regular mode records only verified mapped errors.
- Quiz, Flashcard/Recognition, Production, Grammar Lab and Listening do not consistently write Error Notebook events.
- Listening explicitly sets `error_notebook_eligible: false`.
- Production deliberately records only target-presence observations in skill progress.

Gap:

- Introduce one central evidence-to-Error-Notebook contract.
- Keep objective answer mismatch separate from linguistic diagnosis.
- Preserve existing specific mappings only when repository evidence proves them.

Data implications:

- Additive Error Notebook contract/schema migration.
- Existing events and lifecycle updates must remain readable.

Risk: high, because this is the central semantic boundary.

Dependency: first implementation milestone.

### 3. Vocabulary Re-categorization

Current state:

- Categories are derived from hard-coded source-line ranges in [`js/word-categories.js:34`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/word-categories.js:34).
- `CategoriesMode` groups the legacy `word.category` field.
- No category-assignment store exists.
- Category membership is not lexical truth, but it is currently coupled to source-line mapping.

Gap:

- Introduce a separate category-assignment layer keyed by `lexical_unit_id + sense_id`.
- Do not modify lexical units, senses, examples, relations or progress.
- Add complete coverage and duplicate/conflict validation.

Data implications: additive localStorage/read-model layer.

Risk: medium.

Dependency: stable canonical identity mapping.

### 4. Production Session Redesign

Current state:

- Existing question-count modal already supports 5, 10 and 20 questions.
- `productionMode.init(questionCount)` slices the shuffled pool.
- After the final item, `nextExercise()` increments the index and `showExercise()` calls `finishSession()`.
- `finishSession()` only disables controls and writes a status message.
- It does not produce a dedicated summary state or modal.

Current transition:

```text
count modal
→ production.init(N)
→ item 1...N
→ submit
→ next
→ currentIndex === exercises.length
→ finishSession()
→ disabled final screen with status text
```

Gap:

- Explicit completed state and final summary.
- Persist hint usage.
- Distinguish assisted and unassisted target observations.
- Reuse existing `target_form`.

Risk: medium.

Dependency: additive production attempt schema.

### 5. Remove Bugünkü Çalışmam From Home

Current state:

- The card is in [`index.html:113`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/index.html:113).
- Adaptive runtime remains in:
  - `js/adaptive-mode.js`
  - `js/adaptive-engine.js`
  - `js/adaptive-session-store.js`
  - `js/adaptive-planner.js`
  - adaptive mastery/read models

Gap:

- Remove only the home entry.
- Do not delete adaptive infrastructure unless later repository evidence proves it is obsolete.

Data implications: no migration.

Risk: low.

### 6. Duolingo-like Speaking

Current state:

- Existing Speaking engine already provides lifecycle states:
  `idle`, `requesting_permission`, `recording`, `processing`, `result`, `permission_denied`, `unsupported`, `error`.
- STT uses `SpeechRecognitionAdapter`.
- Transcript normalization already handles NFC, lowercase, punctuation and `ё → е`.
- Final transcript alignment already uses deterministic token operations.
- Audio is marked `session_only`; raw audio is not persisted.
- UI currently exposes Start, Stop, Cancel, target text, status grids and unevaluated pronunciation/stress/fluency labels.

Gap:

- Replace the complex screen with one obvious microphone control.
- Add ephemeral token-level interim/final highlighting.
- Keep final event/provenance semantics unchanged.
- Never label highlighting as pronunciation correctness.

Risk: high.

Dependency: reuse and extend `SpeakingCore`, not a second STT system.

### 7. One TRKI Hub

Current state:

- TRKI B1/B2, TRKI Listening and TRKI Speaking are separate home cards.
- `trki-mode.js` contains Grammar, Lexicon, Reading and Writing.
- Writing is already practice-only.
- Objective scoring is gated by verified provenance, identity, answer key and alignment.
- Existing source catalog distinguishes official TRKI-system metadata from institutional sample-test metadata.

Gap:

- Add one TRKI home entry and a hub screen.
- Preserve existing session/attempt stores and routes.
- Surface Reading, TRKI Test and Writing as the primary choices.
- Decide whether Listening and Speaking appear as secondary hub entries.

Risk: medium-high.

### 8. Three Example Sentences

Current state:

- Legacy Quiz displays up to three entries from `word.sentences` in [`js/quiz.js:109`](/Users/kagansmtdms/Downloads/Проjeler/Ru-Tr-main/js/quiz.js:109).
- Those sentences come from `sentences_strict.json`, keyed by legacy source-line ID.
- Canonical sense records have zero examples.
- Existing enrichment overlays already support sense-level provenance, evidence and eligibility.

Gap:

- Map examples to canonical sense identity.
- Use candidate → structural validation → reviewed/verified → exercise eligibility.
- Do not write generated content directly into canonical lexical truth.
- Quiz must exclude unverified generated examples from scored use.

Risk: high linguistic/data-integrity risk.

Dependency: example identity mapping and review policy.

### 9. Mobile Practice Shell

Current state:

- `.mode-screen` is fixed but uses `overflow-y: auto`.
- Quiz question cards use large padding and may show three examples.
- Options are vertically stacked.
- Production textarea has a 7rem minimum height.
- Mobile media queries mainly reduce header/icon sizing.
- No shared practice-shell exists.

Gap:

- Introduce a shared viewport-aware shell.
- Keep ordinary interactions visible without document scrolling.
- Give long Reading/Writing content its own controlled viewport or pagination.

Risk: medium-high.

Dependency: should follow the final component/state shapes.

## C. PROPOSED INFORMATION ARCHITECTURE

```text
Home
├── Quiz
├── Typed Recall
├── Production
├── Speaking
├── Categories
├── TRKI
│   ├── Reading
│   ├── TRKI Test
│   ├── Writing
│   ├── Listening          [recommended secondary entry]
│   └── Speaking           [recommended secondary entry]
├── Error Notebook
└── Skill Analytics
```

Hidden from Home but retained internally:

```text
Grammar Lab
Prefixes
Bugünkü Çalışmam / Adaptive infrastructure
Legacy TORFL import mode
Existing route handlers and stores
```

TRKI Test should mean:

- local practice/mock or section practice;
- verified objective scoring only for eligible items;
- no official certification score;
- Writing remains separately evaluated as practice-only;
- displayed result should be labelled “local practice result”.

## D. ERROR NOTEBOOK INTEGRATION MATRIX

| Mode | Observable evidence | Safe record | Status/provenance | Expected reference | Adaptive eligibility | Must not infer |
|---|---|---|---|---|---|---|
| Quiz | Selected option differs from verified answer key | Generic objective mismatch | Verified/deterministic; canonical item/source identity | Verified Turkish sense/answer key | Yes only if generic review is explicitly supported; no grammar diagnosis | Case, aspect, collocation or mastery weakness |
| Recognition/Flashcard | User self-report “know/don’t know” | Practice observation only | Observation-only; vocabulary identity | Usually none | No Error Notebook error | Objective wrong answer |
| Typed Recall | Typed answer versus canonical accepted answer | Existing neutral mismatch or deterministic typo | Verified/deterministic; canonical identity | `accepted_answers` | Yes for neutral recall review | Grammar weakness from mismatch |
| Production | Target form detected/not detected in sentence | Target-presence observation; blank answer observation | Verified deterministic observation if exercise is eligible | Existing `target_form` | No normal mastery from hinted/absent result | Grammar correctness or sentence quality |
| Grammar Lab | Typed answer versus verified answer key | Generic mismatch; specific diagnosis only from verified mapping | Verified/deterministic; grammar source | `accepted_answers` | Only if planner explicitly supports it | Diagnosis from generic wrong answer |
| Contrast | No current reachable UI; repository has zero scored contrasts | Same contract if later exposed | Candidate/verified according to artifact | Reviewed contrast answer | No until scored route exists | Grammar claims from unverified contrast |
| Normal Speaking Read Aloud | Final transcript alignment | Transcript mismatch observation | Verified deterministic, `stt_final_transcript` | Displayed target sentence | No | Pronunciation, stress, accent, fluency |
| Normal Speaking Prompted | Final transcript target presence/absence | Transcript target observation | Verified deterministic, final transcript only | Curated target list | No | Pronunciation or grammar |
| Normal Speaking Free Speech | Transcript/audio availability | Observation only; no lexical error by default | Insufficient evidence or transcript observation | None | No | Overall speaking quality |
| TRKI objective Grammar/Lexicon/Reading | Wrong verified answer key | Generic mismatch; mapped diagnosis only if verified mapping exists | Verified/deterministic; source and exercise identity | Historical answer key snapshot | Preserve current TRKI adaptive isolation unless explicitly extended | Official exam score or unsupported diagnosis |
| TRKI Listening | Wrong verified option | New generic listening mismatch bridge | Verified/deterministic; immutable five-part listening identity | Historical answer-key snapshot | No by default | Listening-specific linguistic diagnosis |
| TRKI Writing | Submitted text and optional AI feedback | Practice submission only | Practice-only/candidate; AI feedback estimated | Prompt/rubric, not deterministic key | No | Official score or verified grammar diagnosis |
| TRKI Speaking | Existing Speaking final transcript event | Practice transcript observation only | Existing Speaking event plus TRKI practice context | Sentence/targets if present | No | Official speaking score or pronunciation |
| Adaptive session | Delegated underlying mode outcome | Record only through underlying mode | Same provenance as underlying evidence | Underlying item reference | No duplicate events | New diagnosis from session wrapper |
| Daily/Prefixes/Category study | Delegated Quiz or Flashcard interaction | Reuse delegated contract | Same as underlying mode | Underlying item | Same as underlying mode | Wrapper-specific diagnosis |
| Local TORFL import | User-uploaded unverified questions | Local observation only until verified | Local candidate/import provenance | User-imported key | No | Official TRKI provenance |
| Error Review | Review of an existing Error Notebook event | Lifecycle update only | Existing event provenance | Existing event evidence | No new error | New failure claim |
| Analytics | Read-only aggregate | None | Read model only | Existing stores | None | New evidence |

The common event contract should include:

```text
event_id
mode
exercise_type
item_identity
lexical_unit_id / sense_id when available
source_reference
evidence_scope
assertion_scope
detection_method
verification_status
adaptive_eligible
exercise_eligible
expected_reference
user_observation
created_at
```

Specific `error_type` values must remain optional and only be accepted when deterministic/reviewed evidence supports them.

## E. PRODUCTION STATE-MACHINE PLAN

Recommended state machine:

```text
idle
→ count_selection
→ active_unanswered
→ active_answered
→ completed
→ summary
→ exit/restart
```

Flow:

1. Open Production.
2. Reuse the existing 5/10/20 selector.
3. Offer only counts supported by the eligible exercise pool.
4. Create an in-memory session with exactly `N` exercises.
5. Render `currentIndex + 1 / N`.
6. Show Turkish sense and the existing canonical `target_form`.
7. Optional hint reveals the Russian target.
8. Persist `hint_used` before answer submission.
9. Evaluate only target presence using `ProductionCore.evaluateTargetPresence`.
10. Store one attempt.
11. After the final answer, transition directly to `completed`.
12. Render a dedicated summary.
13. Allow restart or exit without leaving an ambiguous disabled question screen.

Suggested result categories:

```text
target_detected_unassisted
target_detected_after_hint
target_not_detected
empty_or_skipped
needs_review
```

These are observations, not grammatical correctness labels.

Summary:

```text
Target used without hint: X
Target used after hint: Y
Target not detected: Z
Empty/skipped: W
```

Hint semantics:

- `hint_used: false|true`
- `target_form` remains the existing canonical target.
- Hinted success is distinguishable from unassisted success.
- Hinted success must not count as ordinary mastery evidence.
- No second word-resolution system should be introduced.

Current canonical target source:

```text
VocabularyRepository
→ unit.lemma || unit.surface_form
→ Production exercise.target_form
```

## F. SPEAKING STATE-MACHINE + TOKEN-ALIGNMENT PLAN

Reuse:

- `SpeakingMode`
- `SpeechRecognitionAdapter`
- `SpeakingCore`
- `SpeakingEventStore`
- `SpeakingErrorBridge`
- existing capability detection and cleanup logic

Visual states:

```text
pending
detected/interim
confirmed/final
unmatched
```

Meaning:

- `detected/interim`: token appears aligned in the current interim transcript.
- `confirmed/final`: token appears aligned in the final transcript.
- `unmatched`: no current transcript alignment.
- None of these means “pronounced correctly”.

Alignment rules:

- Normalize comparison text using current NFC, lowercase, punctuation removal and `ё → е`.
- Preserve displayed punctuation separately.
- Use position-aware sequence alignment, not simple `includes`.
- Repeated words must be matched by occurrence position.
- Interim alignment is recalculated on every STT update.
- A later interim revision may remove a previous highlight.
- Only final transcript alignment can create persistent evidence.
- Partial/interim state must never create Error Notebook events.
- Free Speech remains targetless unless explicitly curated targets exist.

UI behavior:

- Idle: one large microphone button.
- Permission request: button disabled with clear status.
- Listening: same button changes visual state and supports explicit stop.
- Processing: button disabled.
- Result: final token colors and transcript status shown.
- Retry: same primary microphone action resets the attempt.
- Permission denied: actionable message, no learning event.
- STT unavailable: clear unsupported state, no fake fallback score.
- Page reload/pagehide: cancel active capture; do not persist raw audio.
- Existing final event continues to store transcript observation only.

## G. TRKI CONTENT/SOURCE PLAN

Current repository rules should remain:

- Existing synthetic fixtures remain explicitly non-official.
- Official provenance does not imply redistribution permission.
- Writing remains practice-only.
- Objective scoring requires verified provenance, identity, answer key and alignment.

Candidate sources:

| Source | Type/relevance | Answer key | Licensing/redistribution | Recommended ingestion |
|---|---|---|---|---|
| [Pushkin TRKI overview](https://www.pushkin.institute/certificates/trki/) | Official TRKI-system overview; identifies B1/B2 and the five-subtest structure | Not established from the page alone | Unknown; do not bundle by default | Metadata/reference link |
| [Pushkin institutional sample blocks](https://www.pushkin.institute/certificates/cct/tests-online/) | Institutional B1/B2 sample-test blocks; not automatically official TRKI-system content | Unknown until each block is inspected | Unknown/restricted | Metadata/reference or explicit user import |
| [Tomsk State University TRKI centre](https://test.tsu.ru/ru/trki) | Institutional B1/B2 typical tests, PDFs and online demos | Page lists materials, but answer-key eligibility must be verified per artifact | Unknown unless terms explicitly permit reuse | Link/reference first; local user import safer |
| SPbU institutional sample materials | University-produced B1/B2 demo materials | Unknown | Unknown | Reference/local import only |

The Pushkin overview describes five subtests, including Reading, Writing, Lexicon/Grammar, Listening and Speaking. The TSU page provides B1/B2 sample materials and online demonstrations, but neither fact alone establishes redistribution permission or scoring eligibility.

Recommended source-ingestion strategy:

1. Catalogue source metadata first.
2. Store exact URL/document/version/hash.
3. Record material type, level, section and answer-key availability.
4. Keep `license_status: unknown` unless explicit permission is verified.
5. Prefer runtime linking or explicit local-user import.
6. Bundle only synthetic or clearly permitted material.
7. Promote an exercise to objective scoring only after:
   - source identity verification,
   - content identity/hash,
   - answer-key verification,
   - numbering/alignment verification,
   - linguistic review,
   - explicit exercise eligibility.

## H. VOCABULARY CATEGORY REBUILD PLAN

Current assignment is not a durable semantic layer. It is a resolver based on source-line ranges.

Recommended model:

```text
category_assignment_set
├── assignment_set_id
├── taxonomy_version
├── status: draft | published | archived
├── created_at
└── assignments[]
    ├── lexical_unit_id
    ├── sense_id
    ├── category_id
    ├── assignment_status
    └── provenance
```

Safe rebuild:

1. Generate a complete report from canonical units/senses and legacy identity mapping.
2. Preserve the current source-line resolver as a legacy fallback only.
3. Create a new draft assignment set.
4. Assign each eligible lexical unit/sense.
5. Validate:
   - unknown IDs,
   - uncategorized items,
   - duplicate assignments,
   - prohibited multiple assignments,
   - category names outside taxonomy,
   - lexical identity changes.
6. Publish by switching one active assignment-set pointer.
7. Preserve old assignments as rollback/archived metadata.
8. Leave progress, favorites, SRS, examples and source provenance untouched.

No destructive lexical migration is needed.

## I. EXAMPLE-SENTENCE COVERAGE AUDIT + FUTURE GENERATION PIPELINE

Current counts:

| Layer | Count |
|---|---:|
| Lexical units | 2,136 |
| Senses | 2,293 |
| Eligible senses | 2,011 |
| Canonical senses with 0 examples | 2,293 |
| Canonical senses with 1 example | 0 |
| Canonical senses with 2 examples | 0 |
| Canonical senses with 3+ examples | 0 |
| Legacy rows with 3 sentences | 2,339 |
| Legacy sentence rows | 7,017 |

Current Quiz behavior is therefore legacy-row based, not canonical-sense based.

Future pipeline:

```text
sense coverage report
→ generated candidate
→ structural validation
→ sense/target alignment
→ duplicate and near-duplicate detection
→ linguistic review
→ verified exercise-eligible example
→ Quiz eligibility
```

Required checks:

- correct `lexical_unit_id + sense_id`;
- target occurrence or justified inflection;
- natural Russian;
- correct meaning and register;
- no duplicate or near-duplicate sentence;
- no absurd or contradictory context;
- level/difficulty metadata;
- no accidental answer leakage;
- Russian/Turkish alignment.

Reuse existing enrichment overlays and corpus-quality infrastructure. Do not create a second lexical database.

Generated examples should initially be:

```text
verification_status: candidate
exercise_eligible: false
provenance: generated/synthetic
```

Only reviewed examples may become:

```text
verification_status: verified
exercise_eligible: true
```

## J. MOBILE / RESPONSIVE REDESIGN PLAN

Create one shared practice shell for:

- Quiz
- Typed Recall
- Production
- Speaking
- ordinary TRKI objective questions

Shell principles:

- `100dvh` with safe-area padding;
- compact mobile header;
- flexible prompt region;
- answer region with minimum usable height;
- primary action region kept visible;
- no normal body/document scroll during ordinary questions;
- keyboard-aware resizing;
- no unlimited textarea growth;
- compact spacing at 320px widths.

Mode-specific behavior:

- Quiz: show a compact primary prompt; keep example coverage available through a collapsible/controlled area.
- Typed Recall: keyboard-open layout keeps input and submit action reachable.
- Production: fixed-height practical editor with visible action; summary replaces question.
- Speaking: sentence and microphone remain visible with token line wrapping.
- TRKI Reading: passage gets an internal controlled viewport or pagination.
- TRKI Writing: prompt and editor use deliberate internal scrolling; do not shrink text to unreadable sizes.
- Listening: playback/options remain inside the stable shell.

Acceptance viewports:

- 320×568
- 375×667
- 390×844

Also test keyboard-open typed modes and orientation changes.

## K. DATA MIGRATION / COMPATIBILITY PLAN

| Change | Classification | Safety rule |
|---|---|---|
| Remove home cards | No migration | Delete navigation references only |
| TRKI hub | No migration | Existing routes/stores remain |
| Error Notebook common contract | Safe versioned migration | Read v1 events; preserve events/lifecycle updates; add neutral evidence fields |
| Production hint fields | Safe versioned migration | Add `hint_used` and evidence classification; default old attempts to unassisted/unknown |
| Production summary | Read-model change | Rebuild from append-only attempts |
| Category assignments | Additive schema | New assignment store; lexical data and progress unchanged |
| Example candidates | Additive enrichment overlay | Do not rewrite canonical lexical base |
| Verified examples | Additive overlay/read-model | Quiz eligibility requires verified provenance |
| Speaking live token state | No persistent migration | Keep interim state in memory only |
| Speaking final events | Backward-compatible additive fields only | Existing events remain readable |
| TRKI source additions | Versioned artifact change | Existing source/exercise IDs remain stable |
| Backup allowlist | Additive compatibility change | Include Error Notebook, progress, grammar, adaptive and relevant mastery stores |
| Service Worker | Cache revision only | Bump cache version and test clean-origin reload |

The current backup allowlist is incomplete for the new “common history” requirement. This should be fixed as part of the data-safety milestone.

## L. TEST + MANUAL ACCEPTANCE PLAN

### Home

- Removed cards absent.
- TRKI card present exactly once.
- Routes/screens for Grammar Lab, Prefixes, Listening and Adaptive remain loadable where intentionally retained.
- Existing full suite remains green.

Relevant tests:

- `tests/stabilization.test.js`
- `tests/adaptive-runtime.test.js`
- `tests/trki-runtime.test.js`
- `tests/trki-listening-runtime.test.js`

### Error Notebook

- Verified wrong Quiz answer creates neutral event.
- Correct answer creates no error.
- Flashcard self-report remains observation-only.
- Typed Recall mismatch remains neutral.
- Production target absence stores target-presence evidence only.
- Speaking interim state creates no event.
- Speaking final mismatch creates transcript-only event.
- TRKI Listening wrong verified answer creates a generic event.
- TRKI Writing/AI feedback creates no verified error.
- Mode, source, identity and expected reference are retained.
- Generic mismatch never becomes a grammar diagnosis.
- Candidate/unverified events cannot enter adaptive truth.

Relevant tests:

- `tests/error-notebook-core.test.js`
- `tests/error-notebook.test.js`
- `tests/error-notebook-mode.test.js`
- `tests/trki-error-bridge.test.js`
- `tests/speaking-error-bridge.test.js`

### Production

- 5/10/20 selection.
- Exactly N items when N is available.
- Final item transitions to `completed`.
- Truthful summary appears.
- Restart/exit works.
- Reload before completion preserves only supported session state.
- Reveal button persists `hint_used`.
- Hinted and unassisted observations differ.
- Hinted success does not become ordinary mastery.
- No grammar correctness wording.

Relevant tests:

- `tests/production-core.test.js`
- `tests/production-runtime.test.js`
- `tests/learning-progress.test.js`
- `tests/adaptive-mastery.test.js`

### Speaking

- Permission granted.
- Permission denied.
- STT unavailable.
- Interim token alignment.
- Final token alignment.
- Repeated words.
- Punctuation.
- `ё/е`.
- Interim highlights can be revised.
- No pronunciation score.
- No raw-audio persistence.
- Retry and pagehide cancellation.
- Existing event store reused.

Relevant tests:

- `tests/speaking-core.test.js`
- `tests/speaking-runtime.test.js`
- `tests/speaking-mode.test.js`
- `tests/speaking-store.test.js`
- `tests/speaking-error-bridge.test.js`

### TRKI

- Hub navigation.
- Reading/Test/Writing primary entries.
- Secondary Listening/Speaking behavior follows owner decision.
- Existing data survives.
- Provenance remains source-specific.
- Synthetic material remains non-official.
- Restricted sources remain unbundled.
- Objective scoring gate remains enforced.
- Writing remains practice-only.
- Listening wrong answer bridge is neutral.

Relevant tests:

- `tests/trki-runtime.test.js`
- `tests/trki-validator.test.js`
- `tests/trki-session-attempt.test.js`
- `tests/trki-listening-coordinator.test.js`
- `tests/trki-listening-attempt.test.js`
- `tests/trki-speaking-coordinator.test.js`

### Categories

- Complete coverage report.
- Zero unknown IDs.
- Zero uncategorized eligible items after publication.
- Duplicate/multiple assignment policy enforced.
- Lexical IDs unchanged.
- Existing progress and favorites preserved.
- Export/import includes category assignments.

### Examples

- Coverage distribution report.
- Candidate examples excluded from scored Quiz.
- Verified examples only become eligible after validation/review.
- Sense alignment and duplicate tests.
- Legacy 3-sentence corpus remains unchanged.

### Mobile

Manual acceptance at 320×568, 375×667 and 390×844:

- Quiz answers visible without normal body scrolling.
- Typed Recall input/action visible with keyboard.
- Production editor/action visible.
- Speaking sentence/microphone visible.
- Reading/Writing use controlled internal content areas.
- No oversized headers/cards cause avoidable overflow.

### Regression

- `npm test`
- Clean-origin reload.
- Service Worker update/cache test.
- Backup/export/import test.
- Data identity/hash checks.
- Phase 0–7 regression suite remains green.

## M. IMPLEMENTATION SEQUENCE

### Milestone 1 — Evidence contract and compatibility foundation

Scope:

- Centralize Error Notebook event creation.
- Add neutral objective mismatch and observation-only semantics.
- Add missing mode/source/item provenance.
- Add safe schema migrations.
- Expand backup coverage.

Dependencies: none.

Tests: Error Notebook, progress, storage/export, existing bridges.

Completion criteria:

- All current events remain readable.
- No generic mismatch creates a specific diagnosis.
- Verified objective wrong answers can be recorded consistently.

### Milestone 2 — Home simplification and TRKI hub

Scope:

- Remove unwanted home cards.
- Add one TRKI hub.
- Move TRKI navigation into the hub.
- Preserve old screens/routes internally.

Dependencies: owner decision on Listening/Speaking placement.

Tests: home/static routing, TRKI runtime, clean reload.

Completion criteria:

- Home is simplified.
- Existing TRKI data and stores remain intact.
- No route is destructively deleted.

### Milestone 3 — Production lifecycle and hint

Scope:

- Reuse current count selector.
- Implement explicit session state.
- Add canonical-target reveal.
- Persist hint usage.
- Add truthful summary.

Dependencies: evidence contract.

Tests: production runtime/core, migration, reload.

Completion criteria:

- Exact selected item count.
- Unambiguous completion.
- Hinted/unassisted evidence remains separate.

### Milestone 4 — Speaking live transcript redesign

Scope:

- Replace multi-control UI with one microphone interaction.
- Add live token alignment.
- Reuse existing STT/event engine.
- Preserve final-only Error Notebook semantics.

Dependencies: evidence contract.

Tests: Speaking core/runtime/store/bridge.

Completion criteria:

- Immediate token feedback works.
- Interim state is reversible.
- No pronunciation claims or raw-audio persistence.

### Milestone 5 — Category assignment rebuild

Scope:

- Add category-assignment store.
- Produce complete coverage report.
- Create draft/publish/rollback assignment workflow.
- Preserve lexical/progress identities.

Dependencies: canonical identity audit and owner taxonomy decision.

Tests: coverage, invalid IDs, duplicate assignments, export/import.

Completion criteria:

- Every eligible item has a validated assignment.
- No lexical/source record is rewritten.

### Milestone 6 — Example coverage pipeline

Scope:

- Map legacy examples to canonical senses.
- Add candidate/verified example enrichment records.
- Add structural and linguistic validation.
- Gate Quiz eligibility on verified examples.

Dependencies: category/identity reports are useful but not technically mandatory.

Tests: coverage, provenance, eligibility and Quiz filtering.

Completion criteria:

- Every eligible Quiz sense has a measurable coverage status.
- Missing content remains candidate until reviewed.
- No second lexical database exists.

### Milestone 7 — Shared mobile practice shell

Scope:

- Add common responsive shell.
- Tune Quiz, Recall, Production and Speaking.
- Add controlled long-content viewports for TRKI.

Dependencies: finalized session and Speaking UI states.

Tests: DOM/runtime tests plus manual viewport acceptance.

Completion criteria:

- Ordinary interactions fit small screens without unnecessary body scrolling.
- Long content remains readable.

### Milestone 8 — Final regression and cache/UAT gate

Scope:

- Full test suite.
- Service Worker revision.
- Clean-origin reload.
- Backup/import verification.
- Manual Chrome/mobile acceptance.

Dependencies: all previous milestones.

Completion criteria:

- Full suite passes.
- Cache serves the new runtime.
- Data/provenance boundaries remain intact.
- No claim of deployment or production completion without live UAT.

## N. OPEN OWNER DECISIONS

1. Should TRKI Listening and TRKI Speaking remain inside the TRKI hub as secondary modes?

   Recommendation: yes, preserve access while making Reading/Test/Writing primary.

2. Should one TRKI Test entry contain only Grammar/Lexicon/Reading objective practice, or should it also include Listening/Speaking?

   Recommendation: keep Listening/Speaking secondary and separate from the primary Test flow.

3. Should category assignment be single-category or allow multiple categories per sense?

   Recommendation: single primary category plus optional future tags; do not allow uncontrolled duplicates.

4. What review standard should promote generated examples to verified?

   Recommendation: deterministic structural checks plus manual linguistic review for every promoted batch.

5. Should verified neutral objective errors outside Recall become adaptive candidates?

   Recommendation: initially no; retain them in Error Notebook, and keep adaptive selection limited to explicitly supported evidence types.

## O. FINAL RECOMMENDED ROADMAP

1. Establish the common evidence/Error Notebook contract and safe storage/backup compatibility.
2. Simplify Home and introduce the single TRKI hub.
3. Fix Production lifecycle, exact counts, summary semantics and hint persistence.
4. Redesign normal Speaking around live transcript token alignment using the existing engine.
5. Add the separate category-assignment layer and rebuild categories safely.
6. Build the sense-level example coverage and verification pipeline.
7. Apply the shared mobile practice shell and long-content exceptions.
8. Run full regression, cache, backup, reload and manual viewport acceptance.

Blockers:

- No technical blocker for the planning phase.
- Implementation requires owner decisions about TRKI secondary modes, category multiplicity and example-review policy.

Owner decisions required:

- TRKI hub secondary Listening/Speaking placement.
- Scope of the primary TRKI Test.
- Category assignment multiplicity.
- Example verification policy.

No repository files were created, modified, deleted, migrated, committed, pushed or deployed.


