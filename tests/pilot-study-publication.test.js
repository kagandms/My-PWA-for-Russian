import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { parsePilotAllowlist, buildPilotPublication, mergePilotRecords, serializeArtifact } from '../lib/content-coverage/pilot-publication.mjs';

const readText = name => fs.readFileSync(name, 'utf8');
const readJson = name => JSON.parse(readText(name));
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const REVIEW_PATH = 'docs/content-coverage-pilot-review-2026-10-14.md';
const manifest = readJson('data/content-coverage/pilot-study-publication.v1.json');
const sentences = readJson('data/sentences/sentence-exercises.v1.json').exercises;
const speaking = readJson('data/speaking/read-aloud-exercises.v1.json').scored_read_aloud;
const trki = readJson('data/trki/exercises.v1.json').exercises;

test('publication manifest matches the exact 64 reviewed and owner-approved candidates', () => {
    const ids = parsePilotAllowlist(readText(REVIEW_PATH));

    assert.deepEqual(manifest.entries.map(entry => entry.candidate_id), ids);
    assert.equal(manifest.candidate_count, 64);
    assert.deepEqual(manifest.counts, { sentence: 24, speaking: 24, reading: 8, grammar: 4, lexicon: 4 });
    assert.equal(manifest.allowlist_source.sha256, sha256(readText(REVIEW_PATH)));
    assert.equal(manifest.owner_publication_decision.decision, 'approved_for_personal_study');
    assert.equal(manifest.independent_human_review, false);
    for (const entry of manifest.entries) {
        assert.equal(sha256(readText(entry.candidate_source.path)), entry.candidate_source.sha256);
        const runtime = readJson(entry.artifact_path);
        const collection = runtime.exercises || runtime.scored_read_aloud;
        const published = collection.find(item => item.exercise_id === entry.exercise_id);
        assert.equal(published.candidate_id, entry.candidate_id);
        assert.equal(published.independent_human_review, false);
        assert.equal(published.ai_editorial_review.independent_human_review, false);
    }
});

test('publication rejects an incomplete, duplicate, or held allowlist instead of broadening the scope', () => {
    const review = readText(REVIEW_PATH);

    assert.throws(() => parsePilotAllowlist(review.replace('`pilot-sentence:01`', '')), /exactly 64/);
    assert.throws(() => parsePilotAllowlist(review.replace('`pilot-sentence:03`', '`pilot-sentence:01`')), /duplicates/);
    assert.throws(() => parsePilotAllowlist(review.replace('`pilot-sentence:03`', '`pilot-sentence:02`')), /Held/);
});

test('controlled publication appends 24 sentence and 24 read-aloud records without publishing the two held candidates', () => {
    const all = [...sentences, ...speaking, ...trki];

    assert.equal(sentences.length, 53);
    assert.equal(speaking.length, 324);
    assert.equal(trki.length, 32);
    assert.equal(new Set(all.map(item => item.exercise_id)).size, all.length);
    assert.ok(all.every(item => !['pilot-sentence:02', 'pilot-speaking:02'].includes(item.candidate_id)));
    assert.equal(sentences.filter(item => item.publication).length, 24);
    assert.equal(speaking.filter(item => item.publication).length, 24);
    assert.equal(trki.filter(item => item.publication).length, 16);
    for (const [name, collection] of Object.entries({ sentence: sentences, speaking, trki })) {
        const preserved = collection.filter(item => item.publication?.manifest_id !== manifest.manifest_id);
        assert.equal(preserved.length, manifest.preserved_records[name].count);
        assert.equal(sha256(serializeArtifact(preserved)), manifest.preserved_records[name].sha256);
    }
});

test('publication generation is repeatable and refuses record collisions or edited publication copies', () => {
    const checked = spawnSync(process.execPath, ['scripts/publish-content-coverage-pilot.mjs', '--check'], { encoding: 'utf8' });

    assert.equal(checked.status, 0, checked.stderr || checked.stdout);
    const exercise = sentences.find(item => item.publication);
    assert.deepEqual(mergePilotRecords([exercise], [exercise]), [exercise]);
    assert.throws(() => mergePilotRecords([exercise], [{ ...exercise, prompt: 'changed' }]), /overwrite/);
    assert.throws(() => mergePilotRecords([exercise], [{ ...exercise, exercise_id: 'sentence:collision' }]), /another ID/);
});

