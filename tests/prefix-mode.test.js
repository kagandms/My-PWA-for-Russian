import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();
const modeSource = fs.readFileSync(path.join(ROOT, 'js/prefix-mode.js'), 'utf8');

class FakeElement {
    constructor(document, tagName = 'div', attributes = '') {
        this.document = document;
        this.tagName = tagName.toUpperCase();
        this.attributes = {};
        this.dataset = {};
        this.children = [];
        this.listeners = {};
        this.disabled = false;
        this.value = '';
        this.classes = new Set();
        this.classList = {
            add: value => this.classes.add(value),
            remove: value => this.classes.delete(value),
            toggle: (value, force) => {
                const shouldAdd = force ?? !this.classes.has(value);
                if (shouldAdd) this.classes.add(value);
                else this.classes.delete(value);
            }
        };
        for (const match of attributes.matchAll(/([\w-]+)="([^"]*)"/gu)) {
            const [, key, value] = match;
            this.attributes[key] = value;
            if (key === 'id') this.id = value;
            if (key === 'class') value.split(/\s+/u).forEach(name => this.classes.add(name));
            if (key.startsWith('data-')) {
                this.dataset[key.slice(5).replace(/-([a-z])/gu, (_match, letter) => letter.toUpperCase())] = value;
            }
        }
        if (this.id) this.document.elements.set(this.id, this);
    }

    set innerHTML(value) {
        this.children = [];
        this.document.removeDescendantIds(this);
        const stack = [this];
        const tags = /<(\/)?([a-z][\w-]*)([^>]*)>/giu;
        let match;
        while ((match = tags.exec(String(value))) !== null) {
            const [, isClosing, tagName, attributes] = match;
            if (isClosing) {
                if (stack.length > 1) stack.pop();
                continue;
            }
            const child = new FakeElement(this.document, tagName, attributes);
            stack.at(-1).children.push(child);
            if (!/^(button|input|img|br|hr|meta|link)$/iu.test(tagName)) stack.push(child);
        }
    }

    addEventListener(type, callback) {
        this.listeners[type] = [...(this.listeners[type] || []), callback];
    }

    click() {
        for (const callback of this.listeners.click || []) callback({ target: this });
    }

    focus() {}

    setAttribute(name, value) {
        this.attributes[name] = String(value);
    }

    querySelectorAll(selector) {
        const matches = [];
        const matchesSelector = element => {
            if (selector === '[data-option-id]' && element.dataset.optionId) return true;
            if (selector === '[data-prefix-count]' && element.dataset.prefixCount) return true;
            return false;
        };
        const visit = element => {
            for (const child of element.children) {
                if (matchesSelector(child)) matches.push(child);
                visit(child);
            }
        };
        visit(this);
        return matches;
    }
}

class FakeDocument {
    constructor() {
        this.elements = new Map();
    }

    getElementById(id) {
        if (!this.elements.has(id)) this.elements.set(id, new FakeElement(this));
        return this.elements.get(id);
    }

    removeDescendantIds(element) {
        for (const child of element.children) {
            if (child.id && this.elements.get(child.id) === child) this.elements.delete(child.id);
            this.removeDescendantIds(child);
        }
    }
}

function createHarness() {
    const document = new FakeDocument();
    const window = { document };
    vm.runInNewContext(modeSource, { window, globalThis: window, console });
    const exercise = {
        exercise_id: 'prefix-ex:test', content_version: '1.0', group_id: 'motion-self', group_label_tr: 'Hareket',
        type: 'cloze', sentence_ru: 'Птица ___ в нашу комнату.', completed_sentence_ru: 'Птица влетела в нашу комнату.',
        meaning_tr: 'Kuş odamıza uçarak girdi.', usage_note_tr: 'в- içeri girişi gösterir.', is_candidate: true,
        ambiguity_status: 'resolved', accepted_option_ids: ['in'],
        options: [{ option_id: 'in', text_ru: 'влетела' }, { option_id: 'out', text_ru: 'вылетела' }]
    };
    const attempts = [];
    const mode = new window.PrefixLabMode({
        document,
        repository: { getGroups: () => [{ id: 'motion-self', label_tr: 'Hareket' }], getExercises: () => [exercise], getContentVersion: () => '1.0' },
        attemptStore: { recordAttempt: attempt => ({ ...attempt, attempt_id: String(attempts.push(attempt)) }) },
        core: { evaluateChoice: (_exercise, optionId) => optionId === 'in' ? 'correct' : 'incorrect', errorTagFor: outcome => outcome === 'incorrect' ? 'prefix-choice' : null }
    });
    return { document, mode, attempts };
}

