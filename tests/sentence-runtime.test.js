import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

// Load sources
const coreSource = fs.readFileSync(path.join(ROOT, 'js/sentence-core.js'), 'utf8');
const attemptStoreSource = fs.readFileSync(path.join(ROOT, 'js/sentence-attempt-store.js'), 'utf8');
const repositorySource = fs.readFileSync(path.join(ROOT, 'js/sentence-repository.js'), 'utf8');
const modeSource = fs.readFileSync(path.join(ROOT, 'js/sentence-mode.js'), 'utf8');

// Load fixtures
function getFreshFixture() {
    return JSON.parse(
        fs.readFileSync(path.join(ROOT, 'tests/fixtures/sentence-exercises.fixture.json'), 'utf8')
    );
}

function parseHTML(html, ownerDoc, parentEl = null) {
    const rootChildren = [];
    const stack = parentEl ? [parentEl] : [];
    const tokenRegex = /<(\/)?([a-z0-9-]+)([^>]*)>|([^<]+)/gi;
    let match;
    while ((match = tokenRegex.exec(html)) !== null) {
        const [full, isClosing, tagName, attrsStr, text] = match;
        if (text) {
            for (const s of stack) {
                s._text += text;
            }
            continue;
        }
        if (isClosing) {
            for (let i = stack.length - 1; i >= (parentEl ? 1 : 0); i--) {
                if (stack[i].tagName.toLowerCase() === tagName.toLowerCase()) {
                    stack.splice(i);
                    break;
                }
            }
        } else {
            for (const s of stack) {
                s._text += ' ';
            }
            const el = new FakeElement('', tagName);
            el.ownerDocument = ownerDoc;
            if (attrsStr) {
                const idM = attrsStr.match(/\bid=["']([^"']+)["']/i);
                if (idM) {
                    el.id = idM[1];
                    if (ownerDoc) ownerDoc.elements.set(el.id, el);
                }
                const clsM = attrsStr.match(/\bclass=["']([^"']+)["']/i);
                if (clsM) {
                    clsM[1].trim().split(/\s+/).forEach(c => el.classList.add(c));
                }
                const dataMs = attrsStr.matchAll(/\bdata-([a-z0-9-]+)=["']([^"']+)["']/gi);
                for (const dm of dataMs) {
                    const camel = dm[1].replace(/-([a-z])/g, (_, g) => g.toUpperCase());
                    el.dataset[camel] = dm[2];
                }
            }
            if (stack.length > 0) {
                stack[stack.length - 1].appendChild(el);
            } else {
                rootChildren.push(el);
            }
            const isVoid = /^(input|br|hr|img|meta|link)$/i.test(tagName) || attrsStr.endsWith('/');
            if (!isVoid) {
                stack.push(el);
            }
        }
    }
    return parentEl ? parentEl.children : rootChildren;
}

class FakeElement {
    constructor(id = '', tagName = 'div') {
        this.id = id;
        this.tagName = tagName.toUpperCase();
        this._rawHTML = '';
        this._text = '';
        this.children = [];
        this.dataset = {};
        this.listeners = {};
        this.classes = new Set();
        this.attributes = {};
        this.disabled = false;
        this.type = 'button';
        this.parentElement = null;
        this.classList = {
            add: (...cs) => cs.forEach(c => this.classes.add(c)),
            remove: (...cs) => cs.forEach(c => this.classes.delete(c)),
            contains: (c) => this.classes.has(c),
            toggle: (c, force) => {
                const add = force !== undefined ? force : !this.classes.has(c);
                if (add) this.classes.add(c); else this.classes.delete(c);
                return add;
            }
        };
        this.ownerDocument = null;
    }

    focus() {}

    get className() {
        return Array.from(this.classes).join(' ');
    }
    set className(val) {
        this.classes.clear();
        String(val || '').trim().split(/\s+/).forEach(c => { if (c) this.classes.add(c); });
    }

    appendChild(child) {
        child.parentElement = this;
        if (this.ownerDocument) child.ownerDocument = this.ownerDocument;
        this.children.push(child);
    }

    remove() {
        if (this.parentElement) {
            const idx = this.parentElement.children.indexOf(this);
            if (idx !== -1) this.parentElement.children.splice(idx, 1);
        }
    }

