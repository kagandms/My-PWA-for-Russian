(function exposeSpeakingExerciseRepository(root) {
    const READ_ALOUD_SCHEMA = 1;
    const READ_ALOUD_ARTIFACT = 'speaking-read-aloud-exercises';
    const TOPICS_ARTIFACT = 'speaking-free-speech-topics';
    const SENTENCE_SOURCE_HASH = 'd16bdbd8d166057365b510a12c6b886931fa08d6f55b1e250cd1359a10c7bb3a';
    const AUTHORED_SOURCE_PATH = 'data/study/pilot-sources.v1.json';

    function cloneValue(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function assertArtifact(artifact, expectedType) {
        if (!artifact || artifact.schema_version !== READ_ALOUD_SCHEMA || artifact.artifact_type !== expectedType) {
            throw new Error('Unsupported speaking artifact: ' + expectedType);
        }
    }

    function assertLegacySourceReference(entry) {
        if (entry.source?.source_kind) throw new Error('Unsupported Speaking source kind.');
        if (entry.source?.source_sha256 && entry.source.source_sha256 !== SENTENCE_SOURCE_HASH) {
            throw new Error('Speaking sentence source hash mismatch.');
        }
        if (!Number.isInteger(entry.source?.source_line_number) || entry.source.source_line_number < 1) {
            throw new Error('Speaking source line reference is required.');
        }
        if (!Number.isInteger(entry.source?.sentence_index) || entry.source.sentence_index < 0) {
            throw new Error('Speaking sentence index reference is required.');
        }
    }

    function assertAuthoredReference(entry, collection, reference) {
        if (!collection || !reference) throw new Error('Authored Speaking source is unavailable.');
        if ('source_line_number' in entry.source || 'sentence_index' in entry.source) {
            throw new Error('Authored sources cannot claim legacy line/index references.');
        }
        for (const field of ['source_id', 'document_id', 'version', 'source_path', 'source_sha256']) {
            if (entry.source[field] !== reference[field]) throw new Error('Authored Speaking source identity/version mismatch.');
        }
        const sentence = collection.sentences.find(item => item.source_sentence_id === entry.source.source_sentence_id);
        if (!sentence || sentence.expected_text !== entry.expected_text || sentence.pilot_id !== entry.pilot_id) {
            throw new Error('Authored Speaking sentence reference/text mismatch.');
        }
        if (JSON.stringify(sentence.targets) !== JSON.stringify(entry.targets)) {
            throw new Error('Authored Speaking target identity/form mismatch.');
        }
    }

    function assertTargetShape(target) {
        if (!target?.lexical_unit_id || !target.sense_id || !target.target_surface) {
            throw new Error('Speaking target identity must be paired.');
        }
        if ('lexical_unit_ids' in target || 'sense_ids' in target) {
            throw new Error('Speaking targets cannot use independent identity arrays.');
        }
    }

    function assertEntryShape(entry, options = {}) {
        if (!entry?.exercise_id || !Array.isArray(entry.targets)) throw new Error('Speaking exercise identity is required.');
        entry.targets.forEach(assertTargetShape);
        if (options.readAloud) {
            if (!entry.expected_text || !entry.source) throw new Error('Read Aloud source and expected text are required.');
            if (entry.source.source_kind !== 'original_authored') assertLegacySourceReference(entry);
        }
        if (options.prompted && (entry.targets.length < 2 || entry.targets.length > 4)) {
            throw new Error('Prompted Speech must contain two to four targets.');
        }
    }

    function isCatalogEligible(entry) {
        return entry.verification_status === 'verified' && entry.exercise_eligible === true;
    }

    function compareStudyPriority(left, right) {
        const isLeftStudy = left.publication?.scope === 'personal-study-only';
        const isRightStudy = right.publication?.scope === 'personal-study-only';
        return Number(isRightStudy) - Number(isLeftStudy);
    }

    function isCanonicalEligible(repository, target) {
        const unit = repository.getLexicalUnit(target.lexical_unit_id);
        const sense = repository.getSense(target.sense_id);
        const belongsToUnit = unit?.senses?.some((item) => item.sense_id === target.sense_id);
        return Boolean(
            unit
            && sense
            && belongsToUnit
            && unit.exercise_eligible === true
            && unit.verification_status !== 'needs_review'
            && sense.exercise_eligible === true
            && sense.verification_status !== 'needs_review'
        );
    }

    function mapExercise(entry, type, sourceHash = null) {
        const source = entry.source
            ? { ...cloneValue(entry.source), ...(sourceHash && entry.source.source_kind !== 'original_authored' ? { source_sha256: sourceHash } : {}) }
            : null;
        return {
            exercise_id: entry.exercise_id,
            exercise_type: type,
            prompt: entry.prompt ?? null,
            expected_text: entry.expected_text ?? null,
            verification_status: entry.verification_status,
            exercise_eligible: entry.exercise_eligible,
            source,
            targets: entry.targets.map((target) => ({
                lexical_unit_id: target.lexical_unit_id,
                sense_id: target.sense_id,
                target_surface: target.target_surface,
                ...(target.accepted_forms ? { accepted_forms: [...target.accepted_forms] } : {})
            })),
            ...(entry.publication ? {
                candidate_id: entry.candidate_id, pilot_id: entry.pilot_id,
                content_version: entry.content_version, publication: cloneValue(entry.publication)
            } : {})
        };
    }

    class SpeakingExerciseRepository {
        constructor(options = {}) {
            this.readAloudArtifact = options.readAloudArtifact ?? null;
            this.freeSpeechArtifact = options.freeSpeechArtifact ?? null;
            this.vocabularyRepository = options.vocabularyRepository ?? root.vocabularyRepository;
            this.fetchImpl = options.fetchImpl ?? root.fetch?.bind(root);
            this.authoredSource = null;
            this.loaded = false;
        }

        async load() {
            if (this.loaded) return true;
            if (!this.readAloudArtifact || !this.freeSpeechArtifact) {
                if (typeof this.fetchImpl !== 'function') throw new Error('Speaking artifact fetch is unavailable.');
                const [readAloudResponse, freeSpeechResponse] = await Promise.all([
                    this.fetchImpl('data/speaking/read-aloud-exercises.v1.json'),
                    this.fetchImpl('data/speaking/free-speech-topics.v1.json')
                ]);
                if (!readAloudResponse?.ok || !freeSpeechResponse?.ok) {
                    throw new Error('Speaking artifact request failed.');
                }
                this.readAloudArtifact = await readAloudResponse.json();
                this.freeSpeechArtifact = await freeSpeechResponse.json();
            }
            await this.loadAuthoredSource();
            this.validateArtifacts();
            this.loaded = true;
            return true;
        }

        async loadAuthoredSource() {
            const reference = this.readAloudArtifact?.authored_source;
            if (!reference) return;
            if (reference.source_path !== AUTHORED_SOURCE_PATH || !/^[a-f0-9]{64}$/u.test(reference.source_sha256)) {
                throw new Error('Authored Speaking source path/hash is invalid.');
            }
            if (!this.fetchImpl || !root.crypto?.subtle || !root.TextEncoder) {
                throw new Error('Authored Speaking source verification is unavailable.');
            }
            const response = await this.fetchImpl(reference.source_path);
            if (!response?.ok) throw new Error('Authored Speaking source request failed.');
            const text = await response.text();
            const digest = await root.crypto.subtle.digest('SHA-256', new root.TextEncoder().encode(text));
            const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
            if (sha256 !== reference.source_sha256) throw new Error('Authored Speaking source hash mismatch.');
            const artifact = JSON.parse(text);
            assertArtifact(artifact, 'study-authored-sources');
            if (artifact.artifact_version !== reference.version || artifact.source_id !== reference.source_id
                || artifact.document_id !== reference.document_id || !Array.isArray(artifact.sentences)
                || artifact.content_origin !== 'original_authored') throw new Error('Authored Speaking source/version mismatch.');
            const sentenceIds = artifact.sentences.map(sentence => sentence.source_sentence_id);
            if (sentenceIds.some(id => !id) || new Set(sentenceIds).size !== sentenceIds.length) {
                throw new Error('Authored Speaking source sentence IDs must be unique.');
            }
            this.authoredSource = artifact;
        }

        validateArtifacts() {
            assertArtifact(this.readAloudArtifact, READ_ALOUD_ARTIFACT);
            assertArtifact(this.freeSpeechArtifact, TOPICS_ARTIFACT);
            if (this.readAloudArtifact.source?.source_sha256 !== SENTENCE_SOURCE_HASH) {
                throw new Error('Speaking sentence source hash is invalid.');
            }
            const exerciseIds = ['scored_read_aloud', 'practice_read_aloud', 'prompted_exercises']
                .flatMap(field => (this.readAloudArtifact[field] || []).map(entry => entry.exercise_id));
            if (new Set(exerciseIds).size !== exerciseIds.length) throw new Error('Duplicate Speaking exercise ID.');
            for (const entry of this.readAloudArtifact.scored_read_aloud ?? []) {
                assertEntryShape(entry, { readAloud: true });
                if (entry.source.source_kind === 'original_authored') assertAuthoredReference(entry, this.authoredSource, this.readAloudArtifact.authored_source);
            }
            for (const entry of this.readAloudArtifact.practice_read_aloud ?? []) {
                assertEntryShape(entry, { readAloud: true });
                if (entry.source.source_kind === 'original_authored') assertAuthoredReference(entry, this.authoredSource, this.readAloudArtifact.authored_source);
            }
            for (const entry of this.readAloudArtifact.prompted_exercises ?? []) {
                assertEntryShape(entry, { prompted: true });
            }
            if (!Array.isArray(this.freeSpeechArtifact.topics)) throw new Error('Free Speech topics are required.');
            this.freeSpeechArtifact.topics.forEach((topic) => {
                if (!topic.topic_id || !Number.isInteger(topic.duration_seconds)
                    || topic.duration_seconds < 30 || topic.duration_seconds > 60
                    || topic.lexical_unit_id || topic.sense_id || topic.targets) {
                    throw new Error('Free Speech topic must remain targetless.');
                }
            });
        }

        ensureLoaded() {
            if (!this.loaded) throw new Error('Speaking exercise repository is not loaded.');
        }

        getReadAloudExercises() {
            this.ensureLoaded();
            return this.readAloudArtifact.scored_read_aloud
                .filter((entry) => isCatalogEligible(entry))
                .filter((entry) => entry.targets.every((target) => isCanonicalEligible(this.vocabularyRepository, target)))
                .sort(compareStudyPriority)
                .map((entry) => mapExercise(entry, 'read_aloud', this.readAloudArtifact.source.source_sha256))
                .map(cloneValue);
        }

        getReadAloudPracticeMetadata() {
            this.ensureLoaded();
            return (this.readAloudArtifact.practice_read_aloud ?? [])
                .map((entry) => mapExercise(entry, 'read_aloud_practice', this.readAloudArtifact.source.source_sha256))
                .map(cloneValue);
        }

        getPromptedExercises() {
            this.ensureLoaded();
            return this.readAloudArtifact.prompted_exercises
                .filter((entry) => isCatalogEligible(entry))
                .filter((entry) => entry.targets.every((target) => isCanonicalEligible(this.vocabularyRepository, target)))
                .map((entry) => mapExercise(entry, 'prompted_speech'))
                .map(cloneValue);
        }

        getFreeSpeechTopics() {
            this.ensureLoaded();
            return cloneValue(this.freeSpeechArtifact.topics);
        }
    }

    root.SpeakingExerciseRepository = SpeakingExerciseRepository;
    root.speakingExerciseRepository = root.speakingExerciseRepository ?? new SpeakingExerciseRepository();
})(typeof window !== 'undefined' ? window : globalThis);
