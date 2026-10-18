(function exposeConjunctionRepository(root) {
    const DEFAULT_PATH = 'data/conjunctions/conjunctions.v1.json';
    const GROUP_IDS = new Set([
        'contrast', 'cause', 'result', 'concession', 'purpose', 'condition',
        'addition-order', 'example-summary'
    ]);

    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function hasEvidence(exercise) {
        return Array.isArray(exercise.sources) && exercise.sources.some(source => (
            typeof source.title === 'string' && source.title.trim() &&
            typeof source.url === 'string' && /^https:\/\//u.test(source.url)
        ));
    }

    function hasCanonicalIdentity(item, vocabularyRepository) {
        if (!vocabularyRepository?.getLexicalUnit || !vocabularyRepository?.getSense || !vocabularyRepository?.getLegacyIdentity) return false;
        const unit = vocabularyRepository.getLexicalUnit(item.lexical_unit_id);
        const sense = vocabularyRepository.getSense(item.sense_id);
        const legacy = vocabularyRepository.getLegacyIdentity(item.canonical_word_id);
        return Boolean(unit && sense && legacy && unit.senses?.some(entry => entry.sense_id === item.sense_id) &&
            unit.exercise_eligible === true && unit.verification_status !== 'needs_review' &&
            sense.exercise_eligible === true && sense.verification_status !== 'needs_review' &&
            legacy.status === 'matched' && legacy.lexical_unit_id === item.lexical_unit_id &&
            legacy.sense_ids?.includes(item.sense_id));
    }

    function isPublishableConjunction(item, vocabularyRepository) {
        const identityFields = [item?.lexical_unit_id, item?.sense_id, item?.canonical_word_id];
        const hasNoDictionaryIdentity = identityFields.every(value => value == null || value === '');
        const hasCompleteDictionaryIdentity = identityFields.every(value => value != null && value !== '');
        const hasValidIdentity = hasNoDictionaryIdentity || (
            hasCompleteDictionaryIdentity && hasCanonicalIdentity(item, vocabularyRepository)
        );
        return Boolean(item?.conjunction_id && hasValidIdentity && item.verification_status === 'verified' &&
            item.exercise_eligible === true && item.russian && item.turkish_equivalent && item.structure_case &&
            (item.usage_context_tr || item.usage_context) && (item.source_note_image || item.source_note) &&
            Array.isArray(item.sources) && item.sources.length > 0);
    }

    function isPublishableExercise(exercise, groups) {
        if (!exercise || exercise.verification_status !== 'verified' || exercise.assessment_status !== 'reviewed' ||
            exercise.ambiguity_status !== 'resolved' || exercise.exercise_eligible !== true ||
            !GROUP_IDS.has(exercise.group_id) || !groups.has(exercise.group_id) || !hasEvidence(exercise)) return false;
        if (!exercise.exercise_id || !exercise.content_version || !exercise.sentence_ru?.includes('___') ||
            !exercise.completed_sentence_ru || !exercise.meaning_tr || !exercise.usage_note_tr) return false;
        if (!Array.isArray(exercise.options) || exercise.options.length < 2 || exercise.options.length > 4) return false;
        const optionIds = exercise.options.map(option => option?.option_id);
        if (exercise.sentence_ru.split('___').length !== 2 || optionIds.some((id, index) => !id || !exercise.options[index]?.text_ru?.trim()) || new Set(optionIds).size !== optionIds.length) return false;
        if (!Array.isArray(exercise.accepted_option_ids) || exercise.accepted_option_ids.length === 0) return false;
        return new Set(exercise.accepted_option_ids).size === exercise.accepted_option_ids.length && exercise.accepted_option_ids.every(id => optionIds.includes(id));
    }

    function keepUnique(items, keyFor) {
        const seen = new Set();
        return items.filter(item => {
            const key = keyFor(item);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }

    class ConjunctionRepository {
        constructor(options = {}) {
            this.path = options.path || DEFAULT_PATH;
            this.fetchImpl = options.fetchImpl || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
            this.vocabularyRepository = options.vocabularyRepository || root.vocabularyRepository;
            this.groups = [];
            this.exercises = [];
            this.contentVersion = '1.0';
            this.loaded = false;
            this.error = null;
        }

        async load() {
            if (!this.fetchImpl) {
                this.groups = [];
                this.exercises = [];
                this.loaded = true;
                return;
            }
            try {
                const response = await this.fetchImpl(this.path);
                if (!response?.ok) throw new Error(`Conjunction content fetch failed: HTTP ${response?.status}`);
                const artifact = await response.json();
                if (artifact?.schema_version !== 1 || !Array.isArray(artifact.groups) || !Array.isArray(artifact.exercises)) {
                    throw new Error('Invalid conjunction content artifact.');
                }
                this.groups = keepUnique(artifact.groups.filter(group => GROUP_IDS.has(group?.id)), group => group.id);
                const groups = new Set(this.groups.map(group => group.id));
                this.contentVersion = String(artifact.content_version || '1.0');
                const allConjunctions = this.groups.flatMap(group => (
                    Array.isArray(group.conjunctions) ? group.conjunctions.filter(item => (
                        isPublishableConjunction(item, this.vocabularyRepository)
                    )) : []
                ));
                const uniqueConjunctions = keepUnique(allConjunctions, item => item.conjunction_id);
                const conjunctions = keepUnique(uniqueConjunctions, item => (
                    item.lexical_unit_id && item.sense_id
                        ? `${item.lexical_unit_id}|${item.sense_id}`
                        : item.conjunction_id
                ));
                const conjunctionIds = new Set(conjunctions.map(item => item.conjunction_id));
                const labels = new Map(this.groups.map(group => [group.id, group.label_tr]));
                this.exercises = keepUnique(artifact.exercises.filter(exercise => (
                    isPublishableExercise(exercise, groups) && conjunctionIds.has(exercise.conjunction_id)
                )), exercise => exercise.exercise_id).map(exercise => ({
                    ...exercise,
                    group_label_tr: labels.get(exercise.group_id),
                    content_version: exercise.content_version || this.contentVersion
                }));
                this.loaded = true;
                this.error = null;
            } catch (error) {
                this.groups = [];
                this.exercises = [];
                this.loaded = true;
                this.error = error.message;
                if (root.console?.warn) root.console.warn('Conjunction content unavailable:', error.message);
            }
        }

        getGroups() { return cloneValue(this.groups); }
        getExercises(groupId = 'mixed') {
            const exercises = groupId === 'mixed' ? this.exercises : this.exercises.filter(item => item.group_id === groupId);
            return cloneValue(exercises);
        }
        getContentVersion() { return this.contentVersion; }
    }

    root.ConjunctionRepository = ConjunctionRepository;
    root.createConjunctionRepository = options => new ConjunctionRepository(options);
    root.conjunctionRepository = new ConjunctionRepository();
})(typeof window !== 'undefined' ? window : globalThis);