    setAttribute(name, value) {
        this.attributes[name] = String(value);
        if (name === 'id') {
            this.id = String(value);
            if (this.ownerDocument) this.ownerDocument.elements.set(this.id, this);
        } else if (name.startsWith('data-')) {
            const camel = name.slice(5).replace(/-([a-z])/g, (_, g) => g.toUpperCase());
            this.dataset[camel] = String(value);
        }
    }

    getAttribute(name) {
        return this.attributes[name] ?? null;
    }

    removeAttribute(name) {
        delete this.attributes[name];
    }

    get innerHTML() { return this._rawHTML; }
    set innerHTML(html) {
        this._rawHTML = String(html || '');
        this._text = '';
        this.children = [];
        if (!html) return;
        this.children = parseHTML(this._rawHTML, this.ownerDocument, this);
    }

    get textContent() {
        return this._text.replace(/\s+/g, ' ').trim();
    }
    set textContent(txt) {
        this._text = String(txt || '');
        this._rawHTML = this._text;
        this.children = [];
    }

    addEventListener(type, handler) {
        if (!this.listeners[type]) this.listeners[type] = [];
        this.listeners[type].push(handler);
    }

    dispatchEvent(event) {
        const handlers = this.listeners[event.type] || [];
        for (const h of handlers) h(event);
    }

    click() {
        this.dispatchEvent({ type: 'click', preventDefault() {}, target: this });
    }

    querySelector(selector) {
        const all = this.querySelectorAll(selector);
        return all.length > 0 ? all[0] : null;
    }

    querySelectorAll(selector) {
        const results = [];
        const matchElement = (el) => {
            if (selector.startsWith('.') && el.classList.contains(selector.slice(1))) {
                results.push(el);
            } else if (selector.startsWith('#') && el.id === selector.slice(1)) {
                results.push(el);
            } else if (selector.toLowerCase() === el.tagName.toLowerCase()) {
                results.push(el);
            }
            for (const child of el.children) matchElement(child);
        };
        for (const child of this.children) matchElement(child);
        return results;
    }
}

class FakeDocument {
    constructor() {
        this.elements = new Map();
        this.listeners = {};
        this.activeElement = null;
    }

    getElementById(id) {
        if (!this.elements.has(id)) {
            const el = new FakeElement(id);
            el.ownerDocument = this;
            this.elements.set(id, el);
        }
        return this.elements.get(id);
    }

    createElement(tagName) {
        const el = new FakeElement('', tagName);
        el.ownerDocument = this;
        return el;
    }

    addEventListener(type, handler) {
        if (!this.listeners[type]) this.listeners[type] = [];
        this.listeners[type].push(handler);
    }

    dispatchEvent(event) {
        const handlers = this.listeners[event.type] || [];
        for (const h of handlers) h(event);
    }
}

function createTestHarness(options = {}) {
    const fakeDoc = new FakeDocument();
    const container = fakeDoc.getElementById('sentencePracticeMode');

    const fakeWindow = {
        document: fakeDoc,
        console,
        Date,
        speechSynthesis: {
            speak: () => {}
        },
        SpeechSynthesisUtterance: function(text) { this.text = text; }
    };

    // Load modules in fakeWindow context
    new Function('window', 'globalThis', coreSource)(fakeWindow, fakeWindow);
    new Function('window', 'globalThis', attemptStoreSource)(fakeWindow, fakeWindow);
    new Function('window', 'globalThis', repositorySource)(fakeWindow, fakeWindow);
    new Function('window', 'globalThis', modeSource)(fakeWindow, fakeWindow);

    const recordedAttempts = [];
    const inMemoryStore = {
        recordAttempt: (att) => {
            const clone = JSON.parse(JSON.stringify(att));
            recordedAttempts.push(clone);
            return clone;
        },
        getAttempts: () => [...recordedAttempts]
    };
    const activeAttemptStore = options.attemptStore ?? inMemoryStore;

    let exited = false;
    const mode = new fakeWindow.SentenceMode({
        document: fakeDoc,
        window: fakeWindow,
        core: fakeWindow.SentenceCore,
        repository: options.repository ?? fakeWindow.sentenceRepository,
        attemptStore: activeAttemptStore,
        isFixtureHarness: options.isFixtureHarness === true,
        onExit: () => { exited = true; }
    });

    return {
        doc: fakeDoc,
        container,
        window: fakeWindow,
        mode,
        attemptStore: activeAttemptStore,
        getRecordedAttempts: () => [...recordedAttempts],
        getExited: () => exited
    };
}

