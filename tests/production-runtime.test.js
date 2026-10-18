import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

class FakeElement {
    constructor() {
        this.textContent = '';
        this.value = '';
        this.disabled = false;
        this.dataset = {};
        this.onclick = null;
        this.onkeydown = null;
        this.children = [];
        this.classList = {
            values: new Set(),
            add: name => this.classList.values.add(name),
            remove: name => this.classList.values.delete(name),
            toggle: (name, force) => {
                if (force === undefined ? !this.classList.values.has(name) : force) this.classList.values.add(name);
                else this.classList.values.delete(name);
            },
            contains: name => this.classList.values.has(name)
        };
    }

    focus() {}
    appendChild(child) { this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
}

function loadProductionMode({ exercises, windowApp = null, extraElements = [] }) {
    const source = fs.readFileSync(path.join(ROOT, 'js/production-mode.js'), 'utf8');
    const coreSource = fs.readFileSync(path.join(ROOT, 'js/production-core.js'), 'utf8');
    const hintSource = fs.readFileSync(path.join(ROOT, 'js/progressive-hint.js'), 'utf8');
    const elements = new Map([
        'productionPrompt', 'productionInput', 'productionSubmit', 'productionFeedback',
        'productionNext', 'productionProgress', 'productionStatus', 'productionHint',
        'productionHintTarget', 'productionExercisePanel', 'productionSummary',
        'productionSummaryDetails', 'productionSummaryRows', 'productionUnassistedRate', 'productionRestart', 'productionExit',
        ...extraElements
    ].map(id => [id, new FakeElement()]));
    const attempts = [];
    const legacyAnswerCalls = [];
    const notebookEvents = [];
    const exitCalls = [];
    const application = {
        shuffleArray: values => [...values],
        recordAnswer: (...args) => legacyAnswerCalls.push(args),
        closeMode: () => exitCalls.push('closed')
    };
    const window = {
        app: windowApp ?? application,
        vocabularyRepository: { getProductionExercises: () => exercises },
        learningProgressStore: { recordAttempt: attempt => attempts.push(attempt) },
        errorNotebookStore: { recordFromTypedRecall: event => notebookEvents.push(event) }
    };
    const document = {
        getElementById: id => elements.get(id) || null,
        createElement: () => new FakeElement()
    };
    vm.runInNewContext(coreSource, { window, globalThis: window, console }, { filename: 'production-core.js' });
    vm.runInNewContext(hintSource, { window, globalThis: window, console }, { filename: 'progressive-hint.js' });
    vm.runInNewContext(source, { window, globalThis: window, document, console, app: application }, { filename: 'production-mode.js' });
    return { mode: new window.ProductionMode(), elements, attempts, legacyAnswerCalls, notebookEvents, exitCalls, window };
}

function createExercise(overrides = {}) {
    return {
        exercise_id: 'exercise:lu:production:sense:production:target_word_sentence',
        lexical_unit_id: 'lu:production',
        sense_id: 'sense:production',
        skill: 'production',
        exercise_type: 'target_word_sentence',
        prompt: 'öğrenmek',
        target_form: 'учиться',
        entry_type: 'lemma',
        exercise_eligible: true,
        ...overrides
    };
}

test('records exact production completion without writing recognition or recall', () => {
    const { mode, elements, attempts, legacyAnswerCalls } = loadProductionMode({ exercises: [createExercise()] });
    mode.init(1);

    elements.get('productionInput').value = 'учиться';
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].skill, 'production');
    assert.equal(attempts[0].exercise_id, 'exercise:lu:production:sense:production:target_word_sentence');
    assert.equal(attempts[0].result, 'completed');
    assert.equal(legacyAnswerCalls.length, 0);
    assert.equal(elements.get('productionFeedback').dataset.result, 'completed');
    assert.match(elements.get('productionFeedback').textContent, /Hedef biçim yanıt metninde bulundu/u);
});

test('preserves uncertainty for an inflected or transformed non-exact answer', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'избежать' })]
    });
    mode.init(1);

    elements.get('productionInput').value = 'Я избежал этой ошибки.';
    mode.submitAnswer();

    assert.equal(attempts[0].result, 'target_not_detected');
    assert.equal(elements.get('productionFeedback').dataset.result, 'target_not_detected');
    assert.match(elements.get('productionFeedback').textContent, /otomatik metin taramasında bulunamadı/u);
    assert.equal(elements.get('productionFeedback').textContent.includes('kullanmadın'), false);
});

