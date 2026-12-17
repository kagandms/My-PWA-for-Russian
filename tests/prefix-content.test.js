import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const repositorySource = fs.readFileSync(path.join(ROOT, 'js/prefix-repository.js'), 'utf8');
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/prefix/prefixes.v1.json'), 'utf8'));

function createRepository(artifact) {
    const scope = {};
    new Function('window', repositorySource)(scope);
    return new scope.PrefixLabRepository({ fetchImpl: async () => ({ ok: true, json: async () => artifact }) });
}

function cloze(overrides = {}) {
    return {
        exercise_id: 'prefix-ex:cloze:test', content_version: '1.0', group_id: 'motion-self', type: 'cloze',
        verification_status: 'candidate', ambiguity_status: 'resolved',
        sentence_ru: 'Птица ___ в нашу комнату.', completed_sentence_ru: 'Птица влетела в нашу комнату.',
        meaning_tr: 'Kuş odamıza uçarak girdi.', usage_note_tr: 'в- içeri girişi gösterir.',
        options: [{ option_id: 'влетела', text_ru: 'влетела' }, { option_id: 'вылетела', text_ru: 'вылетела' }],
        accepted_option_ids: ['влетела'],
        sources: [{ title: 'ru.wiktionary: влететь', url: 'https://ru.wiktionary.org/wiki/влететь' }],
        ...overrides
    };
}

function artifactWith(exercises) {
    return { schema_version: 1, artifact_type: 'prefix-lab-content', content_version: '1.0', groups: [{ id: 'motion-self', label_tr: 'Hareket' }], verbs: [], exercises };
}

test('shipped artifact is internally consistent and loads fully', async () => {
    const repository = createRepository(content);
    await repository.load();

    assert.equal(repository.error, null);
    assert.equal(repository.getExercises('mixed').length, content.exercises.length);
    assert.equal(repository.getVerbs('mixed').length, content.verbs.length);
    assert.ok(content.exercises.length >= 120);
    const ids = content.exercises.map(exercise => exercise.exercise_id);
    assert.equal(new Set(ids).size, ids.length);
});

test('every shipped exercise has one resolved accepted answer, a unique option set and wiktionary evidence', () => {
    for (const exercise of content.exercises) {
        assert.equal(exercise.ambiguity_status, 'resolved', exercise.exercise_id);
        const optionIds = exercise.options.map(option => option.option_id);
        assert.equal(new Set(optionIds).size, optionIds.length, exercise.exercise_id);
        assert.ok(exercise.accepted_option_ids.every(id => optionIds.includes(id)), exercise.exercise_id);
        assert.ok(exercise.options.length >= 2 && exercise.options.length <= 4, exercise.exercise_id);
        assert.ok(exercise.sources.every(source => /^https:\/\/ru\.wiktionary\.org\//u.test(source.url)), exercise.exercise_id);
        if (exercise.type === 'cloze') {
            assert.equal(exercise.sentence_ru.split('___').length, 2, exercise.exercise_id);
            assert.ok(exercise.completed_sentence_ru.includes(exercise.accepted_option_ids[0]), exercise.exercise_id);
        }
    }
});

test('every shipped verb is a candidate with a perfective-imperfective pair and a source', () => {
    for (const verb of content.verbs) {
        assert.equal(verb.verification_status, 'candidate', verb.verb_id);
        assert.ok(verb.perfective && verb.imperfective && verb.turkish, verb.verb_id);
        assert.ok(verb.sources.length > 0, verb.verb_id);
    }
});

test('publishes candidate exercises with a candidate flag and verified ones without it', async () => {
    const repository = createRepository(artifactWith([
        cloze(),
        cloze({ exercise_id: 'prefix-ex:cloze:verified', verification_status: 'verified' })
    ]));
    await repository.load();

    const byId = Object.fromEntries(repository.getExercises().map(exercise => [exercise.exercise_id, exercise]));
    assert.equal(byId['prefix-ex:cloze:test'].is_candidate, true);
    assert.equal(byId['prefix-ex:cloze:verified'].is_candidate, false);
});

test('drops unsafe exercises: unresolved ambiguity, needs_review, missing evidence, bad options and duplicates', async () => {
    const repository = createRepository(artifactWith([
        cloze({ exercise_id: 'a', ambiguity_status: 'open' }),
        cloze({ exercise_id: 'b', verification_status: 'needs_review' }),
        cloze({ exercise_id: 'c', sources: [] }),
        cloze({ exercise_id: 'd', sources: [{ title: 'x', url: 'http://insecure.example' }] }),
        cloze({ exercise_id: 'e', accepted_option_ids: ['нет'] }),
        cloze({ exercise_id: 'f', sentence_ru: 'Нет пропуска.' }),
        cloze({ exercise_id: 'g', options: [{ option_id: 'a', text_ru: 'a' }] }),
        cloze({ exercise_id: 'h', type: 'meaning' }),
        cloze({ exercise_id: 'ok' }),
        cloze({ exercise_id: 'ok' })
    ]));
    await repository.load();

    assert.deepEqual(repository.getExercises().map(exercise => exercise.exercise_id), ['ok']);
});

test('returns an empty pool with an error message for an invalid artifact', async () => {
    const repository = createRepository({ schema_version: 2 });
    await repository.load();

    assert.equal(repository.getExercises().length, 0);
    assert.match(repository.error, /Invalid prefix content artifact/u);
});

test('ships verbs beyond the motion set: same-root exercises have one accepted prefix verb among sibling prefixes', () => {
    const sameRoot = content.exercises.filter(exercise => exercise.group_id === 'same-root' && exercise.type === 'meaning');

    assert.ok(sameRoot.length >= 25);
    for (const exercise of sameRoot) {
        assert.equal(exercise.accepted_option_ids.length, 1, exercise.exercise_id);
        assert.ok(exercise.prompt_tr.startsWith('('), exercise.exercise_id);
    }
    assert.ok(content.verbs.some(verb => verb.group_id === 'same-root' && verb.root === 'писать'));
});

test('every shipped meaning exercise carries a Russian example sentence with a Turkish translation', () => {
    const meaning = content.exercises.filter(exercise => exercise.type === 'meaning');

    assert.ok(meaning.length >= 140);
    for (const exercise of meaning) {
        assert.ok(exercise.example_ru?.trim() && exercise.example_tr?.trim(), exercise.exercise_id);
        assert.match(exercise.example_ru, /[а-яё]/iu, exercise.exercise_id);
        assert.ok(exercise.example2_ru?.trim() && exercise.example2_tr?.trim(), exercise.exercise_id);
        assert.notEqual(exercise.example2_ru, exercise.example_ru, exercise.exercise_id);
    }
});
