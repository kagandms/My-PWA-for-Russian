import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function createElement() {
    return {
        textContent: '',
        innerHTML: '',
        classList: { add() {}, remove() {}, toggle() {} },
        dataset: {}
    };
}

async function answerQuiz(word, isCorrect = false) {
    const notebookEvents = [];
    const elements = new Map();
    const window = {
        errorNotebookStore: { recordError: event => notebookEvents.push(event) }
    };
    const app = {
        recordAnswer() {},
        showSnackbar: async () => undefined,
        showCompletion() {}
    };
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, createElement());
            return elements.get(id);
        },
        querySelectorAll() {
            return [{ classList: { add() {} }, dataset: {} }];
        }
    };
    const context = { window, globalThis: window, document, app, console, Date, Math, structuredClone };
    for (const file of ['js/error-taxonomy.js', 'js/error-notebook-core.js', 'js/quiz.js']) {
        vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), context, { filename: file });
    }
    const mode = window.quizMode;
    mode.words = [word];
    await mode.selectOption({
        dataset: { correct: String(isCorrect) },
        classList: { add() {} },
        textContent: 'oda'
    }, word);
    return notebookEvents;
}

test('records verified Quiz wrong answers as neutral objective observations', async () => {
    const events = await answerQuiz({
        id: 17,
        lexicalUnitId: 'lu:17',
        senseIds: ['sense:17'],
        identityStatus: 'matched',
        sourceLineNumber: 31,
        russian: 'дом',
        turkish: 'ev'
    });

    assert.equal(events.length, 1);
    assert.equal(events[0].error_type, 'objective.mismatch');
    assert.equal(events[0].mode, 'quiz');
    assert.equal(events[0].lexical_unit_id, 'lu:17');
    assert.equal(events[0].sense_id, 'sense:17');
    assert.equal(events[0].expected_reference.answer, 'ev');
    assert.equal(events[0].user_observation.answer, 'oda');
    assert.equal(events[0].adaptive_eligible, false);
});

test('does not record Quiz errors when canonical identity mapping is ambiguous', async () => {
    const events = await answerQuiz({
        id: 18,
        lexicalUnitId: 'lu:18',
        senseIds: ['sense:18', 'sense:19'],
        identityStatus: 'ambiguous',
        russian: 'мир',
        turkish: 'dünya'
    });

    assert.equal(events.length, 0);
});

test('does not record a Quiz Error Notebook event for a correct answer', async () => {
    const events = await answerQuiz({
        id: 19,
        lexicalUnitId: 'lu:19',
        senseIds: ['sense:19'],
        identityStatus: 'matched',
        sourceLineNumber: 32,
        russian: 'дом',
        turkish: 'ev'
    }, true);

    assert.equal(events.length, 0);
});
