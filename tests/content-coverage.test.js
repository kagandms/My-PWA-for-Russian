import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createLexicalIndex, hashArtifactText, validatePilotSelection } from '../lib/content-coverage/registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('coverage registry inventories every unique valid unit and sense identity', () => {
    const lexicon = loadJson('data/vocabulary/lexical-units.v1.json');
    const registry = loadJson('data/content-coverage/coverage-registry.v1.json');
    const index = createLexicalIndex(lexicon);

    assert.equal(index.units.size, 2136);
    assert.equal(index.senses.size, 2293);
    assert.equal(registry.inventory.lexical_unit_count, index.units.size);
    assert.equal(registry.inventory.sense_count, index.senses.size);
    assert.equal(registry.units.reduce((count, unit) => count + unit.senses.length, 0), index.senses.size);
    for (const unit of registry.units) {
        assert.ok(index.units.has(unit.lexical_unit_id));
        for (const sense of unit.senses) assert.ok(index.units.get(unit.lexical_unit_id).senses.some(item => item.sense_id === sense.sense_id));
    }
});

test('missing part_of_speech remains unknown and is not inferred from entry_type or enrichment tags', () => {
    const lexicon = loadJson('data/vocabulary/lexical-units.v1.json');
    const registry = loadJson('data/content-coverage/coverage-registry.v1.json');

    assert.equal(lexicon.lexical_units.some(unit => Object.hasOwn(unit, 'part_of_speech')
        || unit.senses.some(sense => Object.hasOwn(sense, 'part_of_speech'))), false);
    assert.equal(registry.inventory.part_of_speech.field_present, false);
    assert.equal(registry.inventory.part_of_speech.verified_count, 0);
    assert.equal(registry.inventory.part_of_speech.unknown_count, 2136);
    assert.ok(registry.units.every(unit => unit.part_of_speech.value === 'unknown'));
});

test('needs_review and modality suitability remain distinct from suitability approval', () => {
    const registry = loadJson('data/content-coverage/coverage-registry.v1.json');
    const needsReviewUnits = registry.units.filter(unit => unit.verification_status === 'needs_review');
    const needsReviewSenses = registry.units.flatMap(unit => unit.senses).filter(sense => sense.verification_status === 'needs_review');

    assert.equal(needsReviewUnits.length, 280);
    assert.equal(needsReviewSenses.length, 282);
    assert.ok(needsReviewUnits.every(unit => unit.exercise_eligible === false));
    assert.ok(needsReviewSenses.every(sense => sense.exercise_eligible === false));
    assert.ok(registry.units.flatMap(unit => unit.senses).every(sense => Object.values(sense.modes).every(mode => mode.suitability.status === 'unknown')));
});

test('text-only mentions never receive a dictionary identity and explicit target/context links stay separate', () => {
    const registry = loadJson('data/content-coverage/coverage-registry.v1.json');
    const counts = registry.mode_summary;

    assert.ok(registry.unresolved_surface_mentions.length > 0);
    assert.ok(registry.unresolved_surface_mentions.every(mention => mention.identity_resolution === 'unresolved_surface_only'
        && mention.lexical_unit_id === null && mention.sense_id === null));
    assert.equal(counts.trki.target_reference_count, 8);
    assert.equal(counts.trki.context_reference_count, 18);
    assert.equal(counts.sentence.target_reference_count, 53);
    assert.equal(counts.sentence.context_reference_count, 0);
    for (const unit of registry.units) {
        for (const sense of unit.senses) {
            for (const mode of Object.values(sense.modes)) {
                assert.ok(mode.target_usage.every(reference => reference.usage_type !== 'context'));
                assert.ok(mode.context_usage.every(reference => reference.usage_type === 'context'));
            }
        }
    }
});

test('pilot contains 25 unique reviewed and eligible meanings with traceable identity pairs', () => {
    const lexicon = loadJson('data/vocabulary/lexical-units.v1.json');
    const pilot = loadJson('data/content-coverage/pilot-selection.v1.json');
    const selection = validatePilotSelection(pilot, createLexicalIndex(lexicon).units);

    assert.equal(selection.count, 25);
    assert.equal(new Set(selection.entries.map(entry => entry.sense_id)).size, 25);
    assert.ok(selection.entries.every(entry => entry.proposed_modes.length > 0 && entry.required_review.length > 0));
});

test('registry records source SHA-256 and reproduces byte-for-byte', () => {
    const registry = loadJson('data/content-coverage/coverage-registry.v1.json');
    const lexiconText = fs.readFileSync(path.join(ROOT, 'data/vocabulary/lexical-units.v1.json'), 'utf8');
    const source = registry.source_artifacts.find(item => item.path === 'data/vocabulary/lexical-units.v1.json');
    const check = spawnSync(process.execPath, ['scripts/build-content-coverage.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });

    assert.equal(source.sha256, hashArtifactText(lexiconText));
    assert.equal(registry.inventory.source_artifact.sha256, source.sha256);
    assert.equal(check.status, 0, check.stderr || check.stdout);
});

test('duplicate and invalid lexical identities are rejected', () => {
    const validUnit = { id: 'lu:abc123', senses: [{ sense_id: 'sense:def456' }] };

    assert.throws(() => createLexicalIndex({ lexical_units: [validUnit, validUnit] }), /Tekrarlanan lexical_unit_id/);
    assert.throws(() => createLexicalIndex({ lexical_units: [{ ...validUnit, id: 'bad' }] }), /Geçersiz lexical_unit_id/);
    assert.throws(() => createLexicalIndex({ lexical_units: [{ ...validUnit, senses: [{ sense_id: 'bad' }] }] }), /Geçersiz sense_id/);
});

function loadJson(relativePath) {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), 'utf8'));
}
