import crypto from 'node:crypto';

const MODES = ['sentence', 'conjunctions', 'trki', 'speaking'];
const TEXT_FIELDS = new Set([
    'prompt', 'prompt_ru', 'passage', 'expected_text', 'sentence_ru',
    'completed_sentence_ru', 'text_ru', 'russian', 'target_surface_in_prompt',
    'target_tokens', 'accepted_token_sequences', 'distractors', 'options'
]);
const LINK_FIELDS = new Set(['targets', 'target_references', 'lexical_targets', 'lexical_references', 'context_references']);
const REVIEWED_STATUSES = new Set(['reviewed', 'verified']);

export function hashArtifactText(text) {
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export function buildContentCoverageRegistry({ artifacts, sourceArtifacts }) {
    const index = createLexicalIndex(artifacts.lexicon);
    assertReviewArtifactIdentities(artifacts, index);
    const senses = createSenseRows(artifacts.lexicon, artifacts);
    const unlinkedTargets = [];
    const references = new Map([...senses.values()].map(row => [row.sense_id, row]));

    addSentenceReferences(artifacts.content.sentence.exercises, references, index);
    addConjunctionReferences(artifacts.content.conjunctions, references, index, unlinkedTargets);
    addDeclaredReferences(artifacts.content.trki.exercises, 'trki', references, index, unlinkedTargets);
    addDeclaredReferences(readAloudItems(artifacts.content.speakingReadAloud), 'speaking', references, index, unlinkedTargets);
    addDeclaredReferences(artifacts.content.speakingTopics.topics, 'speaking', references, index, unlinkedTargets);

    const surfaceMentions = collectUnlinkedSurfaceMentions(artifacts, index.units);
    const pilot = validatePilotSelection(artifacts.pilot, index.units);
    attachPilotSelections(senses, pilot.entries);

    return {
        schema_version: 1,
        artifact_type: 'lexical-content-coverage-registry',
        artifact_version: 'lexical-content-coverage-v1',
        source_artifacts: [...sourceArtifacts].sort((left, right) => left.path.localeCompare(right.path)),
        source_manifest_summary: summarizeSourceManifest(artifacts.sourceManifest),
        inventory: buildInventory(artifacts.lexicon, index, senses),
        enrichment_summary: buildEnrichmentSummary(artifacts.enrichments, artifacts.categoryReviews, index),
        mode_summary: buildModeSummary(senses, surfaceMentions, unlinkedTargets),
        units: [...index.units.values()].map(unit => ({
            lexical_unit_id: unit.id,
            surface_form: unit.surface_form,
            lemma: unit.lemma,
            language: unit.language,
            entry_type: unit.entry_type,
            part_of_speech: readVerifiedPartOfSpeech(unit),
            verification_status: unit.verification_status,
            exercise_eligible: unit.exercise_eligible === true,
            enrichment_refs: mapUnitReferences(artifacts.enrichments, unit.id),
            source_line_numbers: unit.provenance?.source_line_numbers || [],
            senses: unit.senses.map(sense => senses.get(sense.sense_id))
        })),
        unresolved_surface_mentions: surfaceMentions,
        unlinked_content_targets: unlinkedTargets.sort(compareByModeAndId),
        pilot_selection: pilot
    };
}

export function createCoverageCsv(registry) {
    const header = [
        'lexical_unit_id', 'sense_id', 'surface_form', 'entry_type', 'part_of_speech',
        'unit_verification_status', 'unit_exercise_eligible', 'sense_verification_status',
        'sense_exercise_eligible', 'definition_tr', 'source_line_numbers', 'enrichment_refs',
        'category_review_refs', 'pilot_status', 'pilot_themes', 'pilot_proposed_modes',
        ...MODES.flatMap(mode => [`${mode}_target_content_ids`, `${mode}_context_content_ids`, `${mode}_publication_status`, `${mode}_owner_study_content_ids`, `${mode}_suitability`])
    ];
    const lines = [header.map(escapeCsv).join(',')];

    for (const unit of registry.units) {
        for (const sense of unit.senses) lines.push(buildCsvRow(unit, sense).map(escapeCsv).join(','));
    }
    return `${lines.join('\n')}\n`;
}

export function createCoverageReport(registry) {
    const lines = [
        '# Sözlük içerik kapsamı — Aşama 0–1 ve sahip onaylı Study yayını',
        '',
        `Sözlük artifact: ${registry.inventory.source_artifact.path} (${registry.inventory.source_artifact.version}), SHA-256 ${registry.inventory.source_artifact.sha256}.`,
        '',
        '## Şema ve envanter bulguları',
        '',
        `- ${registry.inventory.lexical_unit_count} birim ve ${registry.inventory.sense_count} anlam kapsandı.`,
        '- Tüm lexical_unit_id ve sense_id değerleri tekil ve biçimsel olarak geçerli; her anlam kimliği kendi biriminin altında doğrulandı.',
        `- Birim durumu: ${formatCounts(registry.inventory.unit_status_counts)}.`,
        `- Anlam durumu: ${formatCounts(registry.inventory.sense_status_counts)}.`,
        `- ` + '`part_of_speech`' + ` alanı birimlerde/anlamlarda yok: ${registry.inventory.part_of_speech.field_present ? 'hayır' : 'evet'}. Doğrulanmış türü olmayan kayıtlar unknown kaldı; ` + '`entry_type`' + ` kullanılmadı.`,
        `- Sözcük türü dağılımı (ayrı kayıt sınıfı): ${formatCounts(registry.inventory.entry_type_counts)}.`,
        '',
        '## Mod bazında mevcut kimlik bağlantıları',
        '',
        '| Mod | Hedef bağlantısı olan anlam | Bağlam bağlantısı olan anlam | Uygun hedef bağlantısı | Sahip onayı metadata’sı olan Study içeriği | Kimliksiz yüzey adayı | İncelenen uygunluk |',
        '|---|---:|---:|---:|---:|---:|---:|'
    ];

    for (const mode of MODES) {
        const summary = registry.mode_summary[mode];
        lines.push(`| ${mode} | ${summary.target_sense_count} | ${summary.context_sense_count} | ${summary.eligible_target_reference_count} | ${summary.owner_published_study_content_count} | ${summary.unresolved_surface_mention_count} | ${summary.suitability_assessed_sense_count} |`);
    }
    lines.push('', 'Hedef ve bağlam yalnız açık kimlik/rol alanlarıyla bağlandı. Yüzey metni taraması ayrı tutuldu; bu eşleşmelerde `lexical_unit_id` ve `sense_id` atanmadı. Artifact uygunluğu yerel JSON durumudur, canlı yayın kanıtı değildir.', '');
    lines.push('Sahip onaylı sütun yalnız açık `publication.owner_decision` metadata’sını sayar. Özellikle TRKI practice içeriği yayımlanmış olsa da exercise_eligible:false kalır; uygunluk ve yayın kararı birbirine çevrilmez. Eski sahip kararları bu yeni metadata yoksa bu sütundan türetilmez.', '');
    lines.push('## Enrichment ve review artifact’leri', '', '| Artifact | Kayıt | Geçerli kimlik bağlantısı | Durum notu |', '|---|---:|---:|---|');
    for (const item of registry.enrichment_summary.artifacts) lines.push(`| ${item.path} | ${item.record_count} | ${item.valid_identity_count} | ${item.note} |`);
    lines.push('', `Kimliksiz/bozuk content target kayıtları: ${registry.unlinked_content_targets.length}.`, '');
    lines.push('## 25 anlamlık pilot önerisi', '', 'Bu liste alıştırma içeriği değildir. B1 önceliği, öneridir; CEFR dayanağı ve mod uygunluğu henüz doğrulanmadı. Her anlam sözlükte reviewed ve exercise-eligible olmalı. Bağlaçlar modu, kaynaktaki 45 ifade kapsamı dışında kalan bu pilot kelimelerle genişletilmez.', '');
    lines.push('| Pilot | Rusça | Türkçe anlam | Önerilen modlar | Gerekçe | Bekleyen inceleme |', '|---|---|---|---|---|---|');
    for (const entry of registry.pilot_selection.entries) {
        const meaning = findMeaning(registry, entry.lexical_unit_id, entry.sense_id);
        const unit = registry.units.find(item => item.lexical_unit_id === entry.lexical_unit_id);
        lines.push(`| ${entry.pilot_id} | ${unit.surface_form} | ${meaning.definitions.join('; ')} | ${entry.proposed_modes.join(', ')} | ${entry.selection_reason_tr} | ${entry.required_review.join('; ')} |`);
    }
    lines.push('', '## Bekleyen incelemeler ve sınırlar', '');
    lines.push(`- ${registry.inventory.unit_status_counts.needs_review || 0} birim ve ${registry.inventory.sense_status_counts.needs_review || 0} anlam needs_review durumunda; uygun/verified sayılmadı.`);
    lines.push('- `part_of_speech` kaynağı bulunmadığı için sözcük türü dağılımı unknown. `entry_type` yalnız kaydın lemma/phrase/expression gibi yapısını korur.');
    lines.push('- TRKI maddelerinde açık sözlük hedef kimliği bulunmadığında pasaj yüzeyleri eşleşme adayı olarak raporlanır, anlam kimliği bağlanmaz.');
    lines.push('- Cümle Kurma ve Speaking hedef alanları açık kimlik bağlantısı sağlar; Bağlaçlar kaydında yalnız açık sözlük kimliği bulunan ifadeler bağlanır.');
    lines.push('- `mod_suitability` tüm anlamlar için unknown kaldı. Pilot mod listeleri öneridir ve yayın kararı değildir.');
    lines.push('- Bu kapsam statik analiz ve rapor üretimidir; runtime, Service Worker, kullanıcı deposu ve backup allowlist’i değiştirilmedi.');
    lines.push('', '## Tekrar üretim', '', '```sh', 'node scripts/build-content-coverage.mjs --write', 'node scripts/build-content-coverage.mjs --check', '```', '');
    lines.push('JSON/CSV statik analiz çıktısıdır; Service Worker precache ve kullanıcı yedeği kapsamına eklenmemelidir.');
    return `${lines.join('\n')}\n`;
}

export function createLexicalIndex(lexicon) {
    if (!Array.isArray(lexicon.lexical_units)) throw new Error('lexical_units zorunlu bir dizidir.');
    const units = new Map();
    const senses = new Map();

    for (const unit of lexicon.lexical_units) {
        validateUnit(unit, units);
        units.set(unit.id, unit);
        for (const sense of unit.senses) {
            validateSense(unit, sense, senses);
            senses.set(sense.sense_id, { unit, sense });
        }
    }
    return { units, senses };
}

export function validatePilotSelection(pilot, units) {
    if (!Array.isArray(pilot.entries) || pilot.entries.length !== 25) throw new Error('Pilot seçimi tam 25 anlam içermelidir.');
    const pilotIds = new Set();
    const senseIds = new Set();
    const entries = pilot.entries.map(entry => {
        if (pilotIds.has(entry.pilot_id)) throw new Error(`Tekrarlanan pilot_id: ${entry.pilot_id}`);
        if (senseIds.has(entry.sense_id)) throw new Error(`Tekrarlanan pilot sense_id: ${entry.sense_id}`);
        pilotIds.add(entry.pilot_id);
        senseIds.add(entry.sense_id);
        assertIdentity(units, entry.lexical_unit_id, entry.sense_id, entry.pilot_id);
        const unit = units.get(entry.lexical_unit_id);
        const sense = unit.senses.find(item => item.sense_id === entry.sense_id);
        if (!REVIEWED_STATUSES.has(unit.verification_status) || unit.exercise_eligible !== true
            || !REVIEWED_STATUSES.has(sense.verification_status) || sense.exercise_eligible !== true) {
            throw new Error(`Pilot kimliği reviewed ve exercise-eligible olmalıdır: ${entry.pilot_id}`);
        }
        if (!entry.theme_tr || !entry.selection_reason_tr || !entry.required_review?.length) throw new Error(`Pilot gerekçe/inceleme eksik: ${entry.pilot_id}`);
        if (!Array.isArray(entry.proposed_modes) || entry.proposed_modes.some(mode => !MODES.includes(mode))) {
            throw new Error(`Pilot mod önerisi geçersiz: ${entry.pilot_id}`);
        }
        return entry;
    });
    return { selection_status: pilot.selection_status, count: entries.length, entries };
}

function createSenseRows(lexicon, artifacts) {
    const rows = new Map();
    const enrichmentBySense = mapReferences(artifacts.enrichments, 'enrichment_id');
    const categoryBySense = mapReferences(artifacts.categoryReviews, 'review_artifact');
    for (const unit of lexicon.lexical_units) {
        for (const sense of unit.senses) {
            rows.set(sense.sense_id, {
                lexical_unit_id: unit.id,
                sense_id: sense.sense_id,
                definitions: sense.definitions || [],
                verification_status: sense.verification_status || 'unknown',
                exercise_eligible: sense.exercise_eligible === true,
                part_of_speech: readVerifiedPartOfSpeech(unit, sense),
                meaning_notes: sense.meaning_notes ?? null,
                enrichment_refs: enrichmentBySense.get(sense.sense_id) || [],
                category_review_refs: categoryBySense.get(sense.sense_id) || [],
                modes: Object.fromEntries(MODES.map(mode => [mode, {
                    target_usage: [],
                    context_usage: [],
                    publication_status: [],
                    suitability: { status: 'unknown', reason: null }
                }]))
            });
        }
    }
    return rows;
}

function validateUnit(unit, units) {
    if (!unit || typeof unit.id !== 'string' || !/^lu:[a-z0-9]+$/i.test(unit.id)) throw new Error('Geçersiz lexical_unit_id.');
    if (units.has(unit.id)) throw new Error(`Tekrarlanan lexical_unit_id: ${unit.id}`);
    if (!Array.isArray(unit.senses)) throw new Error(`senses dizisi eksik: ${unit.id}`);
}

function validateSense(unit, sense, senses) {
    if (!sense || typeof sense.sense_id !== 'string' || !/^sense:[a-z0-9]+$/i.test(sense.sense_id)) throw new Error(`Geçersiz sense_id: ${unit.id}`);
    if (senses.has(sense.sense_id)) throw new Error(`Tekrarlanan sense_id: ${sense.sense_id}`);
}

function readVerifiedPartOfSpeech(unit, sense = null) {
    const value = sense?.part_of_speech ?? unit.part_of_speech;
    const status = sense?.part_of_speech_verification_status ?? unit.part_of_speech_verification_status;
    if (typeof value === 'string' && REVIEWED_STATUSES.has(status)) return { value, status: 'verified', source_field: 'part_of_speech' };
    return { value: 'unknown', status: 'unknown', source_field: null };
}

function assertReviewArtifactIdentities(artifacts, index) {
    for (const source of [...artifacts.enrichments, ...artifacts.categoryReviews]) {
        for (const record of source.artifact.records || []) {
            const label = `${source.path}:${record.enrichment_id || record.sense_id || record.lexical_unit_id}`;
            if (record.sense_id) assertIdentity(index.units, record.lexical_unit_id, record.sense_id, label);
            else if (record.lexical_unit_id && !index.units.has(record.lexical_unit_id)) throw new Error(`Enrichment unit kimliği sözlükte yok: ${label}`);
            validateRelationUnitIds(record.value, index.units, label);
        }
    }
    for (const exercise of artifacts.content.sentence.exercises) assertIdentity(index.units, exercise.lexical_unit_id, exercise.sense_id, exercise.exercise_id);
    for (const exercise of artifacts.content.trki.exercises || []) assertDeclaredReferences(exercise, index, exercise.exercise_id);
    for (const exercise of artifacts.content.speakingReadAloud.scored_read_aloud || []) assertDeclaredReferences(exercise, index, exercise.exercise_id);
    for (const exercise of artifacts.content.speakingReadAloud.practice_read_aloud || []) assertDeclaredReferences(exercise, index, exercise.exercise_id);
    for (const exercise of artifacts.content.speakingReadAloud.prompted_exercises || []) assertDeclaredReferences(exercise, index, exercise.exercise_id);
}

function validateRelationUnitIds(value, units, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    for (const key of ['target_lexical_unit_id', 'counterpart_lexical_unit_id']) {
        const unitId = value[key];
        if (unitId && !units.has(unitId)) throw new Error(`Enrichment ilişki kimliği sözlükte yok: ${label}:${unitId}`);
    }
}

function assertDeclaredReferences(item, index, label) {
    for (const reference of collectDeclaredReferences(item)) assertIdentity(index.units, reference.unitId, reference.senseId, `${label}:${reference.sourcePath}`);
}

function addSentenceReferences(exercises, senses, index) {
    for (const exercise of exercises) {
        addReference(senses, index, {
            mode: 'sentence', usage: 'target', contentId: exercise.exercise_id,
            unitId: exercise.lexical_unit_id, senseId: exercise.sense_id,
            status: exercise.verification_status, eligible: exercise.exercise_eligible,
            scoringMode: exercise.assessment_status || null, sourcePath: 'data/sentences/sentence-exercises.v1.json', publication: exercise.publication
        });
    }
}

function addConjunctionReferences(artifact, senses, index, unlinkedTargets) {
    const phrases = new Map();
    for (const group of artifact.groups) {
        for (const phrase of group.conjunctions) {
            phrases.set(phrase.conjunction_id, { ...phrase, group_id: group.id });
            if (!phrase.lexical_unit_id && !phrase.sense_id) {
                unlinkedTargets.push({ mode: 'conjunctions', content_id: phrase.conjunction_id, target_content_id: phrase.conjunction_id, reason: 'dictionary_identity_absent' });
                continue;
            }
            addReference(senses, index, {
                mode: 'conjunctions', usage: 'target', contentId: phrase.conjunction_id,
                unitId: phrase.lexical_unit_id, senseId: phrase.sense_id,
                status: phrase.verification_status, eligible: phrase.exercise_eligible,
                scoringMode: 'content_item', sourcePath: 'data/conjunctions/conjunctions.v1.json'
            }, unlinkedTargets);
        }
    }
    for (const exercise of artifact.exercises) {
        const phrase = phrases.get(exercise.conjunction_id);
        if (!phrase?.lexical_unit_id && !phrase?.sense_id) {
            unlinkedTargets.push({ mode: 'conjunctions', content_id: exercise.exercise_id, target_content_id: exercise.conjunction_id, reason: 'dictionary_identity_absent' });
            continue;
        }
        addReference(senses, index, {
            mode: 'conjunctions', usage: 'target', contentId: exercise.exercise_id,
            unitId: phrase.lexical_unit_id, senseId: phrase.sense_id,
            status: exercise.verification_status, eligible: exercise.exercise_eligible,
            scoringMode: exercise.assessment_scope || null, sourcePath: 'data/conjunctions/conjunctions.v1.json'
        });
    }
}

function addDeclaredReferences(items, mode, senses, index, unlinkedTargets) {
    for (const item of items) {
        for (const reference of collectDeclaredReferences(item)) {
            addReference(senses, index, {
                mode, usage: reference.usage, contentId: item.exercise_id || item.topic_id,
                unitId: reference.unitId, senseId: reference.senseId,
                status: item.verification_status, eligible: item.exercise_eligible,
                scoringMode: item.scoring?.mode || null, sourcePath: reference.sourcePath, publication: item.publication
            }, unlinkedTargets);
        }
    }
}

function readAloudItems(artifact) {
    return [
        ...(artifact.scored_read_aloud || []),
        ...(artifact.practice_read_aloud || []),
        ...(artifact.prompted_exercises || [])
    ];
}

function collectDeclaredReferences(item) {
    const references = [];
    for (const field of LINK_FIELDS) {
        if (!Array.isArray(item[field])) continue;
        for (const reference of item[field]) {
            references.push({
                unitId: reference.lexical_unit_id,
                senseId: reference.sense_id,
                usage: field === 'context_references' ? 'context' : reference.usage || 'target',
                sourcePath: field
            });
        }
    }
    if (item.lexical_unit_id || item.sense_id) references.push({
        unitId: item.lexical_unit_id, senseId: item.sense_id, usage: item.usage || 'target', sourcePath: 'root'
    });
    return references;
}

function addReference(senses, index, details, unlinkedTargets = []) {
    if (!details.unitId && !details.senseId) return;
    const resolved = resolveIdentity(index, details.unitId, details.senseId, details.contentId);
    if (!resolved) {
        unlinkedTargets.push({ mode: details.mode, content_id: details.contentId, target_content_id: null, reason: 'partial_identity_reference' });
        return;
    }
    const senseRow = senses.get(details.senseId);
    if (!senseRow) throw new Error(`Sözlük anlam satırı bulunamadı: ${details.senseId}`);
    const usage = details.usage === 'context' ? 'context_usage' : 'target_usage';
    const reference = {
        content_id: details.contentId,
        source_path: details.sourcePath,
        usage_type: details.usage,
        artifact_verification_status: details.status || 'unknown',
        artifact_exercise_eligible: details.eligible === true,
        artifact_state: details.eligible === true ? 'eligible_in_local_artifact' : 'not_eligible_in_local_artifact',
        assessment_scope: details.scoringMode || null,
        publication_scope: details.publication?.scope || null,
        owner_publication_decision: details.publication?.owner_decision?.decision || null,
        publication_manifest_id: details.publication?.manifest_id || null
    };
    const modeRow = senseRow.modes[details.mode];
    const targetCollection = modeRow[usage];
    if (!targetCollection.some(item => item.content_id === reference.content_id && item.source_path === reference.source_path)) targetCollection.push(reference);
    modeRow.publication_status.push({ content_id: reference.content_id, status: reference.artifact_state, verification_status: reference.artifact_verification_status, owner_publication_decision: reference.owner_publication_decision, publication_manifest_id: reference.publication_manifest_id });
}

function resolveIdentity(index, unitId, senseId, contentId) {
    if (!unitId || !senseId) return null;
    const unit = index.units.get(unitId);
    if (!unit) throw new Error(`İçerik kimliği sözlükte yok (${contentId}): ${unitId}`);
    if (!unit.senses.some(sense => sense.sense_id === senseId)) throw new Error(`Sözlük kimlik çifti eşleşmiyor (${contentId}): ${unitId}/${senseId}`);
    return { unit, senseId };
}

function collectUnlinkedSurfaceMentions(artifacts, units) {
    const surfaceIndex = buildSurfaceIndex(units.values());
    const mentions = [];
    for (const [mode, items] of getTextItems(artifacts)) {
        for (const item of items) {
            for (const field of extractTextFields(item.value)) {
                mentions.push(...findSurfaceMentions(mode, item.contentId, field, surfaceIndex));
            }
        }
    }
    const unique = new Map(mentions.map(mention => [JSON.stringify([mention.mode, mention.content_id, mention.field, mention.matched_surface_form]), mention]));
    return [...unique.values()].sort(compareMentions);
}

function buildSurfaceIndex(units) {
    const surfaces = new Map();
    for (const unit of units) {
        if (unit.language !== 'ru' || !unit.surface_form) continue;
        const tokens = tokenizeRussian(unit.surface_form);
        if (!tokens.length) continue;
        const key = tokens.join(' ');
        const candidate = surfaces.get(key) || { surface_form: unit.surface_form, token_sequence: tokens, lexical_surface_count: 0 };
        candidate.lexical_surface_count += 1;
        surfaces.set(key, candidate);
    }
    return surfaces;
}

function getTextItems(artifacts) {
    const content = artifacts.content;
    return [
        ['sentence', content.sentence.exercises.map(item => ({ contentId: item.exercise_id, value: item }))],
        ['conjunctions', [
            ...content.conjunctions.groups.flatMap(group => group.conjunctions.map(item => ({ contentId: item.conjunction_id, value: item }))),
            ...content.conjunctions.exercises.map(item => ({ contentId: item.exercise_id, value: item }))
        ]],
        ['trki', content.trki.exercises.map(item => ({ contentId: item.exercise_id, value: item }))],
        ['speaking', [
            ...content.speakingReadAloud.scored_read_aloud.map(item => ({ contentId: item.exercise_id, value: item })),
            ...content.speakingReadAloud.practice_read_aloud.map(item => ({ contentId: item.exercise_id, value: item })),
            ...content.speakingReadAloud.prompted_exercises.map(item => ({ contentId: item.exercise_id, value: item })),
            ...content.speakingTopics.topics.map(item => ({ contentId: item.topic_id, value: item }))
        ]]
    ];
}

function extractTextFields(item, path = '') {
    const fields = [];
    for (const [key, value] of Object.entries(item || {})) {
        if (!TEXT_FIELDS.has(key)) continue;
        collectTextValue(value, path ? `${path}.${key}` : key, fields);
    }
    return fields;
}

function collectTextValue(value, fieldPath, fields) {
    if (typeof value === 'string') {
        if (/\p{Script=Cyrillic}/u.test(value)) fields.push({ field: fieldPath, text: value });
        return;
    }
    if (!Array.isArray(value)) return;
    value.forEach((item, index) => collectTextValue(item, `${fieldPath}[${index}]`, fields));
}

function findSurfaceMentions(mode, contentId, field, surfaceIndex) {
    const textTokens = tokenizeRussian(field.text);
    const mentions = [];
    for (const surface of surfaceIndex.values()) {
        if (!containsTokenSequence(textTokens, surface.token_sequence)) continue;
        mentions.push({
            mode,
            content_id: contentId,
            field: field.field,
            matched_surface_form: surface.surface_form,
            lexical_surface_count: surface.lexical_surface_count,
            identity_resolution: 'unresolved_surface_only',
            lexical_unit_id: null,
            sense_id: null
        });
    }
    return mentions;
}

function tokenizeRussian(text) {
    return (text.normalize('NFC').toLocaleLowerCase('ru-RU').replaceAll('ё', 'е').match(/[\p{L}\p{M}]+/gu) || []);
}

function containsTokenSequence(tokens, sequence) {
    for (let start = 0; start <= tokens.length - sequence.length; start += 1) {
        if (sequence.every((token, offset) => token === tokens[start + offset])) return true;
    }
    return false;
}

function assertIdentity(units, unitId, senseId, label) {
    if (!unitId || !senseId) throw new Error(`Eksik sözlük kimliği: ${label}`);
    const unit = units.get(unitId);
    if (!unit) throw new Error(`Sözlük birimi bulunamadı: ${unitId}`);
    if (!unit.senses.some(sense => sense.sense_id === senseId)) throw new Error(`Sözlük birim/anlam çifti eşleşmiyor: ${unitId}/${senseId}`);
}

function attachPilotSelections(senses, entries) {
    for (const entry of entries) {
        const sense = senses.get(entry.sense_id);
        sense.pilot_selection = {
            pilot_id: entry.pilot_id,
            status: 'candidate_selection',
            proposed_level: entry.proposed_level,
            proposed_modes: entry.proposed_modes,
            required_review: entry.required_review
        };
    }
}

function mapReferences(artifacts, idField) {
    const references = new Map();
    for (const source of artifacts) {
        const rows = source.artifact.records || [];
        for (const record of rows) {
            if (!record.sense_id) continue;
            const list = references.get(record.sense_id) || [];
            list.push({
                source_path: source.path,
                record_id: record[idField] || null,
                field: record.field || null,
                verification_status: record.verification_status || record.v3?.decision || record.status || 'review_only',
                exercise_eligible: record.exercise_eligible === true
            });
            references.set(record.sense_id, list);
        }
    }
    return references;
}

function mapUnitReferences(artifacts, unitId) {
    return artifacts.flatMap(source => (source.artifact.records || [])
        .filter(record => record.lexical_unit_id === unitId && !record.sense_id)
        .map(record => ({
            source_path: source.path,
            record_id: record.enrichment_id || null,
            field: record.field || null,
            value: record.value ?? null,
            verification_status: record.verification_status || 'unknown',
            exercise_eligible: record.exercise_eligible === true
        })));
}

function buildInventory(lexicon, index, senses) {
    const unitStatus = countValues([...index.units.values()].map(unit => unit.verification_status || 'unknown'));
    const senseStatus = countValues([...senses.values()].map(sense => sense.verification_status));
    const entryTypes = countValues([...index.units.values()].map(unit => unit.entry_type || 'unknown'));
    const partOfSpeechValues = [...index.units.values()].map(unit => readVerifiedPartOfSpeech(unit).value);
    return {
        source_artifact: {
            path: 'data/vocabulary/lexical-units.v1.json',
            version: `schema-${lexicon.schema_version}; ${lexicon.artifact_type}; ${lexicon.import_batch_id}`,
            sha256: null
        },
        lexical_unit_count: index.units.size,
        sense_count: senses.size,
        unit_status_counts: unitStatus,
        sense_status_counts: senseStatus,
        entry_type_counts: entryTypes,
        part_of_speech: {
            field_present: lexicon.lexical_units.some(unit => Object.hasOwn(unit, 'part_of_speech')
                || unit.senses.some(sense => Object.hasOwn(sense, 'part_of_speech'))),
            verified_count: partOfSpeechValues.filter(value => value !== 'unknown').length,
            unknown_count: partOfSpeechValues.filter(value => value === 'unknown').length,
            values: countValues(partOfSpeechValues)
        }
    };
}

function buildEnrichmentSummary(enrichments, categoryReviews, index) {
    const artifacts = [...enrichments, ...categoryReviews].map(source => {
        const rows = source.artifact.records || [];
        return {
            path: source.path,
            record_count: rows.length,
            valid_identity_count: rows.filter(record => isValidEvidenceIdentity(record, index)).length,
            note: source.note
        };
    });
    return { artifacts };
}

function isValidEvidenceIdentity(record, index) {
    const unit = record.lexical_unit_id ? index.units.get(record.lexical_unit_id) : null;
    if (!unit) return false;
    if (!record.sense_id) return true;
    return unit.senses.some(sense => sense.sense_id === record.sense_id);
}

function buildModeSummary(senses, surfaceMentions, unlinkedTargets) {
    return Object.fromEntries(MODES.map(mode => {
        const rows = [...senses.values()];
        const targetRefs = rows.flatMap(row => row.modes[mode].target_usage);
        const contextRefs = rows.flatMap(row => row.modes[mode].context_usage);
        return [mode, {
            target_reference_count: targetRefs.length,
            target_sense_count: new Set(rows.filter(row => row.modes[mode].target_usage.length).map(row => row.sense_id)).size,
            context_reference_count: contextRefs.length,
            context_sense_count: new Set(rows.filter(row => row.modes[mode].context_usage.length).map(row => row.sense_id)).size,
            eligible_target_reference_count: targetRefs.filter(reference => reference.artifact_exercise_eligible).length,
            owner_published_study_content_count: new Set([...targetRefs, ...contextRefs].filter(reference => reference.owner_publication_decision === 'approved_for_personal_study').map(reference => reference.content_id)).size,
            suitability_assessed_sense_count: rows.filter(row => row.modes[mode].suitability.status !== 'unknown').length,
            unresolved_surface_mention_count: surfaceMentions.filter(mention => mention.mode === mode).length,
            unlinked_target_count: unlinkedTargets.filter(item => item.mode === mode).length
        }];
    }));
}

function buildCsvRow(unit, sense) {
    const modes = MODES.flatMap(mode => {
        const item = sense.modes[mode];
        const publish = item.publication_status.map(status => `${status.content_id}:${status.status}:${status.verification_status}`);
        return [
            item.target_usage.map(reference => reference.content_id).join(';'),
            item.context_usage.map(reference => reference.content_id).join(';'),
            publish.join(';'),
            [...new Set([...item.target_usage, ...item.context_usage].filter(reference => reference.owner_publication_decision === 'approved_for_personal_study').map(reference => reference.content_id))].join(';'),
            item.suitability.status
        ];
    });
    return [
        unit.lexical_unit_id, sense.sense_id, unit.surface_form, unit.entry_type,
        unit.part_of_speech.value, unit.verification_status, unit.exercise_eligible,
        sense.verification_status, sense.exercise_eligible, sense.definitions.join('; '),
        unit.source_line_numbers.join(';'), sense.enrichment_refs.map(ref => ref.record_id).filter(Boolean).join(';'),
        sense.category_review_refs.map(ref => ref.source_path).join(';'), sense.pilot_selection?.status || '',
        sense.pilot_selection?.pilot_id || '', sense.pilot_selection?.proposed_modes.join(';') || '',
        ...modes
    ];
}

function findMeaning(registry, unitId, senseId) {
    return registry.units.find(unit => unit.lexical_unit_id === unitId).senses.find(sense => sense.sense_id === senseId);
}

function summarizeSourceManifest(manifest) {
    return {
        source_status: manifest.sourceStatus || null,
        reviewed_source: manifest.reviewedSource || null,
        source_line_count: manifest.sourceLineCount ?? null,
        reviewed_line_count: manifest.reviewedLineCount ?? null,
        original_snapshot: manifest.originalSnapshot || null
    };
}

function countValues(values) {
    return values.reduce((counts, value) => {
        const key = value || 'unknown';
        counts[key] = (counts[key] || 0) + 1;
        return counts;
    }, {});
}

function formatCounts(counts) {
    return Object.entries(counts).sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}: ${value}`).join(', ');
}

function escapeCsv(value) {
    const text = Array.isArray(value) ? value.join(';') : String(value ?? '');
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function compareMentions(left, right) {
    return left.mode.localeCompare(right.mode) || left.content_id.localeCompare(right.content_id)
        || left.field.localeCompare(right.field) || left.matched_surface_form.localeCompare(right.matched_surface_form);
}

function compareByModeAndId(left, right) {
    return left.mode.localeCompare(right.mode) || left.content_id.localeCompare(right.content_id);
}
