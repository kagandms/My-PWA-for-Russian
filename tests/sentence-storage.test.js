import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadAttemptStore(storage = null, inMemory = true) {
    const code = fs.readFileSync(path.join(ROOT, 'js/sentence-attempt-store.js'), 'utf8');
    const root = {};
    const fn = new Function('window', 'localStorage', code);
    fn(root, storage);
    return new root.SentenceAttemptStore({ storage, inMemory });
}

class MockStorage {
    constructor() {
        this.data = new Map();
    }
    getItem(k) { return this.data.has(k) ? this.data.get(k) : null; }
    setItem(k, v) { this.data.set(k, String(v)); }
    removeItem(k) { this.data.delete(k); }
    clear() { this.data.clear(); }
}

test('records sentence attempt with discriminated assessment states', () => {
    const store = loadAttemptStore();

    // 1. Correct
    const att1 = store.recordAttempt({
        exercise_id: 'sent:01',
        direction: 'tr->ru',
        outcome: 'accepted_reviewed_answer',
        assessment: 'correct',
        is_completed: true,
        user_tokens: ['Я', 'учусь']
    });
    assert.equal(att1.assessment, 'correct');
    assert.equal(att1.is_correct, true);

    // 2. Incorrect
    const att2 = store.recordAttempt({
        exercise_id: 'sent:02',
        direction: 'tr->ru',
        outcome: 'objectively_invalid_under_exercise_constraints',
        assessment: 'incorrect',
        is_completed: true,
        user_tokens: ['Я', 'учит']
    });
    assert.equal(att2.assessment, 'incorrect');
    assert.equal(att2.is_correct, false);

    // 3. Undetermined (unrecognized answer)
    const att3 = store.recordAttempt({
        exercise_id: 'sent:03',
        direction: 'tr->ru',
        outcome: 'unrecognized_answer_needs_review',
        assessment: 'undetermined',
        is_completed: true,
        user_tokens: ['Я', 'учу']
    });
    assert.equal(att3.assessment, 'undetermined');
    assert.equal(att3.is_correct, false);

    // 4. Not assessed (skipped)
    const att4 = store.recordAttempt({
        exercise_id: 'sent:04',
        direction: 'tr->ru',
        outcome: 'skipped',
        assessment: 'not_assessed',
        is_completed: true,
        user_tokens: []
    });
    assert.equal(att4.assessment, 'not_assessed');
    assert.equal(att4.is_correct, false);

    assert.equal(store.getAttempts().length, 4);
});

test('strictly excludes fixture attempts from production storage', () => {
    const storage = new MockStorage();
    const store = loadAttemptStore(storage, false);

    // Attempt with is_fixture: true
    const res1 = store.recordAttempt({
        is_fixture: true,
        exercise_id: 'sent:01',
        direction: 'tr->ru',
        outcome: 'accepted_reviewed_answer',
        assessment: 'correct'
    });
    assert.equal(res1, null);

    // Attempt with fixture: prefix
    const res2 = store.recordAttempt({
        exercise_id: 'fixture:sent:02',
        direction: 'tr->ru',
        outcome: 'accepted_reviewed_answer',
        assessment: 'correct'
    });
    assert.equal(res2, null);

    assert.equal(store.getAttempts().length, 0);
    assert.equal(storage.getItem('ru_tr_sentence_attempts_v1'), null);
});

test('prevents duplicate attempt records on repeated continue or double-click', () => {
    const store = loadAttemptStore();
    const fixedId = 'attempt:fixed-uuid-123';

    const first = store.recordAttempt({
        attempt_id: fixedId,
        exercise_id: 'sent:01',
        direction: 'tr->ru',
        outcome: 'accepted_reviewed_answer',
        assessment: 'correct'
    });

    const second = store.recordAttempt({
        attempt_id: fixedId,
        exercise_id: 'sent:01',
        direction: 'tr->ru',
        outcome: 'accepted_reviewed_answer',
        assessment: 'correct'
    });

    assert.equal(first.attempt_id, fixedId);
    assert.equal(second.attempt_id, fixedId);
    assert.equal(store.getAttempts().length, 1);
});