test('does not create automatic Error Notebook grammar events for production observations', () => {
    const { mode, elements, notebookEvents } = loadProductionMode({ exercises: [createExercise()] });
    mode.init(1);

    elements.get('productionInput').value = 'Я избежать ошибка.';
    mode.submitAnswer();

    assert.equal(notebookEvents.length, 0);
});

test('supports an eligible phrase target without converting it to a lemma', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({
            lexical_unit_id: 'lu:phrase',
            sense_id: 'sense:phrase',
            exercise_id: 'exercise:lu:phrase:sense:phrase:target_word_sentence',
            target_form: 'Мир тесен',
            entry_type: 'phrase'
        })]
    });
    mode.init(1);

    elements.get('productionInput').value = 'Мир тесен.';
    mode.submitAnswer();

    assert.equal(attempts[0].result, 'completed');
    assert.equal(attempts[0].target_form, 'Мир тесен');
});

test('constructs the selected 5, 10, or 20 item session without silent duplication', () => {
    const exercises = Array.from({ length: 20 }, (_, index) => createExercise({
        exercise_id: `exercise:${index}`,
        target_form: `слово${index}`
    }));

    for (const count of [5, 10, 20]) {
        const { mode, elements } = loadProductionMode({ exercises });
        mode.init(count);

        assert.equal(mode.exercises.length, count);
        assert.equal(elements.get('productionProgress').textContent, `1/${count}`);
        assert.equal(new Set(mode.exercises.map((exercise) => exercise.exercise_id)).size, count);
    }
});

test('reports an insufficient eligible pool instead of starting a shorter or duplicated session', () => {
    const exercises = [createExercise({ exercise_id: 'exercise:1' }), createExercise({ exercise_id: 'exercise:2' })];
    const { mode, elements } = loadProductionMode({ exercises });
    mode.init(5);

    assert.equal(mode.state, 'insufficient_pool');
    assert.equal(mode.exercises.length, 0);
    assert.match(elements.get('productionStatus').textContent, /5.*2/u);
    assert.equal(elements.get('productionSubmit').disabled, true);
});

test('deduplicates repeated exercise identities before checking the selected pool size', () => {
    const exercises = [
        createExercise({ exercise_id: 'exercise:same' }),
        createExercise({ exercise_id: 'exercise:same' }),
        createExercise({ exercise_id: 'exercise:other' })
    ];
    const { mode } = loadProductionMode({ exercises });
    mode.init(3);

    assert.equal(mode.state, 'insufficient_pool');
    assert.equal(mode.exercises.length, 0);
});

test('reveals one canonical character per click and persists assisted evidence', () => {
    const { mode, elements, attempts } = loadProductionMode({ exercises: [createExercise()] });
    mode.init(1);

    assert.equal(elements.get('productionHintTarget').textContent, '_______');
    assert.equal(typeof elements.get('productionHint').onclick, 'function');
    elements.get('productionHint').onclick();
    assert.equal(elements.get('productionHintTarget').textContent, 'у______');
    assert.equal(elements.get('productionHint').disabled, false);
    assert.equal(elements.get('productionInput').disabled, false);
    elements.get('productionHint').onclick();
    assert.equal(elements.get('productionHintTarget').textContent, 'уч_____');
    elements.get('productionInput').value = 'Я хочу учиться.';
    mode.submitAnswer();

    assert.equal(attempts[0].hint_used, true);
    assert.equal(attempts[0].hint_revealed_chars, 2);
    assert.equal(attempts[0].mastery_eligible, false);
    assert.equal(mode.state, 'summary');
});

