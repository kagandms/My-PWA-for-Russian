(function exposePrefixLabRepository(root) {
    const DEFAULT_PATH = 'data/prefix/prefixes.v1.json';
    const PUBLISHABLE_STATUSES = new Set(['verified', 'candidate']);
    const EXERCISE_TYPES = new Set(['cloze', 'meaning']);

    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function hasEvidence(item) {
        return Array.isArray(item.sources) && item.sources.some(source => (
            typeof source.title === 'string' && source.title.trim() &&
            typeof source.url === 'string' && /^https:\/\//u.test(source.url)
        ));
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

    function isPublishableVerb(verb, groupIds) {
        return Boolean(verb?.verb_id && groupIds.has(verb.group_id) && PUBLISHABLE_STATUSES.has(verb.verification_status) &&
            verb.prefix && verb.root && verb.perfective && verb.imperfective && verb.turkish && hasEvidence(verb));
    }

    function isPublishableExercise(exercise, groupIds) {
        if (!exercise?.exercise_id || !exercise.content_version || !EXERCISE_TYPES.has(exercise.type) ||
            !groupIds.has(exercise.group_id) || !PUBLISHABLE_STATUSES.has(exercise.verification_status) ||
            exercise.ambiguity_status !== 'resolved' || !hasEvidence(exercise)) return false;
        if (!exercise.completed_sentence_ru || !exercise.meaning_tr || !exercise.usage_note_tr) return false;
        if (exercise.type === 'cloze' && (typeof exercise.sentence_ru !== 'string' || exercise.sentence_ru.split('___').length !== 2)) return false;
        if (exercise.type === 'meaning' && !exercise.prompt_tr) return false;
        if (!Array.isArray(exercise.options) || exercise.options.length < 2 || exercise.options.length > 4) return false;
        const optionIds = exercise.options.map(option => option?.option_id);
        if (optionIds.some((id, index) => !id || !exercise.options[index]?.text_ru?.trim()) || new Set(optionIds).size !== optionIds.length) return false;
        if (!Array.isArray(exercise.accepted_option_ids) || exercise.accepted_option_ids.length === 0) return false;
        return new Set(exercise.accepted_option_ids).size === exercise.accepted_option_ids.length &&
            exercise.accepted_option_ids.every(id => optionIds.includes(id));
    }

    class PrefixLabRepository {
        constructor(options = {}) {
            this.path = options.path || DEFAULT_PATH;
            this.fetchImpl = options.fetchImpl || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
            this.groups = [];
            this.verbs = [];
            this.exercises = [];
            this.contentVersion = '1.0';
            this.loaded = false;
            this.error = null;
        }

        async load() {
            if (!this.fetchImpl) {
                this.reset();
                this.loaded = true;
                return;
            }
            try {
                const response = await this.fetchImpl(this.path);
                if (!response?.ok) throw new Error(`Prefix content fetch failed: HTTP ${response?.status}`);
                const artifact = await response.json();
                if (artifact?.schema_version !== 1 || artifact.artifact_type !== 'prefix-lab-content' ||
                    !Array.isArray(artifact.groups) || !Array.isArray(artifact.exercises)) {
                    throw new Error('Invalid prefix content artifact.');
                }
                this.groups = keepUnique(artifact.groups.filter(group => group?.id && group.label_tr), group => group.id);
                const groupIds = new Set(this.groups.map(group => group.id));
                this.contentVersion = String(artifact.content_version || '1.0');
                const verbs = Array.isArray(artifact.verbs) ? artifact.verbs : [];
                this.verbs = keepUnique(verbs.filter(verb => isPublishableVerb(verb, groupIds)), verb => verb.verb_id);
                const labels = new Map(this.groups.map(group => [group.id, group.label_tr]));
                this.exercises = keepUnique(artifact.exercises.filter(exercise => isPublishableExercise(exercise, groupIds)),
                    exercise => exercise.exercise_id).map(exercise => ({
                    ...exercise,
                    group_label_tr: labels.get(exercise.group_id),
                    is_candidate: exercise.verification_status !== 'verified',
                    content_version: exercise.content_version || this.contentVersion
                }));
                this.loaded = true;
                this.error = null;
            } catch (error) {
                this.reset();
                this.loaded = true;
                this.error = error.message;
                if (root.console?.warn) root.console.warn('Prefix content unavailable:', error.message);
            }
        }

        reset() {
            this.groups = [];
            this.verbs = [];
            this.exercises = [];
        }

        getGroups() { return cloneValue(this.groups); }
        getVerbs(groupId = 'mixed') {
            const verbs = groupId === 'mixed' ? this.verbs : this.verbs.filter(item => item.group_id === groupId);
            return cloneValue(verbs);
        }
        getExercises(groupId = 'mixed') {
            const exercises = groupId === 'mixed' ? this.exercises : this.exercises.filter(item => item.group_id === groupId);
            return cloneValue(exercises);
        }
        getContentVersion() { return this.contentVersion; }
    }

    root.PrefixLabRepository = PrefixLabRepository;
    root.createPrefixLabRepository = options => new PrefixLabRepository(options);
    root.prefixLabRepository = new PrefixLabRepository();
})(typeof window !== 'undefined' ? window : globalThis);
