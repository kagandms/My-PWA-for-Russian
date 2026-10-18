import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { buildPilotPublication, mergePilotRecords, serializeArtifact, PILOT_SOURCE_PATH } from '../lib/content-coverage/pilot-publication.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CANDIDATE_DIRECTORY = 'data/content-coverage/candidates/';
const CANDIDATE_FILES = ['sentence', 'speaking', 'trki-reading', 'trki-test'].map(name => name + '-candidates.v1.json');
const PATHS = {
    sentence: 'data/sentences/sentence-exercises.v1.json',
    speaking: 'data/speaking/read-aloud-exercises.v1.json',
    trki: 'data/trki/exercises.v1.json', sources: 'data/trki/source-catalog.v1.json',
    manifest: 'data/content-coverage/pilot-study-publication.v1.json'
};

const publication = buildPilotPublication({
    reviewText: readText('docs/content-coverage-pilot-review-2026-10-14.md'),
    candidateFiles: Object.fromEntries(CANDIDATE_FILES.map(name => [name, readText(CANDIDATE_DIRECTORY + name)])),
    lexicon: readJson('data/vocabulary/lexical-units.v1.json')
});
const artifacts = buildRuntimeArtifacts(publication);
publication.manifest.preserved_records = buildPreservedRecordEvidence(artifacts);
const outputs = {
    [PILOT_SOURCE_PATH]: publication.sourceText,
    [PATHS.manifest]: serializeArtifact(publication.manifest),
    ...Object.fromEntries(Object.entries(artifacts).map(([name, artifact]) => [PATHS[name], serializeArtifact(artifact)]))
};
for (const [relativePath, text] of Object.entries(outputs)) handleOutput(relativePath, text);
process.stdout.write(JSON.stringify({ mode: process.argv.includes('--write') ? 'write' : 'check', published: publication.manifest.counts, total: 64, output_paths: Object.keys(outputs) }, null, 2) + '\n');

function buildRuntimeArtifacts(published) {
    const sentence = readJson(PATHS.sentence);
    const speaking = readJson(PATHS.speaking);
    const trki = readJson(PATHS.trki);
    sentence.exercises = mergePilotRecords(sentence.exercises, published.sentence);
    sentence.artifact_version = 'sentence-exercises-v2';
    sentence.content_version = '2.0';
    speaking.scored_read_aloud = mergePilotRecords(speaking.scored_read_aloud, published.speaking);
    speaking.artifact_version = 'speaking-read-aloud-exercises-v2';
    speaking.authored_source = published.sourceReference;
    trki.exercises = mergePilotRecords(trki.exercises, published.trki);
    trki.artifact_version = 'trki-exercises-v4';
    assert.equal(sentence.exercises.length, 53);
    assert.equal(speaking.scored_read_aloud.length, 324);
    assert.equal(trki.exercises.length, 32);
    return { sentence, speaking, trki, sources: buildTrkiSources(published) };
}

function buildTrkiSources(published) {
    const sources = readJson(PATHS.sources);
    const reference = published.sourceReference;
    const source = {
        source_id: reference.source_id, document_id: reference.document_id, version: reference.version,
        title: 'Owner-approved original personal Study pilot', publisher: 'Ru-Tr content owner / AI-assisted original authorship',
        source_type: 'original_authored', license: 'project-original; owner-approved personal Study use',
        source_path: reference.source_path, source_sha256: reference.source_sha256,
        provenance_status: 'verified', provenance_scope: 'original source identity/version; not independent linguistic approval',
        official_trki_provenance: false, source_text_reproduced: false, independent_human_review: false,
        content_policy: 'personal-study-practice-only; never Exam', access_date: '2026-10-14'
    };
    const prior = sources.sources.find(item => item.source_id === source.source_id);
    if (prior) assert.deepEqual(prior, source, 'Refusing to overwrite a changed TRKI source.');
    else sources.sources.push(source);
    sources.catalog_version = 'trki-source-catalog-v3';
    return sources;
}

function handleOutput(relativePath, text) {
    const fullPath = path.join(ROOT, relativePath);
    if (!process.argv.includes('--write')) {
        assert.equal(fs.readFileSync(fullPath, 'utf8'), text, `Stale publication artifact: ${relativePath}`);
        return;
    }
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, text);
}

function buildPreservedRecordEvidence(artifacts) {
    const collections = {
        sentence: artifacts.sentence.exercises, speaking: artifacts.speaking.scored_read_aloud,
        trki: artifacts.trki.exercises, sources: artifacts.sources.sources
    };
    return Object.fromEntries(Object.entries(collections).map(([name, records]) => {
        const preserved = records.filter(record => record.publication?.manifest_id !== publication.manifest.manifest_id
            && record.source_id !== publication.sourceReference.source_id);
        return [name, { count: preserved.length, sha256: crypto.createHash('sha256').update(serializeArtifact(preserved)).digest('hex') }];
    }));
}

function readText(relativePath) { return fs.readFileSync(path.join(ROOT, relativePath), 'utf8'); }
function readJson(relativePath) { return JSON.parse(readText(relativePath)); }
