(function exposeSentenceRepository(root) {
    const DEFAULT_PATH = 'data/sentences/sentence-exercises.v1.json';

    function cloneValue(val) {
        if (typeof structuredClone === 'function') return structuredClone(val);
        return JSON.parse(JSON.stringify(val));
    }

    class SentenceRepository {
        constructor(options = {}) {
            this.path = options.path || DEFAULT_PATH;
            this.fetchImpl = options.fetchImpl || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
            this.exercises = [];
            this.loaded = false;
            this.error = null;
        }

        async load() {
            if (!this.fetchImpl) {
                this.exercises = [];
                this.loaded = true;
                return;
            }

            try {
                const response = await this.fetchImpl(this.path);
                if (!response?.ok) {
                    throw new Error(`Failed to fetch sentence exercises: HTTP ${response?.status}`);
                }
                const data = await response.json();
                if (!data || data.schema_version !== 1 || !Array.isArray(data.exercises)) {
                    throw new Error('Invalid sentence exercises artifact format.');
                }

                // Filter strictly for verified and exercise_eligible items
                this.exercises = data.exercises.filter(item => (
                    item.verification_status === 'verified' && item.exercise_eligible === true
                ));
                this.loaded = true;
                this.error = null;
            } catch (err) {
                this.exercises = [];
                this.loaded = true;
                this.error = err.message;
                if (root.console?.warn) {
                    root.console.warn('Sentence repository load note:', err.message);
                }
            }
        }

        hasExercises() {
            return this.exercises.length > 0;
        }

        getExercises() {
            return cloneValue(this.exercises);
        }

        getExercisesByDirection(direction) {
            return cloneValue(this.exercises.filter(ex => ex.direction === direction));
        }
    }

    root.SentenceRepository = SentenceRepository;
    root.createSentenceRepository = (opts) => new SentenceRepository(opts);
    root.sentenceRepository = new SentenceRepository();
})(typeof window !== 'undefined' ? window : globalThis);