test('stops at the full target and resets the hint on the next item and restart', () => {
    const exercises = [
        createExercise({ exercise_id: 'exercise:1', target_form: 'дом' }),
        createExercise({ exercise_id: 'exercise:2', target_form: 'мир' })
    ];
    const { mode, elements, attempts } = loadProductionMode({ exercises });
    mode.init(2);

    for (let press = 0; press < 6; press++) elements.get('productionHint').onclick();
    assert.equal(elements.get('productionHintTarget').textContent, 'дом');
    assert.equal(elements.get('productionHint').disabled, true);
    elements.get('productionInput').value = 'дом';
    mode.submitAnswer();
    assert.equal(attempts[0].hint_revealed_chars, 3);
    mode.nextExercise();
    assert.equal(elements.get('productionHintTarget').textContent, '___');
    assert.equal(mode.hintRevealedChars, 0);
    mode.restart();
    assert.equal(elements.get('productionHintTarget').textContent, '___');
    assert.equal(mode.hintRevealedChars, 0);
});

test('classifies all outcomes and replaces the final item with a truthful summary', () => {
    const exercises = [
        createExercise({ exercise_id: 'exercise:1', target_form: 'дом' }),
        createExercise({ exercise_id: 'exercise:2', target_form: 'книга' }),
        createExercise({ exercise_id: 'exercise:3', target_form: 'вода' }),
        createExercise({ exercise_id: 'exercise:4', target_form: 'друг' }),
        createExercise({ exercise_id: 'exercise:5', target_form: '' })
    ];
    const { mode, elements, attempts } = loadProductionMode({ exercises });
    mode.init(5);

    elements.get('productionInput').value = 'дом';
    mode.submitAnswer();
    elements.get('productionNext').onclick();

    elements.get('productionHint').onclick();
    elements.get('productionInput').value = 'книга';
    mode.submitAnswer();
    elements.get('productionNext').onclick();

    elements.get('productionInput').value = 'кошка';
    mode.submitAnswer();
    elements.get('productionNext').onclick();

    elements.get('productionInput').value = '';
    mode.submitAnswer();
    elements.get('productionNext').onclick();

    elements.get('productionInput').value = 'текст';
    mode.submitAnswer();

    assert.deepEqual(JSON.parse(JSON.stringify(mode.outcomes.map((outcome) => outcome.category))), [
        'target_detected_unassisted', 'target_detected_after_hint',
        'target_not_detected', 'empty_or_skipped', 'needs_review'
    ]);
    assert.equal(mode.state, 'summary');
    assert.equal(elements.get('productionExercisePanel').classList.contains('hidden'), true);
    assert.equal(elements.get('productionSummary').classList.contains('hidden'), false);
    assert.equal(elements.get('productionUnassistedRate').textContent, '1 / 5 — 20%');
    assert.deepEqual(elements.get('productionSummaryRows').children.map(row => row.textContent), [
        'Hedef ipucusuz kullanıldı: 1 / 5 — 20%',
        'Hedef ipucuyla kullanıldı: 1 / 5 — 20%',
        'Hedef bulunamadı: 1 / 5 — 20%',
        'Boş / geçildi: 1 / 5 — 20%',
        'Ek inceleme gerekli: 1 / 5 — 20%'
    ]);
    assert.doesNotMatch(elements.get('productionSummaryRows').children.map(row => row.textContent).join(' '), /doğruluk|accuracy|grammar score/iu);
    assert.equal(attempts.length, 5);
    assert.equal(attempts.reduce((sum, attempt) => sum + (attempt.hint_used ? 1 : 0), 0), 1);
    assert.equal(mode.outcomes.length, 5);
});

test('restart starts a fresh selected-size session and reload does not resume an incomplete item', () => {
    const exercises = Array.from({ length: 5 }, (_, index) => createExercise({
        exercise_id: `exercise:${index}`,
        target_form: `слово${index}`
    }));
    const first = loadProductionMode({ exercises });
    first.mode.init(5);
    first.elements.get('productionInput').value = 'слово0';
    first.mode.submitAnswer();
    first.elements.get('productionNext').onclick();
    first.elements.get('productionRestart').onclick();

    assert.equal(first.mode.state, 'active_unanswered');
    assert.equal(first.mode.currentIndex, 0);
    assert.equal(first.mode.outcomes.length, 0);

    const reloaded = loadProductionMode({ exercises });
    reloaded.mode.init(5);
    assert.equal(reloaded.mode.state, 'active_unanswered');
    assert.equal(reloaded.attempts.length, 0);
});

