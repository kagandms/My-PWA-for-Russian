import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function createElement(id) {
    const classes = new Set();
    return {
        id,
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: false,
        href: '',
        disabled: false,
        children: [],
        classList: {
            add(name) { classes.add(name); },
            remove(name) { classes.delete(name); },
            toggle(name, force) {
                const isEnabled = force ?? !classes.has(name);
                if (isEnabled) classes.add(name);
                else classes.delete(name);
                return isEnabled;
            },
            contains(name) { return classes.has(name); }
        },
        addEventListener(type, handler) { this[`on${type}`] = handler; },
        removeAttribute(name) { if (name === 'href') this.href = ''; },
        appendChild(child) { this.children.push(child); },
        focus() {}
    };
}

function loadMode({ exercises, attempts, profiles, notebook, sessionStore: providedSessionStore = null }) {
    const ids = [
        'trkiStartPanel', 'trkiExercisePanel', 'trkiCompletionPanel', 'trkiLevel', 'trkiSection', 'trkiStudyStart',
        'trkiExamStart', 'trkiStatus', 'trkiProgress', 'trkiTimer', 'trkiSectionLabel', 'trkiSourceMeta', 'trkiSourceLink', 'trkiPrompt', 'trkiPassage', 'trkiModeTitle',
        'trkiSessionChoice', 'trkiSessionChoiceMessage', 'trkiResumeSession', 'trkiSwitchSession',
        'trkiOptions', 'trkiWritingInput', 'trkiWritingMeta', 'trkiWritingCount', 'trkiSubmit', 'trkiPause', 'trkiFeedback', 'trkiNext', 'trkiSummary', 'trkiRestart'
    ];
    const elements = new Map(ids.map(id => [id, createElement(id)]));
    const document = {
        getElementById: id => elements.get(id) || null,
        createElement: tag => {
            const element = createElement(tag);
            element.tagName = tag;
            return element;
        }
    };
    const session = { session_id: 'session:trki:1', session_status: 'active', current_index: 0, planned_items: exercises };
    const sessionStore = providedSessionStore || {
        createSession: ({ planned_items }) => ({ ...session, planned_items }),
        getElapsedSeconds: () => 2,
        pause: () => ({ ...session, session_status: 'paused' }),
        resume: () => ({ ...session, session_status: 'active' }),
        complete: () => ({ ...session, session_status: 'completed' })
    };
    const window = {
        document,
        trkiRepository: {
            getAllExercises: () => exercises,
            getSourceCatalog: () => [],
            getObjectiveExercises: () => exercises.filter(exercise => exercise.exercise_eligible),
            getPracticeExercises: () => exercises.filter(exercise => !exercise.exercise_eligible)
        },
        trkiSessionStore: sessionStore,
        trkiAttemptStore: { recordAttempt: attempt => { attempts.push(attempt); return attempt; } },
        trkiProfileStore: { applyAttempt: attempt => profiles.push(attempt) },
        TrkiErrorBridge: { createNotebookError: ({ exercise, attempt }) => exercise.error_mapping ? { exercise, attempt } : null },
        errorNotebookStore: { recordError: error => notebook.push(error) },
        setInterval: () => 1,
        clearInterval() {}
    };
    const source = fs.readFileSync(path.join(ROOT, 'js/trki-mode.js'), 'utf8');
    vm.runInNewContext(source, { window, globalThis: window, document, console }, { filename: 'trki-mode.js' });
    return { window, elements };
}

function createObjective(overrides = {}) {
    return {
        exercise_id: 'trki:b1:grammar:1', level: 'B1', section: 'grammar', exercise_type: 'multiple_choice',
        prompt: 'У меня нет ___', options: ['времени', 'время'], answer_key: { option_index: 0 },
        source_reference: { source_id: 'src:test' }, verification_status: 'verified', exercise_eligible: true,
        scoring: { mode: 'objective', points: 1 }, error_mapping: { error_type: 'trki.grammar.case.genitive' },
        ...overrides
    };
}

function createWriting() {
    return {
        exercise_id: 'trki:b1:writing:1', level: 'B1', section: 'writing', exercise_type: 'writing_prompt',
        prompt: 'Опишите свой день.', source_reference: { source_id: 'src:test' }, verification_status: 'candidate',
        exercise_eligible: false, scoring: { mode: 'practice_only' }
    };
}

