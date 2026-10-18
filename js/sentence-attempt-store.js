(function exposeSentenceAttemptStore(root) {
    const STORAGE_KEY = 'ru_tr_sentence_attempts_v1';
    const SCHEMA_VERSION = 1;
    const VALID_ASSESSMENTS = new Set(['correct', 'incorrect', 'undetermined', 'not_assessed']);
    const VALID_OUTCOMES = new Set([
        'accepted_reviewed_answer',
        'objectively_invalid_under_exercise_constraints',
        'unrecognized_answer_needs_review',
        'skipped',
        'incomplete'
    ]);
    const VALID_DIRECTIONS = new Set(['tr->ru', 'ru->tr']);

    function cloneValue(val) {
        if (typeof structuredClone === 'function') return structuredClone(val);
        return JSON.parse(JSON.stringify(val));
    }

    function isExcludedAttempt(attempt) {
        if (!attempt || typeof attempt !== 'object') return true;
        if (attempt.is_fixture === true) return true;
        const exId = String(attempt.exercise_id || '');
        if (exId.startsWith('fixture:') || exId.startsWith('candidate:')) return true;
        return false;
    }

    function createEmptySnapshot() {
        return {
            schema_version: SCHEMA_VERSION,
            namespace: STORAGE_KEY,
            updated_at: null,
            attempts: []
        };
    }

    class SentenceAttemptStore {
        constructor(options = {}) {
            this.storage = options.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
            this.isInMemory = options.inMemory === true || !this.storage;
            this.allowFixtures = options.allowFixtures === true;
            this.idFactory = options.idFactory ?? (() => `attempt:sentence:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`);
            this.now = options.now ?? (() => new Date().toISOString());
            this.snapshot = this.loadSnapshot();
        }

        loadSnapshot() {
            if (this.isInMemory) return createEmptySnapshot();
            try {
                const raw = this.storage.getItem(STORAGE_KEY);
                if (!raw) return createEmptySnapshot();
                const parsed = JSON.parse(raw);
                if (parsed?.schema_version !== SCHEMA_VERSION || parsed?.namespace !== STORAGE_KEY) {
                    return createEmptySnapshot();
                }
                const rawAttempts = Array.isArray(parsed.attempts) ? parsed.attempts : [];
                return {
                    schema_version: SCHEMA_VERSION,
                    namespace: STORAGE_KEY,
                    updated_at: parsed.updated_at || null,
                    attempts: rawAttempts.filter(a => !isExcludedAttempt(a))
                };
            } catch (err) {
                if (root.console?.error) root.console.error('SentenceAttemptStore read failed:', err);
                return createEmptySnapshot();
            }
        }

        persist() {
            if (this.isInMemory || !this.storage) return;
            try {
                const safeAttempts = this.snapshot.attempts.filter(a => !isExcludedAttempt(a));
                const payload = {
                    ...this.snapshot,
                    attempts: safeAttempts
                };
                this.storage.setItem(STORAGE_KEY, JSON.stringify(payload));
            } catch (err) {
                if (root.console?.error) root.console.error('SentenceAttemptStore persist failed:', err);
            }
        }

        recordAttempt(attempt) {
            if (!attempt) throw new Error('Attempt record is required.');

            // Strictly reject fixture and candidate attempts from persisting into production storage
            if (!this.allowFixtures && isExcludedAttempt(attempt)) {
                return null;
            }

            if (!attempt.exercise_id) throw new Error('Exercise ID is required.');
            if (!VALID_DIRECTIONS.has(attempt.direction)) {
                throw new Error(`Invalid direction: ${attempt.direction}`);
            }
            if (!VALID_OUTCOMES.has(attempt.outcome)) {
                throw new Error(`Invalid outcome: ${attempt.outcome}`);
            }
            if (!VALID_ASSESSMENTS.has(attempt.assessment)) {
                throw new Error(`Invalid assessment state: ${attempt.assessment}. Must be correct, incorrect, undetermined, or not_assessed.`);
            }

            const attemptId = attempt.attempt_id || this.idFactory();

            // De-duplicate: do not re-record if same attempt_id already exists (prevents double clicks)
            const existing = this.snapshot.attempts.find(a => a.attempt_id === attemptId);
            if (existing) {
                return cloneValue(existing);
            }

            const timestamp = attempt.timestamp || this.now();
            const record = {
                attempt_id: attemptId,
                exercise_id: String(attempt.exercise_id),
                content_version: String(attempt.content_version || '1.0'),
                direction: attempt.direction,
                assistance_level: String(attempt.assistance_level || 'tiles'),
                hint_used: Boolean(attempt.hint_used),
                outcome: attempt.outcome,
                assessment: attempt.assessment,
                is_completed: Boolean(attempt.is_completed),
                is_correct: attempt.assessment === 'correct',
                duration_ms: Number.isFinite(attempt.duration_ms) ? Math.max(0, attempt.duration_ms) : null,
                user_tokens: Array.isArray(attempt.user_tokens) ? [...attempt.user_tokens] : [],
                timestamp: timestamp
            };

            this.snapshot.attempts.push(record);
            this.snapshot.updated_at = timestamp;
            this.persist();

            return cloneValue(record);
        }

        getAttempts() {
            return cloneValue(this.snapshot.attempts);
        }

        getAttemptsForExercise(exerciseId) {
            return cloneValue(this.snapshot.attempts.filter(a => a.exercise_id === exerciseId));
        }

        clear() {
            this.snapshot = createEmptySnapshot();
            this.persist();
        }
    }

    root.SentenceAttemptStore = SentenceAttemptStore;
    root.createSentenceAttemptStore = (opts) => new SentenceAttemptStore(opts);
    root.sentenceAttemptStore = new SentenceAttemptStore();
})(typeof window !== 'undefined' ? window : globalThis);
