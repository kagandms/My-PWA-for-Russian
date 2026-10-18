import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('wires the TRKI mode, artifacts, persisted stores, and controller in dependency order', () => {
    const index = read('index.html');
    const app = read('js/app.js');
    const serviceWorker = read('sw.js');

    assert.match(index, /data-mode="trkiHub"/u);
    assert.match(index, /data-trki-route="reading"/u);
    assert.match(index, /data-trki-route="test"/u);
    assert.match(index, /data-trki-route="writing"/u);
    assert.doesNotMatch(index.match(/<div class="mode-grid">([\s\S]*?)<\/div>/u)?.[1] || '', /data-mode="trki"/u);
    assert.match(index, /id="trkiMode"/u);
    assert.match(index, /id="trkiStudyStart"/u);
    assert.match(index, /id="trkiExamStart"/u);
    assert.ok(index.indexOf('js/trki-validator.js') < index.indexOf('js/trki-repository.js'));
    assert.ok(index.indexOf('js/trki-repository.js') < index.indexOf('js/trki-mode.js'));
    assert.match(app, /case 'trki'/u);
    assert.match(app, /'trki'/u);
    assert.match(serviceWorker, /\.\/js\/trki-validator\.js/u);
    assert.match(serviceWorker, /\.\/js\/trki-mode\.js/u);
    assert.match(serviceWorker, /\.\/data\/trki\/source-catalog\.v1\.json/u);
    assert.match(serviceWorker, /\.\/data\/trki\/exercises\.v1\.json/u);
    assert.match(serviceWorker, /rutr-v93/u);
});

test('TRKI artifacts keep official sources metadata-only and exercise records source-catalogued', () => {
    const sources = JSON.parse(read('data/trki/source-catalog.v1.json'));
    const exercises = JSON.parse(read('data/trki/exercises.v1.json'));

    assert.equal(sources.sources.some(source => source.source_type === 'official_trki_system' && source.content_policy === 'official-trki-system-metadata-only'), true);
    assert.equal(sources.sources.some(source => source.source_type === 'synthetic'), true);
    assert.equal(sources.sources.filter(source => source.official_trki_provenance === true).every(source => source.license === 'unknown'), true);
    assert.equal(sources.sources.filter(source => source.official_trki_provenance === true).every(source => source.redistribution_status === 'no_explicit_permission_identified'), true);
    assert.equal(sources.sources.filter(source => source.official_trki_provenance === true).every(source => source.full_content_bundled === false), true);
    assert.equal(exercises.exercises.every(exercise => exercise.source_reference), true);
    assert.equal(exercises.exercises.filter(exercise => exercise.section === 'writing').every(exercise => exercise.scoring.mode === 'practice_only'), true);
});

test('independently reviewed original Reading and Test items remain outside Exam scoring', () => {
    const sources = JSON.parse(read('data/trki/source-catalog.v1.json')).sources;
    const exercises = JSON.parse(read('data/trki/exercises.v1.json'));
    const authored = exercises.exercises.filter(exercise => exercise.source_reference?.source_id === 'src:authored:trki-reading-test-2026-10');
    const officialSources = sources.filter(source => source.official_trki_provenance === true);

    assert.equal(authored.length, 8);
    assert.equal(authored.filter(exercise => exercise.section === 'reading').length, 4);
    assert.equal(authored.filter(exercise => ['grammar', 'lexicon'].includes(exercise.section)).length, 4);
    assert.equal(officialSources.every(source => source.full_content_bundled === false), true);
    assert.equal(officialSources.every(source => source.redistribution_status === 'no_explicit_permission_identified'), true);
    assert.equal(authored.every(exercise => exercise.source_text_reproduced === false && exercise.official_exam_question === false), true);
    assert.equal(authored.every(exercise => exercise.verification_status === 'verified' && exercise.exercise_eligible === false), true);
    assert.equal(authored.every(exercise => exercise.independent_linguistic_review === true
        && exercise.review_status === 'independent_language_review_passed'), true);
    assert.equal(authored.every(exercise => exercise.answer_explanation && exercise.skill_target && exercise.review_status), true);
    assert.equal(authored.every(exercise => exercise.source_basis.every(basis => sources.some(source => source.source_id === basis.source_id))), true);
    assert.equal(authored.every(exercise => exercise.language_review_sources.length > 0
        && exercise.language_review_sources.every(source => source.publisher && source.url.startsWith('https://') && source.claim && source.access_date)), true);
    assert.equal(authored.every(exercise => exercise.answer_key.accepted_option_indices.length > 0
        && exercise.answer_key.accepted_option_indices.includes(exercise.answer_key.option_index)
        && exercise.answer_key.accepted_option_indices.every(index => index >= 0 && index < exercise.options.length)), true);
    assert.deepEqual(authored.find(exercise => exercise.exercise_id.endsWith('agreement-001')).answer_key.accepted_option_indices, [0, 1]);
});

test('TRKI source and exercise artifacts remain precached and refresh network-first offline fallback', () => {
    const serviceWorker = read('sw.js');
    const assets = serviceWorker.match(/const ASSETS = \[(.*?)\];/su)?.[1] || '';
    const networkFirst = serviceWorker.match(/const NETWORK_FIRST_PATHS = new Set\(\[(.*?)\]\);/su)?.[1] || '';

    for (const asset of ['./data/trki/source-catalog.v1.json', './data/trki/exercises.v1.json']) {
        assert.match(assets, new RegExp(asset.replaceAll('.', '\\.'), 'u'));
        assert.match(networkFirst, new RegExp(asset.replace(/^\./u, '').replaceAll('.', '\\.'), 'u'));
        assert.equal(fs.existsSync(path.join(ROOT, asset.slice(2))), true);
    }
    assert.match(serviceWorker, /rutr-v93/u);
});

test('distinguishes the official TRKI-system source from Pushkin institutional testing blocks', () => {
    const sources = JSON.parse(read('data/trki/source-catalog.v1.json')).sources;
    const trkiSystemSource = sources.find(source => source.url === 'https://www.pushkin.institute/certificates/trki/');
    const institutionalTestingSource = sources.find(source => source.url === 'https://www.pushkin.institute/certificates/cct/tests-online/');

    assert.equal(trkiSystemSource.source_type, 'official_trki_system');
    assert.equal(trkiSystemSource.source_class, 'trki_system');
    assert.equal(trkiSystemSource.official_trki_provenance, true);
    assert.equal(trkiSystemSource.content_policy, 'official-trki-system-metadata-only');

    assert.equal(institutionalTestingSource.source_type, 'institutional_testing');
    assert.equal(institutionalTestingSource.source_class, 'pushkin_institute_institutional_testing');
    assert.equal(institutionalTestingSource.official_trki_provenance, false);
    assert.equal(institutionalTestingSource.content_policy, 'institutional-testing-metadata-only');
    assert.doesNotMatch(institutionalTestingSource.source_id, /official/u);
});
