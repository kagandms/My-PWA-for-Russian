(function exposePrefixLabAttemptStore(root) {
    const STORAGE_KEY = 'ru_tr_prefix_attempts_v1';
    const SCHEMA_VERSION = 1;
    const OUTCOMES = new Set(['correct', 'incorrect', 'undetermined', 'skipped']);
    const DIRECTIONS = new Set(['ru-cloze', 'tr-ru-meaning']);

    function emptySnapshot() {
        return { schema_version: SCHEMA_VERSION, namespace: STORAGE_KEY, updated_at: null, attempts: [] };
    }

    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function isTestAttempt(attempt) {
        return attempt?.is_fixture === true || String(attempt?.exercise_id || '').startsWith('fixture:');
    }

    class PrefixLabAttemptStore {
        constructor(options = {}) {
            this.storage = options.storage ?? (typeof localStorage === 'undefined' ? null : localStorage);
            this.inMemory = options.inMemory === true || !this.storage;
            this.allowFixtures = options.allowFixtures === true;
            this.now = options.now ?? (() => new Date().toISOString());
            this.idFactory = options.idFactory ?? (() => `attempt:prefix:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`);
            this.snapshot = this.load();
        }

        load() {
            if (this.inMemory) return emptySnapshot();
            try {
                const parsed = JSON.parse(this.storage.getItem(STORAGE_KEY) || 'null');
                if (parsed?.schema_version !== SCHEMA_VERSION || parsed?.namespace !== STORAGE_KEY || !Array.isArray(parsed.attempts)) return emptySnapshot();
                return { ...emptySnapshot(), updated_at: parsed.updated_at || null, attempts: parsed.attempts.filter(attempt => !isTestAttempt(attempt)) };
            } catch (error) {
                if (root.console?.error) root.console.error('Prefix attempt storage read failed.', error);
                return emptySnapshot();
            }
        }

        recordAttempt(attempt) {
            if (!attempt || typeof attempt !== 'object') throw new Error('Attempt record is required.');
            if (!this.allowFixtures && isTestAttempt(attempt)) return null;
            if (!attempt.exercise_id || !attempt.content_version) throw new Error('Exercise identity and content version are required.');
            if (!DIRECTIONS.has(attempt.direction) || !OUTCOMES.has(attempt.outcome)) throw new Error('Invalid prefix attempt direction or outcome.');
            const attemptId = String(attempt.attempt_id || this.idFactory());
            const existing = this.snapshot.attempts.find(record => record.attempt_id === attemptId);
            if (existing) return cloneValue(existing);
            const timestamp = String(attempt.timestamp || this.now());
            const record = {
                attempt_id: attemptId,
                direction: attempt.direction,
                exercise_id: String(attempt.exercise_id),
                content_version: String(attempt.content_version),
                selected_option_id: String(attempt.selected_option_id || ''),
                outcome: attempt.outcome,
                error_tag: attempt.error_tag ? String(attempt.error_tag) : null,
                assistance_level: attempt.hint_used ? 'hint' : 'none',
                hint_used: Boolean(attempt.hint_used),
                timestamp
            };
            this.snapshot.attempts.push(record);
            this.snapshot.updated_at = timestamp;
            if (!this.inMemory) this.storage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot));
            return cloneValue(record);
        }

        getAttempts() { return cloneValue(this.snapshot.attempts); }
    }

    root.PrefixLabAttemptStore = PrefixLabAttemptStore;
    root.createPrefixLabAttemptStore = options => new PrefixLabAttemptStore(options);
    root.prefixLabAttemptStore = new PrefixLabAttemptStore();
})(typeof window !== 'undefined' ? window : globalThis);
