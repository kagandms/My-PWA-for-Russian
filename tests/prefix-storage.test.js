import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const code = fs.readFileSync(path.join(ROOT, 'js/prefix-attempt-store.js'), 'utf8');

class MockStorage {
    constructor() { this.values = new Map(); }
    getItem(key) { return this.values.get(key) ?? null; }
    setItem(key, value) { this.values.set(key, String(value)); }
}

function createStore(storage = new MockStorage()) {
    const scope = {};
    new Function('window', 'localStorage', code)(scope, storage);
    return new scope.PrefixLabAttemptStore({
        storage, inMemory: false, idFactory: () => 'attempt:1',
        now: () => '2026-12-17T00:00:00.000Z'
    });
}

test('persists direction, exercise version, choice, outcome, error tag, assistance and time', () => {
    const storage = new MockStorage();
    const store = createStore(storage);

    const attempt = store.recordAttempt({
        exercise_id: 'prefix-ex:meaning:войти', content_version: '1.0', direction: 'tr-ru-meaning',
        selected_option_id: 'выйти', outcome: 'incorrect', error_tag: 'prefix-choice', hint_used: true
    });

    assert.deepEqual(attempt, {
        attempt_id: 'attempt:1', direction: 'tr-ru-meaning', exercise_id: 'prefix-ex:meaning:войти',
        content_version: '1.0', selected_option_id: 'выйти', outcome: 'incorrect', error_tag: 'prefix-choice',
        assistance_level: 'hint', hint_used: true, timestamp: '2026-12-17T00:00:00.000Z'
    });
    assert.equal(JSON.parse(storage.getItem('ru_tr_prefix_attempts_v1')).attempts.length, 1);
});

test('does not double-record the same attempt id and keeps fixtures out of storage', () => {
    const storage = new MockStorage();
    const store = createStore(storage);
    const attempt = { attempt_id: 'stable', exercise_id: 'prefix-ex:1', content_version: '1', direction: 'ru-cloze', outcome: 'incorrect' };

    store.recordAttempt(attempt);
    store.recordAttempt(attempt);
    const fixture = store.recordAttempt({ ...attempt, attempt_id: 'fixture', exercise_id: 'fixture:1' });

    assert.equal(fixture, null);
    assert.equal(store.getAttempts().length, 1);
});

test('rejects an unknown direction or outcome', () => {
    const store = createStore();

    assert.throws(() => store.recordAttempt({ exercise_id: 'prefix-ex:1', content_version: '1', direction: 'tr->ru', outcome: 'correct' }), /Invalid prefix attempt/u);
    assert.throws(() => store.recordAttempt({ exercise_id: 'prefix-ex:1', content_version: '1', direction: 'ru-cloze', outcome: 'maybe' }), /Invalid prefix attempt/u);
});
