import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createLexicalIndex } from './registry.mjs';

export const PILOT_PUBLICATION_ID = 'publication:pilot-study-2026-10-14-v1';
export const PILOT_SOURCE_PATH = 'data/study/pilot-sources.v1.json';
const REVIEW_PATH = 'docs/content-coverage-pilot-review-2026-10-14.md';
const CANDIDATE_DIRECTORY = 'data/content-coverage/candidates/';
const HELD_IDS = ['pilot-sentence:02', 'pilot-speaking:02'];
const OWNER_DECISION = Object.freeze({
    decision: 'approved_for_personal_study', decided_on: '2026-10-14',
    authority: 'explicit_content_owner_instruction_in_this_task',
    independent_human_review: false
});
const MODE_COUNTS = { sentence: 24, speaking: 24, reading: 8, grammar: 4, lexicon: 4 };

/** Extract the owner's exact reviewed allowlist; reject drift, duplicates and held IDs. */
export function parsePilotAllowlist(reviewText) {
    const heading = '### Study’ye önerilen kesin aday listesi (64)';
    assert.equal(reviewText.split(heading).length, 2, 'The exact reviewed allowlist heading is required.');
    const section = reviewText.split(heading)[1].split('### Bekleyenler')[0];
    const ids = [...section.matchAll(/`(pilot-[^`\s]+)`/gu)].map(match => match[1]);
    assert.equal(ids.length, 64, 'Publication requires exactly 64 candidates.');
    assert.equal(new Set(ids).size, 64, 'Publication allowlist must not contain duplicates.');
    assert.ok(HELD_IDS.every(id => !ids.includes(id)), 'Held candidates cannot be published.');
    return ids;
}

/** Build immutable publication copies from reviewed snapshots and canonical identities. */
export function buildPilotPublication({ reviewText, candidateFiles, lexicon }) {
    const ids = parsePilotAllowlist(reviewText);
    const inputs = indexCandidates(candidateFiles);
    const index = createLexicalIndex(lexicon);
    const selected = ids.map(id => assertCandidate(inputs.get(id), id, index));
    const counts = Object.fromEntries(Object.keys(MODE_COUNTS).map(mode => [mode, selected.filter(item => item.mode === mode).length]));
    assert.deepEqual(counts, MODE_COUNTS, 'Mode counts must match the approved scope.');
    const sourceArtifact = buildSourceArtifact(selected);
    const sourceText = serializeArtifact(sourceArtifact);
    const sourceReference = createSourceReference(hashText(sourceText));
    const entries = selected.map(item => buildManifestEntry(item));
    return {
        manifest: buildManifest({ reviewText, counts, entries, sourceReference }),
        sourceText, sourceArtifact, sourceReference,
        sentence: selected.filter(item => item.mode === 'sentence').map(publishSentence),
        speaking: selected.filter(item => item.mode === 'speaking').map(item => publishSpeaking(item, sourceReference)),
        trki: selected.filter(item => ['reading', 'grammar', 'lexicon'].includes(item.mode)).map(publishTrki)
    };
}

/** Append publication copies idempotently, failing on collisions or locally edited copies. */
export function mergePilotRecords(existing, additions) {
    const identities = new Map();
    for (const entry of existing) {
        assert.ok(entry.exercise_id && !identities.has(entry.exercise_id), 'Existing exercise IDs must be unique.');
        identities.set(entry.exercise_id, entry);
    }
    const result = [...existing];
    for (const addition of additions) {
        const prior = identities.get(addition.exercise_id);
        if (prior) assert.deepEqual(prior, addition, `Refusing to overwrite exercise ${addition.exercise_id}`);
        else {
            assert.ok(!result.some(entry => entry.candidate_id === addition.candidate_id), 'Candidate already published with another ID.');
            result.push(addition);
            identities.set(addition.exercise_id, addition);
        }
    }
    return result;
}

function indexCandidates(candidateFiles) {
    const indexed = new Map();
    for (const [name, text] of Object.entries(candidateFiles)) {
        const artifact = JSON.parse(text);
        const source = { path: CANDIDATE_DIRECTORY + name, version: artifact.artifact_version, sha256: hashText(text) };
        const groups = candidateGroups(artifact);
        for (const item of groups) {
            const id = item.candidate.candidate_id || item.candidate.question_id;
            assert.ok(!indexed.has(id), `Duplicate candidate ${id}`);
            indexed.set(id, { ...item, source });
        }
    }
    return indexed;
}

function candidateGroups(artifact) {
    if (artifact.artifact_type === 'sentence-practice-candidate-content') return artifact.candidates.map(candidate => ({ candidate, mode: 'sentence' }));
    if (artifact.artifact_type === 'speaking-read-aloud-candidate-content') return artifact.candidates.map(candidate => ({ candidate, mode: 'speaking' }));
    if (artifact.passages) return artifact.passages.flatMap(passage => passage.questions.map(candidate => ({ candidate, passage, mode: 'reading' })));
    return ['grammar', 'lexicon'].flatMap(mode => (artifact[mode + '_questions'] || []).map(candidate => ({ candidate, mode })));
}

function assertCandidate(item, id, index) {
    assert.ok(item, `Allowlisted candidate missing: ${id}`);
    const { candidate, passage } = item;
    assert.equal(candidate.verification_status, 'candidate', `${id} source must stay candidate.`);
    assert.equal(candidate.exercise_eligible, false, `${id} source must stay ineligible.`);
    assert.equal(candidate.editorial_review.study_recommendation, 'recommend_study', `${id} lacks a Study recommendation.`);
    assert.equal(candidate.editorial_review.independent_human_review, false);
    const references = passage?.lexical_references || [candidate];
    for (const reference of references) {
        const resolved = index.senses.get(reference.sense_id);
        assert.equal(resolved?.unit.id, reference.lexical_unit_id, `${id} has an invalid identity pair.`);
        assert.equal(resolved.unit.exercise_eligible, true);
        assert.equal(resolved.sense.exercise_eligible, true);
        assert.notEqual(resolved.unit.verification_status, 'needs_review');
        assert.notEqual(resolved.sense.verification_status, 'needs_review');
    }
    return item;
}

function buildSourceArtifact(selected) {
    const sentences = selected.filter(item => item.mode === 'sentence').map(({ candidate }) => ({
        source_sentence_id: candidate.shared_original_sentence_id,
        candidate_id: candidate.candidate_id, pilot_id: candidate.pilot_id,
        expected_text: candidate.sentence_ru, meaning_tr: candidate.sentence_tr,
        targets: [speakingTarget(candidate)], language_sources: candidate.sources
    }));
    const passages = [...new Map(selected.filter(item => item.passage).map(item => [item.passage.id, item.passage])).values()];
    const questions = selected.filter(item => ['grammar', 'lexicon'].includes(item.mode)).map(item => item.candidate);
    return {
        schema_version: 1, artifact_type: 'study-authored-sources', artifact_version: 'pilot-study-sources-v1',
        source_id: 'src:pilot-study-2026-10-14', document_id: 'doc:pilot-study-2026-10-14',
        content_origin: 'original_authored', official_exam_question: false, source_text_reproduced: false,
        publication: publicationMetadata(), sentences,
        passages: passages.map(passage => ({ passage_id: passage.id, text: passage.text, meaning_tr: passage.tr, lexical_references: passage.lexical_references })),
        questions: selected.filter(item => item.mode === 'reading').map(item => sourceQuestion(item.candidate)).concat(questions.map(sourceQuestion))
    };
}

function sourceQuestion(candidate) {
    return { source_question_id: candidate.question_id, prompt: candidate.prompt, options: candidate.options, accepted_option_ids: candidate.accepted_option_ids };
}

function createSourceReference(sha256) {
    return {
        source_id: 'src:pilot-study-2026-10-14', document_id: 'doc:pilot-study-2026-10-14',
        version: 'pilot-study-sources-v1', source_path: PILOT_SOURCE_PATH, source_sha256: sha256
    };
}

function buildManifestEntry({ candidate, mode, source }) {
    const candidateId = candidate.candidate_id || candidate.question_id;
    return {
        candidate_id: candidateId, pilot_id: candidate.pilot_id || null, mode,
        exercise_id: publicationExerciseId(candidateId, mode),
        artifact_path: mode === 'sentence' ? 'data/sentences/sentence-exercises.v1.json'
            : mode === 'speaking' ? 'data/speaking/read-aloud-exercises.v1.json' : 'data/trki/exercises.v1.json',
        candidate_source: source
    };
}

function buildManifest({ reviewText, counts, entries, sourceReference }) {
    return {
        schema_version: 1, artifact_type: 'personal-study-publication-manifest', manifest_id: PILOT_PUBLICATION_ID,
        allowlist_source: { path: REVIEW_PATH, sha256: hashText(reviewText), heading: 'Study’ye önerilen kesin aday listesi (64)' },
        owner_publication_decision: OWNER_DECISION, independent_human_review: false,
        ai_editorial_review: { pass: 2, path: REVIEW_PATH, independent_human_review: false },
        counts, candidate_count: entries.length, excluded_candidate_ids: HELD_IDS,
        runtime_source: sourceReference, entries
    };
}

function publicationExerciseId(candidateId, mode) {
    if (mode === 'sentence') return `sentence:pilot-study:${candidateId.split(':')[1]}`;
    if (mode === 'speaking') return `speaking:read-aloud:pilot-study:${candidateId.split(':')[1]}`;
    const suffix = candidateId.replace('pilot-trki-' + mode + '-', '');
    return `trki:b1:${mode}:pilot-study-${suffix}`;
}

function publicationMetadata() {
    return { manifest_id: PILOT_PUBLICATION_ID, scope: 'personal-study-only', owner_decision: OWNER_DECISION };
}

function commonPublication(candidate, mode) {
    const candidateId = candidate.candidate_id || candidate.question_id;
    return {
        exercise_id: publicationExerciseId(candidateId, mode), candidate_id: candidateId,
        ...(candidate.pilot_id ? { pilot_id: candidate.pilot_id } : {}), content_version: 'pilot-study-v1',
        publication: publicationMetadata(), ai_editorial_review: candidate.editorial_review,
        independent_human_review: false, independent_human_linguistic_review: false,
        review_reference: REVIEW_PATH, review_status: 'owner_approved_personal_study_after_ai_editorial_review'
    };
}

function publishSentence({ candidate, mode, source }) {
    return {
        ...commonPublication(candidate, mode), lexical_unit_id: candidate.lexical_unit_id, sense_id: candidate.sense_id,
        target_surface_in_prompt: candidate.russian_surface_in_sentence,
        direction: candidate.direction, prompt: candidate.prompt, sentence_ru: candidate.sentence_ru, sentence_tr: candidate.sentence_tr,
        target_tokens: candidate.target_tokens, accepted_token_sequences: candidate.accepted_token_sequences,
        distractors: candidate.distractors, constraints: [], ambiguity_notes: candidate.ambiguity_handling.notes,
        all_known_natural_orders_reviewed: false, unlisted_answer_policy: candidate.unlisted_answer_policy,
        provenance: { source: 'original_authored_pilot', candidate_source: source, language_sources: candidate.sources },
        verification_status: 'verified', exercise_eligible: true,
        verification_scope: 'owner-approved Study publication and reviewed answer list; not independent expert approval'
    };
}

function speakingTarget(candidate) {
    return { lexical_unit_id: candidate.lexical_unit_id, sense_id: candidate.sense_id, target_surface: candidate.russian_surface_in_sentence };
}

function publishSpeaking({ candidate, mode, source }, sourceReference) {
    return {
        ...commonPublication(candidate, mode), expected_text: candidate.expected_text, meaning_tr: candidate.sentence_tr,
        targets: [speakingTarget(candidate)],
        source: { source_kind: 'original_authored', ...sourceReference, source_sentence_id: `pilot-sentence-source:${candidate.candidate_id.split(':')[1]}` },
        candidate_source: source, language_sources: candidate.sources,
        verification_status: 'verified', exercise_eligible: true,
        verification_scope: 'owner-approved read-aloud source/target alignment; no pronunciation or grammar claim'
    };
}

function publishTrki({ candidate, passage, mode, source }) {
    const accepted = candidate.accepted_option_ids.map(id => candidate.options.findIndex(option => option.option_id === id));
    assert.ok(accepted.length && accepted.every(index => index >= 0), 'Published answer key must reference supplied options.');
    return {
        ...commonPublication(candidate, mode), level: 'B1', level_basis: 'editorial_estimate_not_official_CEFR', section: mode,
        exercise_type: 'multiple_choice', prompt: candidate.prompt, options: candidate.options.map(option => option.text),
        answer_key: { option_index: accepted[0], accepted_option_indices: accepted },
        answer_explanation: candidate.rationale_tr || candidate.answer_rationale_tr,
        source_reference: { source_id: 'src:pilot-study-2026-10-14', document_id: 'doc:pilot-study-2026-10-14', version: 'pilot-study-sources-v1', locator: `questions/${candidate.question_id}` },
        candidate_source: source, content_origin: 'original_authored', source_text_reproduced: false, official_exam_question: false,
        source_basis: [{ source_id: 'src:official:pushkin-trki-overview', claim: 'Task-format reference only; these microtexts and questions are original practice content.' }],
        skill_target: passage?.skill || candidate.linguistic_target.join('; '),
        independent_linguistic_review: false, verification_status: 'candidate', exercise_eligible: false,
        scoring: { mode: 'practice_only', points: 0 }, exam_eligible: false,
        option_reviews: candidate.option_reviews,
        ...(passage ? readingPublicationFields(passage) : { lexical_unit_id: candidate.lexical_unit_id, sense_id: candidate.sense_id, language_review_sources: candidate.language_sources })
    };
}

function readingPublicationFields(passage) {
    return {
        passage: passage.text, passage_meaning_tr: passage.tr,
        passage_alignment: { passage_id: `trki:passage:pilot-study-${passage.id.slice(-2)}`, paragraph_ids: ['paragraph-1'] },
        context_references: passage.lexical_references.map(reference => ({ ...reference, role: 'context', usage: 'context' })),
        lexical_measurement: 'reading_comprehension_only; no lexical mastery inference'
    };
}

/** Serialize deterministic UTF-8 publication artifacts for source hashes and reproducibility. */
export function serializeArtifact(artifact) { return JSON.stringify(artifact, null, 2) + '\n'; }

function hashText(text) { return crypto.createHash('sha256').update(text).digest('hex'); }
