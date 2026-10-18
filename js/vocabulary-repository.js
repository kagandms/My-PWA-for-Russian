/**
 * Versioned vocabulary access boundary. Legacy consumers receive data only
 * through buildLegacyWords; the canonical JSON objects stay inside this layer.
 */

(function exposeVocabularyRepository(root) {
    const DEFAULT_PATHS = Object.freeze({
        base: 'data/vocabulary/lexical-units.v1.json',
        reviewed: 'data/vocabulary/enrichment.v1b.json',
        corpus: 'data/vocabulary/enrichment-corpus.v1b.json',
        quality: 'data/vocabulary/enrichment-corpus-quality.v1b3.json',
        identity: 'data/vocabulary/legacy-identity-map.v1.json',
        acceptedAnswers: 'data/vocabulary/typed-recall-accepted-answers.v1.json',
        productionVerbs: 'data/vocabulary/production-verb-forms.v1.json'
    });
    const QUALITY_FIELDS = new Set([
        'candidate_text',
        'candidate_type',
        'classification_reason',
        'classification_rationale',
        'classification_method'
    ]);
    const PROTECTED_BASE_FIELDS = new Set([
        'definitions',
        'meaning_notes',
        'register',
        'domain',
        'examples',
        'collocations',
        'relations',
        'raw_entry',
        'raw_entries',
        'entry_type',
        'surface_form',
        'lemma'
    ]);

    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function normalizeLookupValue(value) {
        return String(value || '').trim().toLocaleLowerCase('ru-RU');
    }

    function requireArray(value, name) {
        if (!Array.isArray(value)) throw new Error(`${name} must be an array.`);
    }

    function validateUniqueId(map, id, label) {
        if (!id || map.has(id)) throw new Error(`Duplicate or missing ${label}: ${id || 'unknown'}`);
        if (typeof map.set === 'function') {
            map.set(id, true);
            return;
        }
        map.add(id);
    }

    function validateRelation(relation, lexicalUnitIds, senseIds) {
        if (relation.target_lexical_unit_id && !lexicalUnitIds.has(relation.target_lexical_unit_id)) {
            throw new Error(`Dangling relation lexical unit: ${relation.target_lexical_unit_id}`);
        }
        if (relation.target_sense_id && !senseIds.has(relation.target_sense_id)) {
            throw new Error(`Dangling relation sense: ${relation.target_sense_id}`);
        }
    }

    function validateBaseArtifact(artifact) {
        if (!artifact || artifact.schema_version !== 1) throw new Error('Unsupported vocabulary schema version.');
        requireArray(artifact.lexical_units, 'lexical_units');
        const lexicalUnitIds = new Map();
        const senseIds = new Map();
        for (const unit of artifact.lexical_units) {
            validateUniqueId(lexicalUnitIds, unit.id, 'lexical unit ID');
            if (!unit.entry_type || !unit.surface_form) throw new Error(`Invalid lexical unit: ${unit.id}`);
            requireArray(unit.senses, `senses for ${unit.id}`);
            for (const sense of unit.senses) validateUniqueId(senseIds, sense.sense_id, 'sense ID');
        }
        for (const unit of artifact.lexical_units) {
            for (const relation of unit.relations || []) validateRelation(relation, lexicalUnitIds, senseIds);
            for (const sense of unit.senses) {
                for (const relation of sense.relations || []) validateRelation(relation, lexicalUnitIds, senseIds);
            }
        }
        return { lexicalUnitIds, senseIds };
    }

    function validateOverlay(overlay, label, lexicalUnitIds, senseIds, baseArtifact) {
        if (!overlay || overlay.schema_version !== 1) throw new Error(`Unsupported ${label} schema version.`);
        const expectedSourceHash = overlay.base_artifact?.source_sha256;
        if (expectedSourceHash && expectedSourceHash !== baseArtifact.source?.sha256) {
            throw new Error(`${label} belongs to a different base source.`);
        }
        const expectedBatchId = overlay.base_artifact?.import_batch_id;
        if (expectedBatchId && expectedBatchId !== baseArtifact.import_batch_id) {
            throw new Error(`${label} belongs to a different import batch.`);
        }
        requireArray(overlay.records, `${label}.records`);
        const recordIds = new Set();
        for (const record of overlay.records) {
            validateUniqueId(recordIds, record.enrichment_id, `${label} enrichment ID`);
            if (!lexicalUnitIds.has(record.lexical_unit_id)) throw new Error(`${label} references unknown lexical unit.`);
            if (record.sense_id && !senseIds.has(record.sense_id)) throw new Error(`${label} references unknown sense.`);
        }
        return recordIds;
    }

    function validateIdentityMap(identity, lexicalUnitIds, senseIds, baseArtifact) {
        if (!identity || identity.schema_version !== 1 || identity.mapping_version !== '1C') {
            throw new Error('Unsupported identity-map schema version.');
        }
        if (identity.source?.sha256 !== baseArtifact.source?.sha256) {
            throw new Error('Identity map belongs to a different base source.');
        }
        if (identity.base_artifact?.lexical_unit_count !== lexicalUnitIds.size) {
            throw new Error('Identity map lexical unit count does not match the base artifact.');
        }
        requireArray(identity.entries, 'identity.entries');
        const legacyIds = new Set();
        const legacyIndexes = new Set();
        for (const entry of identity.entries) {
            validateUniqueId(legacyIds, String(entry.legacy_id), 'legacy identity');
            validateUniqueId(legacyIndexes, String(entry.legacy_index), 'legacy index');
            if (!['matched', 'ambiguous', 'unmapped'].includes(entry.status)) {
                throw new Error(`Unsupported identity status: ${entry.status}`);
            }
            if (entry.status === 'matched' && !lexicalUnitIds.has(entry.lexical_unit_id)) {
                throw new Error('Identity map references unknown lexical unit.');
            }
            for (const senseId of entry.sense_ids || []) {
                if (!senseIds.has(senseId)) throw new Error('Identity map references unknown sense.');
            }
        }
    }

    async function fetchJson(filePath, fetchImpl) {
        const response = await fetchImpl(filePath);
        if (!response?.ok) throw new Error(`Vocabulary artifact request failed: ${filePath} (${response?.status || 'unknown'})`);
        return response.json();
    }

    function mergeQualityRecord(record, qualityRecord, conflicts) {
        for (const key of Object.keys(qualityRecord)) {
            if (QUALITY_FIELDS.has(key)) continue;
            if (key !== 'enrichment_id' && JSON.stringify(record[key]) !== JSON.stringify(qualityRecord[key])) {
                conflicts.push({ enrichment_id: record.enrichment_id, field: key, base: record[key], overlay: qualityRecord[key] });
            }
        }
        for (const key of QUALITY_FIELDS) {
            if (qualityRecord[key] !== undefined) record[key] = qualityRecord[key];
        }
        record.quality_overlay = 'enrichment-corpus-quality.v1b3';
    }

    function composeEnrichment(reviewed, corpus, quality) {
        const records = new Map();
        const conflicts = [];
        for (const overlay of [reviewed, corpus]) {
            for (const record of overlay.records) {
                if (records.has(record.enrichment_id)) {
                    conflicts.push({ enrichment_id: record.enrichment_id, field: 'record', reason: 'duplicate_overlay_record' });
                    continue;
                }
                const safeRecord = cloneValue(record);
                for (const field of PROTECTED_BASE_FIELDS) {
                    if (!(field in safeRecord)) continue;
                    conflicts.push({ enrichment_id: record.enrichment_id, field, reason: 'base_field_overwrite_blocked' });
                    delete safeRecord[field];
                }
                records.set(record.enrichment_id, { ...safeRecord, source_overlay: overlay.artifact_type });
            }
        }
        for (const qualityRecord of quality.records) {
            const record = records.get(qualityRecord.enrichment_id);
            if (!record) {
                records.set(qualityRecord.enrichment_id, { ...cloneValue(qualityRecord), source_overlay: quality.artifact_type });
                continue;
            }
            mergeQualityRecord(record, qualityRecord, conflicts);
        }
        return { records: [...records.values()], conflicts };
    }

    function isTypedRecallEligible(unit, sense) {
        return Boolean(
            unit?.exercise_eligible === true
            && unit.verification_status !== 'needs_review'
            && sense?.exercise_eligible === true
            && sense.verification_status !== 'needs_review'
            && sense.source_direction === 'ru→tr'
            && Array.isArray(sense.definitions)
            && sense.definitions.length > 0
        );
    }

    function buildCanonicalAnswers(unit) {
        const answer = unit.lemma || unit.surface_form;
        return answer ? [answer] : [];
    }

    function validateAcceptedAnswerRecord(record, units, recordIds) {
        validateUniqueId(recordIds, record.record_id, 'accepted-answer record ID');
        const promptUnit = units.get(record.prompt_lexical_unit_id);
        const answerUnit = units.get(record.accepted_lexical_unit_id);
        const promptSense = promptUnit?.senses.find(sense => sense.sense_id === record.prompt_sense_id);
        const answerSense = answerUnit?.senses.find(sense => sense.sense_id === record.accepted_sense_id);
        if (!promptSense || !answerSense) throw new Error('Accepted answer references an unknown or misplaced sense.');
        if (!isTypedRecallEligible(promptUnit, promptSense) || !isTypedRecallEligible(answerUnit, answerSense)
            || promptUnit.verification_status !== 'reviewed' || promptSense.verification_status !== 'reviewed'
            || answerUnit.verification_status !== 'reviewed' || answerSense.verification_status !== 'reviewed') {
            throw new Error('Accepted answer references an unreviewed or ineligible lexical unit or sense.');
        }
        if (record.verification_status !== 'verified' || record.exercise_eligible !== true) {
            throw new Error('Accepted answer requires verified, eligible review.');
        }
        if (typeof record.evidence?.source_reference !== 'string' || !record.evidence.source_reference.trim()
            || typeof record.evidence?.reviewer_rationale !== 'string' || !record.evidence.reviewer_rationale.trim()) {
            throw new Error('Accepted answer requires source and reviewer evidence.');
        }
        return { promptUnit, promptSense, answerUnit, answerSense };
    }

    function validateAcceptedAnswers(artifact, baseArtifact) {
        if (artifact?.schema_version !== 1 || artifact.artifact_type !== 'typed-recall-accepted-answers') {
            throw new Error('Unsupported Typed Recall accepted-answer artifact.');
        }
        if (artifact.base_artifact?.source_sha256 !== baseArtifact.source?.sha256
            || artifact.base_artifact?.import_batch_id !== baseArtifact.import_batch_id) {
            throw new Error('Typed Recall accepted answers belong to a different base source.');
        }
        requireArray(artifact.records, 'typed recall accepted-answer records');
        const units = new Map(baseArtifact.lexical_units.map(unit => [unit.id, unit]));
        const recordIds = new Set();
        const alternatives = new Map();
        for (const record of artifact.records) {
            const { promptUnit, promptSense, answerUnit, answerSense } = validateAcceptedAnswerRecord(record, units, recordIds);
            const key = `${promptUnit.id}|${promptSense.sense_id}`;
            const existing = alternatives.get(key) || [];
            existing.push({ answer: buildCanonicalAnswers(answerUnit)[0], lexical_unit_id: answerUnit.id,
                sense_id: answerSense.sense_id, record_id: record.record_id });
            alternatives.set(key, existing);
        }
        return alternatives;
    }

    function buildTypedRecallQuestion(unit, sense, otherSenses, verifiedAlternatives) {
        return {
            lexical_unit_id: unit.id,
            sense_id: sense.sense_id,
            prompt: sense.definitions.join('; '),
            accepted_answers: buildCanonicalAnswers(unit),
            verified_accepted_alternatives: verifiedAlternatives,
            other_senses: otherSenses.map(otherSense => ({
                sense_id: otherSense.sense_id,
                accepted_answers: buildCanonicalAnswers(unit)
            })),
            entry_type: unit.entry_type
        };
    }

    function validateVerbRecord(record, units) {
        const unit = units.get(record.lexical_unit_id);
        if (!unit || unit.entry_type !== 'lemma' || record.target_form !== (unit.lemma || unit.surface_form)) {
            throw new Error('Production verb target identity mismatch.');
        }
        if (!Array.isArray(record.sense_ids) || record.sense_ids.length !== unit.senses.length
            || new Set(record.sense_ids).size !== record.sense_ids.length
            || !unit.senses.every(sense => record.sense_ids.includes(sense.sense_id))) {
            throw new Error('Production verb sense identity mismatch.');
        }
        if (!['verified', 'unavailable'].includes(record.verification_status)
            || !Array.isArray(record.forms) || !record.forms.every(form => typeof form === 'string' && /^[а-яё]+$/u.test(form))
            || new Set(record.forms).size !== record.forms.length
            || (record.verification_status === 'verified' && record.forms.length === 0)
            || (record.verification_status === 'unavailable' && record.forms.length !== 0)
            || !Array.isArray(record.dictionary_paradigm_ids)
            || !record.dictionary_paradigm_ids.every(Number.isInteger)
            || (record.verification_status === 'verified' && record.dictionary_paradigm_ids.length === 0)) {
            throw new Error('Production verb forms lack verified dictionary evidence.');
        }
    }

    function validateProductionVerbs(artifact, base) {
        if (artifact?.schema_version !== 1 || artifact.artifact_type !== 'production-verb-forms'
            || typeof artifact.data_version !== 'string' || !artifact.data_version
            || artifact.base_artifact?.source_sha256 !== base.source.sha256
            || artifact.base_artifact?.import_batch_id !== base.import_batch_id
            || artifact.source?.name !== 'OpenCorpora' || !artifact.source.revision
            || !artifact.source.distribution || !artifact.source.license
            || !/^[a-f0-9]{64}$/u.test(artifact.source.dictionary_sha256 || '')) {
            throw new Error('Production verb artifact source/version mismatch.');
        }
        requireArray(artifact.records, 'production verb records');
        const units = new Map(base.lexical_units.map(unit => [unit.id, unit]));
        const records = new Map();
        for (const record of artifact.records) {
            validateVerbRecord(record, units);
            validateUniqueId(records, record.lexical_unit_id, 'production verb identity');
            records.set(record.lexical_unit_id, { ...record, data_version: artifact.data_version,
                source_revision: artifact.source.revision });
        }
        return records;
    }

    function buildProductionExercise(unit, sense, verbRecord) {
        const targetForm = unit.lemma || unit.surface_form;
        return {
            exercise_id: `exercise:${unit.id}:${sense.sense_id}:target_word_sentence`,
            lexical_unit_id: unit.id,
            sense_id: sense.sense_id,
            skill: 'production',
            exercise_type: 'target_word_sentence',
            prompt: sense.definitions.join('; '),
            target_form: targetForm,
            entry_type: unit.entry_type,
            ...(verbRecord ? { verb_forms: { ...verbRecord, sense_id: sense.sense_id } } : {}),
            exercise_eligible: true
        };
    }

    function createDiagnostics() {
        return { mode: 'uninitialized', fallback_reason: null, error: null, conflicts: [],
            accepted_answer_status: 'uninitialized', accepted_answer_error: null };
    }

    class VocabularyRepository {
        constructor(options = {}) {
            const config = root.VOCABULARY_RUNTIME_CONFIG || {};
            this.paths = { ...DEFAULT_PATHS, ...(options.paths || {}) };
            this.enabled = options.enabled ?? config.USE_VOCABULARY_V1 !== false;
            this.fetchImpl = options.fetchImpl || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
            this.logger = options.logger || root.console || console;
            this.diagnostics = createDiagnostics();
            this.loaded = false;
            this.base = null;
            this.identity = null;
            this.unitsById = new Map();
            this.sensesById = new Map();
            this.unitsBySurface = new Map();
            this.unitsByLemma = new Map();
            this.enrichment = { records: [], conflicts: [] };
            this.acceptedAlternatives = new Map();
            this.acceptedAnswerError = null;
            this.productionVerbs = new Map();
            this.productionVerbError = null;
        }

        isEnabled() {
            return this.enabled;
        }

        getDiagnostics() {
            return cloneValue(this.diagnostics);
        }

        async load() {
            if (!this.enabled) {
                this.diagnostics = { ...createDiagnostics(), mode: 'legacy', fallback_reason: 'feature_disabled' };
                return false;
            }
            if (this.loaded) return true;
            try {
                const fetchImpl = this.fetchImpl || (typeof fetch === 'function' ? fetch : null);
                if (!fetchImpl) throw new Error('Fetch API is unavailable.');
                const payloads = await this.fetchArtifacts(fetchImpl);
                this.installPayloads(payloads);
                this.diagnostics = { mode: 'v1', fallback_reason: null, error: null, conflicts: this.enrichment.conflicts,
                    accepted_answer_status: this.acceptedAnswerError ? 'unavailable' : 'verified',
                    accepted_answer_error: this.acceptedAnswerError,
                    production_verb_status: this.productionVerbError ? 'unavailable' : 'verified',
                    production_verb_error: this.productionVerbError };
                this.loaded = true;
                return true;
            } catch (error) {
                this.diagnostics = { ...createDiagnostics(), mode: 'error', error: error.message };
                this.logger.error('Vocabulary v1 runtime fallback:', error);
                return false;
            }
        }

        async fetchArtifacts(fetchImpl) {
            const keys = Object.keys(this.paths);
            const results = await Promise.allSettled(keys.map(key => fetchJson(this.paths[key], fetchImpl)));
            const optionalKeys = new Set(['acceptedAnswers', 'productionVerbs']);
            const requiredFailure = results.find((result, index) => result.status === 'rejected' && !optionalKeys.has(keys[index]));
            if (requiredFailure) throw requiredFailure.reason;
            const payloads = Object.fromEntries(keys.map((key, index) => [key, results[index].status === 'fulfilled' ? results[index].value : null]));
            const acceptedResult = results[keys.indexOf('acceptedAnswers')];
            payloads.acceptedAnswersError = acceptedResult?.status === 'rejected' ? acceptedResult.reason.message : null;
            return payloads;
        }

        installPayloads(payloads) {
            const indexes = validateBaseArtifact(payloads.base);
            validateOverlay(payloads.reviewed, 'reviewed enrichment', indexes.lexicalUnitIds, indexes.senseIds, payloads.base);
            validateOverlay(payloads.corpus, 'corpus enrichment', indexes.lexicalUnitIds, indexes.senseIds, payloads.base);
            validateOverlay(payloads.quality, 'quality overlay', indexes.lexicalUnitIds, indexes.senseIds, payloads.base);
            validateIdentityMap(payloads.identity, indexes.lexicalUnitIds, indexes.senseIds, payloads.base);
            this.base = cloneValue(payloads.base);
            this.identity = cloneValue(payloads.identity);
            this.enrichment = composeEnrichment(payloads.reviewed, payloads.corpus, payloads.quality);
            this.indexBase(this.base);
            this.installAcceptedAnswers(payloads.acceptedAnswers, payloads.acceptedAnswersError);
            this.installProductionVerbs(payloads.productionVerbs);
        }

        installProductionVerbs(artifact) {
            try {
                this.productionVerbs = validateProductionVerbs(artifact, this.base);
                this.productionVerbError = null;
            } catch (error) {
                this.productionVerbs = new Map();
                this.productionVerbError = error.message;
                this.logger.error('Production verb forms unavailable.', error);
            }
        }

        installAcceptedAnswers(artifact, requestError) {
            try {
                if (!artifact) throw new Error(requestError || 'Typed Recall accepted answers are unavailable.');
                this.acceptedAlternatives = validateAcceptedAnswers(artifact, this.base);
                this.acceptedAnswerError = null;
            } catch (error) {
                this.acceptedAlternatives = new Map();
                this.acceptedAnswerError = error.message;
                this.logger.error('Typed Recall accepted answers unavailable.', error);
            }
        }

        indexBase(artifact) {
            this.unitsById.clear();
            this.sensesById.clear();
            this.unitsBySurface.clear();
            this.unitsByLemma.clear();
            for (const unit of artifact.lexical_units) {
                this.unitsById.set(unit.id, unit);
                this.addLookup(this.unitsBySurface, unit.surface_form, unit);
                if (unit.lemma) this.addLookup(this.unitsByLemma, unit.lemma, unit);
                for (const sense of unit.senses) this.sensesById.set(sense.sense_id, sense);
            }
        }

        addLookup(index, value, unit) {
            const key = normalizeLookupValue(value);
            const units = index.get(key) || [];
            units.push(unit);
            index.set(key, units);
        }

        getLexicalUnit(id) {
            return cloneValue(this.unitsById.get(id) || null);
        }

        /**
         * Returns the legacy dictionary row attached to an existing canonical word ID.
         * @param {string|number} legacyId Canonical ID in the original dictionary list.
         * @returns {object|null} Matched identity row, or null when the ID is unknown.
         */
        getLegacyIdentity(legacyId) {
            const entry = this.identity?.entries.find(item => String(item.legacy_id) === String(legacyId));
            return cloneValue(entry || null);
        }

        getSense(id) {
            return cloneValue(this.sensesById.get(id) || null);
        }

        getSensesForLexicalUnit(id) {
            return [...(this.unitsById.get(id)?.senses || [])].map(cloneValue);
        }

        findBySurfaceForm(text) {
            return (this.unitsBySurface.get(normalizeLookupValue(text)) || []).map(cloneValue);
        }

        findByLemma(lemma) {
            return (this.unitsByLemma.get(normalizeLookupValue(lemma)) || []).map(cloneValue);
        }

        getRelations(id) {
            const unit = this.unitsById.get(id);
            if (unit) return cloneValue([...unit.relations, ...unit.senses.flatMap(sense => sense.relations || [])]);
            return cloneValue(this.sensesById.get(id)?.relations || []);
        }

        getEnrichment(lexicalUnitId, senseId) {
            const records = this.enrichment.records.filter(record => (
                record.lexical_unit_id === lexicalUnitId
                && (!senseId || !record.sense_id || record.sense_id === senseId)
            ));
            return { records: cloneValue(records), conflicts: cloneValue(this.enrichment.conflicts) };
        }

        getExerciseEligibleData(lexicalUnitId, senseId) {
            const lexicalUnit = this.unitsById.get(lexicalUnitId);
            const sense = senseId ? this.sensesById.get(senseId) : null;
            const senseBelongsToUnit = !senseId || lexicalUnit?.senses.some(item => item.sense_id === senseId);
            const baseEligible = lexicalUnit?.exercise_eligible === true
                && lexicalUnit.verification_status !== 'needs_review'
                && senseBelongsToUnit
                && (!sense || (sense.exercise_eligible === true && sense.verification_status !== 'needs_review'));
            const eligible = baseEligible ? this.getEnrichment(lexicalUnitId, senseId).records.filter(record => (
                record.verification_status === 'verified' && record.exercise_eligible === true
            )) : [];
            return {
                lexicalUnit: this.getLexicalUnit(lexicalUnitId),
                sense: senseId ? this.getSense(senseId) : null,
                enrichment: eligible
            };
        }

        getTypedRecallQuestions() {
            const questions = [];
            for (const unit of this.unitsById.values()) {
                const eligibleSenses = unit.senses.filter(sense => isTypedRecallEligible(unit, sense));
                for (const sense of eligibleSenses) {
                    questions.push(buildTypedRecallQuestion(
                        unit,
                        sense,
                        eligibleSenses.filter(otherSense => otherSense.sense_id !== sense.sense_id),
                        this.acceptedAlternatives.get(`${unit.id}|${sense.sense_id}`) || []
                    ));
                }
            }
            return cloneValue(questions);
        }

        getProductionExercises() {
            const exercises = [];
            for (const unit of this.unitsById.values()) {
                const eligibleSenses = unit.senses.filter(sense => isTypedRecallEligible(unit, sense));
                for (const sense of eligibleSenses) exercises.push(buildProductionExercise(unit, sense, this.productionVerbs.get(unit.id)));
            }
            return cloneValue(exercises);
        }

        buildLegacyWords(options) {
            if (!this.identity) throw new Error('Identity map is not loaded.');
            return [...this.identity.entries]
                .sort((left, right) => left.legacy_index - right.legacy_index)
                .map(entry => this.buildLegacyWord(entry, options));
        }

        buildLegacyWord(entry, options) {
            const sentences = options.sentencesDb?.[String(entry.legacy_id)] || [];
            const word = {
                id: entry.legacy_id,
                russian: entry.russian,
                turkish: entry.turkish,
                sourceLineNumber: entry.source_line_number,
                category: options.categoryResolver({ russian: entry.russian, turkish: entry.turkish }, entry.source_line_number),
                example: sentences.length > 0 ? { russian: sentences[0].ru, turkish: sentences[0].tr } : { russian: '', turkish: '' },
                sentences,
                lexicalUnitId: entry.lexical_unit_id,
                senseIds: [...(entry.sense_ids || [])],
                entryType: entry.entry_type,
                identityStatus: entry.status
            };
            word.key = options.storageKeyBuilder ? options.storageKeyBuilder(word) : String(word.id);
            return word;
        }
    }

    root.VocabularyRepository = VocabularyRepository;
    root.createVocabularyRepository = options => new VocabularyRepository(options);
    root.vocabularyRepository = new VocabularyRepository();
})(typeof window !== 'undefined' ? window : globalThis);
