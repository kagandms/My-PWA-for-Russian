import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');

function loadSentenceCore() {
    const code = fs.readFileSync(path.join(ROOT, 'js/sentence-core.js'), 'utf8');
    const root = {};
    const fn = new Function('window', code);
    fn(root);
    return root.SentenceCore;
}

test('normalizes Turkish text preserving dotted and undotted I correctly', () => {
    const core = loadSentenceCore();
    // Turkish capital I -> small dotless ı; capital İ -> small dotted i
    assert.equal(core.normalizeToken('IŞIK', 'tr'), 'ışık');
    assert.equal(core.normalizeToken('İSTANBUL', 'tr'), 'istanbul');
    assert.equal(core.normalizeToken('kitap.', 'tr'), 'kitap');
    assert.equal(core.normalizeToken('«merhaba»', 'tr'), 'merhaba');
});

test('normalizes Russian text unifying ё to е and stripping edge punctuation while preserving inner hyphens', () => {
    const core = loadSentenceCore();
    assert.equal(core.normalizeToken('Ещё', 'ru'), 'еще');
    assert.equal(core.normalizeToken('«Привет!»', 'ru'), 'привет!'); // edge quotes stripped, exclamation preserved
    assert.equal(core.normalizeToken('по-русски', 'ru'), 'по-русски');
    assert.equal(core.normalizeToken('во-первых,', 'ru'), 'во-первых');
});

test('creates exercise session with distinct tile IDs for duplicate identical tokens', () => {
    const core = loadSentenceCore();
    // Sentence with repeated token: "Он сказал, что он придёт"
    const session = core.createExerciseSession({
        exercise_id: 'ex-01',
        direction: 'tr->ru',
        prompt: 'Geleceğini söyledi.',
        target_tokens: ['Он', 'сказал', 'что', 'он', 'придёт'],
        accepted_token_sequences: [['Он', 'сказал', 'что', 'он', 'придёт']],
        distractors: ['она'],
        rng: () => 0.5 // deterministic shuffle
    });

    assert.equal(session.bank.length, 6);
    const onTiles = session.bank.filter(t => t.token.toLowerCase() === 'он');
    assert.equal(onTiles.length, 2);
    assert.notEqual(onTiles[0].tile_id, onTiles[1].tile_id);
});

test('moves tiles between bank and rack correctly without affecting other tiles', () => {
    const core = loadSentenceCore();
    let session = core.createExerciseSession({
        exercise_id: 'ex-02',
        direction: 'tr->ru',
        prompt: 'Biz öğreniyoruz.',
        target_tokens: ['Мы', 'учимся'],
        distractors: ['они'],
        rng: () => 0
    });

    const tile1 = session.bank[0];
    const tile2 = session.bank[1];

    // Select first tile
    session = core.selectTile(session, tile1.tile_id);
    assert.equal(session.rack.length, 1);
    assert.equal(session.rack[0].tile_id, tile1.tile_id);
    assert.equal(session.bank.length, 2);

    // Select second tile
    session = core.selectTile(session, tile2.tile_id);
    assert.equal(session.rack.length, 2);
    assert.equal(session.bank.length, 1);

    // Return first tile from rack
    session = core.returnTile(session, tile1.tile_id);
    assert.equal(session.rack.length, 1);
    assert.equal(session.rack[0].tile_id, tile2.tile_id);
    assert.equal(session.bank.length, 2);
    assert(session.bank.some(t => t.tile_id === tile1.tile_id));

    // Clear rack returns everything to bank
    session = core.clearRack(session);
    assert.equal(session.rack.length, 0);
    assert.equal(session.bank.length, 3);
});

test('reorders rack tiles correctly', () => {
    const core = loadSentenceCore();
    let session = core.createExerciseSession({
        exercise_id: 'ex-03',
        target_tokens: ['A', 'B', 'C'],
        rng: () => 0
    });

    // Find tiles by token and select in order A, B, C
    for (const char of ['A', 'B', 'C']) {
        const tile = session.bank.find(t => t.token === char);
        session = core.selectTile(session, tile.tile_id);
    }

    const initialOrder = session.rack.map(t => t.token);
    assert.deepEqual(initialOrder, ['A', 'B', 'C']);

    // Move 'A' (index 0) to index 2
    session = core.reorderRack(session, 0, 2);
    assert.deepEqual(session.rack.map(t => t.token), ['B', 'C', 'A']);
});

