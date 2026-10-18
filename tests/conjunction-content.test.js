import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const repositorySource = fs.readFileSync(path.join(ROOT, 'js/conjunction-repository.js'), 'utf8');
const content = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/conjunctions/conjunctions.v1.json'), 'utf8'));
const vocabulary = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/lexical-units.v1.json'), 'utf8'));
const identityMap = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/legacy-identity-map.v1.json'), 'utf8'));

function createVocabularyRepository() {
    return {
        getLexicalUnit: id => vocabulary.lexical_units.find(unit => unit.id === id) || null,
        getSense: id => vocabulary.lexical_units.flatMap(unit => unit.senses).find(sense => sense.sense_id === id) || null,
        getLegacyIdentity: id => identityMap.entries.find(entry => String(entry.legacy_id) === String(id)) || null
    };
}

function createRepository(artifact, vocabularyRepository = createVocabularyRepository()) {
    const scope = {};
    new Function('window', repositorySource)(scope);
    return new scope.ConjunctionRepository({
        vocabularyRepository,
        fetchImpl: async () => ({ ok: true, json: async () => artifact })
    });
}

function reviewedExercise(overrides = {}) {
    return {
        exercise_id: 'conj-ex:1', content_version: '1.0', conjunction_id: 'conj:1',
        group_id: 'cause', verification_status: 'verified', ambiguity_status: 'resolved',
        exercise_eligible: true, assessment_status: 'reviewed', sentence_ru: 'Я остался дома, ___ шёл дождь.',
        completed_sentence_ru: 'Я остался дома, ___ шёл дождь.', meaning_tr: 'Yağmur yağdığı için evde kaldım.',
        usage_note_tr: 'Sebep bildiren bağlaçtır.', accepted_option_ids: ['because'],
        options: [{ option_id: 'because', text_ru: 'потому что' }, { option_id: 'but', text_ru: 'но' }],
        sources: [{ title: 'Russian reference', url: 'https://example.org/reference' }],
        ...overrides
    };
}

function artifactWith(exercises) {
    return {
        schema_version: 1, content_version: '1.0', groups: [{ id: 'cause', label_tr: 'Sebep', source_note: 'Source note', conjunctions: [{ conjunction_id: 'conj:1', lexical_unit_id: 'lu:99a174b7b61f2793ad56', sense_id: 'sense:1b991cc7fd66c4786adf', canonical_word_id: '1250', verification_status: 'verified', exercise_eligible: true, russian: 'поскольку', turkish_equivalent: 'çünkü', structure_case: 'clause', usage_context: 'cause', source_note: 'Source note', sources: [{ title: 'Russian reference', url: 'https://example.org/phrase' }] }] }],
        exercises
    };
}

test('content artifact preserves all 45 expressions and publishes only reviewed exercises', async () => {
    assert.equal(content.groups.length, 8);
    assert.equal(content.source_images_available, true);
    assert.equal(content.groups.flatMap(group => group.conjunctions).length, 45);
    assert.ok(content.groups.every(group => group.source_note_image && group.conjunctions.length > 0));
    assert.ok(content.groups.flatMap(group => group.conjunctions).every(item => item.grammatical_type && item.turkish_equivalent && item.structure_case && item.sources.length));
    assert.deepEqual(content.groups.flatMap(group => group.conjunctions).filter(item => item.exercise_eligible).map(item => item.russian), ['поскольку', 'благодаря тому, что', 'из-за того, что', 'следовательно', 'хотя', 'для того, чтобы', 'в случае, если']);
    const entries = content.groups.flatMap(group => group.conjunctions);
    assert.equal(entries.filter(item => item.lexical_unit_id).length, 8);
    assert.ok(entries.filter(item => item.lexical_unit_id).every(item => item.dictionary_translation_source?.sense_id === item.sense_id));
    assert.equal(entries.filter(item => item.lexical_unit_id && !item.exercise_eligible).length, 5);
    assert.equal(entries.filter(item => !item.lexical_unit_id).length, 37);
    assert.equal(entries.filter(item => item.verification_status === 'candidate').length, 38);
    assert.equal(content.exercises.length, 7);
    assert.equal(new Set(entries.flatMap(item => item.sources.map(source => source.url))).size, entries.length);
    const repository = createRepository(content);

    await repository.load();

    assert.equal(repository.getExercises('mixed').length, 7);
    assert.equal(repository.getGroups().length, 8);
});

