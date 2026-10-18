import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    buildContentCoverageRegistry,
    createCoverageCsv,
    createCoverageReport,
    createLexicalIndex,
    hashArtifactText
} from '../lib/content-coverage/registry.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INPUT_PATHS = {
    lexicon: 'data/vocabulary/lexical-units.v1.json',
    sourceManifest: 'data/vocabulary/source-manifest.v1.json',
    legacyIdentityMap: 'data/vocabulary/legacy-identity-map.v1.json',
    enrichments: [
        ['data/vocabulary/enrichment.v1b.json', 'curated enrichment; review status is preserved'],
        ['data/vocabulary/enrichment-corpus.v1b.json', 'corpus candidates; not treated as verified usage'],
        ['data/vocabulary/enrichment-corpus-quality.v1b3.json', 'quality candidates; not treated as language approval']
    ],
    categoryReviews: [
        ['docs/category-candidates-v1.review.json', 'proposed categories; not lexical verification'],
        ['docs/category-candidates-v2.semantic-review.json', 'semantic proposals; not owner approval'],
        ['docs/category-candidates-v3.adjudicated-review.json', 'provisional adjudication; review state is preserved']
    ],
    content: {
        sentence: 'data/sentences/sentence-exercises.v1.json',
        conjunctions: 'data/conjunctions/conjunctions.v1.json',
        trki: 'data/trki/exercises.v1.json',
        trkiSources: 'data/trki/source-catalog.v1.json',
        speakingReadAloud: 'data/speaking/read-aloud-exercises.v1.json',
        speakingTopics: 'data/speaking/free-speech-topics.v1.json'
    },
    pilot: 'data/content-coverage/pilot-selection.v1.json'
};
const OUTPUT_PATHS = {
    json: 'data/content-coverage/coverage-registry.v1.json',
    csv: 'data/content-coverage/coverage-registry.v1.csv',
    report: 'docs/content-coverage-report-2026-10-14.md'
};

const mode = process.argv.includes('--write') ? 'write' : 'check';
if (process.argv.includes('--write') && process.argv.includes('--check')) throw new Error('Use either --write or --check.');
const snapshot = loadSnapshot(PROJECT_ROOT);
const registry = buildContentCoverageRegistry(snapshot);
registry.inventory.source_artifact.sha256 = snapshot.sourceArtifacts.find(source => source.path === INPUT_PATHS.lexicon).sha256;
registry.identity_map_summary = inspectLegacyIdentityMap(snapshot.artifacts.legacyIdentityMap, createLexicalIndex(snapshot.artifacts.lexicon));
const outputs = createOutputs(registry);
if (mode === 'write') writeOutputs(PROJECT_ROOT, outputs);
else checkOutputs(PROJECT_ROOT, outputs);
process.stdout.write(`${JSON.stringify({ mode, counts: registry.inventory, mode_summary: registry.mode_summary, output_paths: Object.values(OUTPUT_PATHS) }, null, 2)}\n`);

function loadSnapshot(projectRoot) {
    const sourceArtifacts = [];
    const load = relativePath => {
        const text = fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
        const artifact = JSON.parse(text);
        sourceArtifacts.push({
            path: relativePath,
            artifact_type: artifact.artifact_type || artifact.artifact || artifact.report_type || null,
            version: getArtifactVersion(artifact),
            sha256: hashArtifactText(text)
        });
        return artifact;
    };
    const artifacts = {
        lexicon: load(INPUT_PATHS.lexicon),
        sourceManifest: load(INPUT_PATHS.sourceManifest),
        legacyIdentityMap: load(INPUT_PATHS.legacyIdentityMap),
        enrichments: INPUT_PATHS.enrichments.map(([filePath, note]) => ({ path: filePath, note, artifact: load(filePath) })),
        categoryReviews: INPUT_PATHS.categoryReviews.map(([filePath, note]) => ({ path: filePath, note, artifact: load(filePath) })),
        content: Object.fromEntries(Object.entries(INPUT_PATHS.content).map(([key, filePath]) => [key, load(filePath)])),
        pilot: load(INPUT_PATHS.pilot)
    };
    return { artifacts, sourceArtifacts };
}

function getArtifactVersion(artifact) {
    return String(
        artifact.artifact_version || artifact.content_version || artifact.enrichment_version
        || artifact.quality_gate_version || artifact.mapping_version || artifact.metadata?.adjudication_version
        || artifact.schema_version || artifact.schemaVersion || 'version-unspecified'
    );
}

function inspectLegacyIdentityMap(identityMap, index) {
    let checkedPairs = 0;
    let invalidPairs = 0;
    for (const entry of identityMap.entries || []) {
        if (!entry.lexical_unit_id) continue;
        const unit = index.units.get(entry.lexical_unit_id);
        if (!unit) {
            invalidPairs += 1;
            continue;
        }
        for (const senseId of entry.sense_ids || []) {
            checkedPairs += 1;
            if (!unit.senses.some(sense => sense.sense_id === senseId)) invalidPairs += 1;
        }
    }
    if (invalidPairs) throw new Error(`legacy-identity-map has ${invalidPairs} invalid unit/sense references.`);
    return {
        entry_count: (identityMap.entries || []).length,
        invalid_source_row_count: (identityMap.invalid_source_rows || []).length,
        checked_sense_link_count: checkedPairs,
        invalid_identity_link_count: invalidPairs
    };
}

function createOutputs(registry) {
    return {
        [OUTPUT_PATHS.json]: `${JSON.stringify(registry, null, 2)}\n`,
        [OUTPUT_PATHS.csv]: createCoverageCsv(registry),
        [OUTPUT_PATHS.report]: createCoverageReport(registry)
    };
}

function writeOutputs(projectRoot, outputs) {
    for (const [relativePath, text] of Object.entries(outputs)) {
        const outputPath = path.join(projectRoot, relativePath);
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
        fs.writeFileSync(outputPath, text, 'utf8');
    }
}

function checkOutputs(projectRoot, outputs) {
    for (const [relativePath, expected] of Object.entries(outputs)) {
        const actual = fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
        if (actual !== expected) throw new Error(`Coverage output is stale: ${relativePath}; run --write.`);
    }
}