test('displays honest empty state when repository has no exercises (production artifact default)', () => {
    const { mode, doc, container, getExited } = createTestHarness();

    // Init without exercises (empty repo)
    mode.init();

    assert.equal(mode.state, 'idle');
    assert.match(container.textContent, /Henüz onaylanmış alıştırma yok/u);
    mode.startDirection('tr->ru');
    const emptyCard = doc.getElementById('sentenceEmptyBack');
    assert.ok(emptyCard, 'empty state direction button should exist');
    const headerTitle = container.querySelector('h3');
    assert.equal(headerTitle?.textContent, 'Henüz Alıştırma Yok');

    // Return to direction selection, then exit
    emptyCard.click();
    assert.match(container.textContent, /Çalışma yönünü seçin/u);
    doc.getElementById('sentenceExitBtn').click();
    assert.equal(getExited(), true, 'onExit should be called on empty back button');
});

test('renders first exercise with direction badge, progress, audio control, and tiles from fixture', () => {
    const { mode, doc } = createTestHarness();
    const fixture = getFreshFixture();

    mode.init(fixture.exercises);

    assert.equal(mode.state, 'active');
    assert.equal(mode.currentIndex, 0);

    const progressEl = doc.getElementById('sentencePracticeMode').querySelector('.sentence-progress-badge');
    assert.equal(progressEl?.textContent, '1 / 2');

    const directionEl = doc.getElementById('sentencePracticeMode').querySelector('.sentence-direction-badge');
    assert.equal(directionEl?.textContent, 'Türkçe → Rusça');

    // Word bank should contain 4 tiles
    const bankEl = doc.getElementById('sentenceBank');
    const tiles = bankEl.querySelectorAll('.sentence-tile');
    assert.equal(tiles.length, 4);

    // Audio button exists
    const audioBtn = doc.getElementById('sentenceAudioBtn');
    assert.ok(audioBtn, 'audio button should exist');

    // Rack is empty initially
    const rackEl = doc.getElementById('sentenceRack');
    assert.equal(rackEl.querySelectorAll('.sentence-tile').length, 0);
});

test('lets the learner change direction and loads only exercises from that direction', () => {
    const { mode } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    mode.startDirection('ru->tr');

    assert.equal(mode.exercises.length, 1);
    assert.equal(mode.currentSession.direction, 'ru->tr');
    assert.equal(mode.currentSession.prompt, 'Они работают здесь.');
});

test('allows tile selection and return via clicks and updates rack/bank state', () => {
    const { mode, doc } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    const bankEl = doc.getElementById('sentenceBank');
    const rackEl = doc.getElementById('sentenceRack');

    // Click first tile in bank
    const firstTile = bankEl.querySelectorAll('.sentence-tile')[0];
    const tileId = firstTile.dataset.tileId;
    firstTile.click();

    // Now rack has 1 tile, bank has 3
    assert.equal(mode.currentSession.rack.length, 1);
    assert.equal(mode.currentSession.bank.length, 3);
    assert.equal(mode.currentSession.rack[0].tile_id, tileId);

    // Click the tile in the rack to return it
    const rackTile = rackEl.querySelectorAll('.sentence-tile')[0];
    rackTile.click();

    // Now rack has 0 tiles, bank has 4
    assert.equal(mode.currentSession.rack.length, 0);
    assert.equal(mode.currentSession.bank.length, 4);
});

test('clears the selected answer and makes every tile available again', () => {
    const { mode, doc } = createTestHarness();
    mode.init(getFreshFixture().exercises);
    const tile = doc.getElementById('sentenceBank').querySelectorAll('.sentence-tile')[0];
    tile.click();

    doc.getElementById('sentenceClearBtn').click();

    assert.equal(mode.currentSession.rack.length, 0);
    assert.equal(mode.currentSession.bank.length, 4);
});

