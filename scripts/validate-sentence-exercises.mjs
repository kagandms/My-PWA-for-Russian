import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');

export function validateCandidateArtifact(candidateArtifact, lexicalUnitsArtifact) {
    const errors = [];
    const warnings = [];

    if (!candidateArtifact || candidateArtifact.schema_version !== 1) {
        errors.push('Candidate artifact schema_version must be 1.');
        return { ok: false, errors, warnings };
    }

    if (!Array.isArray(candidateArtifact.candidates)) {
        errors.push('Candidate artifact must contain a candidates array.');
        return { ok: false, errors, warnings };
    }

    // Build index of canonical lexical units and senses
    const unitsById = new Map();
    const sensesById = new Map();

    for (const unit of lexicalUnitsArtifact?.lexical_units || []) {
        unitsById.set(unit.id, unit);
        for (const sense of unit.senses || []) {
            sensesById.set(sense.sense_id, { sense, unit });
        }
    }

    const seenIds = new Set();
    let trToRuCount = 0;
    let ruToTrCount = 0;

    for (const [idx, item] of candidateArtifact.candidates.entries()) {
        const prefix = `Candidate #${idx + 1} (${item.candidate_id || 'unidentified'}):`;

        if (!item.candidate_id || seenIds.has(item.candidate_id)) {
            errors.push(`${prefix} duplicate or missing candidate_id.`);
        }
        seenIds.add(item.candidate_id);

        if (!['tr->ru', 'ru->tr'].includes(item.direction)) {
            errors.push(`${prefix} invalid direction '${item.direction}'. Must be 'tr->ru' or 'ru->tr'.`);
        } else if (item.direction === 'tr->ru') {
            trToRuCount++;
        } else {
            ruToTrCount++;
        }

        if (!item.prompt || typeof item.prompt !== 'string') {
            errors.push(`${prefix} prompt must be a non-empty string.`);
        }

        if (!Array.isArray(item.target_tokens) || item.target_tokens.length === 0) {
            errors.push(`${prefix} target_tokens must be a non-empty array.`);
        }

        if (!Array.isArray(item.accepted_token_sequences) || item.accepted_token_sequences.length === 0) {
            errors.push(`${prefix} accepted_token_sequences must be a non-empty array of token sequences.`);
        }

        if (!Array.isArray(item.distractors)) {
            errors.push(`${prefix} distractors must be an array.`);
        }

        // Candidates must strictly remain unpromoted
        if (item.verification_status !== 'candidate') {
            errors.push(`${prefix} candidate record must have verification_status: 'candidate', got '${item.verification_status}'.`);
        }
        if (item.exercise_eligible !== false) {
            errors.push(`${prefix} candidate record must have exercise_eligible: false.`);
        }

        // Ambiguity resolution check
        if (!item.ambiguity_handling || !item.ambiguity_handling.type || !item.ambiguity_handling.notes) {
            warnings.push(`${prefix} missing or incomplete ambiguity_handling metadata.`);
        }

        // Canonical referential integrity
        const unit = unitsById.get(item.lexical_unit_id);
        if (!unit) {
            errors.push(`${prefix} references unknown lexical_unit_id '${item.lexical_unit_id}'.`);
            continue;
        }

        if (!unit.exercise_eligible || unit.verification_status === 'needs_review') {
            errors.push(`${prefix} references ineligible lexical unit '${unit.id}' (eligible=${unit.exercise_eligible}, status=${unit.verification_status}).`);
        }

        const senseRecord = sensesById.get(item.sense_id);
        if (!senseRecord || senseRecord.unit.id !== unit.id) {
            errors.push(`${prefix} references sense '${item.sense_id}' which does not belong to unit '${unit.id}'.`);
            continue;
        }

        const { sense } = senseRecord;
        if (!sense.exercise_eligible || sense.verification_status === 'needs_review') {
            errors.push(`${prefix} references ineligible sense '${sense.sense_id}'.`);
        }

        if (!Array.isArray(sense.definitions) || sense.definitions.length === 0) {
            errors.push(`${prefix} referenced sense '${sense.sense_id}' has empty definitions.`);
        }
    }

    return {
        ok: errors.length === 0,
        errors,
        warnings,
        counts: {
            total: candidateArtifact.candidates.length,
            tr_to_ru: trToRuCount,
            ru_to_tr: ruToTrCount
        }
    };
}

export function validateProductionArtifact(prodArtifact) {
    const errors = [];
    if (!prodArtifact || prodArtifact.schema_version !== 1) {
        errors.push('Production artifact schema_version must be 1.');
        return { ok: false, errors };
    }
    if (!Array.isArray(prodArtifact.exercises)) {
        errors.push('Production artifact must contain an exercises array.');
        return { ok: false, errors };
    }
    for (const [idx, item] of prodArtifact.exercises.entries()) {
        if (item.verification_status !== 'verified' || item.exercise_eligible !== true) {
            errors.push(`Production exercise #${idx + 1} (${item.exercise_id}) must be verified and eligible.`);
        }
    }
    return {
        ok: errors.length === 0,
        errors,
        exercise_count: prodArtifact.exercises.length
    };
}

// CLI execution
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    const luPath = path.join(ROOT, 'data/vocabulary/lexical-units.v1.json');
    const candPath = path.join(ROOT, 'data/sentences/candidates/sentence-candidates.draft.json');
    const prodPath = path.join(ROOT, 'data/sentences/sentence-exercises.v1.json');

    const lexicalUnits = JSON.parse(fs.readFileSync(luPath, 'utf8'));
    const candidates = JSON.parse(fs.readFileSync(candPath, 'utf8'));
    const production = JSON.parse(fs.readFileSync(prodPath, 'utf8'));

    const candResult = validateCandidateArtifact(candidates, lexicalUnits);
    console.log('--- Candidate Validation Result ---');
    console.log(`Valid: ${candResult.ok}`);
    console.log(`Counts: Total=${candResult.counts?.total}, TR->RU=${candResult.counts?.tr_to_ru}, RU->TR=${candResult.counts?.ru_to_tr}`);
    if (candResult.warnings.length > 0) {
        console.log(`Warnings (${candResult.warnings.length}):`, candResult.warnings);
    }
    if (!candResult.ok) {
        console.error('Errors:', candResult.errors);
        process.exit(1);
    }

    const prodResult = validateProductionArtifact(production);
    console.log('--- Production Artifact Result ---');
    console.log(`Valid: ${prodResult.ok}`);
    console.log(`Production exercises count: ${prodResult.exercise_count}`);
    if (!prodResult.ok) {
        console.error('Errors:', prodResult.errors);
        process.exit(1);
    }

    console.log('All sentence content validation passed successfully.');
}
