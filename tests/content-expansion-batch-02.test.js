import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { validateCandidateArtifact } from '../scripts/validate-sentence-exercises.mjs';

const DIRECTORY = 'data/content-coverage/expansion-batch-02-candidates';
const readText = name => fs.readFileSync(name, 'utf8');
const readJson = name => JSON.parse(readText(name));
const lexical = readJson(`${DIRECTORY}/selection-and-lexical-review.v1.json`);
const sentences = readJson(`${DIRECTORY}/sentence-candidates.v1.json`);
const speaking = readJson(`${DIRECTORY}/speaking-candidates.v1.json`).candidates;
const conjunctions = readJson(`${DIRECTORY}/conjunction-candidates.v1.json`);
const trki = readJson(`${DIRECTORY}/trki-candidates.v1.json`);
const catalog = readJson(`${DIRECTORY}/source-catalog.v1.json`).sources;
const vocabulary = readJson('data/vocabulary/lexical-units.v1.json');
const allCandidates = [...sentences.candidates, ...speaking, ...conjunctions.candidates, ...trki.exercises];

function loadScripts(window, scripts) {
    const context = { window, globalThis: window, console, structuredClone };
    scripts.forEach(name => vm.runInNewContext(readText(`js/${name}.js`), context, { filename: name }));
    return window;
}

