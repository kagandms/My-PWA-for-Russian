import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const ROOT = process.cwd();

function loadRepository() {
    const source = fs.readFileSync(path.join(ROOT, 'js/speaking-exercise-repository.js'), 'utf8');
    const window = {
        crypto: webcrypto, TextEncoder,
        fetch: async requestedPath => ({ ok: true, text: async () => fs.readFileSync(path.join(ROOT, requestedPath), 'utf8') })
    };
    vm.runInNewContext(source, { window, globalThis: window, console }, { filename: 'speaking-exercise-repository.js' });
    return window.SpeakingExerciseRepository;
}

function loadArtifact(filePath) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, filePath), 'utf8'));
}

function createVocabularyRepository() {
    const base = loadArtifact('data/vocabulary/lexical-units.v1.json');
    const byUnit = new Map(base.lexical_units.map((unit) => [unit.id, unit]));
    const bySense = new Map(base.lexical_units.flatMap((unit) => unit.senses.map((sense) => [sense.sense_id, sense])));
    return {
        getLexicalUnit: (id) => byUnit.get(id) ?? null,
        getSense: (id) => bySense.get(id) ?? null
    };
}

test('returns only verified and eligible Read Aloud exercises', async () => {
    const SpeakingExerciseRepository = loadRepository();
    const repository = new SpeakingExerciseRepository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        vocabularyRepository: createVocabularyRepository()
    });

    await repository.load();
    const exercises = repository.getReadAloudExercises();

    assert.equal(exercises.length, 324);
    const legacy = exercises.filter(exercise => exercise.source.source_kind !== 'original_authored');
    assert.equal(legacy.length, 300);
    assert.equal(legacy.every((exercise) => (
        exercise.verification_status === 'verified'
        && exercise.exercise_eligible === true
        && exercise.source.source_sha256 === 'd16bdbd8d166057365b510a12c6b886931fa08d6f55b1e250cd1359a10c7bb3a'
    )), true);
    assert.equal(exercises.filter(exercise => exercise.source.source_kind === 'original_authored').length, 24);
    assert.equal(exercises[0].candidate_id, 'pilot-speaking:01');
    assert.equal(legacy[0].exercise_id, 'speaking:read-aloud:line-4-0');
});

test('keeps candidate and source-preserved entries as practice metadata only', async () => {
    const SpeakingExerciseRepository = loadRepository();
    const repository = new SpeakingExerciseRepository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        vocabularyRepository: createVocabularyRepository()
    });

    await repository.load();
    const scoredIds = new Set(repository.getReadAloudExercises().map((exercise) => exercise.exercise_id));
    const practice = repository.getReadAloudPracticeMetadata();

    assert.equal(practice.length, 1);
    assert.equal(scoredIds.has(practice[0].exercise_id), false);
    assert.equal(practice[0].exercise_eligible, false);
    assert.equal(practice[0].verification_status, 'source_preserved');
});

test('preserves paired lexical and sense identity in every scored target', async () => {
    const SpeakingExerciseRepository = loadRepository();
    const repository = new SpeakingExerciseRepository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        vocabularyRepository: createVocabularyRepository()
    });

    await repository.load();
    const targets = repository.getReadAloudExercises().flatMap((exercise) => exercise.targets);

    assert.equal(targets.every((target) => target.lexical_unit_id && target.sense_id && target.target_surface), true);
    assert.equal(targets.every((target) => !('lexical_unit_ids' in target) && !('sense_ids' in target)), true);
});

test('returns Prompted Speech exercises with two to four canonical paired targets', async () => {
    const SpeakingExerciseRepository = loadRepository();
    const repository = new SpeakingExerciseRepository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        vocabularyRepository: createVocabularyRepository()
    });

    await repository.load();
    const exercises = repository.getPromptedExercises();

    assert.equal(exercises.length, 1);
    assert.equal(exercises[0].targets.length >= 2 && exercises[0].targets.length <= 4, true);
    assert.equal(exercises[0].targets.every((target) => target.lexical_unit_id && target.sense_id), true);
});

test('keeps Free Speech topics free of lexical mastery identity', async () => {
    const SpeakingExerciseRepository = loadRepository();
    const repository = new SpeakingExerciseRepository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        vocabularyRepository: createVocabularyRepository()
    });

    await repository.load();
    const topics = repository.getFreeSpeechTopics();

    assert.equal(topics.length >= 3, true);
    assert.equal(topics.every((topic) => !topic.lexical_unit_id && !topic.sense_id && !topic.targets), true);
    assert.equal(topics.every((topic) => topic.duration_seconds >= 30 && topic.duration_seconds <= 60), true);
});

const corruptedReferences = [
    ['legacy hash', artifact => { artifact.source.source_sha256 = '0'.repeat(64); }, /source hash is invalid/],
    ['legacy line', artifact => { artifact.scored_read_aloud[0].source.source_line_number = 0; }, /source line reference/],
    ['original text', artifact => { artifact.scored_read_aloud.at(-1).expected_text += ' Изменено.'; }, /reference\/text mismatch/],
    ['original target', artifact => { artifact.scored_read_aloud.at(-1).targets[0].sense_id = 'sense:wrong'; }, /target identity\/form mismatch/],
    ['original version', artifact => { artifact.authored_source.version = 'wrong-version'; }, /source\/version mismatch/],
    ['original fake legacy reference', artifact => { artifact.scored_read_aloud.at(-1).source.sentence_index = 0; }, /cannot claim legacy/],
    ['unknown source kind', artifact => { artifact.scored_read_aloud[0].source.source_kind = 'untrusted'; }, /Unsupported Speaking source/],
    ['duplicate ID', artifact => { artifact.scored_read_aloud.at(-1).exercise_id = artifact.scored_read_aloud[0].exercise_id; }, /Duplicate Speaking/]
];

for (const [label, corrupt, expected] of corruptedReferences) {
    test(`rejects ${label} without weakening legacy or authored source validation`, async () => {
        const Repository = loadRepository();
        const artifact = loadArtifact('data/speaking/read-aloud-exercises.v1.json');
        corrupt(artifact);
        const repository = new Repository({ readAloudArtifact: artifact, freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'), vocabularyRepository: createVocabularyRepository() });

        await assert.rejects(repository.load(), expected);
    });
}

test('rejects changed original source bytes even when its JSON meaning is unchanged', async () => {
    const Repository = loadRepository();
    const repository = new Repository({
        readAloudArtifact: loadArtifact('data/speaking/read-aloud-exercises.v1.json'),
        freeSpeechArtifact: loadArtifact('data/speaking/free-speech-topics.v1.json'),
        fetchImpl: async () => ({ ok: true, text: async () => fs.readFileSync(path.join(ROOT, 'data/study/pilot-sources.v1.json'), 'utf8') + ' ' })
    });

    await assert.rejects(repository.load(), /source hash mismatch/);
});