test('keeps existing eligible conjunctions on their canonical Quiz, Recall, and Production identities', () => {
    const vocabulary = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/lexical-units.v1.json'), 'utf8'));
    const identity = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/vocabulary/legacy-identity-map.v1.json'), 'utf8'));
    const forms = ['А', 'Поскольку', 'Следовательно', 'Хотя', 'Пусть', 'Во-первых', 'Затем'];

    for (const form of forms) {
        const unit = vocabulary.lexical_units.find(item => item.surface_form === form);
        assert.ok(unit?.exercise_eligible, `${form} should retain its existing eligible unit`);
        const sense = unit.senses.find(item => item.exercise_eligible && item.verification_status === 'reviewed');
        assert.ok(sense, `${form} should retain its reviewed eligible sense`);
        const legacyWord = identity.entries.find(entry => (
            entry.status === 'matched' && entry.lexical_unit_id === unit.id && entry.sense_ids.includes(sense.sense_id)
        ));
        assert.ok(legacyWord, `${form} should resolve to the existing Quiz WORDS identity`);
    }
});

test('verifies every existing phrase identity independently without upgrading dictionary review status', () => {
    const entries = content.groups.flatMap(group => group.conjunctions).filter(item => item.lexical_unit_id);

    for (const item of entries) {
        const unit = vocabulary.lexical_units.find(entry => entry.id === item.lexical_unit_id);
        const sense = unit?.senses.find(entry => entry.sense_id === item.sense_id);
        const legacy = identityMap.entries.find(entry => String(entry.legacy_id) === item.canonical_word_id);
        assert.ok(unit && sense && legacy, `${item.russian} must resolve all three identity layers`);
        assert.ok(legacy.status === 'matched' && legacy.lexical_unit_id === unit.id && legacy.sense_ids.includes(sense.sense_id), `${item.russian} must retain its exact legacy-to-sense mapping`);
        if (item.dictionary_status?.verification_status === 'needs_review') {
            assert.equal(item.exercise_eligible, false, `${item.russian} must not be promoted from dictionary review`);
        }
    }
});

test('keeps reviewed valid alternatives and excludes ambiguous or unverified questions', async () => {
    const validAlternatives = reviewedExercise({ accepted_option_ids: ['because', 'but'] });
    const ambiguous = reviewedExercise({ exercise_id: 'conj-ex:2', ambiguity_status: 'unresolved' });
    const unverified = reviewedExercise({ exercise_id: 'conj-ex:3', verification_status: 'candidate' });
    const repository = createRepository(artifactWith([validAlternatives, ambiguous, unverified]));

    await repository.load();

    assert.deepEqual(repository.getExercises('cause').map(exercise => exercise.exercise_id), ['conj-ex:1']);
    assert.deepEqual(repository.getExercises('cause')[0].accepted_option_ids, ['because', 'but']);
});

test('publishes identity-free sourced conjunction content in the dedicated mode only', async () => {
    const standalone = {
        conjunction_id: 'conj:standalone', russian: 'из-за того, что', turkish_equivalent: '... yüzünden',
        structure_case: 'из-за + родительный; того + что yan cümlesi', usage_context_tr: 'Sebep bildirir.',
        source_note: 'User-provided image list.', verification_status: 'verified', exercise_eligible: true,
        lexical_unit_id: null, sense_id: null, canonical_word_id: null,
        sources: [{ title: 'Targeted source', url: 'https://example.org/expression' }]
    };
    const artifact = { ...artifactWith([reviewedExercise({ conjunction_id: 'conj:standalone' })]), groups: [{ id: 'cause', label_tr: 'Sebep', source_note: 'Source note', conjunctions: [standalone] }] };
    const repository = createRepository(artifact, { getLexicalUnit: () => null, getSense: () => null, getLegacyIdentity: () => null });

    await repository.load();

    assert.equal(repository.getExercises('cause').length, 1);
});

