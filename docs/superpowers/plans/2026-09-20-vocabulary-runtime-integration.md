# Vocabulary Runtime Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Integrate the versioned vocabulary artifacts into the PWA through a validated repository and compatibility layer without changing existing learning behavior or user progress.

**Architecture:** A browser-side `VocabularyRepository` owns versioned artifact loading, validation, composition, lookup, enrichment exposure, and exercise eligibility. `js/data.js` consumes only its legacy adapter output and falls back to the current strict-text parser on any runtime failure. A Node identity-map builder creates a versioned line/index mapping and dry-run progress report; no localStorage migration is applied.

**Tech Stack:** Plain browser JavaScript, Node.js ESM, JSON artifacts, Service Worker cache, Node test runner.

**Spec:** `docs/superpowers/specs/2026-09-20-vocabulary-runtime-integration-design.md`

## Global Constraints

- Preserve `lexical-units.v1.json`, raw/reviewed source files, existing enrichment overlays, and existing localStorage values.
- Do not physically merge base lexical data with enrichment overlays.
- Treat `candidate`, `unverified`, `needs_review`, and `exercise_eligible:false` enrichment as non-scored metadata only.
- Keep phrase, expression, sentence, proverb, prefix/affix, and grammar-pattern entry types unchanged.
- Progress migration is dry-run only; ambiguous and unmapped records are never forced or deleted.
- Use cache generation `rutr-v55`; do not mix the new runtime script with an older artifact cache generation.
- Do not add Phase 2 learning modes, UI redesign, rating changes, or runtime exercise features.

## Review Focus

- Missing or invalid versioned artifacts must produce a visible diagnostic and legacy fallback, not a silent success.
- Duplicate unit IDs, duplicate sense IDs, dangling relations, and overlay references must fail validation before v1 mode is selected.
- Base sense definitions must remain unchanged when overlays contain the same identity or conflicting metadata.
- Candidate enrichment must be readable through metadata APIs but excluded from scored answer data.
- Numeric source-line IDs and existing storage keys must remain stable while identity mapping reports every matched/ambiguous/unmapped outcome.

### Task 1: Identity Mapping and Dry-Run Contract

**Files:**
- Create: `lib/vocabulary/identity-mapping.mjs`
- Create: `scripts/vocabulary-runtime-map.mjs`
- Create: `data/vocabulary/legacy-identity-map.v1.json`
- Create: `data/vocabulary/legacy-identity-map-report.v1.json`
- Modify: `package.json`
- Test: `tests/vocabulary-runtime-map.test.js`

**Interfaces:**
- `buildLegacyIdentityMap({ sourceText, artifact, sourceFileName, sourceHash, reviewedSourceHash, generatedAt })`
- `buildProgressMigrationDryRun({ legacyRecords, identityMap, progressSnapshot })`
- `runVocabularyRuntimeMap(options)`

- [ ] **Step 1: Write failing mapping tests**

  Test that every parsed source line receives `legacy_id`, zero-based `legacy_index`, `lexical_unit_id`, and `status`; ambiguous/unmapped inputs remain in separate arrays; dry-run never writes or mutates a progress snapshot.

- [ ] **Step 2: Run the mapping tests and verify RED**

  Run `node --test tests/vocabulary-runtime-map.test.js`.
  Expected failure: the identity mapping module is not defined.

- [ ] **Step 3: Implement deterministic mapping**

  Parse `vocab_reviewed_v1.txt` with the existing source parser, match each source line to `unit.provenance.source_line_numbers`, preserve legacy Russian/Turkish text and entry type, and classify every result as `matched`, `ambiguous`, or `unmapped`. Build dry-run progress diagnostics from existing keys without calling `localStorage` or writing any user data.

- [ ] **Step 4: Run tests GREEN and generate artifacts**

  Run `node --test tests/vocabulary-runtime-map.test.js`.
  Run `npm run vocab:runtime:map -- --updated-at 2026-09-20T13:00:00.000Z`.
  Expected current result: 2,339 matched; 0 ambiguous; 0 unmapped; progress migration applied count 0.

### Task 2: Browser Repository and Runtime Validation

**Files:**
- Create: `js/vocabulary-repository.js`
- Test: `tests/vocabulary-repository.test.js`

**Interfaces:**
- `new VocabularyRepository(options)`
- `load()`
- `getLexicalUnit(id)`
- `getSense(id)`
- `getSensesForLexicalUnit(id)`
- `findBySurfaceForm(text)`
- `findByLemma(lemma)`
- `getRelations(id)`
- `getEnrichment(lexicalUnitId, senseId)`
- `getExerciseEligibleData(options)`
- `buildLegacyWords({ sentencesDb, categoryResolver })`
- `getDiagnostics()`

