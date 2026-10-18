import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createLexicalIndex } from '../lib/content-coverage/registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDIDATES = 'data/content-coverage/candidates';
const readJson = relativePath => JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), 'utf8'));
const normalized = value => value.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/^[«»„“”"'.,…]+|[«»„“”"'.,…]+$/gu, '');
const multiset = values => values.map(normalized).sort().join('\u0000');
const loadSentenceCore = () => {
    const context = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/sentence-core.js'), 'utf8'), context);
    return context.window.SentenceCore;
};

test('pilot contains exactly 25 distinct valid dictionary meanings', () => {
    const pilot = readJson('data/content-coverage/pilot-selection.v1.json');
    const vocabulary = readJson('data/vocabulary/lexical-units.v1.json');
    const index = createLexicalIndex(vocabulary);
    const entries = readJson(`${CANDIDATES}/pilot-lexical-review.v1.json`).entries;

    assert.equal(pilot.entries.length, 25);
    assert.equal(new Set(pilot.entries.map(entry => entry.pilot_id)).size, 25);
    assert.equal(entries.length, 25);
    for (const entry of entries) {
        const identity = index.senses.get(entry.sense_id);
        assert.ok(identity, `${entry.pilot_id} sense exists`);
        assert.equal(identity.unit.id, entry.lexical_unit_id, `${entry.pilot_id} sense belongs to unit`);
        assert.equal(entry.exercise_eligible, false);
        assert.equal(entry.independent_human_review, false);
        assert.ok(entry.sources.some(source => source.source_id === entry.gramota_source_id && source.url?.startsWith('https://')));
    }
});

test('sentence candidates cover all meanings with complete, nonduplicated tile inventories', () => {
    const pilotIds = new Set(readJson('data/content-coverage/pilot-selection.v1.json').entries.map(entry => entry.pilot_id));
    const artifact = readJson(`${CANDIDATES}/sentence-candidates.v1.json`);
    const core = loadSentenceCore();
    assert.equal(artifact.candidates.length, 25);
    assert.deepEqual(artifact.direction_counts, { 'tr->ru': 15, 'ru->tr': 10 });
    assert.deepEqual(new Set(artifact.candidates.map(item => item.pilot_id)), pilotIds);

    for (const item of artifact.candidates) {
        assert.equal(item.verification_status, 'candidate');
        assert.equal(item.exercise_eligible, false);
        assert.equal(item.source_text_status, 'originally_authored_for_this_pilot');
        const tileIds = item.tile_inventory.map(tile => tile.tile_id);
        assert.equal(new Set(tileIds).size, tileIds.length);
        const answerSignatures = item.accepted_token_sequences.map(sequence => sequence.map(normalized).join('\u0000'));
        assert.equal(new Set(answerSignatures).size, answerSignatures.length, `${item.candidate_id} has no duplicate accepted order`);
        assert.equal(item.all_known_natural_orders_reviewed, false);
        const availableTokens = item.tile_inventory.map(tile => tile.token);
        for (const accepted of item.accepted_token_sequences) {
            assert.equal(multiset(accepted), multiset(item.target_tokens), `${item.candidate_id} accepted order preserves every answer token`);
            for (const token of accepted) assert.ok(availableTokens.some(available => normalized(available) === normalized(token)), `${item.candidate_id} has tile for ${token}`);
            let session = core.createExerciseSession({ exercise_id: item.candidate_id, direction: item.direction, prompt: item.prompt, target_tokens: item.target_tokens, accepted_token_sequences: item.accepted_token_sequences, distractors: item.distractors, rng: () => 0 });
            for (const token of accepted) {
                const language = item.direction === 'tr->ru' ? 'ru' : 'tr';
                const tile = session.bank.find(candidate => core.normalizeToken(candidate.token, language) === core.normalizeToken(token, language));
                assert.ok(tile, `${item.candidate_id} can select tile ${token}`);
                session = core.selectTile(session, tile.tile_id);
            }
            assert.equal(core.evaluateRack(session).outcome, 'accepted_reviewed_answer', `${item.candidate_id} accepted order is accepted by runtime engine`);
        }
        const answerSet = new Set(item.target_tokens.map(normalized));
        assert.ok(item.distractors.every(token => !answerSet.has(normalized(token))), `${item.candidate_id} distractors do not duplicate answer tokens`);
    }
});

test('Speaking candidates use the same new Russian source sentences with a separate response contract', () => {
    const sentences = readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates;
    const speaking = readJson(`${CANDIDATES}/speaking-candidates.v1.json`).candidates;
    assert.equal(speaking.length, 25);
    assert.deepEqual(new Set(speaking.map(item => item.pilot_id)), new Set(sentences.map(item => item.pilot_id)));
    for (const item of speaking) {
        const source = sentences.find(sentence => sentence.candidate_id === item.shared_source_sentence_id);
        assert.ok(source);
        assert.equal(item.expected_text, source.sentence_ru);
        assert.equal(item.task_type, 'read_aloud');
        assert.equal(item.verification_status, 'candidate');
        assert.equal(item.exercise_eligible, false);
        assert.equal(item.sentence_tr, source.sentence_tr);
        assert.equal(item.russian_surface_in_sentence, source.russian_surface_in_sentence);
        assert.equal(item.editorial_review.study_recommendation, source.editorial_review.study_recommendation);
    }
});

test('TRKI practice candidates have complete references, keys, options, and short original passages', () => {
    const pilotIds = new Set(readJson('data/content-coverage/pilot-selection.v1.json').entries.map(entry => entry.pilot_id));
    const reading = readJson(`${CANDIDATES}/trki-reading-candidates.v1.json`);
    const testItems = readJson(`${CANDIDATES}/trki-test-candidates.v1.json`);
    assert.equal(reading.passages.length, 4);
    assert.equal(reading.question_count, 8);
    assert.equal(testItems.grammar_questions.length, 4);
    assert.equal(testItems.lexicon_questions.length, 4);

    for (const passage of reading.passages) {
        assert.ok(passage.text.length > 0 && passage.text.length < 500);
        assert.equal(passage.exercise_eligible, false);
        assert.equal(passage.source.source_id, 'src:authoring-and-lexical-review');
        assert.ok(passage.lexical_references.every(reference => pilotIds.has(reference.pilot_id) && reference.lexical_unit_id && reference.sense_id));
        for (const question of passage.questions) {
            assertValidQuestion(question, pilotIds);
            assert.deepEqual(question.target_pilot_ids, []);
            assert.ok(question.context_pilot_ids.length > 0);
            assert.match(question.question_scope.lexical_measurement, /not evidence.*tests/u);
            assert.equal(question.option_reviews.length, question.options.length);
            assert.ok(question.option_reviews.every(review => review.rationale.length > 15));
        }
    }
    for (const question of [...testItems.grammar_questions, ...testItems.lexicon_questions]) {
        assertValidQuestion(question, pilotIds);
        assert.ok(question.language_sources.some(source => source.source_id.startsWith('src:gramota:')));
        assert.equal(question.option_reviews.length, question.options.length);
        assert.ok(question.option_reviews.every(review => review.rationale.length > 15));
        assert.ok(['recommend_study', 'correction_required', 'hold'].includes(question.editorial_review.study_recommendation));
    }
    const correctedQuestion = reading.passages[1].questions[1];
    assert.match(correctedQuestion.prompt, /О чём работодатель спросил Дину/);
    assert.equal(correctedQuestion.options[correctedQuestion.answer_index].text, 'Об опыте работы и графике.');
    assert.match(correctedQuestion.rationale_tr, /deneyim ve çalışma takvimini/);
});

test('source catalog records per-item provenance and reuse limits without copying official tasks', () => {
    const catalog = readJson(`${CANDIDATES}/source-catalog.v1.json`);
    const sources = new Map(catalog.sources.map(source => [source.source_id, source]));
    const dictionaryReview = readJson(`${CANDIDATES}/pilot-lexical-review.v1.json`);
    const sentences = readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates;
    const reading = readJson(`${CANDIDATES}/trki-reading-candidates.v1.json`).passages;
    const trkiTest = readJson(`${CANDIDATES}/trki-test-candidates.v1.json`);

    for (const entry of dictionaryReview.entries) {
        const source = sources.get(entry.gramota_source_id);
        assert.ok(source, `${entry.pilot_id} source is cataloged`);
        assert.ok(source.url?.startsWith('https://gramota.ru/'));
        assert.equal(source.license_status, 'reference-only; no open redistribution license identified');
    }
    assert.ok(sentences.every(item => item.source_text_status === 'originally_authored_for_this_pilot'));
    assert.ok(reading.every(passage => passage.source.copyright_status === 'no official passage copied'));
    for (const question of [...reading.flatMap(passage => passage.questions), ...trkiTest.grammar_questions, ...trkiTest.lexicon_questions]) {
        assert.match(question.source_role ?? question.source?.source_role, /format reference only|official subtest format only/);
        assert.equal(question.verification_status, 'candidate');
    }
    assert.equal(sources.get('src:trki-format-pushkin-2026').redistribution, 'metadata/link and format description only; no sample task, passage, option, or key copied');
});

test('41 unlinked target classifications do not infer dictionary identities', () => {
    const review = readJson(`${CANDIDATES}/unlinked-targets-review.v1.json`);
    assert.equal(review.records.length, 41);
    assert.deepEqual(review.classification_counts, {
        supported_without_dictionary_identity: 41,
        missing_identity_fields: 0,
        invalid_identity_or_sense_pair: 0
    });
    for (const record of review.records) {
        assert.equal(record.classification, 'supported_without_dictionary_identity');
        assert.equal(record.language_identity_assignment, 'none_surface_similarity_not_used');
        assert.deepEqual(record.identity_fields, { lexical_unit_id: null, sense_id: null, canonical_word_id: null });
    }
});

test('candidate content stays outside runtime and Service Worker precache', () => {
    const runtimePaths = [
        'sw.js', 'js/sentence-repository.js', 'js/speaking-mode.js', 'js/trki-validator.js',
        'js/trki-mode.js', 'js/vocabulary-repository.js'
    ];
    for (const relativePath of runtimePaths) {
        const content = fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
        assert.ok(!content.includes(CANDIDATES), `${relativePath} does not load candidate artifacts`);
    }
    for (const name of fs.readdirSync(path.join(ROOT, CANDIDATES))) assert.ok(name.endsWith('.json'));
});

test('66 candidates have a complete item decision table and remain quarantined', () => {
    const report = fs.readFileSync(path.join(ROOT, 'docs/content-coverage-pilot-review-2026-10-14.md'), 'utf8');
    const ids = [
        ...readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates.map(item => item.candidate_id),
        ...readJson(`${CANDIDATES}/speaking-candidates.v1.json`).candidates.map(item => item.candidate_id),
        ...readJson(`${CANDIDATES}/trki-reading-candidates.v1.json`).passages.flatMap(passage => passage.questions.map(item => item.question_id)),
        ...[...readJson(`${CANDIDATES}/trki-test-candidates.v1.json`).grammar_questions, ...readJson(`${CANDIDATES}/trki-test-candidates.v1.json`).lexicon_questions].map(item => item.question_id)
    ];
    assert.equal(ids.length, 66);
    const decisionTable = report.split('## 66 maddelik karar tablosu')[1].split('### Study’ye önerilen kesin aday listesi')[0];
    for (const id of ids) assert.equal(decisionTable.split(`| ${id} |`).length - 1, 1, `${id} has exactly one editorial decision`);
    const sentence = readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates;
    const speaking = readJson(`${CANDIDATES}/speaking-candidates.v1.json`).candidates;
    const reading = readJson(`${CANDIDATES}/trki-reading-candidates.v1.json`).passages;
    const trki = readJson(`${CANDIDATES}/trki-test-candidates.v1.json`);
    const all = [...sentence, ...speaking, ...reading.flatMap(passage => passage.questions), ...trki.grammar_questions, ...trki.lexicon_questions];
    assert.ok(all.every(item => item.verification_status === 'candidate' && item.exercise_eligible === false));
    for (const item of all) {
        const review = item.editorial_review;
        assert.ok(['recommend_study', 'correction_required', 'hold'].includes(review.study_recommendation));
        assert.ok(review.rationale && review.correction && review.remaining_uncertainty);
        assert.equal(review.independent_human_review, false);
    }
});

test('second editorial pass preserves corrected meanings and concrete held decisions across shared content', () => {
    const sentences = readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates;
    const speaking = readJson(`${CANDIDATES}/speaking-candidates.v1.json`).candidates;
    const core = loadSentenceCore();
    const busSentence = sentences.find(item => item.pilot_id === 'pilot-15');

    assert.match(busSentence.sentence_tr, /gelene kadar bekledik/u);
    assert.doesNotMatch(busSentence.sentence_tr, /yakala/iu);
    assert.match(sentences.find(item => item.pilot_id === 'pilot-17').sentence_ru, /^На собеседовании/u);
    assert.deepEqual([...sentences, ...speaking].filter(item => item.editorial_review.study_recommendation === 'hold').map(item => item.candidate_id), ['pilot-sentence:02', 'pilot-speaking:02']);
    for (const item of speaking) {
        const normalizedTokens = item.expected_text.split(/\s+/u).map(token => core.normalizeToken(token, 'ru'));
        assert.ok(normalizedTokens.includes(core.normalizeToken(item.russian_surface_in_sentence, 'ru')));
        assert.match(item.editorial_review.scope_note, /not pronunciation/u);
    }
});

test('unlisted complete tile answers retain the neutral needs-review path', () => {
    const core = loadSentenceCore();
    const item = readJson(`${CANDIDATES}/sentence-candidates.v1.json`).candidates.find(candidate => candidate.pilot_id === 'pilot-08');
    const naturalUnlistedOrder = ['Рыбаки', 'вернулись', 'в', 'порт', 'ранним', 'утром.'];
    let session = core.createExerciseSession({ exercise_id: item.candidate_id, direction: item.direction, target_tokens: item.target_tokens, accepted_token_sequences: item.accepted_token_sequences });

    for (const token of naturalUnlistedOrder) {
        const tile = session.bank.find(candidate => core.normalizeToken(candidate.token) === core.normalizeToken(token));
        assert.ok(tile);
        session = core.selectTile(session, tile.tile_id);
    }
    const result = core.evaluateRack(session);

    assert.equal(result.outcome, 'unrecognized_answer_needs_review');
    assert.equal(item.unlisted_answer_policy, result.outcome);
});

function assertValidQuestion(question, pilotIds) {
    const optionIds = question.options.map(option => option.option_id);
    assert.equal(new Set(optionIds).size, optionIds.length);
    assert.ok(question.accepted_option_ids.length > 0);
    assert.ok(question.accepted_option_ids.every(id => optionIds.includes(id)));
    assert.deepEqual(question.accepted_option_ids, [question.answer_key.option_id]);
    assert.ok(question.target_pilot_ids?.every(id => pilotIds.has(id)) || pilotIds.has(question.pilot_id));
    assert.equal(question.exercise_eligible, false);
    assert.equal(question.verification_status, 'candidate');
    assert.equal(question.independent_human_review, false);
    assert.ok(question.answer_rationale_tr || question.rationale_tr);
    for (const option of question.options) {
        const review = question.option_reviews.find(item => item.option_id === option.option_id);
        assert.ok(review, `${option.option_id} has a separate review`);
        assert.equal(review.disposition === 'accepted', question.accepted_option_ids.includes(option.option_id));
    }
}