test('evaluates accepted reviewed answers as correct with positive assessment', () => {
    const core = loadSentenceCore();
    let session = core.createExerciseSession({
        exercise_id: 'ex-04',
        direction: 'tr->ru',
        prompt: 'Bugün çok çalıştık.',
        target_tokens: ['Сегодня', 'мы', 'много', 'работали'],
        accepted_token_sequences: [
            ['Сегодня', 'мы', 'много', 'работали'],
            ['Мы', 'сегодня', 'много', 'работали']
        ],
        rng: () => 0
    });

    // Helper to select tile by matching token case-insensitively
    const selectByToken = (tok) => {
        const tile = session.bank.find(t => t.token.toLowerCase() === tok.toLowerCase());
        session = core.selectTile(session, tile.tile_id);
    };

    // Construct primary sequence
    for (const tok of ['Сегодня', 'мы', 'много', 'работали']) {
        selectByToken(tok);
    }

    const evalResult = core.evaluateRack(session);
    assert.equal(evalResult.outcome, 'accepted_reviewed_answer');
    assert.equal(evalResult.assessment, 'correct');
    assert.equal(evalResult.is_correct, true);

    // Construct accepted alternative sequence
    session = core.clearRack(session);
    for (const tok of ['Мы', 'сегодня', 'много', 'работали']) {
        selectByToken(tok);
    }
    const evalResultAlt = core.evaluateRack(session);
    assert.equal(evalResultAlt.outcome, 'accepted_reviewed_answer');
    assert.equal(evalResultAlt.assessment, 'correct');
});

test('evaluates objectively invalid answer when an explicit reviewed constraint is violated', () => {
    const core = loadSentenceCore();
    let session = core.createExerciseSession({
        exercise_id: 'ex-05',
        direction: 'tr->ru',
        prompt: 'Moskova’ya gidecek.',
        target_tokens: ['Он', 'поедет', 'в', 'Москву'],
        accepted_token_sequences: [['Он', 'поедет', 'в', 'Москву']],
        distractors: ['Москве'],
        constraints: [
            {
                type: 'forbidden_token',
                token: 'Москве',
                constraint_id: 'c-acc-prep',
                description: 'Yönelme belirten gitmek fiili ile "в + İsmin -i hali (В.п.)" kullanılır.',
                feedback_message: 'Yönelme (nereye?) için "в Москву" gerekir, bulunma (nerede?) için "в Москве" kullanılır.'
            }
        ],
        rng: () => 0
    });

    // Learner selects forbidden prepositional case "Москве" instead of accusative "Москву"
    for (const token of ['Он', 'поедет', 'в', 'Москве']) {
        const tile = session.bank.find(t => t.token === token);
        session = core.selectTile(session, tile.tile_id);
    }

    const evalResult = core.evaluateRack(session);
    assert.equal(evalResult.outcome, 'objectively_invalid_under_exercise_constraints');
    assert.equal(evalResult.assessment, 'incorrect');
    assert.equal(evalResult.is_correct, false);
    assert.equal(evalResult.violation.constraint_id, 'c-acc-prep');
    assert.match(evalResult.feedback_message, /в Москву/);
});

test('evaluates unmatched answer without proven constraint as unrecognized_answer_needs_review', () => {
    const core = loadSentenceCore();
    let session = core.createExerciseSession({
        exercise_id: 'ex-06',
        direction: 'tr->ru',
        prompt: 'Kitap okuyorum.',
        target_tokens: ['Я', 'читаю', 'книгу'],
        accepted_token_sequences: [['Я', 'читаю', 'книгу']],
        distractors: ['журнал'],
        constraints: [], // no machine-checkable grammar constraint defined
        rng: () => 0
    });

    // Learner assembles "Я читаю журнал"
    for (const token of ['Я', 'читаю', 'журнал']) {
        const tile = session.bank.find(t => t.token === token);
        session = core.selectTile(session, tile.tile_id);
    }

    const evalResult = core.evaluateRack(session);
    assert.equal(evalResult.outcome, 'unrecognized_answer_needs_review');
    assert.equal(evalResult.assessment, 'undetermined');
    assert.equal(evalResult.is_correct, false);
    assert.equal(evalResult.violation, null);
    assert.equal(evalResult.feedback_message, 'Bu yanıt doğrulanmış yanıt listemizde bulunamadı.');
});

test('handles skipped and incomplete exercise states honestly without awarding credit', () => {
    const core = loadSentenceCore();
    const session = core.createExerciseSession({
        exercise_id: 'ex-07',
        target_tokens: ['Да'],
        rng: () => 0
    });

    // Incomplete when rack empty
    const incomplete = core.evaluateRack(session);
    assert.equal(incomplete.outcome, 'incomplete');
    assert.equal(incomplete.assessment, 'not_assessed');
    assert.equal(incomplete.is_completed, false);

    // Skipped
    const skipped = core.skipExercise(session);
    assert.equal(skipped.outcome, 'skipped');
    assert.equal(skipped.assessment, 'not_assessed');
    assert.equal(skipped.is_completed, true);
    assert.equal(skipped.is_correct, false);
});