test('summary exit delegates to the normal app mode close path', () => {
    const { mode, elements, exitCalls } = loadProductionMode({ exercises: [createExercise()] });
    mode.init(1);
    elements.get('productionInput').value = 'учиться';
    mode.submitAnswer();
    elements.get('productionExit').onclick();

    assert.equal(mode.state, 'exited');
    assert.deepEqual(exitCalls, ['closed']);
});

test('summary exit skips the window.app DOM-name collision and uses the application instance', () => {
    const { mode, exitCalls } = loadProductionMode({ exercises: [], windowApp: { nodeType: 1, closeMode: undefined } });

    mode.exit();

    assert.deepEqual(exitCalls, ['closed']);
});

test('enforces writing 3 separate sentences when multiple inputs are present in production mode', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'учиться' })],
        extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);

    // 1) When only 1 or 2 sentences are provided, blocks submission
    elements.get('productionInput').value = 'Я люблю учиться.';
    elements.get('productionInput2').value = 'Он продолжает учиться.';
    elements.get('productionInput3').value = '';
    mode.submitAnswer();

    assert.equal(attempts.length, 0); // Not submitted yet
    assert.match(elements.get('productionFeedback').textContent, /3 ayrı cümlenin hepsini yazın/u);
    assert.equal(elements.get('productionInput').disabled, false);

    // 2) When duplicate sentences are provided, blocks submission
    elements.get('productionInput3').value = 'Я люблю учиться.';
    mode.submitAnswer();
    assert.equal(attempts.length, 0);
    assert.match(elements.get('productionFeedback').textContent, /birbirinden farklı/u);

    // 3) When 3 distinct sentences are provided, all using the target word
    elements.get('productionInput3').value = 'Мы хотим учиться вместе.';
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].result, 'completed');
    assert.match(elements.get('productionFeedback').textContent, /Hedef biçim yanıt metninde bulundu|hepsinde de hedef biçim/u);
    assert.equal(elements.get('productionInput').disabled, true);
    assert.equal(elements.get('productionInput2').disabled, true);
    assert.equal(elements.get('productionInput3').disabled, true);
});

test('detects target absence in specific sentences in 3-sentence production mode', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'учиться' })],
        extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);

    elements.get('productionInput').value = 'Я люблю учиться.';
    elements.get('productionInput2').value = 'Сегодня хорошая погода.'; // missing target
    elements.get('productionInput3').value = 'Мы будем учиться завтра.';
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].result, 'target_not_detected');
    assert.match(elements.get('productionFeedback').textContent, /2\. cümle/u);
});

test('handles all empty sentences as empty_answer in 3-sentence production mode', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'учиться' })],
        extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);

    elements.get('productionInput').value = '';
    elements.get('productionInput2').value = '   ';
    elements.get('productionInput3').value = '';
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].result, 'empty_answer');
    assert.match(elements.get('productionFeedback').textContent, /Yanıt boş olarak kaydedildi/u);
    assert.equal(elements.get('productionInput').disabled, true);
    assert.equal(elements.get('productionInput2').disabled, true);
    assert.equal(elements.get('productionInput3').disabled, true);
});

test('rejects sentences that are identical after normalization (punctuation/case differences)', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'учиться' })],
        extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);

    elements.get('productionInput').value = 'Я люблю учиться.';
    elements.get('productionInput2').value = 'я люблю учиться!'; // Same normalized
    elements.get('productionInput3').value = 'Мы хотим учиться.';
    mode.submitAnswer();

    assert.equal(attempts.length, 0);
    assert.match(elements.get('productionFeedback').textContent, /birbirinden farklı/u);
    assert.equal(elements.get('productionInput').disabled, false);
});

test('clarifies target presence without grammar or fluency claims and tracks hints in 3-sentence mode', () => {
    const { mode, elements, attempts } = loadProductionMode({
        exercises: [createExercise({ target_form: 'учиться' })],
        extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);

    // Use hint
    mode.revealTarget();
    assert.equal(mode.hintUsed, true);

    elements.get('productionInput').value = 'Я люблю учиться.';
    elements.get('productionInput2').value = 'Он продолжает учиться.';
    elements.get('productionInput3').value = 'Мы хотим учиться.';
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].result, 'completed');
    assert.equal(attempts[0].hint_used, true);
    assert.equal(attempts[0].mastery_eligible, false);
    assert.equal(attempts[0].outcome_category, 'target_detected_after_hint');

    const feedback = elements.get('productionFeedback').textContent;
    assert.match(feedback, /Hedef biçim yanıt metninde bulundu/u);
    assert.match(feedback, /zaman, kişi, görünüş veya cümlenin dil bilgisi doğruluğunu onaylamaz/u);
    assert.doesNotMatch(feedback, /Tebrikler/u);
});