- [ ] **Step 1: Write failing repository tests**

  Load real artifacts through a fetch stub and assert schema validation, duplicate/dangling checks, multi-sense lookups, preserved non-lemma types, composed enrichment metadata, candidate filtering, and fallback diagnostics for failed fetch/validation.

- [ ] **Step 2: Run repository tests and verify RED**

  Run `node --test tests/vocabulary-repository.test.js`.
  Expected failure: `js/vocabulary-repository.js` and the repository constructor are absent.

- [ ] **Step 3: Implement repository**

  Keep canonical artifacts in separate in-memory indexes. Compose overlay records by `(lexical_unit_id, sense_id, field, enrichment_id)` without modifying base objects. Return conflict diagnostics with `needs_review` metadata. Make `getExerciseEligibleData()` reject every record unless both verification and eligibility are affirmative.

- [ ] **Step 4: Run repository tests GREEN**

  Run `node --test tests/vocabulary-repository.test.js` and confirm all fallback and eligibility assertions pass.

### Task 3: Legacy Adapter and Data Loader Integration

**Files:**
- Modify: `js/data.js`
- Modify: `index.html`
- Test: `tests/vocabulary-runtime-adapter.test.js`

**Interfaces:**
- `loadWords()` remains the existing global entry point.
- `window.WORDS` remains the existing consumer array.
- `VocabularyRepository.buildLegacyWords()` produces the compatibility shape.

- [ ] **Step 1: Write failing adapter/integration tests**

  Assert a canonical phrase/proverb/sentence remains the same entry type, legacy words keep numeric source-line IDs and `word:<russian>::<turkish>` keys, examples/sentences are preserved, and a repository failure logs a fallback diagnostic while legacy parsing still returns words.

- [ ] **Step 2: Run adapter tests and verify RED**

  Run `node --test tests/vocabulary-runtime-adapter.test.js`.
  Expected failure: no repository-backed adapter path exists.

- [ ] **Step 3: Integrate the minimal bridge**

  Load `js/vocabulary-repository.js` before `js/data.js`. Make `loadWords()` attempt repository v1, then use `buildLegacyWords()`; on any failure call the existing strict-text parsing path and retain the diagnostic in `window.vocabularyRuntimeDiagnostics`. Keep user-word append and trash filtering unchanged.

- [ ] **Step 4: Run adapter tests GREEN**

  Run `node --test tests/vocabulary-runtime-adapter.test.js` and confirm the old shape remains usable by flashcard/quiz consumers.

### Task 4: Service Worker v55 and Cache Compatibility

**Files:**
- Modify: `sw.js`
- Modify: `tests/stabilization.test.js`
- Test: `tests/vocabulary-runtime-cache.test.js`

**Interfaces:**
- Cache generation changes from `rutr-v54` to `rutr-v55`.
- New runtime artifacts are cache members and network-first paths.

- [ ] **Step 1: Write failing cache tests**

  Assert v55, all runtime artifact URLs, same-generation repository script/artifacts, and cached fallback behavior when network fetch fails.

- [ ] **Step 2: Run cache tests and verify RED**

  Run `node --test tests/vocabulary-runtime-cache.test.js tests/stabilization.test.js`.
  Expected failure: v54 and old asset list do not include the new artifacts.

- [ ] **Step 3: Update Service Worker**

  Bump the cache name, add the repository script and versioned JSON artifacts, add those JSON paths to network-first handling, and preserve old-cache deletion only after the new cache is installed. Keep legacy source artifacts in the same generation for fallback.

- [ ] **Step 4: Run cache tests GREEN**

  Run `node --test tests/vocabulary-runtime-cache.test.js tests/stabilization.test.js`.

### Task 5: Full Verification and Scope Audit

**Files:**
- Modify: `.superpowers/sdd/2026-09-20-vocabulary-runtime-integration/progress.md`

- [ ] **Step 1: Run focused and full tests**

  Run the mapping, repository, adapter, cache, and full `npm test` commands.

- [ ] **Step 2: Verify protected bytes and localStorage boundary**

  Hash base/raw/reviewed/corpus/enrichment artifacts before and after runtime map generation; verify no browser storage write occurs in the mapping or repository code and no Phase 2/runtime exercise files were introduced.

- [ ] **Step 3: Verify final acceptance metrics**

  Confirm matched/ambiguous/unmapped counts, fallback diagnostics, candidate exercise filtering, cache v55, test totals, and zero progress migration writes.

- [ ] **Step 4: Update the progress ledger**

  Record implementation files, test commands, mapping metrics, hash results, fallback result, and remaining pre-Phase-2 risks.