test('owner-published pilot questions appear in Study but never Exam and always record unscored practice', () => {
    const exercises = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/trki/exercises.v1.json'), 'utf8')).exercises;
    const published = exercises.filter(exercise => exercise.publication);
    const whole = loadMode({ exercises, attempts: [], profiles: [], notebook: [] }).window.trkiController;

    for (const level of ['B1', 'B2']) {
        const exam = whole.buildQueue(level, 'all', 'exam');
        assert.equal(exam.some(exercise => exercise.publication), false);
        assert.equal(exam.length, exercises.filter(exercise => exercise.level === level && (exercise.section === 'writing' || exercise.verification_status === 'verified' && exercise.exercise_eligible)).length);
    }
    for (const exercise of published) {
        const attempts = [], profiles = [], notebook = [];
        const { window, elements } = loadMode({ exercises: [exercise], attempts, profiles, notebook });
        window.trkiController.init();
        elements.get('trkiSection').value = exercise.section;
        elements.get('trkiStudyStart').onclick();
        elements.get('trkiOptions').children[exercise.answer_key.option_index].onclick();
        elements.get('trkiSubmit').onclick();
        assert.equal(attempts[0].score, null);
        for (const field of ['objective_scoreable', 'mastery_eligible', 'error_notebook_eligible', 'adaptive_eligible']) assert.equal(attempts[0][field], false);
        assert.equal(attempts[0].content_version, exercise.content_version);
        assert.equal(attempts[0].candidate_id, exercise.candidate_id);
        assert.match(elements.get('trkiFeedback').textContent, /İncelenen yanıt/u);
        assert.equal(notebook.length, 0);
    }
});

test('records a deterministic TRKI objective attempt and sends only mapped errors to Error Notebook', () => {
    const attempts = [];
    const profiles = [];
    const notebook = [];
    const { window, elements } = loadMode({ exercises: [createObjective()], attempts, profiles, notebook });
    window.trkiController.init();
    elements.get('trkiStudyStart').onclick();
    elements.get('trkiOptions').children[1].onclick();
    elements.get('trkiSubmit').onclick();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].scoring_status, 'scored');
    assert.equal(attempts[0].objective_scoreable, true);
    assert.equal(profiles.length, 1);
    assert.equal(notebook.length, 1);
    assert.match(elements.get('trkiSourceMeta').textContent, /src:test.*verified.*objective/u);
});

test('records writing as practice-only and does not create scoring or Error Notebook side effects', () => {
    const attempts = [];
    const profiles = [];
    const notebook = [];
    const { window, elements } = loadMode({ exercises: [createWriting()], attempts, profiles, notebook });
    window.trkiController.init();
    elements.get('trkiSection').value = 'writing';
    elements.get('trkiStudyStart').onclick();
    elements.get('trkiWritingInput').value = 'Сегодня я работал и читал.';
    elements.get('trkiWritingInput').oninput();
    elements.get('trkiSubmit').onclick();

    assert.equal(elements.get('trkiWritingCount').textContent, 'Kelime sayısı: 5');
    assert.equal(attempts[0].scoring_status, 'practice_only');
    assert.equal(attempts[0].score, null);
    assert.equal(attempts[0].mastery_eligible, false);
    assert.equal(attempts[0].adaptive_eligible, false);
    assert.equal(notebook.length, 0);
    assert.equal(profiles.length, 1);
});

test('scores an accepted alternative and shows only a catalogued official source link', () => {
    const attempts = [];
    const profiles = [];
    const notebook = [];
    const exercise = createObjective({ answer_key: { option_index: 0, accepted_option_indices: [0, 1] }, source_basis: [{ source_id: 'src:official:b1' }] });
    const { window, elements } = loadMode({ exercises: [exercise], attempts, profiles, notebook });
    window.trkiRepository.getSourceCatalog = () => [{
        source_id: 'src:official:b1', official_trki_provenance: true,
        url: 'https://www.pushkin.institute/certificates/trki/', title: 'ТРКИ'
    }];
    window.trkiController.init();
    elements.get('trkiStudyStart').onclick();
    elements.get('trkiOptions').children[1].onclick();
    elements.get('trkiSubmit').onclick();

    assert.equal(attempts[0].result, 'correct');
    assert.equal(attempts[0].score, 1);
    assert.equal(elements.get('trkiSourceLink').href, 'https://www.pushkin.institute/certificates/trki/');
});