test('storage manager exports and imports ru_tr_sentence_attempts_v1 without loss', () => {
    const storageCode = fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8');
    const mockStorage = new MockStorage();
    const windowObj = {
        localStorage: mockStorage,
        WORDS: [],
        console
    };
    const fn = new Function('window', 'localStorage', 'console', storageCode);
    fn(windowObj, mockStorage, console);
    const mgr = windowObj.storageManager;

    // Put mock sentence attempts into storage
    const attempts = [{
        attempt_id: 'att-1',
        exercise_id: 'sent:01',
        direction: 'tr->ru',
        assessment: 'correct'
    }];
    mockStorage.setItem('ru_tr_sentence_attempts_v1', JSON.stringify({
        schema_version: 1,
        namespace: 'ru_tr_sentence_attempts_v1',
        attempts
    }));

    // Generate backup payload
    const backup = mgr.createUserDataSnapshot();
    assert(backup.data.ru_tr_sentence_attempts_v1);
    const parsedData = JSON.parse(backup.data.ru_tr_sentence_attempts_v1);
    assert.equal(parsedData.attempts.length, 1);

    // Clear and restore into new storage
    const newStorage = new MockStorage();
    const newWindow = { localStorage: newStorage, WORDS: [], console };
    fn(newWindow, newStorage, console);
    const importer = newWindow.storageManager;
    importer.applyImportedData(backup);

    const restoredRaw = newStorage.getItem('ru_tr_sentence_attempts_v1');
    assert(restoredRaw);
    const restored = JSON.parse(restoredRaw);
    assert.equal(restored.attempts[0].attempt_id, 'att-1');
});

test('loadSnapshot filters fixture and candidate attempts from storage', () => {
    const storage = new MockStorage();
    storage.setItem('ru_tr_sentence_attempts_v1', JSON.stringify({
        schema_version: 1,
        namespace: 'ru_tr_sentence_attempts_v1',
        attempts: [
            { attempt_id: 'a1', exercise_id: 'production:01', direction: 'tr->ru', assessment: 'correct' },
            { attempt_id: 'a2', exercise_id: 'fixture:test-sentence-01', direction: 'tr->ru', assessment: 'correct' },
            { attempt_id: 'a3', exercise_id: 'candidate:lu-01:sense-01', direction: 'tr->ru', assessment: 'correct' },
            { attempt_id: 'a4', is_fixture: true, exercise_id: 'production:02', direction: 'tr->ru', assessment: 'correct' }
        ]
    }));

    const store = loadAttemptStore(storage, false);
    const attempts = store.getAttempts();
    assert.equal(attempts.length, 1);
    assert.equal(attempts[0].attempt_id, 'a1');
    assert.equal(attempts[0].exercise_id, 'production:01');
});

test('backup import strips fixture and candidate attempts preventing pollution of learner history', () => {
    const storageCode = fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8');
    const storage = new MockStorage();
    const windowObj = { localStorage: storage, WORDS: [], console };
    const fn = new Function('window', 'localStorage', 'console', storageCode);
    fn(windowObj, storage, console);
    const mgr = windowObj.storageManager;

    const backupPayload = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        wordCount: 0,
        data: {
            ru_tr_sentence_attempts_v1: JSON.stringify({
                schema_version: 1,
                namespace: 'ru_tr_sentence_attempts_v1',
                attempts: [
                    { attempt_id: 'prod-1', exercise_id: 'production:real-ex-01', direction: 'tr->ru', assessment: 'correct' },
                    { attempt_id: 'fix-1', exercise_id: 'fixture:test-sentence-01', direction: 'tr->ru', assessment: 'correct' },
                    { attempt_id: 'fix-2', exercise_id: 'fixture:test-sentence-02', direction: 'ru->tr', assessment: 'not_assessed' },
                    { attempt_id: 'cand-1', exercise_id: 'candidate:lu-1c33:sense-f7af:02', direction: 'tr->ru', assessment: 'incorrect' },
                    { attempt_id: 'fix-3', is_fixture: true, exercise_id: 'any-id', direction: 'tr->ru', assessment: 'correct' }
                ]
            })
        }
    };

    mgr.applyImportedData(backupPayload);

    const raw = storage.getItem('ru_tr_sentence_attempts_v1');
    assert.ok(raw);
    const parsed = JSON.parse(raw);
    assert.equal(parsed.attempts.length, 1);
    assert.equal(parsed.attempts[0].attempt_id, 'prod-1');
    assert.equal(parsed.attempts[0].exercise_id, 'production:real-ex-01');
});
