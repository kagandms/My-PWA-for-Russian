import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function loadBridge() {
    const window = {};
    const context = { window, globalThis: window, console, structuredClone };
    for (const file of ['js/error-taxonomy.js', 'js/error-notebook-core.js', 'js/trki-error-taxonomy.js', 'js/trki-error-bridge.js']) {
        vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
    }
    return window;
}

function createExercise(overrides = {}) {
    return {
        exercise_id: 'trki:b1:grammar:1',
        level: 'B1',
        section: 'grammar',
        exercise_type: 'multiple_choice',
        verification_status: 'verified',
        exercise_eligible: true,
        options: ['правильный', 'неправильный'],
        answer_key: { option_index: 0 },
        source_reference: { source_id: 'src:test', document_id: 'doc:test', version: 'v1', locator: 'item/1' },
        error_mapping: { error_type: 'trki.grammar.case.genitive', error_subtype: 'after-negation' },
        ...overrides
    };
}

function createAttempt(overrides = {}) {
    return {
        attempt_id: 'attempt:1',
        session_id: 'session:1',
        user_answer: 'неправильный',
        result: 'incorrect',
        objective_scoreable: true,
        error_notebook_eligible: true,
        ...overrides
    };
}

test('creates a verified TRKI namespaced Error Notebook observation only from deterministic verified mapping', () => {
    const window = loadBridge();
    const record = window.TrkiErrorBridge.createNotebookError({ exercise: createExercise(), attempt: createAttempt() });

    assert.equal(record.error_type, 'trki.grammar.case.genitive');
    assert.equal(record.verification_status, 'verified');
    assert.equal(record.detection_method, 'deterministic');
    assert.equal(record.exercise_eligible, false);
    assert.equal(record.adaptive_eligible, false);
    assert.equal(window.TrkiErrorTaxonomy.getGrammarTopic(record.error_type), null);
});

test('records unmapped verified wrong answers neutrally and rejects candidate exercises', () => {
    const window = loadBridge();

    const neutral = window.TrkiErrorBridge.createNotebookError({
        exercise: createExercise({ error_mapping: undefined }), attempt: createAttempt()
    });
    assert.equal(neutral.error_type, 'objective.mismatch');
    assert.equal(neutral.error_subtype, 'unclassified');
    assert.equal(neutral.mode, 'trki');
    assert.equal(neutral.adaptive_eligible, false);
    assert.equal(neutral.exercise_eligible, false);
    assert.equal(neutral.assertion_scope, 'answer_key_mismatch');
    assert.equal(neutral.source_reference.source_id, 'src:test');
    assert.equal(neutral.expected_reference.answer, 'правильный');
    assert.equal(neutral.user_observation.answer, 'неправильный');

    assert.equal(window.TrkiErrorBridge.createNotebookError({
        exercise: createExercise({ verification_status: 'candidate' }), attempt: createAttempt()
    }), null);
    assert.equal(window.TrkiErrorBridge.createNotebookError({
        exercise: createExercise(), attempt: createAttempt({ result: 'correct' })
    }), null);
});

test('creates a neutral verified Listening mismatch from its immutable evaluation snapshot', () => {
    const window = loadBridge();
    const item = {
        question: { options: ['Читает', 'Спит'] }
    };
    const attempt = {
        ...createAttempt({ user_answer: undefined }),
        section: 'listening',
        exercise_type: 'multiple_choice',
        submitted_answer: { option_index: 1 },
        identity: { key: 'package-1@1/task-1/audio-1/question-1', parts: { question_id: 'question-1' } },
        evaluation: {
            verification_status: 'verified',
            exercise_eligible: true,
            answer_key_snapshot: { option_index: 0 },
            source_reference: { source_id: 'src:listening' }
        }
    };
    const record = window.TrkiErrorBridge.createListeningNotebookError({ item, attempt });

    assert.equal(record.error_type, 'objective.mismatch');
    assert.equal(record.mode, 'trki_listening');
    assert.equal(record.expected_reference.answer, 'Читает');
    assert.equal(record.user_observation.selected_option, 'Спит');
    assert.equal(record.adaptive_eligible, false);
});

test('keeps analytics-only word-formation mappings neutral in Error Notebook', () => {
    const window = loadBridge();
    const exercise = createExercise({ error_mapping: { error_type: 'trki.word_formation', analytics_only: true } });

    const notebook = window.TrkiErrorBridge.createNotebookError({ exercise, attempt: createAttempt() });
    assert.equal(notebook.error_type, 'objective.mismatch');
    assert.equal(notebook.error_subtype, 'unclassified');
    const analytics = window.TrkiErrorBridge.createAnalyticsEvent({ exercise, attempt: createAttempt() });
    assert.equal(analytics.error_type, 'trki.word_formation');
    assert.equal(analytics.analytics_only, true);
});