test('evaluates accepted answer, displays success feedback, records attempt, and advances on Continue', () => {
    const { mode, doc, getRecordedAttempts } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Target tokens for exercise 1: "Мы", "учимся."
    const targetTokens = ['Мы', 'учимся.'];

    for (const token of targetTokens) {
        const bankEl = doc.getElementById('sentenceBank');
        const tileBtn = bankEl.querySelectorAll('.sentence-tile').find(b => b.textContent.includes(token));
        assert.ok(tileBtn, `token tile "${token}" should exist in bank`);
        tileBtn.click();
    }

    assert.equal(mode.currentSession.rack.length, 2);

    // Click check answer
    const checkBtn = doc.getElementById('sentenceCheckBtn');
    checkBtn.click();
    checkBtn.click();

    assert.equal(mode.state, 'answered');
    const feedbackEl = doc.getElementById('sentenceFeedback');
    assert.ok(feedbackEl.classList.contains('feedback-correct'));

    // Check attempt store recorded the attempt
    const attempts = getRecordedAttempts();
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].assessment, 'correct');
    assert.equal(attempts[0].outcome, 'accepted_reviewed_answer');
    assert.equal(attempts[0].is_completed, true);

    // Continue button advances to next exercise
    const continueBtn = doc.getElementById('sentenceContinueBtn');
    assert.ok(continueBtn, 'continue button should appear');
    continueBtn.click();

    assert.equal(mode.currentIndex, 1);
    assert.equal(mode.state, 'active');
    const progressEl = doc.getElementById('sentencePracticeMode').querySelector('.sentence-progress-badge');
    assert.equal(progressEl?.textContent, '2 / 2');
});

test('evaluates invalid distractor answer under reviewed constraint, displaying explanation', () => {
    const { mode, doc, getRecordedAttempts } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Select tokens violating agreement: "Мы", "учат"
    const tokens = ['Мы', 'учат'];
    for (const token of tokens) {
        const bankEl = doc.getElementById('sentenceBank');
        const tileBtn = bankEl.querySelectorAll('.sentence-tile').find(b => b.textContent.includes(token));
        assert.ok(tileBtn, `token tile "${token}" should exist`);
        tileBtn.click();
    }

    const checkBtn = doc.getElementById('sentenceCheckBtn');
    checkBtn.click();

    assert.equal(mode.state, 'answered');
    const feedbackEl = doc.getElementById('sentenceFeedback');
    assert.ok(feedbackEl.classList.contains('feedback-incorrect'));
    assert.match(feedbackEl.textContent, /Özne-yüklem uyumu/u);

    const attempts = getRecordedAttempts();
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].assessment, 'incorrect');
    assert.equal(attempts[0].outcome, 'objectively_invalid_under_exercise_constraints');
    assert.equal(attempts[0].is_completed, true);
});

test('evaluates unrecognized answer as undetermined without falsely marking it incorrect', () => {
    const { mode, doc, getRecordedAttempts } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Select tokens that do not match accepted sequence and do not trigger a forbidden rule:
    // e.g. "они", "учимся." (not accepted, and "учат" forbidden rule is not triggered)
    const tokens = ['они', 'учимся.'];
    for (const token of tokens) {
        const bankEl = doc.getElementById('sentenceBank');
        const tileBtn = bankEl.querySelectorAll('.sentence-tile').find(b => b.textContent.includes(token));
        assert.ok(tileBtn, `token tile "${token}" should exist`);
        tileBtn.click();
    }

    const checkBtn = doc.getElementById('sentenceCheckBtn');
    checkBtn.click();

    assert.equal(mode.state, 'answered');
    const feedbackEl = doc.getElementById('sentenceFeedback');
    assert.ok(feedbackEl.classList.contains('feedback-undetermined'));
    assert.match(feedbackEl.textContent, /Doğrulanmamış Yanıt/u);

    const attempts = getRecordedAttempts();
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].assessment, 'undetermined');
    assert.equal(attempts[0].outcome, 'unrecognized_answer_needs_review');
    assert.equal(attempts[0].is_completed, true);
});

