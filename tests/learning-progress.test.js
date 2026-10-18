import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    const writes = [];
    return {
        writes,
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => {
            writes.push(key);
            values.set(key, String(value));
        },
        getValue: key => values.get(key) ?? null
    };
}

function createStore(storage) {
    const source = fs.readFileSync(path.join(ROOT, 'js/learning-progress.js'), 'utf8');
    const window = {};
    vm.runInNewContext(source, { window, globalThis: window, console, Date }, { filename: 'learning-progress.js' });
    return new window.LearningProgressStore({
        storage,
        now: () => '2026-09-20T12:00:00.000Z',
        idFactory: () => 'event:fixed'
    });
}

test('keeps recognition and recall mastery independent under the new namespace', () => {
    const storage = createStorage({ stats: '{"legacy":true}' });
    const store = createStore(storage);

    store.recordAttempt({
        lexical_unit_id: 'lu:1',
        sense_id: 'sense:1',
        skill: 'recognition',
        exercise_type: 'flashcard',
        result: 'correct',
        user_answer: null,
        expected_answers: ['учиться']
    });
    store.recordAttempt({
        lexical_unit_id: 'lu:1',
        sense_id: 'sense:1',
        skill: 'recall',
        exercise_type: 'typed_recall',
        result: 'incorrect',
        user_answer: 'говорить',
        expected_answers: ['учиться']
    });

    assert.equal(store.getMastery({ lexicalUnitId: 'lu:1', senseId: 'sense:1', skill: 'recognition' }).correct, 1);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:1', senseId: 'sense:1', skill: 'recall' }).correct, 0);
    assert.equal(storage.getValue('stats'), '{"legacy":true}');
    assert.deepEqual([...new Set(storage.writes)], ['ru_tr_skill_progress_v1']);
});

test('stores a versioned attempt with all required fields', () => {
    const storage = createStorage();
    const store = createStore(storage);

    const event = store.recordAttempt({
        lexical_unit_id: 'lu:phrase',
        sense_id: 'sense:phrase',
        skill: 'recall',
        exercise_type: 'typed_recall',
        result: 'valid_other_sense',
        user_answer: 'дом',
        expected_answers: ['домой']
    });
    const snapshot = store.getSnapshot();

    assert.equal(snapshot.schema_version, 1);
    assert.equal(snapshot.namespace, 'ru_tr_skill_progress_v1');
    assert.deepEqual(
        Object.keys(event).sort(),
        ['event_id', 'expected_answers', 'exercise_type', 'lexical_unit_id', 'result', 'sense_id', 'skill', 'timestamp', 'user_answer'].sort()
    );
    assert.equal(snapshot.attempts.length, 1);
    assert.equal(snapshot.mastery['lu:phrase|sense:phrase|recall'].correct, 0);
});

test('reload-style store reconstruction keeps new skill progress without touching legacy data', () => {
    const storage = createStorage({ stats: '{"legacy":true}' });
    const firstStore = createStore(storage);

    firstStore.recordAttempt({
        lexical_unit_id: 'lu:reload',
        sense_id: 'sense:reload',
        skill: 'recall',
        exercise_type: 'typed_recall',
        result: 'correct',
        user_answer: 'учиться',
        expected_answers: ['учиться']
    });

    const reloadedStore = createStore(storage);

    assert.equal(reloadedStore.getSnapshot().attempts.length, 1);
    assert.equal(reloadedStore.getMastery({ lexicalUnitId: 'lu:reload', senseId: 'sense:reload', skill: 'recall' }).correct, 1);
    assert.equal(storage.getValue('stats'), '{"legacy":true}');
});

