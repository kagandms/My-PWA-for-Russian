import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

class FakeElement {
    constructor() {
        this.textContent = '';
        this.value = '';
        this.disabled = false;
        this.dataset = {};
        this.onclick = null;
        this.classList = {
            values: new Set(),
            add: name => this.classList.values.add(name),
            remove: name => this.classList.values.delete(name),
            toggle: (name, force) => {
                if (force) this.classList.values.add(name);
                else this.classList.values.delete(name);
            },
            contains: name => this.classList.values.has(name)
        };
    }
    focus() {}
}

function loadMode(questions) {
    const values = new Map();
    const localStorage = {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value))
    };
    const elements = new Map([
        'typedRecallPrompt', 'typedRecallInput', 'typedRecallFeedback', 'typedRecallSubmit',
        'typedRecallNext', 'typedRecallProgress', 'typedRecallHint', 'typedRecallHintTarget'
    ].map(id => [id, new FakeElement()]));
    const document = { getElementById: id => elements.get(id) || null };
    const app = { shuffleArray: values => [...values], showCompletion() {} };
    const window = { app, localStorage, console, vocabularyRepository: { getTypedRecallQuestions: () => questions } };
    const context = { window, globalThis: window, document, app, console, Date, Math, structuredClone };
    for (const name of ['progressive-hint', 'typed-recall-core', 'learning-progress',
        'error-taxonomy', 'error-notebook-core', 'error-notebook', 'typed-recall']) {
        const source = fs.readFileSync(path.join(process.cwd(), `js/${name}.js`), 'utf8');
        vm.runInNewContext(source, context, { filename: `${name}.js` });
    }
    return { mode: window.typedRecallMode, elements, window };
}

function createQuestion(overrides = {}) {
    return {
        lexical_unit_id: 'lu:fixture:prompt', sense_id: 'sense:fixture:prompt',
        prompt: 'ev', accepted_answers: ['дом'], other_senses: [],
        verified_accepted_alternatives: [], ...overrides
    };
}

test('reveals one canonical character and persists assisted Recall without mastery', () => {
    const { mode, elements, window } = loadMode([createQuestion()]);
    mode.init(1);

    assert.equal(elements.get('typedRecallHintTarget').textContent, '___');
    assert.equal(typeof elements.get('typedRecallHint').onclick, 'function');
    elements.get('typedRecallHint').onclick();
    assert.equal(elements.get('typedRecallHintTarget').textContent, 'д__');
    assert.equal(elements.get('typedRecallInput').disabled, false);
    elements.get('typedRecallInput').value = 'дом';
    mode.submitAnswer();

    const attempt = window.learningProgressStore.getSnapshot().attempts[0];
    assert.equal(attempt.result, 'correct');
    assert.equal(attempt.hint_used, true);
    assert.equal(attempt.hint_revealed_chars, 1);
    assert.equal(attempt.mastery_eligible, false);
    assert.equal(window.learningProgressStore.getMastery({ lexicalUnitId: attempt.lexical_unit_id,
        senseId: attempt.sense_id, skill: 'recall' }).attempts, 0);
    assert.equal(window.errorNotebookStore.getErrors().length, 0);
});

test('accepts a fixture-only verified alternative without a false Error Notebook mismatch', () => {
    const question = createQuestion({
        prompt: 'örnek', accepted_answers: ['пример'],
        verified_accepted_alternatives: [{ answer: 'образец', lexical_unit_id: 'lu:fixture:answer',
            sense_id: 'sense:fixture:answer', record_id: 'accepted:fixture:1' }]
    });
    const { mode, elements, window } = loadMode([question]);
    mode.init(1);

    assert.equal(elements.get('typedRecallHintTarget').textContent, '______');
    elements.get('typedRecallInput').value = 'образец';
    mode.submitAnswer();

    const attempt = window.learningProgressStore.getSnapshot().attempts[0];
    assert.equal(attempt.result, 'correct');
    assert.deepEqual(Array.from(attempt.expected_answers), ['пример', 'образец']);
    assert.equal(window.errorNotebookStore.getErrors().length, 0);
    assert.equal(window.learningProgressStore.getMastery({ lexicalUnitId: question.lexical_unit_id,
        senseId: question.sense_id, skill: 'recall' }).correct, 1);
});

test('keeps an invalid answer as a neutral recall mismatch', () => {
    const { mode, elements, window } = loadMode([createQuestion()]);
    mode.init(1);

    elements.get('typedRecallInput').value = 'кошка';
    mode.submitAnswer();

    const error = window.errorNotebookStore.getErrors()[0];
    assert.equal(error.error_type, 'recall.mismatch');
    assert.equal(error.error_subtype, 'unclassified');
    assert.equal(window.learningProgressStore.getSnapshot().attempts[0].result, 'incorrect');
});

test('resets the canonical hint for the next question and a restarted session', () => {
    const questions = [createQuestion(), createQuestion({ lexical_unit_id: 'lu:fixture:second',
        sense_id: 'sense:fixture:second', accepted_answers: ['пример'] })];
    const { mode, elements } = loadMode(questions);
    mode.init(2);

    elements.get('typedRecallHint').onclick();
    elements.get('typedRecallInput').value = 'дом';
    mode.submitAnswer();
    mode.nextQuestion();

    assert.equal(elements.get('typedRecallHintTarget').textContent, '______');
    assert.equal(mode.hintRevealedChars, 0);
    assert.equal(elements.get('typedRecallInput').disabled, false);
    mode.init(2);
    assert.equal(elements.get('typedRecallHintTarget').textContent, '___');
    assert.equal(mode.hintRevealedChars, 0);
});

test('disables and clears the hint when a restarted session has no eligible question', () => {
    const { mode, elements, window } = loadMode([createQuestion()]);
    mode.init(1);
    elements.get('typedRecallHint').onclick();
    window.vocabularyRepository.getTypedRecallQuestions = () => [];

    mode.init(1);

    assert.equal(elements.get('typedRecallHint').disabled, true);
    assert.equal(elements.get('typedRecallHintTarget').textContent, '');
    assert.equal(elements.get('typedRecallHintTarget').classList.contains('hidden'), true);
});