test('batch selects 50 existing reviewed meaning pairs with source-backed example suitability and no inferred POS', () => {
    const registry = readJson('data/content-coverage/coverage-registry.v1.json');
    const meanings = new Map(vocabulary.lexical_units.flatMap(unit => unit.senses.map(sense => [sense.sense_id, { unit, sense }])));
    const prior = new Map(registry.units.flatMap(unit => unit.senses.map(sense => [sense.sense_id, sense])));

    assert.equal(lexical.entries.length, 50);
    assert.equal(new Set(lexical.entries.map(entry => entry.sense_id)).size, 50);
    for (const entry of lexical.entries) {
        const canonical = meanings.get(entry.sense_id);
        assert.equal(canonical.unit.id, entry.lexical_unit_id);
        assert.ok(canonical.sense.definitions.includes(entry.target_meaning_tr));
        for (const record of [canonical.unit, canonical.sense]) {
            assert.equal(record.verification_status, 'reviewed');
            assert.equal(record.exercise_eligible, true);
        }
        assert.equal(entry.canonical_part_of_speech, 'unknown');
        assert.equal('part_of_speech' in canonical.unit, false);
        assert.equal(entry.reviewed_part_of_speech.status, 'source_supported_ai_editorial');
        assert.ok(['noun', 'adjective', 'verb', 'adverb'].includes(entry.reviewed_part_of_speech.value));
        assert.equal(entry.source.research_status, 'article_content_retrieved');
        assert.match(entry.source.url, /^https:\/\/gramota.ru\//u);
        assert.ok(Object.values(prior.get(entry.sense_id).modes).every(mode => mode.target_usage.length === 0));
        assert.equal(entry.mode_suitability.sentence.status, 'supported_for_this_authored_example');
        assert.equal(entry.mode_suitability.conjunctions.status, 'unknown');
    }
});

test('existing validator accepts all 50 sentence candidates in their two separate directions', () => {
    const result = validateCandidateArtifact(sentences, vocabulary);

    assert.equal(result.ok, true, result.errors.join('\n'));
    assert.deepEqual(result.counts, { total: 50, tr_to_ru: 30, ru_to_tr: 20 });
    assert.deepEqual(result.warnings, []);
});

test('identity mismatch and needs_review mutations fail the existing candidate validation gate', () => {
    const mismatch = structuredClone(sentences);
    mismatch.candidates[0].sense_id = sentences.candidates[1].sense_id;
    const ineligible = structuredClone(vocabulary);
    const target = ineligible.lexical_units.find(unit => unit.id === sentences.candidates[0].lexical_unit_id);
    target.verification_status = 'needs_review';
    target.exercise_eligible = false;

    assert.equal(validateCandidateArtifact(mismatch, vocabulary).ok, false);
    assert.equal(validateCandidateArtifact(sentences, ineligible).ok, false);
});

function selectSequence(core, exercise, sequence) {
    let session = core.createExerciseSession({ ...exercise, exercise_id: exercise.candidate_id, rng: () => 0 });
    const language = exercise.direction === 'tr->ru' ? 'ru' : 'tr';
    for (const token of sequence) {
        const tile = session.bank.find(tile => core.normalizeToken(tile.token, language) === core.normalizeToken(token, language));
        assert.ok(tile, `${exercise.candidate_id}: missing tile ${token}`);
        session = core.selectTile(session, tile.tile_id);
    }
    return core.evaluateRack(session);
}

test('every reviewed tile order is buildable using unique tile identities and accepted by the existing engine', () => {
    const core = loadScripts({}, ['sentence-core']).SentenceCore;

    for (const exercise of sentences.candidates) {
        assert.equal(new Set(exercise.tile_inventory.map(tile => tile.tile_id)).size, exercise.tile_inventory.length);
        const language = exercise.direction === 'tr->ru' ? 'ru' : 'tr';
        const inventory = sequence => sequence.map(token => core.normalizeToken(token, language)).sort();
        for (const order of exercise.accepted_token_sequences) {
            assert.deepEqual(inventory(order), inventory(exercise.target_tokens));
            assert.equal(selectSequence(core, exercise, order).outcome, 'accepted_reviewed_answer');
        }
        const unlisted = [...exercise.target_tokens].reverse();
        const unlistedResult = selectSequence(core, exercise, unlisted);
        assert.equal(unlistedResult.outcome, 'unrecognized_answer_needs_review');
        assert.equal(unlistedResult.assessment, 'undetermined');
        assert.equal(unlistedResult.violation, null);
        assert.equal(exercise.unlisted_answer_policy, 'needs_review');
        assert.equal(exercise.all_known_natural_orders_reviewed, false);
        assert.equal(exercise.distractor_review.length, 2);
    }
});

test('50 read-aloud candidates preserve the shared text, meaning, identity and transcript-only contract', () => {
    const baseline = readJson('data/speaking/read-aloud-exercises.v1.json').scored_read_aloud;
    const publishedTexts = new Set(baseline.map(item => item.expected_text));

    assert.equal(speaking.length, 50);
    assert.equal(new Set(speaking.map(item => item.sense_id)).size, 50);
    for (const exercise of speaking) {
        const sentence = sentences.candidates.find(item => item.candidate_id === exercise.shared_source_sentence_id);
        assert.equal(exercise.expected_text, sentence.sentence_ru);
        assert.equal(exercise.sentence_tr, sentence.sentence_tr);
        assert.equal(exercise.sense_id, sentence.sense_id);
        assert.equal(exercise.russian_surface_in_sentence, sentence.russian_surface_in_sentence);
        assert.ok(exercise.expected_text.toLowerCase().includes(exercise.russian_surface_in_sentence.toLowerCase()));
        assert.equal(exercise.response_contract.kind, 'transcript_alignment_only');
        assert.equal(exercise.response_contract.mastery_eligible, false);
        assert.equal(exercise.response_contract.pronunciation, 'not_evaluated');
        assert.equal(publishedTexts.has(exercise.expected_text), false);
        assert.equal('source_line_number' in exercise, false);
        assert.equal('sentence_index' in exercise, false);
    }
});

test('gender-specific Russian forms have explicit prompt context rather than hidden Turkish gender assumptions', () => {
    const cat = sentences.candidates.find(item => item.candidate_id === 'expansion02-sentence:08');
    const administrator = sentences.candidates.find(item => item.candidate_id === 'expansion02-sentence:13');

    for (const exercise of [cat, administrator]) {
        assert.match(exercise.prompt_context_tr, /erkektir/u);
        assert.ok(exercise.prompt.includes(exercise.prompt_context_tr));
        assert.ok(exercise.ambiguity_handling.notes.includes(exercise.prompt_context_tr));
    }
});

test('45 existing conjunctions and seven questions plus 17 quarantined candidates yield exactly three questions per group', () => {
    const current = readJson('data/conjunctions/conjunctions.v1.json');
    const growth = { contrast: 3, cause: 0, result: 2, concession: 2, purpose: 2, condition: 2, 'addition-order': 3, 'example-summary': 3 };

    assert.equal(current.groups.flatMap(group => group.conjunctions).length, 45);
    assert.equal(current.exercises.length, 7);
    assert.equal(conjunctions.candidates.length, 17);
    for (const [group, count] of Object.entries(growth)) {
        assert.equal(conjunctions.candidates.filter(item => item.group_id === group).length, count);
        assert.equal(current.exercises.filter(item => item.group_id === group).length + count, 3);
    }
    for (const exercise of conjunctions.candidates) {
        const original = current.groups.flatMap(group => group.conjunctions).find(item => item.conjunction_id === exercise.conjunction_id);
        assert.ok(original);
        for (const field of ['lexical_unit_id', 'sense_id', 'canonical_word_id']) assert.equal(exercise[field], original[field]);
        assert.ok(exercise.source_note_image);
    }
});

test('conjunction keys reconstruct every accepted full sentence and preserve multiple valid options without enabling assessment', () => {
    const core = loadScripts({}, ['conjunction-core']).ConjunctionCore;

    assert.equal(conjunctions.candidates.filter(item => item.accepted_option_ids.length > 1).length, 5);
    for (const exercise of conjunctions.candidates) {
        assert.equal(exercise.sentence_ru.split('___').length, 2);
        assert.ok(exercise.options.length >= 2 && exercise.options.length <= 4);
        assert.equal(new Set(exercise.options.map(option => option.option_id)).size, exercise.options.length);
        assert.equal(exercise.accepted_completed_sentences.length, exercise.accepted_option_ids.length);
        for (const option of exercise.options) {
            const completed = exercise.accepted_completed_sentences.find(answer => answer.option_id === option.option_id);
            const review = exercise.option_reviews.find(review => review.option_id === option.option_id);
            assert.ok(review.rationale_tr.length > 15);
            assert.equal(core.evaluateChoice(exercise, option.option_id), 'undetermined');
            if (!completed) continue;
            assert.ok(exercise.accepted_option_ids.includes(option.option_id));
            assert.equal(completed.sentence_ru, exercise.sentence_ru.replace('___', option.text_ru));
            assert.equal(completed.sentence_ru.includes('___'), false);
            assert.equal(completed.grammar_review, 'ai_editorial_no_mismatch_found');
            assert.equal(review.decision, 'accept');
        }
    }
});

test('30 original TRKI questions have complete alternatives, explicit source roles and context-only Reading links', () => {
    assert.equal(trki.passages.length, 5);
    for (const section of ['reading', 'grammar', 'lexicon']) assert.equal(trki.exercises.filter(item => item.section === section).length, 10);

    for (const exercise of trki.exercises) {
        const indices = exercise.answer_key.accepted_option_indices;
        assert.ok(indices.length && indices.includes(exercise.answer_key.option_index));
        assert.equal(new Set(indices).size, indices.length);
        assert.equal(new Set(exercise.options).size, exercise.options.length);
        assert.ok(indices.every(index => index >= 0 && index < exercise.options.length));
        assert.equal(exercise.option_reviews.length, exercise.options.length);
        assert.ok(exercise.option_reviews.every(review => review.rationale_tr.length > 7));
        assert.equal(exercise.level_basis, 'editorial_estimate_not_official_CEFR');
        assert.equal(exercise.content_origin, 'original_authored');
        assert.equal(exercise.source_text_reproduced, false);
        assert.equal(exercise.official_exam_question, false);
        assert.ok(exercise.language_sources.every(source => source.url?.startsWith('https://gramota.ru/')));
        if (exercise.section !== 'reading') continue;
        assert.deepEqual(exercise.target_references, []);
        for (const reference of exercise.context_references) {
            assert.equal(reference.role, 'context');
            assert.equal(reference.identity_assignment, 'explicit_editorial_link');
            assert.ok(exercise.passage.includes(reference.observed_surface));
            assert.ok(lexical.entries.some(entry => entry.sense_id === reference.sense_id && entry.lexical_unit_id === reference.lexical_unit_id));
        }
        assert.ok(exercise.reading_answer_support.original_text_span.length > 15);
        assert.ok(exercise.passage.includes(exercise.reading_answer_support.original_text_span));
    }
});

function createTrkiContext() {
    const memory = new Map();
    const localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
    const window = loadScripts({ localStorage }, ['trki-validator', 'trki-repository', 'trki-profile-store', 'trki-attempt-store', 'trki-error-bridge', 'trki-mode']);
    const existingCatalog = readJson('data/trki/source-catalog.v1.json').sources;
    const combinedCatalog = [...new Map([...catalog, ...existingCatalog].map(source => [source.source_id, source])).values()];
    window.trkiRepository.loadFromArtifacts({ sourceCatalog: combinedCatalog, exercises: [...readJson('data/trki/exercises.v1.json').exercises, ...trki.exercises] });
    return window;
}

test('existing TRKI validator and repository accept candidates as practice and keep all 30 outside every Exam queue', () => {
    const window = createTrkiContext();
    const objectiveIds = window.trkiRepository.getObjectiveExercises().map(item => item.exercise_id);

    assert.equal(objectiveIds.length, 5);
    assert.equal(objectiveIds.some(id => id.startsWith('expansion02')), false);
    for (const exercise of trki.exercises) {
        const result = window.trkiRepository.validator.validateExercise(exercise);
        assert.equal(result.valid, true, JSON.stringify(result.errors));
        assert.equal(result.objective_scoreable, false);
        assert.equal(result.practice_only, true);
    }
    for (const section of ['all', 'reading', 'grammar', 'lexicon', 'test']) {
        for (const level of ['B1', 'B2']) {
            assert.equal(window.trkiController.buildQueue(level, section, 'exam').some(item => item.candidate_id?.startsWith('expansion02')), false);
        }
    }
    assert.equal(window.trkiController.buildQueue('B1', 'all', 'study').filter(item => item.candidate_id?.startsWith('expansion02')).length, 30);
});

test('actual TRKI attempt/profile contracts keep wrong and correct choices unscored with no mastery and reject duplicate submission', () => {
    const window = createTrkiContext();
    const controller = window.trkiController;
    const elements = new Map(['trkiFeedback', 'trkiSubmit', 'trkiNext'].map(id => [id, { textContent: '', classList: { add() {}, remove() {} } }]));
    window.document = { getElementById: id => elements.get(id) };
    controller.queue = trki.exercises;
    controller.session = { session_id: 'isolated-candidate-session', current_index: 0 };

    for (let index = 0; index < trki.exercises.length; index++) {
        controller.session.current_index = index;
        controller.hasSubmitted = false;
        controller.selectedOption = index % 2;
        controller.submit();
        controller.submit();
    }
    const snapshot = window.trkiAttemptStore.getSnapshot();
    assert.equal(snapshot.attempts.length, 30);
    for (const attempt of snapshot.attempts) {
        assert.equal(attempt.result, 'practice_submitted');
        assert.equal(attempt.score, null);
        for (const field of ['objective_scoreable', 'mastery_eligible', 'error_notebook_eligible', 'adaptive_eligible']) assert.equal(attempt[field], false);
    }
    const profile = window.trkiProfileStore.getSnapshot();
    assert.equal(profile.practice_attempt_count, 30);
    assert.equal(profile.objective_attempt_count, 0);
    assert.equal(profile.objective_score_total, 0);
    assert.throws(() => window.trkiAttemptStore.recordAttempt({ ...snapshot.attempts[0], attempt_id: 'tampered', score: 1, mastery_eligible: true }), /cannot enter scoring/u);
});

test('all 147 candidate identities remain unique, ineligible, unpublished and absent from runtime/precache/backup', () => {
    const identities = allCandidates.map(item => item.candidate_id);
    const runtimePaths = ['data/conjunctions/conjunctions.v1.json', 'data/sentences/sentence-exercises.v1.json', 'data/speaking/read-aloud-exercises.v1.json', 'data/trki/exercises.v1.json', 'index.html', 'sw.js', 'js/storage.js'];

    assert.equal(identities.length, 147);
    assert.equal(new Set(identities).size, 147);
    for (const record of [...allCandidates, ...trki.passages, ...lexical.entries]) {
        assert.equal(record.verification_status, 'candidate');
        assert.equal(record.exercise_eligible, false);
        assert.equal(record.review.independent_human_review, false);
        assert.equal('publication' in record, false);
    }
    for (const name of runtimePaths) {
        const text = readText(name);
        assert.equal(text.includes('expansion-batch-02'), false, name);
        assert.equal(identities.some(id => text.includes(id)), false, name);
    }
    assert.match(readText('sw.js'), /const CACHE_NAME = 'rutr-v93'/u);
});

test('candidate generation is repeatable and input-source hashes and 147 review entries are complete', () => {
    const result = spawnSync(process.execPath, ['scripts/build-content-expansion-batch-02.mjs', '--check'], { encoding: 'utf8' });
    const report = readText('docs/content-expansion-batch-02-review-2026-10-16.md');

    assert.equal(result.status, 0, result.stderr);
    for (const entry of lexical.selection.source_artifacts) {
        assert.equal(crypto.createHash('sha256').update(readText(entry.path)).digest('hex'), entry.sha256);
    }
    for (const record of allCandidates) {
        assert.ok(report.includes(record.candidate_id));
        assert.ok(record.review.review_notes_tr);
        assert.ok(record.review.remaining_specific_issue_tr);
        assert.equal(record.review.owner_publication_decision, 'not_requested_in_this_task');
    }
    for (const source of [...catalog.filter(item => item.url)]) {
        assert.match(source.url, /^https:\/\//u);
        assert.ok(source.license || source.license_status);
        assert.ok(source.accessed_on || source.checked_on);
    }
});