test('disables pause for exam sessions', () => {
    const { window, elements } = loadMode({ exercises: [createObjective()], attempts: [], profiles: [], notebook: [] });
    window.trkiController.init();
    elements.get('trkiExamStart').onclick();

    assert.equal(elements.get('trkiPause').disabled, true);
    assert.equal(elements.get('trkiTimer').textContent, 'Süre: 00:02');
});

test('TRKI Test section includes only Grammar and Lexicon exercises', () => {
    const exercises = [
        createObjective(),
        createObjective({ exercise_id: 'trki:b1:lexicon:1', section: 'lexicon' }),
        createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' }),
        createWriting()
    ];
    const { window } = loadMode({ exercises, attempts: [], profiles: [], notebook: [] });

    const queue = window.trkiController.buildQueue('B1', 'objective', 'exam');

    assert.deepEqual(queue.map((exercise) => exercise.section), ['grammar', 'lexicon']);
    assert.equal(queue.every((exercise) => exercise.verification_status === 'verified' && exercise.exercise_eligible), true);
});

test('keeps exam feedback neutral until the session is completed', () => {
    const { window, elements } = loadMode({ exercises: [createObjective()], attempts: [], profiles: [], notebook: [] });
    window.trkiController.init();
    elements.get('trkiExamStart').onclick();
    elements.get('trkiOptions').children[1].onclick();
    elements.get('trkiSubmit').onclick();

    assert.match(elements.get('trkiFeedback').textContent, /Yanıt kaydedildi/u);
    assert.doesNotMatch(elements.get('trkiFeedback').textContent, /Doğru seçenek/u);
    assert.doesNotMatch(elements.get('trkiFeedback').textContent, /времени/u);
});

test('requires an explicit choice before leaving an active section and preserves its attempt history', () => {
    const reading = createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' });
    const writing = createWriting();
    const sessions = [];
    const sessionStore = {
        createSession(plan) {
            const session = { ...plan, session_id: `session:${sessions.length + 1}`, session_status: 'active', current_index: 0 };
            sessions.push(session);
            return session;
        },
        getActiveSession() { return sessions.find(session => ['active', 'paused'].includes(session.session_status)) || null; },
        abandon(sessionId) {
            const session = sessions.find(item => item.session_id === sessionId);
            session.session_status = 'abandoned';
            return session;
        },
        getElapsedSeconds: () => 2
    };
    const { window, elements } = loadMode({ exercises: [reading, writing], attempts: [], profiles: [], notebook: [], sessionStore });
    window.trkiController.init();
    elements.get('trkiSection').value = 'reading';
    window.trkiController.start('study');
    elements.get('trkiSection').value = 'writing';
    window.trkiController.start('study');

    assert.equal(elements.get('trkiSessionChoice').hidden, false);
    assert.match(elements.get('trkiSessionChoiceMessage').textContent, /Reading.*Writing/u);
    assert.equal(window.trkiController.getCurrentExercise().section, 'reading');

    elements.get('trkiSwitchSession').onclick();

    assert.equal(sessions[0].session_status, 'abandoned');
    assert.equal(window.trkiController.getCurrentExercise().section, 'writing');
    assert.equal(elements.get('trkiModeTitle').textContent, 'TRKI · Writing');
});

test('resumes the actual section and updates the title when that choice is selected', () => {
    const reading = createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' });
    const sessions = [];
    const sessionStore = {
        createSession(plan) {
            const session = { ...plan, session_id: `session:${sessions.length + 1}`, session_status: 'active', current_index: 0 };
            sessions.push(session);
            return session;
        },
        getActiveSession() { return sessions.find(session => ['active', 'paused'].includes(session.session_status)) || null; },
        abandon(sessionId) { sessions.find(item => item.session_id === sessionId).session_status = 'abandoned'; },
        getElapsedSeconds: () => 2
    };
    const { window, elements } = loadMode({ exercises: [reading, createWriting()], attempts: [], profiles: [], notebook: [], sessionStore });
    window.trkiController.init();
    elements.get('trkiSection').value = 'reading';
    window.trkiController.start('study');
    elements.get('trkiSection').value = 'writing';
    window.trkiController.start('study');

    elements.get('trkiResumeSession').onclick();

    assert.equal(elements.get('trkiSection').value, 'reading');
    assert.equal(elements.get('trkiModeTitle').textContent, 'TRKI · Reading');
    assert.equal(window.trkiController.getCurrentExercise().section, 'reading');
});