function createAttestedExercise(targetForm = 'Учиться') {
    const artifact = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/production-verb-forms.v1.json'), 'utf8'));
    const record = artifact.records.find(item => item.target_form === targetForm);
    return createExercise({ lexical_unit_id: record.lexical_unit_id, sense_id: record.sense_ids[0],
        target_form: targetForm, verb_forms: { ...record, sense_id: record.sense_ids[0],
            data_version: artifact.data_version, source_revision: artifact.source.revision } });
}

test('evaluates three conjugated sentences independently and preserves assisted session evidence', () => {
    const { mode, elements, attempts, legacyAnswerCalls, notebookEvents } = loadProductionMode({
        exercises: [createAttestedExercise()], extraElements: ['productionInput2', 'productionInput3']
    });
    mode.init(1);
    mode.revealTarget();

    elements.get('productionInput').value = 'Я учусь каждый день.';
    elements.get('productionInput2').value = 'Она училась в школе.';
    elements.get('productionInput3').value = 'Мы учимся вместе.';
    mode.submitAnswer();
    mode.submitAnswer();

    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].result, 'completed');
    assert.equal(attempts[0].hint_revealed_chars, 1);
    assert.equal(attempts[0].mastery_eligible, false);
    assert.equal(attempts[0].target_observations.length, 3);
    assert.deepEqual(Array.from(attempts[0].target_observations, item => item.matched_surface), ['учусь', 'училась', 'учимся']);
    assert.ok(attempts[0].target_observations.every(item => item.match_type === 'verified_verb_form'));
    assert.match(elements.get('productionFeedback').textContent, /3\. cümle: Hedef fiilin doğrulanmış biçimi bulundu/u);
    assert.equal(mode.state, 'summary');
    assert.match(elements.get('productionSummaryRows').children[1].textContent, /1 \/ 1/u);
    assert.equal(legacyAnswerCalls.length, 0);
    assert.equal(notebookEvents.length, 0);
});

test('does not borrow a detected conjugation from another sentence', () => {
    const { mode, elements, attempts } = loadProductionMode({ exercises: [createAttestedExercise()],
        extraElements: ['productionInput2', 'productionInput3'] });
    mode.init(1);

    elements.get('productionInput').value = 'Я учусь каждый день.';
    elements.get('productionInput2').value = 'Она учит русский язык.';
    elements.get('productionInput3').value = 'Мы учимся вместе.';
    mode.submitAnswer();

    assert.equal(attempts[0].result, 'target_not_detected');
    assert.equal(attempts[0].target_observations[0].result, 'completed');
    assert.equal(attempts[0].target_observations[1].result, 'target_not_detected');
    assert.match(elements.get('productionFeedback').textContent, /2\. cümle: Hedef otomatik tanınamadı/u);
});

test('records unsupported verb sentences as needs_review and exposes their individual observations', () => {
    const artifact = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/production-verb-forms.v1.json'), 'utf8'));
    const record = artifact.records.find(item => item.verification_status === 'unavailable');
    const exercise = createAttestedExercise(record.target_form);
    const { mode, elements, attempts } = loadProductionMode({ exercises: [exercise],
        extraElements: ['productionInput2', 'productionInput3'] });
    mode.init(1);

    elements.get('productionInput').value = `Нужно ${record.target_form}.`;
    elements.get('productionInput2').value = 'Я написал письмо.';
    elements.get('productionInput3').value = 'Она читает книгу.';
    mode.submitAnswer();

    assert.equal(attempts[0].result, 'needs_review');
    assert.equal(attempts[0].target_observations[0].result, 'completed');
    assert.equal(attempts[0].target_observations[1].result, 'needs_review');
    assert.match(elements.get('productionFeedback').textContent, /biçim verisi yetersiz/u);
    assert.equal(mode.outcomes[0].category, 'needs_review');
});