test('handles skip interaction with truthful completion reporting', () => {
    const { mode, doc, getRecordedAttempts } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    const skipBtn = doc.getElementById('sentenceSkipBtn');
    skipBtn.click();

    assert.equal(mode.state, 'answered');
    const feedbackEl = doc.getElementById('sentenceFeedback');
    assert.ok(feedbackEl.classList.contains('feedback-skipped'));

    const attempts = getRecordedAttempts();
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].assessment, 'not_assessed');
    assert.equal(attempts[0].outcome, 'skipped');
    assert.equal(attempts[0].is_completed, true);
});

test('supports keyboard shortcuts (1-9 to select, Backspace to return, Enter to check/advance, Esc to skip)', () => {
    const { mode, doc } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Press '1' to select first bank tile
    doc.dispatchEvent({ type: 'keydown', key: '1', preventDefault() {} });
    assert.equal(mode.currentSession.rack.length, 1);

    // Press 'Backspace' to return it
    doc.dispatchEvent({ type: 'keydown', key: 'Backspace', preventDefault() {} });
    assert.equal(mode.currentSession.rack.length, 0);

    // Press 'Escape' to skip
    doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {} });
    assert.equal(mode.state, 'answered');

    // Press 'Enter' to continue to next exercise
    doc.dispatchEvent({ type: 'keydown', key: 'Enter', preventDefault() {} });
    assert.equal(mode.currentIndex, 1);
    assert.equal(mode.state, 'active');
});

test('fixture harness mode marks recorded attempts as is_fixture: true', () => {
    const memoryStoreAttempts = [];
    const inMemoryStore = {
        recordAttempt: (att) => {
            memoryStoreAttempts.push(att);
            return att;
        },
        getAttempts: () => memoryStoreAttempts
    };

    const { mode, doc } = createTestHarness({
        attemptStore: inMemoryStore,
        isFixtureHarness: true
    });

    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Skip exercise
    const skipBtn = doc.getElementById('sentenceSkipBtn');
    skipBtn.click();

    assert.equal(memoryStoreAttempts.length, 1);
    assert.equal(memoryStoreAttempts[0].is_fixture, true);
});

test('displays completion screen after finishing all exercises', () => {
    const { mode, doc } = createTestHarness();
    const fixture = getFreshFixture();
    mode.init(fixture.exercises);

    // Skip first exercise
    doc.getElementById('sentenceSkipBtn').click();
    doc.getElementById('sentenceContinueBtn').click();

    // Skip second exercise
    doc.getElementById('sentenceSkipBtn').click();
    doc.getElementById('sentenceContinueBtn').click();

    // Should now be completed
    assert.equal(mode.state, 'completed');
    const summaryCard = doc.getElementById('sentencePracticeMode').querySelector('.sentence-summary-card');
    assert.ok(summaryCard, 'summary card should be rendered');
    assert.match(summaryCard.textContent, /2 alıştırma/u);
});


test('application loads sentence controllers before starting navigation', () => {
    const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const scripts = [...index.matchAll(/<script src="([^"]+)"/gu)].map(match => match[1]);
    const applicationIndex = scripts.indexOf('js/app.js');

    for (const dependency of ['js/sentence-repository.js', 'js/sentence-mode.js', 'js/conjunction-mode.js']) {
        assert.ok(scripts.indexOf(dependency) < applicationIndex, `${dependency} must be ready when the application starts`);
    }
});

test('home sentence route opens direction selection and returns to the menu', () => {
    const harness = createTestHarness();
    harness.mode.onExit = null;
    harness.window.sentenceMode = harness.mode;
    const appSource = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
    const App = new Function('window', 'document', 'WORDS',
        appSource.replace('const app = new App();', 'return App;'))(harness.window, harness.doc, []);
    const application = Object.create(App.prototype);
    application.currentMode = null;
    application.updateStatsDisplay = () => {};

    application.openMode('sentencePractice');

    assert.equal(application.currentMode, 'sentencePractice');
    assert.match(harness.container.innerHTML, /Çalışma yönünü seçin/u);
    assert.equal(harness.doc.getElementById('mainMenu').classList.contains('hidden'), true);

    harness.mode.exit();

    assert.equal(application.currentMode, null);
    assert.equal(harness.doc.getElementById('mainMenu').classList.contains('hidden'), false);
    assert.equal(harness.container.classList.contains('hidden'), true);
});
