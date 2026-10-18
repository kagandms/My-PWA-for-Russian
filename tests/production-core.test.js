import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function loadCore() {
    const source = fs.readFileSync(path.join(ROOT, 'js/production-core.js'), 'utf8');
    const window = {};
    vm.runInNewContext(source, { window, globalThis: window, console }, { filename: 'production-core.js' });
    return window.ProductionCore;
}

test('detects an exact canonical lemma', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'учиться', userAnswer: 'Я хочу учиться каждый день.' });

    assert.equal(result.result, 'completed');
});

test('detects an exact standalone Russian target', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'мир', userAnswer: 'Мир важен для всех.' });

    assert.equal(result.result, 'completed');
});

test('detects an exact canonical phrase', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'обращать внимание', userAnswer: 'Нужно обращать внимание на детали.' });

    assert.equal(result.result, 'completed');
});

test('returns empty_answer for blank input', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'учиться', userAnswer: '   ' });

    assert.equal(result.result, 'empty_answer');
});

test('normalizes case whitespace punctuation and ё/е', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'ёлка', userAnswer: '  Я   вижу ЕЛКА!  ' });

    assert.equal(result.result, 'completed');
});

test('does not infer an inflected verb form', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'избежать', userAnswer: 'Я избежал этой ошибки.' });

    assert.equal(result.result, 'target_not_detected');
    assert.notEqual(result.result, 'target_missing');
    assert.notEqual(result.result, 'wrong');
});

test('completed reports canonical presence without claiming grammatical correctness', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'избежать', userAnswer: 'Я избежать ошибка.' });

    assert.equal(result.result, 'completed');
});

test('does not infer a transformed phrase', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'обращать внимание', userAnswer: 'Я обратил внимание на эту проблему.' });

    assert.equal(result.result, 'target_not_detected');
    assert.notEqual(result.result, 'wrong');
});

test('does not match a canonical word inside another word', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'дом', userAnswer: 'Я иду домой.' });

    assert.equal(result.result, 'target_not_detected');
});

test('does not treat мир inside мировой as a completed target', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: 'мир', userAnswer: 'Это мировой рынок.' });

    assert.equal(result.result, 'target_not_detected');
});

test('returns needs_review for a malformed target', () => {
    const core = loadCore();

    const result = core.evaluateTargetPresence({ targetForm: '', userAnswer: 'Любой текст.' });

    assert.equal(result.result, 'needs_review');
});

const VERB_FIXTURE = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/production-verb-forms.json'), 'utf8'));

function buildVerbExercise(targetForm) {
    const record = VERB_FIXTURE.records.find(item => item.target_form === targetForm);
    return {
        lexical_unit_id: record.lexical_unit_id,
        sense_id: record.sense_ids[0],
        target_form: targetForm,
        entry_type: 'lemma',
        verb_forms: { ...record, sense_id: record.sense_ids[0], data_version: VERB_FIXTURE.data_version,
            source_revision: VERB_FIXTURE.source.revision }
    };
}

test('recognizes attested читать conjugations while preserving the exact infinitive observation', () => {
    const core = loadCore();
    const exercise = buildVerbExercise('читать');

    const infinitive = core.evaluateTargetPresence({ targetForm: 'читать', userAnswer: 'Я хочу читать книгу.', exercise });
    const present = core.evaluateTargetPresence({ targetForm: 'читать', userAnswer: 'Я читаю книгу', exercise });
    const past = core.evaluateTargetPresence({ targetForm: 'читать', userAnswer: 'Она читала книгу.', exercise });

    assert.equal(infinitive.match_type, 'canonical');
    assert.equal(present.result, 'completed');
    assert.equal(present.matched_surface, 'читаю');
    assert.equal(past.match_type, 'verified_verb_form');
    assert.equal(past.form_source_revision, '417150');
    assert.equal('isCorrect' in present, false);
});

