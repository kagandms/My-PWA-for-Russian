import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { validateCandidateArtifact, validateProductionArtifact } from '../scripts/validate-sentence-exercises.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

test('validates 30 candidate exercises referencing canonical units and senses', () => {
    const luPath = path.join(ROOT, 'data/vocabulary/lexical-units.v1.json');
    const candPath = path.join(ROOT, 'data/sentences/candidates/sentence-candidates.draft.json');

    const lexicalUnits = JSON.parse(fs.readFileSync(luPath, 'utf8'));
    const candidates = JSON.parse(fs.readFileSync(candPath, 'utf8'));

    const result = validateCandidateArtifact(candidates, lexicalUnits);
    assert.equal(result.ok, true, `Validation failed: ${result.errors.join(', ')}`);
    assert.equal(result.counts.total, 30);
    assert.equal(result.counts.tr_to_ru, 18);
    assert.equal(result.counts.ru_to_tr, 12);

    // Ensure all are candidate and non-eligible
    for (const item of candidates.candidates) {
        assert.equal(item.verification_status, 'candidate');
        assert.equal(item.exercise_eligible, false);
    }
});

test('preserves the original 29 owner-approved sentences alongside the pilot publication', () => {
    const candidatePath = path.join(ROOT, 'data/sentences/candidates/sentence-candidates.draft.json');
    const prodPath = path.join(ROOT, 'data/sentences/sentence-exercises.v1.json');
    const candidateArtifact = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
    const production = JSON.parse(fs.readFileSync(prodPath, 'utf8'));

    const result = validateProductionArtifact(production);
    assert.equal(result.ok, true);
    assert.equal(result.exercise_count, 53);
    assert.equal(production.publication_scope, 'sentence-study-only');
    assert.equal(production.content_version, '2.0');

    const expectedCandidates = candidateArtifact.candidates.filter((_, index) => index !== 9);
    assert.deepEqual(production.exercises.slice(0, 29).map(exercise => exercise.candidate_id), expectedCandidates.map(candidate => candidate.candidate_id));
    assert.equal(production.exercises.some(exercise => exercise.candidate_id === candidateArtifact.candidates[9].candidate_id), false);

    for (const [index, exercise] of production.exercises.slice(0, 29).entries()) {
        const candidate = expectedCandidates[index];
        assert.equal(exercise.exercise_id.startsWith('candidate:'), false);
        assert.equal(exercise.verification_status, 'verified');
        assert.equal(exercise.exercise_eligible, true);
        assert.equal(exercise.content_version, '1.0');
        assert.equal(exercise.review_status, 'owner_approved_for_sentence_study');
        assert.equal(exercise.independent_human_linguistic_review, false);
        assert.equal(exercise.lexical_unit_id, candidate.lexical_unit_id);
        assert.equal(exercise.sense_id, candidate.sense_id);
        assert.deepEqual(exercise.accepted_token_sequences, candidate.accepted_token_sequences);
    }
});

test('sentence repository loads the 31 TR-to-RU and 22 RU-to-TR published exercises', async () => {
    const production = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sentences/sentence-exercises.v1.json'), 'utf8'));
    const repositorySource = fs.readFileSync(path.join(ROOT, 'js/sentence-repository.js'), 'utf8');
    const scope = {};
    new Function('window', repositorySource)(scope);
    const repository = new scope.SentenceRepository({
        fetchImpl: async () => ({ ok: true, json: async () => production })
    });

    await repository.load();

    assert.equal(repository.hasExercises(), true);
    assert.equal(repository.getExercises().length, 53);
    assert.equal(repository.getExercisesByDirection('tr->ru').length, 31);
    assert.equal(repository.getExercisesByDirection('ru->tr').length, 22);
});

test('every accepted sentence answer can be assembled from published tiles', () => {
    const production = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sentences/sentence-exercises.v1.json'), 'utf8'));
    const context = { window: {} };
    const coreSource = fs.readFileSync(path.join(ROOT, 'js/sentence-core.js'), 'utf8');
    vm.runInNewContext(coreSource, context, { filename: 'sentence-core.js' });
    const core = context.window.SentenceCore;

    for (const exercise of production.exercises) {
        const language = exercise.direction === 'tr->ru' ? 'ru' : 'tr';
        for (const acceptedSequence of exercise.accepted_token_sequences) {
            let session = core.createExerciseSession({ ...exercise, rng: () => 0 });
            for (const token of acceptedSequence) {
                const normalizedToken = core.normalizeToken(token, language);
                const tile = session.bank.find(item => core.normalizeToken(item.token, language) === normalizedToken);
                assert.ok(tile, `${exercise.candidate_id} is missing accepted tile ${token}`);
                session = core.selectTile(session, tile.tile_id);
            }
            assert.equal(core.evaluateRack(session).outcome, 'accepted_reviewed_answer', exercise.candidate_id);
        }
    }
});

test('keeps all source candidates quarantined after owner-approved publication copies are created', () => {
    const candidatePath = path.join(ROOT, 'data/sentences/candidates/sentence-candidates.draft.json');
    const candidates = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
    assert.equal(candidates.candidates.length, 30);
    for (const candidate of candidates.candidates) {
        assert.equal(candidate.verification_status, 'candidate');
        assert.equal(candidate.exercise_eligible, false);
    }
});

test('catches candidate validation errors on corrupted references', () => {
    const mockLexical = {
        schema_version: 1,
        lexical_units: [
            { id: 'lu:valid', exercise_eligible: true, verification_status: 'verified', senses: [{ sense_id: 'sense:valid', exercise_eligible: true, verification_status: 'verified', definitions: ['def'] }] }
        ]
    };

    // Dangling sense reference
    const badCandidate = {
        schema_version: 1,
        candidates: [
            {
                candidate_id: 'bad-01',
                lexical_unit_id: 'lu:valid',
                sense_id: 'sense:dangling',
                direction: 'tr->ru',
                prompt: 'test',
                target_tokens: ['a'],
                accepted_token_sequences: [['a']],
                distractors: [],
                verification_status: 'candidate',
                exercise_eligible: false,
                ambiguity_handling: { type: 't', notes: 'n' }
            }
        ]
    };

    const res = validateCandidateArtifact(badCandidate, mockLexical);
    assert.equal(res.ok, false);
    assert.match(res.errors[0], /references sense 'sense:dangling' which does not belong/);
});