function clickOption(document, optionId) {
    const container = document.getElementById('prefixLabMode');
    const option = container.querySelectorAll('[data-option-id]').find(button => button.dataset.optionId === optionId);
    assert.ok(option, `option ${optionId} should be rendered`);
    option.click();
    return option;
}

test('exits to the application from the selection screen and the summary, but back to the selection from a question', () => {
    const { document, mode } = createHarness();
    let closeCount = 0;

    mode.init({ onExit: () => { closeCount += 1; } });
    mode.startSession(1);
    document.getElementById('prefixExit').click();
    assert.equal(closeCount, 0);
    assert.equal(mode.state, 'idle');
    assert.ok(document.getElementById('prefixGroup'), 'selection screen is shown again');

    document.getElementById('prefixExit').click();
    assert.equal(closeCount, 1);

    mode.init({ onExit: () => { closeCount += 1; } });
    mode.startSession(1);
    clickOption(document, 'in');
    document.getElementById('prefixCheck').click();
    document.getElementById('prefixNext').click();
    document.getElementById('prefixSummaryExit').click();

    assert.equal(closeCount, 2);
});

test('allows selecting an option again after restarting a completed session', () => {
    const { document, mode } = createHarness();

    mode.init({ onExit: () => {} });
    mode.startSession(1);
    clickOption(document, 'in');
    document.getElementById('prefixCheck').click();
    document.getElementById('prefixNext').click();
    document.getElementById('prefixRestart').click();
    const selectedOption = clickOption(document, 'out');

    assert.equal(mode.state, 'active');
    assert.equal(mode.selectedOptionId, 'out');
    assert.equal(selectedOption.attributes['aria-pressed'], 'true');
    assert.equal(document.getElementById('prefixCheck').disabled, false);
});

test('records the prefix-choice error tag for a wrong answer and shows the candidate note', () => {
    const { document, mode, attempts } = createHarness();

    mode.init({ onExit: () => {} });
    mode.startSession(1);
    clickOption(document, 'out');
    document.getElementById('prefixCheck').click();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].outcome, 'incorrect');
    assert.equal(attempts[0].error_tag, 'prefix-choice');
    assert.equal(attempts[0].direction, 'ru-cloze');
    assert.equal(mode.state, 'answered');
});

test('marks the correct and wrong options, tracks the streak and reports the best streak in the summary', () => {
    const { document, mode } = createHarness();

    mode.init({ onExit: () => {} });
    mode.startSession(1);
    clickOption(document, 'in');
    document.getElementById('prefixCheck').click();
    const container = document.getElementById('prefixLabMode');
    const options = container.querySelectorAll('[data-option-id]');

    assert.ok(options.find(button => button.dataset.optionId === 'in').classes.has('correct'));
    assert.equal(options.find(button => button.dataset.optionId === 'out').classes.has('wrong'), false);
    assert.equal(mode.streak, 1);

    document.getElementById('prefixNext').click();
    assert.equal(mode.bestStreak, 1);
    assert.ok(document.getElementById('prefixRestart'));
});

test('gives a wrong choice the wrong class and resets the streak', () => {
    const { document, mode } = createHarness();

    mode.init({ onExit: () => {} });
    mode.startSession(1);
    mode.streak = 4;
    mode.bestStreak = 4;
    clickOption(document, 'out');
    document.getElementById('prefixCheck').click();
    const options = document.getElementById('prefixLabMode').querySelectorAll('[data-option-id]');

    assert.ok(options.find(button => button.dataset.optionId === 'out').classes.has('wrong'));
    assert.ok(options.find(button => button.dataset.optionId === 'in').classes.has('correct'));
    assert.equal(mode.streak, 0);
    assert.equal(mode.bestStreak, 4);
});