test('stores production events with target identity and isolated mastery counters', () => {
    const storage = createStorage({ stats: '{"legacy":true}' });
    const store = createStore(storage);

    const event = store.recordAttempt({
        event_id: 'event:production',
        exercise_id: 'exercise:lu:production:sense:production:target_word_sentence',
        lexical_unit_id: 'lu:production',
        sense_id: 'sense:production',
        skill: 'production',
        exercise_type: 'target_word_sentence',
        result: 'completed',
        timestamp: '2026-09-20T12:01:00.000Z',
        user_answer: 'Я хочу учиться.',
        target_form: 'учиться',
        expected_answers: ['учиться']
    });

    assert.equal(event.exercise_id, 'exercise:lu:production:sense:production:target_word_sentence');
    assert.equal(event.target_form, 'учиться');
    assert.equal(event.skill, 'production');
    assert.equal(event.result, 'completed');
    assert.equal(Object.hasOwn(event, 'grammatically_correct'), false);
    assert.equal(Object.hasOwn(event, 'successful_production'), false);
    const productionMastery = store.getMastery({ lexicalUnitId: 'lu:production', senseId: 'sense:production', skill: 'production' });
    assert.equal(productionMastery.completed, 1);
    assert.equal(productionMastery.correct, 0);
    assert.equal(productionMastery.incorrect, 0);
    assert.equal(Object.hasOwn(productionMastery, 'mastery_success'), false);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:production', senseId: 'sense:production', skill: 'recall' }).attempts, 0);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:production', senseId: 'sense:production', skill: 'recognition' }).attempts, 0);
    assert.equal(storage.getValue('stats'), '{"legacy":true}');
});

test('persists hinted Production observation without counting it as ordinary mastery evidence', () => {
    const storage = createStorage();
    const store = createStore(storage);

    const event = store.recordAttempt({
        exercise_id: 'exercise:hinted',
        lexical_unit_id: 'lu:hinted',
        sense_id: 'sense:hinted',
        skill: 'production',
        exercise_type: 'target_word_sentence',
        result: 'completed',
        timestamp: '2026-09-23T12:00:00.000Z',
        user_answer: 'Я хочу учиться.',
        target_form: 'учиться',
        hint_used: true,
        hint_revealed_chars: 2,
        mastery_eligible: false,
        outcome_category: 'target_detected_after_hint'
    });

    assert.equal(event.hint_used, true);
    assert.equal(event.hint_revealed_chars, 2);
    assert.equal(event.outcome_category, 'target_detected_after_hint');
    assert.equal(store.getSnapshot().attempts.length, 1);
    const mastery = store.getMastery({ lexicalUnitId: 'lu:hinted', senseId: 'sense:hinted', skill: 'production' });
    assert.equal(mastery.attempts, 0);
    assert.equal(mastery.completed, 0);
});

test('rejects invalid Production reveal counts and treats revealed characters as assisted', () => {
    const store = createStore(createStorage());
    const baseAttempt = {
        exercise_id: 'exercise:hint', lexical_unit_id: 'lu:hint', sense_id: 'sense:hint',
        skill: 'production', exercise_type: 'target_word_sentence', result: 'completed',
        target_form: 'дом', user_answer: 'дом'
    };

    assert.throws(() => store.recordAttempt({ ...baseAttempt, hint_revealed_chars: -1 }), /reveal count/u);
    const event = store.recordAttempt({ ...baseAttempt, hint_revealed_chars: 1 });

    assert.equal(event.hint_used, true);
    assert.equal(event.mastery_eligible, false);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:hint', senseId: 'sense:hint', skill: 'production' }).attempts, 0);
});

test('persists needs-review Production observations without requiring an unusable target form', () => {
    const store = createStore(createStorage());

    const event = store.recordAttempt({
        exercise_id: 'exercise:review',
        lexical_unit_id: 'lu:review',
        sense_id: 'sense:review',
        skill: 'production',
        exercise_type: 'target_word_sentence',
        result: 'needs_review',
        target_form: '',
        hint_used: false
    });

    assert.equal(event.result, 'needs_review');
    assert.equal(event.target_form, '');
    assert.equal(store.getSnapshot().attempts.length, 1);
});