test('publication builder rejects mismatched dictionary identity without changing any candidate source', () => {
    const candidateFiles = Object.fromEntries(['sentence', 'speaking', 'trki-reading', 'trki-test'].map(name => [name + '-candidates.v1.json', readText('data/content-coverage/candidates/' + name + '-candidates.v1.json')]));
    const corrupted = JSON.parse(candidateFiles['sentence-candidates.v1.json']);
    corrupted.candidates[0].sense_id = 'sense:missing';
    candidateFiles['sentence-candidates.v1.json'] = JSON.stringify(corrupted);

    assert.throws(() => buildPilotPublication({ reviewText: readText(REVIEW_PATH), candidateFiles, lexicon: readJson('data/vocabulary/lexical-units.v1.json') }), /invalid identity/);
});

test('new Speaking content has a real original-source hash and stable sentence references, never legacy line numbers', () => {
    const sourceText = readText(manifest.runtime_source.source_path);
    const source = JSON.parse(sourceText);
    const originals = speaking.filter(item => item.publication);

    assert.equal(sha256(sourceText), manifest.runtime_source.source_sha256);
    assert.equal(source.sentences.length, 24);
    assert.equal(source.passages.length, 4);
    assert.equal(source.questions.length, 16);
    for (const exercise of originals) {
        const record = source.sentences.find(item => item.source_sentence_id === exercise.source.source_sentence_id);
        assert.equal(record.expected_text, exercise.expected_text);
        assert.deepEqual(record.targets, exercise.targets);
        assert.equal(exercise.source.version, source.artifact_version);
        assert.equal(exercise.source.source_sha256, sha256(sourceText));
        assert.equal('source_line_number' in exercise.source, false);
        assert.equal('sentence_index' in exercise.source, false);
    }
});

test('all 16 new TRKI questions validate as practice only, with complete reviewed alternatives and no independent review claim', () => {
    const window = {};
    vm.runInNewContext(readText('js/trki-validator.js'), { window });
    const validator = new window.TrkiValidator({ sourceCatalog: readJson('data/trki/source-catalog.v1.json').sources });
    const published = trki.filter(item => item.publication);

    for (const exercise of published) {
        const result = validator.validateExercise(exercise);
        assert.equal(result.valid, true, JSON.stringify(result.errors));
        assert.equal(result.practice_only, true);
        assert.equal(result.objective_scoreable, false);
        assert.equal(exercise.exercise_eligible, false);
        assert.equal(exercise.scoring.mode, 'practice_only');
        assert.equal(exercise.independent_linguistic_review, false);
        assert.ok(exercise.answer_key.accepted_option_indices.every(index => index >= 0 && index < exercise.options.length));
        assert.equal(exercise.option_reviews.length, exercise.options.length);
        if (exercise.section === 'reading') assert.ok(exercise.context_references.every(reference => reference.usage === 'context'));
    }
});

test('coverage distinguishes owner-published practice from eligibility and keeps mode suitability unknown', () => {
    const registry = readJson('data/content-coverage/coverage-registry.v1.json');

    assert.deepEqual(Object.fromEntries(['sentence', 'speaking', 'trki'].map(mode => [mode, registry.mode_summary[mode].owner_published_study_content_count])), { sentence: 24, speaking: 24, trki: 16 });
    assert.equal(registry.mode_summary.trki.target_reference_count, 8);
    assert.equal(registry.mode_summary.trki.context_reference_count, 18);
    const trkiReferences = registry.units.flatMap(unit => unit.senses).flatMap(sense => [...sense.modes.trki.target_usage, ...sense.modes.trki.context_usage]);
    assert.ok(trkiReferences.every(reference => !reference.artifact_exercise_eligible && reference.owner_publication_decision === 'approved_for_personal_study'));
    assert.ok(registry.units.flatMap(unit => unit.senses).every(sense => Object.values(sense.modes).every(mode => mode.suitability.status === 'unknown')));
});