test('does not publish content with a partial dictionary identity', async () => {
    const repository = createRepository(artifactWith([reviewedExercise()]), {
        getLexicalUnit: () => null, getSense: () => null, getLegacyIdentity: () => null
    });
    const artifact = artifactWith([reviewedExercise()]);
    artifact.groups[0].conjunctions[0].canonical_word_id = null;
    const partialRepository = createRepository(artifact);

    await Promise.all([repository.load(), partialRepository.load()]);

    assert.deepEqual(repository.getExercises('mixed'), []);
    assert.deepEqual(partialRepository.getExercises('mixed'), []);
});

test('keeps authored examples distinct from official source examples', () => {
    const authoredExercises = content.exercises.filter(exercise => exercise.example_provenance?.includes('Özgün editoryal'));
    assert.equal(authoredExercises.length, 4);
    assert.ok(authoredExercises.every(exercise => exercise.sources.every(source => source.example_provenance?.includes('not quoted'))));
    const conditionExercise = authoredExercises.find(exercise => exercise.conjunction_id === 'conj:condition:03');
    assert.deepEqual(conditionExercise.accepted_option_ids, ['в-случае-если', 'если', 'при-условии-что']);
});

test('stores a natural completed sentence for every accepted option in the corrected cloze items', () => {
    const correctedIds = new Set([
        'conj-ex:ru-cloze-cause-002', 'conj-ex:ru-cloze-cause-003', 'conj-ex:ru-cloze-condition-001'
    ]);
    const canonicalOptions = new Map([
        ['conj-ex:ru-cloze-cause-002', 'из-за-того-что'],
        ['conj-ex:ru-cloze-cause-003', 'благодаря-тому-что'],
        ['conj-ex:ru-cloze-condition-001', 'в-случае-если']
    ]);
    const correctedExercises = content.exercises.filter(exercise => correctedIds.has(exercise.exercise_id));

    assert.equal(correctedExercises.length, correctedIds.size);
    for (const exercise of correctedExercises) {
        const optionById = new Map(exercise.options.map(option => [option.option_id, option.text_ru]));
        const checkedAnswers = new Map(exercise.accepted_sentence_checks.map(check => [check.option_id, check]));
        assert.deepEqual([...checkedAnswers.keys()], exercise.accepted_option_ids);
        for (const optionId of exercise.accepted_option_ids) {
            const check = checkedAnswers.get(optionId);
            assert.equal(check.sentence_ru, exercise.sentence_ru.replace('___', optionById.get(optionId)));
            assert.equal(check.review_status, 'reviewed_natural_and_grammatical');
        }
        assert.equal(exercise.completed_sentence_ru, checkedAnswers.get(canonicalOptions.get(exercise.exercise_id)).sentence_ru);
    }
});

test('excludes questions whose answer ids are outside the option set or lack cited sources', async () => {
    const invalidIds = reviewedExercise({ accepted_option_ids: ['not-an-option'] });
    const missingSource = reviewedExercise({ exercise_id: 'conj-ex:2', sources: [] });
    const repository = createRepository(artifactWith([invalidIds, missingSource]));

    await repository.load();

    assert.deepEqual(repository.getExercises('mixed'), []);
});

test('excludes verified-looking content when the dictionary identity or sense is not eligible', async () => {
    const repository = createRepository(artifactWith([reviewedExercise()]), {
        getLexicalUnit: () => null,
        getSense: () => null,
        getLegacyIdentity: () => null
    });

    await repository.load();

    assert.deepEqual(repository.getExercises('mixed'), []);
});

test('does not create duplicate practice items for repeated exercise ids', async () => {
    const exercise = reviewedExercise();
    const repository = createRepository(artifactWith([exercise, { ...exercise, group_id: 'cause' }]));

    await repository.load();

    assert.equal(repository.getExercises('mixed').length, 1);
});
