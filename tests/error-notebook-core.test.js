import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function loadCore() {
    const taxonomySource = fs.readFileSync(path.join(ROOT, 'js/error-taxonomy.js'), 'utf8');
    const coreSource = fs.readFileSync(path.join(ROOT, 'js/error-notebook-core.js'), 'utf8');
    const window = {};
    const context = { window, globalThis: window, console };
    vm.runInNewContext(taxonomySource, context, { filename: 'error-taxonomy.js' });
    vm.runInNewContext(coreSource, context, { filename: 'error-notebook-core.js' });
    return window.ErrorNotebookCore;
}

function createAttempt() {
    return {
        event_id: 'attempt:1',
        lexical_unit_id: 'lu:1',
        sense_id: 'sense:1',
        skill: 'recall',
        exercise_type: 'typed_recall',
        result: 'incorrect',
        timestamp: '2026-09-20T10:00:00.000Z',
        user_answer: 'говорить',
        expected_answers: ['учиться']
    };
}

test('maps generic Typed Recall incorrect to a verified neutral recall mismatch', () => {
    const core = loadCore();

    const error = core.createTypedRecallError({ attempt: createAttempt(), result: { result: 'incorrect' } });

    assert.equal(error.error_type, 'recall.mismatch');
    assert.equal(error.error_subtype, 'unclassified');
    assert.equal(error.detection_method, 'deterministic');
    assert.equal(error.verification_status, 'verified');
    assert.equal(error.exercise_eligible, false);
    assert.equal(error.evidence.attempt_id, 'attempt:1');
});

test('maps typo feedback to spelling without misclassifying it as lexical choice', () => {
    const core = loadCore();

    const error = core.createTypedRecallError({
        attempt: { ...createAttempt(), result: 'almost_correct' },
        result: { result: 'almost_correct', typo: true, reason: 'typo' }
    });

    assert.equal(error.error_type, 'spelling');
    assert.equal(error.error_subtype, 'typo');
    assert.equal(error.verification_status, 'verified');
    assert.notEqual(error.error_type, 'lexical-choice');
});

test('does not create an Error Notebook event for a valid answer belonging to another sense', () => {
    const core = loadCore();

    const error = core.createTypedRecallError({
        attempt: createAttempt(),
        result: { result: 'valid_other_sense', matched_sense_id: 'sense:other' }
    });

    assert.equal(error, null);
});

test('does not create a mismatch for a verified alternative accepted as correct', () => {
    const core = loadCore();

    const error = core.createTypedRecallError({
        attempt: { ...createAttempt(), result: 'correct', user_answer: 'образец', expected_answers: ['пример', 'образец'] },
        result: { result: 'correct', matched_answer: 'образец', matched_record_id: 'accepted:fixture:1' }
    });

    assert.equal(error, null);
});

test('creates a neutral verified objective mismatch with common evidence fields', () => {
    const core = loadCore();
    const error = core.createObjectiveMismatch({
        mode: 'quiz',
        exercise: {
            exercise_type: 'multiple_choice',
            verification_status: 'verified',
            exercise_eligible: true
        },
        attempt: {
            attempt_id: 'attempt:objective-1',
            result: 'incorrect',
            objective_scoreable: true,
            answered_at: '2026-09-23T10:00:00.000Z'
        },
        itemIdentity: { legacy_id: 17, lexical_unit_id: 'lu:1' },
        lexicalUnitId: 'lu:1',
        senseId: 'sense:1',
        sourceReference: { source_id: 'legacy-vocabulary-runtime', row_id: 17 },
        expectedReference: { answer: 'ev' },
        userObservation: { answer: 'oda' }
    });

    assert.equal(error.error_type, 'objective.mismatch');
    assert.equal(error.error_subtype, 'unclassified');
    assert.equal(error.mode, 'quiz');
    assert.equal(error.lexical_unit_id, 'lu:1');
    assert.equal(error.sense_id, 'sense:1');
    assert.deepEqual(JSON.parse(JSON.stringify(error.item_identity)), { legacy_id: 17, lexical_unit_id: 'lu:1' });
    assert.equal(error.evidence_scope, 'verified_objective_answer');
    assert.equal(error.assertion_scope, 'answer_key_mismatch');
    assert.equal(error.verification_status, 'verified');
    assert.equal(error.detection_method, 'deterministic');
    assert.equal(error.adaptive_eligible, false);
    assert.equal(error.exercise_eligible, false);
    assert.equal(error.expected_reference.answer, 'ev');
    assert.equal(error.user_observation.answer, 'oda');
    assert.equal(error.source_reference.source_id, 'legacy-vocabulary-runtime');
});

test('does not create a neutral objective event for unverified, ineligible, or correct attempts', () => {
    const core = loadCore();
    const input = {
        mode: 'trki',
        exercise: { exercise_type: 'multiple_choice', verification_status: 'verified', exercise_eligible: true },
        attempt: { attempt_id: 'attempt:objective-2', result: 'incorrect', objective_scoreable: true },
        itemIdentity: 'exercise:1',
        expectedReference: { option_index: 0 },
        userObservation: { option_index: 1 }
    };

    assert.equal(core.createObjectiveMismatch({ ...input, exercise: { ...input.exercise, verification_status: 'candidate' } }), null);
    assert.equal(core.createObjectiveMismatch({ ...input, exercise: { ...input.exercise, exercise_eligible: false } }), null);
    assert.equal(core.createObjectiveMismatch({ ...input, attempt: { ...input.attempt, result: 'correct' } }), null);
    assert.equal(core.createObjectiveMismatch({ ...input, attempt: { ...input.attempt, objective_scoreable: false } }), null);
});