test('clears a pending switch choice when navigation reinitializes TRKI', () => {
    const writing = createWriting();
    const reading = createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' });
    const sessions = [];
    const sessionStore = {
        createSession(plan) {
            const session = { ...plan, session_id: `session:${sessions.length + 1}`, session_status: 'active', current_index: 0 };
            sessions.push(session);
            return session;
        },
        getActiveSession() { return sessions.find(session => ['active', 'paused'].includes(session.session_status)) || null; },
        abandon(sessionId) { sessions.find(item => item.session_id === sessionId).session_status = 'abandoned'; },
        getElapsedSeconds: () => 2
    };
    const { window, elements } = loadMode({ exercises: [writing, reading, createObjective()], attempts: [], profiles: [], notebook: [], sessionStore });
    window.trkiController.init();
    elements.get('trkiSection').value = 'writing';
    window.trkiController.start('study');
    elements.get('trkiSection').value = 'reading';
    window.trkiController.start('study');

    elements.get('trkiSection').value = 'objective';
    window.trkiController.init();
    elements.get('trkiSwitchSession').onclick();

    assert.equal(sessions[0].session_status, 'active');
    assert.equal(window.trkiController.pendingSessionChoice, null);
    assert.equal(elements.get('trkiSessionChoice').hidden, true);
});

test('validates the selected destination before abandoning the current session', () => {
    const writing = createWriting();
    const reading = createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' });
    const exercises = [writing, reading, createObjective()];
    const sessions = [];
    const sessionStore = {
        createSession(plan) {
            const session = { ...plan, session_id: `session:${sessions.length + 1}`, session_status: 'active', current_index: 0 };
            sessions.push(session);
            return session;
        },
        getActiveSession() { return sessions.find(session => ['active', 'paused'].includes(session.session_status)) || null; },
        abandon(sessionId) { sessions.find(item => item.session_id === sessionId).session_status = 'abandoned'; },
        getElapsedSeconds: () => 2
    };
    const { window, elements } = loadMode({ exercises, attempts: [], profiles: [], notebook: [], sessionStore });
    window.trkiController.init();
    elements.get('trkiSection').value = 'writing';
    window.trkiController.start('study');
    elements.get('trkiSection').value = 'reading';
    window.trkiController.start('study');
    elements.get('trkiSection').value = 'objective';
    elements.get('trkiSwitchSession').onclick();

    assert.equal(sessions[0].session_status, 'active');
    assert.equal(window.trkiController.pendingSessionChoice.requested.section, 'objective');
    assert.match(elements.get('trkiSessionChoiceMessage').textContent, /TRKI Test/u);
});

test('resumes a paused session before rendering it as active and recording an answer', () => {
    const exercise = createObjective({ exercise_id: 'trki:b1:reading:1', section: 'reading' });
    const session = {
        session_id: 'session:paused:1',
        mode: 'study',
        level: 'B1',
        section: 'reading',
        session_status: 'paused',
        planned_items: [{ exercise_id: exercise.exercise_id }],
        current_index: 0
    };
    const sessionStore = {
        getActiveSession: () => session,
        resume(sessionId) {
            assert.equal(sessionId, session.session_id);
            session.session_status = 'active';
            return { ...session };
        },
        completeItem(sessionId, exerciseId) {
            assert.equal(sessionId, session.session_id);
            assert.equal(exerciseId, exercise.exercise_id);
            assert.equal(session.session_status, 'active');
            session.session_status = 'completed';
            return { ...session, current_index: 1 };
        },
        getElapsedSeconds: () => 2
    };
    const { window, elements } = loadMode({ exercises: [exercise], attempts: [], profiles: [], notebook: [], sessionStore });
    window.trkiController.init();
    elements.get('trkiSection').value = 'writing';
    window.trkiController.start('study');
    elements.get('trkiResumeSession').onclick();
    elements.get('trkiOptions').children[1].onclick();
    elements.get('trkiSubmit').onclick();
    elements.get('trkiNext').onclick();

    assert.equal(window.trkiController.session.session_status, 'completed');
    assert.equal(session.session_status, 'completed');
    assert.equal(elements.get('trkiCompletionPanel').classList.contains('hidden'), false);
});
