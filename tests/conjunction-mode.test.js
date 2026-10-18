import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();
const modeSource = fs.readFileSync(path.join(ROOT, 'js/conjunction-mode.js'), 'utf8');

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
            if (selector === '[data-conjunction-count]' && element.dataset.conjunctionCount) return true;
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
        exercise_id: 'conj-ex:test', content_version: '1.0', group_id: 'cause', group_label_tr: 'Sebep',
        sentence_ru: '___ автобус опоздал.', completed_sentence_ru: '___ автобус опоздал.',
        meaning_tr: 'Otobüs geç kaldı.', usage_note_tr: 'Sebep bildirir.',
        assessment_status: 'reviewed', accepted_option_ids: ['because'],
        options: [{ option_id: 'because', text_ru: 'поскольку' }, { option_id: 'but', text_ru: 'однако' }]
    };
    const attempts = [];
    const mode = new window.ConjunctionMode({
        document,
        repository: { getGroups: () => [{ id: 'cause', label_tr: 'Sebep' }], getExercises: () => [exercise], getContentVersion: () => '1.0' },
        attemptStore: { recordAttempt: attempt => ({ ...attempt, attempt_id: String(attempts.push(attempt)) }) },
        core: { evaluateChoice: (_exercise, optionId) => optionId === 'because' ? 'correct' : 'incorrect' }
    });
    return { document, mode, attempts };
}

function clickOption(document, optionId) {
    const container = document.getElementById('conjunctionsMode');
    const option = container.querySelectorAll('[data-option-id]').find(button => button.dataset.optionId === optionId);
    assert.ok(option, `option ${optionId} should be rendered`);
    option.click();
    return option;
}

test('passes the application exit handler to the mode for both active and summary exits', () => {
    const { document, mode } = createHarness();
    let closeCount = 0;

    mode.init({ onExit: () => { closeCount += 1; } });
    mode.startSession(1);
    document.getElementById('conjunctionExit').click();
    assert.equal(closeCount, 1);

    mode.startSession(1);
    clickOption(document, 'because');
    document.getElementById('conjunctionCheck').click();
    document.getElementById('conjunctionNext').click();
    document.getElementById('conjunctionSummaryExit').click();

    assert.equal(closeCount, 2);
});

test('allows selecting an option again after restarting a completed session', () => {
    const { document, mode } = createHarness();

    mode.init({ onExit: () => {} });
    mode.startSession(1);
    clickOption(document, 'because');
    document.getElementById('conjunctionCheck').click();
    document.getElementById('conjunctionNext').click();
    document.getElementById('conjunctionRestart').click();
    const selectedOption = clickOption(document, 'but');

    assert.equal(mode.state, 'active');
    assert.equal(mode.selectedOptionId, 'but');
    assert.equal(selectedOption.attributes['aria-pressed'], 'true');
    assert.equal(document.getElementById('conjunctionCheck').disabled, false);
});