test('recognizes irregular forms and ё/е without accepting a related aspect or prefix', () => {
    const core = loadCore();
    const exercise = buildVerbExercise('взять');

    const results = ['Я возьму книгу.', 'Мы возьмём книгу.', 'Мы возьмем книгу.', 'Я взял книгу.',
        'Я беру книгу.', 'Я отнял книгу.'].map(userAnswer =>
        core.evaluateTargetPresence({ targetForm: 'взять', userAnswer, exercise }).result);

    assert.deepEqual(Array.from(results), ['completed', 'completed', 'completed', 'completed', 'target_not_detected', 'target_not_detected']);
});

test('keeps reflexive and non-reflexive verbs separate', () => {
    const core = loadCore();
    const reflexive = buildVerbExercise('мыться');
    const transitive = buildVerbExercise('мыть');

    const positive = core.evaluateTargetPresence({ targetForm: 'мыться', userAnswer: 'Я моюсь.', exercise: reflexive });
    const negative = core.evaluateTargetPresence({ targetForm: 'мыться', userAnswer: 'Я мою окно.', exercise: reflexive });
    const inverse = core.evaluateTargetPresence({ targetForm: 'мыть', userAnswer: 'Я моюсь.', exercise: transitive });

    assert.equal(positive.result, 'completed');
    assert.equal(negative.result, 'target_not_detected');
    assert.equal(inverse.result, 'target_not_detected');
});

test('does not equate substring lookalikes, aspect partners or another verb', () => {
    const core = loadCore();
    const exercise = buildVerbExercise('читать');

    const results = ['Я прочитаю книгу.', 'Он читатель.', 'Читающий человек.', 'Мы почитаем автора.',
        'Я читаюсь.', 'Я читалка.', 'Я читаю-книгу.'].map(userAnswer =>
        core.evaluateTargetPresence({ targetForm: 'читать', userAnswer, exercise }).result);

    assert.ok(results.every(result => result === 'target_not_detected'));
});

test('missing data and mismatched lexical or sense identity require review without a grammar accusation', () => {
    const core = loadCore();
    const exercise = buildVerbExercise('читать');
    const unknown = { ...exercise, verb_forms: { ...exercise.verb_forms, verification_status: 'unavailable', forms: [] } };
    const wrongSense = { ...exercise, sense_id: 'sense:other' };
    const wrongUnit = { ...exercise, lexical_unit_id: 'lu:other' };

    for (const candidate of [unknown, wrongSense, wrongUnit]) {
        const observation = core.evaluateTargetPresence({ targetForm: 'читать', userAnswer: 'Я читаю книгу.', exercise: candidate });

        assert.equal(observation.result, 'needs_review');
        assert.equal('grammar_error' in observation, false);
    }
});

test('does not approve subject agreement even when the target form is attested', () => {
    const core = loadCore();
    const exercise = buildVerbExercise('читать');

    const observation = core.evaluateTargetPresence({ targetForm: 'читать', userAnswer: 'Я читают книга.', exercise });

    assert.equal(observation.result, 'completed');
    assert.equal(observation.match_type, 'verified_verb_form');
    assert.equal('mastery_success' in observation, false);
});

test('matches every shipped attested form against its own dictionary target', () => {
    const core = loadCore();
    const artifact = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/production-verb-forms.v1.json'), 'utf8'));
    const records = artifact.records.filter(record => record.verification_status === 'verified');

    for (const record of records) {
        const exercise = { lexical_unit_id: record.lexical_unit_id, sense_id: record.sense_ids[0],
            target_form: record.target_form, entry_type: 'lemma', verb_forms: { ...record,
                sense_id: record.sense_ids[0], data_version: artifact.data_version, source_revision: artifact.source.revision } };
        for (const surface of record.forms) {
            const observation = core.evaluateTargetPresence({ targetForm: record.target_form,
                userAnswer: `«${surface}!»`, exercise });

            assert.equal(observation.result, 'completed', `${record.target_form}: ${surface}`);
            const isCanonicalSurface = core.normalizeText(surface) === core.normalizeText(record.target_form);
            assert.equal(observation.match_type, isCanonicalSurface ? 'canonical' : 'verified_verb_form');
            assert.equal(observation.matched_surface, isCanonicalSurface ? core.normalizeText(surface) : surface);
        }
    }
    assert.equal(records.length, 602);
});
