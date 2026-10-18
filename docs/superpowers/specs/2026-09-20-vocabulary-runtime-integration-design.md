# Aşama 1C Runtime Integration Design

## Scope

Connect the versioned vocabulary model to the existing PWA runtime while preserving the legacy `WORDS` consumer shape, current flashcard/quiz behavior, existing localStorage data, and legacy vocabulary fallback. Phase 2 learning features and UI redesign remain out of scope.

## Runtime boundary

`js/vocabulary-repository.js` is the only browser-facing data-access layer for the versioned model. It loads and validates the base artifact, reviewed/seed enrichment, corpus enrichment, corpus-quality metadata, and legacy identity map. It exposes canonical lookup methods and returns composed metadata without mutating or physically merging the source JSON files.

The browser layer composes data in this order:

`lexical-units.v1.json → enrichment.v1b.json → enrichment-corpus.v1b.json → enrichment-corpus-quality.v1b3.json`

Base lexical units and senses remain authoritative. Overlay conflicts are returned in diagnostics and marked `needs_review` in the metadata view; they never overwrite base definitions or senses.

## Compatibility boundary

`js/data.js` tries the versioned repository first. On validation, fetch, schema, or reference failure it records an explicit fallback diagnostic and parses the existing `kelimeler_tam_strict.txt` source exactly as before. When the repository succeeds, it emits the old `WORDS` shape from the versioned line identity map so numeric/source-line IDs, Russian/Turkish text, examples, sentences, categories, and storage keys remain compatible.

The adapter is not canonical data. It is a derived compatibility view and includes non-breaking metadata such as `lexicalUnitId` and `senseIds`.

## Identity and progress safety

The mapping artifact contains one entry for every existing parsed source-line record, including legacy numeric ID and zero-based legacy array index, and maps it to the canonical lexical-unit ID and applicable sense IDs. Mapping outcomes are explicitly `matched`, `ambiguous`, or `unmapped`.

Progress migration is dry-run only. Existing localStorage keys are not rewritten, ambiguous/unmapped records are retained in the report, and no record is forced to another lexical unit.

## Eligibility boundary

`getEnrichment()` exposes candidate and review metadata for educational/context display. `getExerciseEligibleData()` only permits enrichment with `verification_status === 'verified'` and `exercise_eligible === true`. Current candidate/unverified/needs_review overlays therefore cannot enter scored answer keys.

## PWA compatibility

The Service Worker cache moves from `rutr-v54` to `rutr-v55`. All runtime artifact URLs are in the same cache generation and use network-first behavior with cached fallback. A failed new artifact load does not prevent the legacy source from opening. The new repository script is cached together with its versioned artifacts.

## Acceptance criteria

- Versioned repository APIs load and validate the current artifacts.
- Invalid/missing v1 data produces an explicit diagnostic and legacy fallback.
- Legacy adapter preserves the existing 2,339 source-line records and consumer fields.
- Identity mapping reports 2,339 matched records and explicit ambiguous/unmapped buckets.
- No localStorage progress migration is applied.
- Candidate enrichment is visible only as metadata and never as scored exercise data.
- Base/raw source and existing user data remain unchanged.
- Service Worker v55 includes all runtime artifacts and offline fallback tests pass.