test('persists non-completed production results without treating them as recognition or recall failures', () => {
    const storage = createStorage();
    const store = createStore(storage);
    const baseAttempt = {
        exercise_id: 'exercise:lu:uncertain:sense:uncertain:target_word_sentence',
        lexical_unit_id: 'lu:uncertain',
        sense_id: 'sense:uncertain',
        skill: 'production',
        exercise_type: 'target_word_sentence',
        target_form: 'избежать',
        expected_answers: ['избежать'],
        user_answer: 'Я избежал ошибки.'
    };

    store.recordAttempt({ ...baseAttempt, result: 'target_not_detected' });
    store.recordAttempt({ ...baseAttempt, result: 'empty_answer', user_answer: '' });
    const productionMastery = store.getMastery({ lexicalUnitId: 'lu:uncertain', senseId: 'sense:uncertain', skill: 'production' });

    assert.equal(productionMastery.target_not_detected, 1);
    assert.equal(productionMastery.empty_answer, 1);
    assert.equal(productionMastery.incorrect, 0);
    assert.equal(store.getSnapshot().attempts.length, 2);
});

test('stores hinted Recall evidence without incrementing ordinary Recall mastery', () => {
    const store = createStore(createStorage());
    const attempt = {
        lexical_unit_id: 'lu:hinted-recall', sense_id: 'sense:hinted-recall',
        skill: 'recall', exercise_type: 'typed_recall', result: 'correct',
        user_answer: 'дом', expected_answers: ['дом'], hint_used: true,
        hint_revealed_chars: 1, mastery_eligible: false
    };

    const event = store.recordAttempt(attempt);
    store.recordAttempt({ ...attempt, result: 'incorrect', user_answer: 'кот' });

    assert.equal(event.hint_used, true);
    assert.equal(event.hint_revealed_chars, 1);
    assert.equal(event.mastery_eligible, false);
    assert.equal(store.getSnapshot().attempts.length, 2);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:hinted-recall', senseId: 'sense:hinted-recall', skill: 'recall' }).attempts, 0);
});

test('rejects malformed Recall hint counts and preserves legacy unassisted events', () => {
    const store = createStore(createStorage());
    const attempt = {
        lexical_unit_id: 'lu:legacy-recall', sense_id: 'sense:legacy-recall', skill: 'recall',
        exercise_type: 'typed_recall', result: 'correct', user_answer: 'дом', expected_answers: ['дом']
    };

    assert.throws(() => store.recordAttempt({ ...attempt, hint_revealed_chars: -1 }), /reveal count/u);
    const legacy = store.recordAttempt(attempt);

    assert.equal(Object.hasOwn(legacy, 'hint_revealed_chars'), false);
    assert.equal(store.getMastery({ lexicalUnitId: 'lu:legacy-recall', senseId: 'sense:legacy-recall', skill: 'recall' }).correct, 1);
});

test('persists optional sentence observations across reload without producing Production correctness', () => {
    const storage = createStorage();
    const store = createStore(storage);
    const observation = { result: 'completed', matched_surface: 'учусь', match_type: 'verified_verb_form',
        form_data_version: 'production-verbs-v1-oc417150', form_source_revision: '417150' };

    const attempt = store.recordAttempt({ lexical_unit_id: 'lu:verb', sense_id: 'sense:verb', skill: 'production',
        exercise_type: 'target_word_sentence', exercise_id: 'exercise:verb', target_form: 'учиться',
        result: 'completed', target_observations: [observation, observation, observation] });
    const reloaded = createStore(storage);
    const mastery = reloaded.getMastery({ lexicalUnitId: 'lu:verb', senseId: 'sense:verb', skill: 'production' });

    assert.equal(attempt.target_observations.length, 3);
    assert.equal(reloaded.getSnapshot().attempts[0].target_observations[1].matched_surface, 'учусь');
    assert.equal(mastery.completed, 1);
    assert.equal(mastery.correct, 0);
    assert.equal(mastery.incorrect, 0);
    assert.equal('accuracy' in mastery, false);
});
