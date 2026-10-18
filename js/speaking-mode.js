(function exposeSpeakingMode(root) {
    const TYPE_LABELS = Object.freeze({
        read_aloud: 'Read Aloud',
        prompted_speech: 'Prompted Speech',
        free_speech: 'Free Speech'
    });
    const TOKEN_PART_PATTERN = /[\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+/gu;
    const PERMISSION_ERROR_CODES = new Set([
        'not-allowed',
        'service-not-allowed',
        'permission-denied',
        'notallowederror'
    ]);
    const UNSUPPORTED_ERROR_CODES = new Set([
        'unsupported',
        'not-supported',
        'language-not-supported',
        'notsupportederror'
    ]);
    const TOKEN_STATE_LABELS = Object.freeze({
        pending: 'henüz hizalanmadı',
        detected_interim: 'geçici transcript ile hizalandı',
        confirmed_final: 'final transcript ile hizalandı',
        unmatched: 'final transcript ile hizalanmadı'
    });

    function cloneValue(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function setHidden(element, isHidden) {
        element.hidden = isHidden;
        element.classList?.toggle?.('hidden', isHidden);
    }

    function getNow(options) {
        return options.now ? options.now() : new Date().toISOString();
    }

    function getErrorCode(error) {
        const codes = [error?.code, error?.cause?.code, error?.cause?.name]
            .filter(Boolean)
            .map((code) => String(code).toLowerCase());
        if (codes.some((code) => PERMISSION_ERROR_CODES.has(code))) return 'permission_denied';
        if (codes.some((code) => UNSUPPORTED_ERROR_CODES.has(code))) return 'unsupported';
        if (codes.length) return codes[0];
        return String(error?.message || '').toLowerCase().includes('denied')
            ? 'permission_denied'
            : 'error';
    }

    function getFailureState(errors) {
        const codes = errors.map(getErrorCode);
        if (codes.includes('permission_denied')) return 'permission_denied';
        if (codes.includes('unsupported')) return 'unsupported';
        return 'error';
    }

    function buildTokenStates(expectedText, finalTranscript, partialTranscript, isFinal) {
        const expectedTokens = root.SpeakingCore.tokenizeTranscript(expectedText);
        const tokenStates = expectedTokens.map(() => 'pending');
        const finalTokens = root.SpeakingCore.tokenizeTranscript(finalTranscript);
        const partialTokens = root.SpeakingCore.tokenizeTranscript(partialTranscript);
        const transcriptTokens = [...finalTokens, ...partialTokens];
        const alignment = root.SpeakingCore.alignTranscript(expectedText, transcriptTokens.join(' '), {
            transcriptState: isFinal ? 'final_result' : 'partial_only'
        });
        let expectedIndex = 0;
        let transcriptIndex = 0;
        alignment.operations.forEach((operation) => {
            if (operation.type === 'extra') {
                transcriptIndex += 1;
                return;
            }
            if (operation.type === 'match') {
                tokenStates[expectedIndex] = transcriptIndex < finalTokens.length
                    ? 'confirmed_final'
                    : 'detected_interim';
            }
            if (isFinal && ['missing', 'substitution'].includes(operation.type)) {
                tokenStates[expectedIndex] = 'unmatched';
            }
            if (operation.type !== 'missing') transcriptIndex += 1;
            expectedIndex += 1;
        });
        return tokenStates;
    }

    function renderSentenceTokens(document, container, expectedText, tokenStates) {
        const parts = String(expectedText ?? '').match(TOKEN_PART_PATTERN) || [];
        const elements = [];
        let tokenIndex = 0;
        parts.forEach((part) => {
            const element = document.createElement('span');
            element.textContent = part;
            const normalized = root.SpeakingCore.tokenizeTranscript(part);
            if (normalized.length) {
                const state = tokenStates[tokenIndex] ?? 'pending';
                element.className = 'speaking-token speaking-token--' + state;
                element.dataset.tokenState = state;
                element.setAttribute?.('aria-label', part + ': ' + TOKEN_STATE_LABELS[state]);
                tokenIndex += 1;
            } else {
                element.className = 'speaking-token-punctuation';
            }
            elements.push(element);
        });
        container.replaceChildren(...elements);
    }

    function getReadAloudMessage(mode, transcriptState) {
        if (mode.state === 'requesting_permission') return 'Mikrofon izni bekleniyor…';
        if (mode.state === 'recording') return 'Dinleniyor. Bitirmek için mikrofona dokunun.';
        if (mode.state === 'processing') return 'Final transcript bekleniyor…';
        if (mode.state === 'permission_denied') return 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verip yeniden deneyin.';
        if (mode.state === 'unsupported') return 'Bu tarayıcı konuşma tanımayı desteklemiyor; transcript üretilemedi.';
        if (mode.state === 'error') return 'Konuşma tanıma başlatılamadı. Yeniden deneyin.';
        if (mode.state === 'result') {
            if (transcriptState !== 'final_result') {
                return 'Kullanılabilir bir final transcript alınmadı.';
            }
            const align = mode.lastObservation;
            if (align && typeof align.match_ratio === 'number') {
                const pct = Math.round(align.match_ratio * 100);
                if (align.is_successful || align.match_ratio >= 0.8) {
                    return `Konuşma tanıma metni hedef cümleyle %${pct} eşleşti (hedef eşik: %80 sağlandı).`;
                }
                return `Konuşma tanıma metni hedef cümleyle %${pct} eşleşti (hedef eşik: en az %80).`;
            }
            return 'Final transcript eşleşmeleri kaydedildi.';
        }
        return 'Cümleyi sesli okuyun; başlatmak için mikrofona dokunun.';
    }

    class SpeakingMode {
        constructor(options = {}) {
            this.browserWindow = options.window ?? root;
            this.document = options.document ?? this.browserWindow.document;
            this.navigator = options.navigator ?? this.browserWindow.navigator;
            this.capabilityDetector = options.capabilityDetector ?? root.CapabilityDetector;
            this.exerciseRepository = options.exerciseRepository
                ?? (typeof root.SpeakingExerciseRepository === 'function'
                    ? (root.speakingExerciseRepository ?? new root.SpeakingExerciseRepository({ vocabularyRepository: root.vocabularyRepository }))
                    : { load: async () => {}, getReadAloudExercises: () => [], getPromptedExercises: () => [], getFreeSpeechTopics: () => [] });
            this.eventStore = options.eventStore
                ?? (typeof root.SpeakingEventStore === 'function' ? new root.SpeakingEventStore() : null);
            this.errorBridge = options.errorBridge ?? root.SpeakingErrorBridge;
            this.speechAdapterFactory = options.speechAdapterFactory
                ?? ((adapterOptions) => new root.SpeechRecognitionAdapter(adapterOptions));
            this.recorderAdapterFactory = options.recorderAdapterFactory
                ?? ((adapterOptions) => new root.AudioRecorderAdapter(adapterOptions));
            this.idFactory = options.idFactory ?? (() => 'speaking:attempt:' + Date.now());
            this.now = options.now;
            this.state = 'idle';
            this.capabilities = null;
            this.exercisePool = [];
            this.currentExercise = null;
            this.speechAdapter = null;
            this.recorderAdapter = null;
            this.adapterAvailability = { speech: false, recorder: false };
            this.attemptId = null;
            this.startedAt = null;
            this.startPromise = null;
            this.stopPromise = null;
            this.cancelPromise = null;
            this.adaptiveCompletion = null;
            this.lastStoredEvent = null;
            this.attemptGeneration = 0;
            this.pagehideHandler = () => { void this.cancel(); };
            this.boundControls = false;
        }

        async init() {
            const configuredTrkiExercise = this.currentExercise?.trki_context ? cloneValue(this.currentExercise) : null;
            await this.exerciseRepository.load();
            this.exercisePool = [
                ...this.exerciseRepository.getReadAloudExercises(),
                ...this.exerciseRepository.getPromptedExercises(),
                ...this.exerciseRepository.getFreeSpeechTopics().map((topic) => ({
                    ...topic,
                    exercise_id: topic.topic_id,
                    exercise_type: 'free_speech',
                    expected_text: null,
                    targets: []
                }))
            ];
            this.exerciseIndex = 0;
            this.currentExercise = configuredTrkiExercise || this.exercisePool[0] || null;
            this.capabilities = this.capabilityDetector?.detect?.({
                window: this.browserWindow,
                navigator: this.navigator
            }) ?? null;
            this.browserWindow.addEventListener?.('pagehide', this.pagehideHandler);
            this.bindControls();
            this.render();
            return this.getViewState();
        }

        nextExercise() {
            if (!this.exercisePool || !this.exercisePool.length) return;
            this.attemptGeneration += 1;
            if (this.speechAdapter || this.recorderAdapter) {
                this.speechAdapter?.cancel?.();
                this.speechAdapter?.dispose?.();
                const recorderCancel = this.recorderAdapter?.cancel?.();
                this.recorderAdapter?.release?.();
                void Promise.resolve(recorderCancel);
                this.speechAdapter = null;
                this.recorderAdapter = null;
            }
            this.adapterAvailability = { speech: false, recorder: false };
            this.startPromise = null;
            this.stopPromise = null;
            this.cancelPromise = null;
            this.adaptiveCompletion = null;
            this.exerciseIndex = ((this.exerciseIndex ?? 0) + 1) % this.exercisePool.length;
            this.currentExercise = this.exercisePool[this.exerciseIndex];
            this.state = 'idle';
            this.attemptId = null;
            this.startedAt = null;
            this.lastStoredEvent = null;
            this.lastObservation = null;
            this.render();
        }

        bindControls() {
            if (this.boundControls) return;
            this.boundControls = true;
            this.document.getElementById('speakingStart')?.addEventListener('click', () => this.toggleCapture());
            this.document.getElementById('speakingStop')?.addEventListener('click', () => { void this.stop(); });
            this.document.getElementById('speakingCancel')?.addEventListener('click', () => { void this.cancel(); });
            this.document.getElementById('speakingNext')?.addEventListener('click', () => { this.nextExercise(); });
        }

        getViewState() {
            return {
                state: this.state,
                exercise_id: this.currentExercise?.exercise_id ?? null,
                capabilities: this.capabilities ? cloneValue(this.capabilities) : null
            };
        }

        configureAdaptiveExercise(item, onComplete) {
            this.currentExercise = {
                ...cloneValue(item),
                exercise_type: item.exercise_type || 'read_aloud',
                expected_text: item.expected_text ?? item.prompt ?? null,
                targets: cloneValue(item.targets || [])
            };
            this.adaptiveCompletion = typeof onComplete === 'function' ? onComplete : null;
            this.state = 'idle';
            this.attemptId = null;
            this.startedAt = null;
            this.render();
        }

        createSpeechAdapter() {
            return this.speechAdapterFactory({
                window: this.browserWindow,
                navigator: this.navigator,
                onUpdate: () => this.render(),
                onError: (error) => this.handleSpeechError(error)
            });
        }

        createRecorderAdapter() {
            return this.recorderAdapterFactory({
                window: this.browserWindow,
                navigator: this.navigator,
                onUpdate: () => this.render(),
                onError: () => this.render()
            });
        }

        handleSpeechError(error) {
            const isReadAloud = this.currentExercise?.exercise_type === 'read_aloud';
            if (isReadAloud && ['requesting_permission', 'recording', 'processing'].includes(this.state)) {
                this.attemptGeneration += 1;
                this.attemptId = null;
                this.startedAt = null;
                this.state = getFailureState([error]);
                this.speechAdapter?.dispose?.();
                const cancelResult = this.recorderAdapter?.cancel?.();
                void Promise.resolve(cancelResult).finally(() => this.recorderAdapter?.release?.());
                this.adapterAvailability = { speech: false, recorder: false };
            }
            this.render();
        }

        toggleCapture() {
            if (this.state === 'recording') return this.stop();
            if (['requesting_permission', 'processing'].includes(this.state)) return false;
            return this.start();
        }

        async start() {
            if (this.startPromise) return this.startPromise;
            if (this.state === 'recording') return true;
            if (!this.currentExercise) {
                this.state = 'unsupported';
                this.render();
                return false;
            }
            this.startPromise = this.startAdapters().finally(() => {
                this.startPromise = null;
            });
            return this.startPromise;
        }

        async startAdapters() {
            this.state = 'requesting_permission';
            this.attemptGeneration += 1;
            const attemptGeneration = this.attemptGeneration;
            this.attemptId = this.idFactory();
            const attemptId = this.attemptId;
            this.startedAt = getNow(this);
            this.adapterAvailability = { speech: false, recorder: false };
            this.lastStoredEvent = null;
            const speechAdapter = this.createSpeechAdapter();
            const recorderAdapter = this.createRecorderAdapter();
            this.speechAdapter = speechAdapter;
            this.recorderAdapter = recorderAdapter;
            this.render();
            const results = await Promise.allSettled([
                speechAdapter.start(),
                recorderAdapter.start()
            ]);
            if (!this.isActiveAttempt(attemptGeneration, attemptId)) {
                await this.cancelAdapterPair(speechAdapter, recorderAdapter);
                return false;
            }
            this.adapterAvailability = {
                speech: results[0].status === 'fulfilled',
                recorder: results[1].status === 'fulfilled'
            };
            const cannotProvideReadAloudTranscript = this.currentExercise.exercise_type === 'read_aloud'
                && !this.adapterAvailability.speech;
            if (cannotProvideReadAloudTranscript
                || (!this.adapterAvailability.speech && !this.adapterAvailability.recorder)) {
                this.state = getFailureState(results
                    .filter((result) => result.status === 'rejected')
                    .map((result) => result.reason));
                this.render();
                await this.cancelAdapterPair(speechAdapter, recorderAdapter);
                this.adapterAvailability = { speech: false, recorder: false };
                return false;
            }
            this.state = 'recording';
            this.render();
            return true;
        }

        stop() {
            if (this.stopPromise) return this.stopPromise;
            if (this.state !== 'recording') return null;
            this.stopPromise = this.stopAdapters().finally(() => {
                this.stopPromise = null;
            });
            return this.stopPromise;
        }

        async stopAdapters() {
            const attemptGeneration = this.attemptGeneration;
            const attemptId = this.attemptId;
            this.state = 'processing';
            this.render();
            const recordingStop = this.adapterAvailability.recorder
                ? this.recorderAdapter.stop()
                : Promise.resolve(null);
            const speechStop = this.adapterAvailability.speech
                ? Promise.resolve(this.speechAdapter.stop())
                : Promise.resolve(null);
            const stopResults = await Promise.allSettled([
                recordingStop,
                speechStop
            ]);
            const speechSnapshot = this.adapterAvailability.speech && stopResults[1]?.status === 'fulfilled'
                ? this.speechAdapter.getSnapshot()
                : { transcript_state: 'unavailable', transcript: '' };
            const recordingResult = stopResults[0]?.status === 'fulfilled' ? stopResults[0].value : null;
            if (!this.isActiveAttempt(attemptGeneration, attemptId)) return null;
            const observation = this.buildObservation(speechSnapshot);
            const event = this.buildEvent(observation, recordingResult);
            if (!event) {
                this.state = 'error';
                await this.releaseAdapters();
                this.render();
                return null;
            }
            try {
                const storedEvent = this.eventStore.recordEvent(event);
                this.lastStoredEvent = storedEvent;
                this.lastObservation = observation;
                this.bridgeFinalObservation(observation);
                const adaptiveCompletion = this.adaptiveCompletion;
                this.adaptiveCompletion = null;
                adaptiveCompletion?.(storedEvent);
                this.state = 'result';
                await this.releaseAdapters();
                this.render();
                return storedEvent;
            } catch (error) {
                this.state = 'error';
                await this.releaseAdapters();
                this.render();
                throw error;
            }
        }

        isActiveAttempt(attemptGeneration, attemptId) {
            return this.attemptGeneration === attemptGeneration && this.attemptId === attemptId;
        }

        buildObservation(speechSnapshot) {
            const transcriptState = speechSnapshot.transcript_state || 'unavailable';
            const transcriptText = String(
                speechSnapshot.final_transcript
                || (transcriptState === 'final_result' ? speechSnapshot.transcript : '')
                || ''
            );
            const base = {
                exercise_type: this.currentExercise.exercise_type,
                exercise_id: this.currentExercise.exercise_id,
                expected_text: this.currentExercise.expected_text ?? null,
                transcript_text: transcriptText,
                transcript_state: transcriptState
            };
            if (transcriptState !== 'final_result' || !transcriptText.trim()) {
                return {
                    ...base,
                    alignment_status: null,
                    target_observations: [],
                    transcript_observation_available: false
                };
            }
            if (this.currentExercise.exercise_type === 'read_aloud') {
                const alignment = root.SpeakingCore.alignTranscript(
                    this.currentExercise.expected_text,
                    transcriptText,
                    { transcriptState }
                );
                return {
                    ...base,
                    ...alignment,
                    lexical_unit_id: this.currentExercise.targets[0]?.lexical_unit_id,
                    sense_id: this.currentExercise.targets[0]?.sense_id,
                    target_surface: this.currentExercise.targets[0]?.target_surface,
                    target_observations: [],
                    transcript_observation_available: true
                };
            }
            if (this.currentExercise.exercise_type === 'prompted_speech') {
                const targets = root.SpeakingCore.detectTargets(transcriptText, this.currentExercise.targets);
                return {
                    ...base,
                    alignment_status: null,
                    target_observations: targets.detected,
                    transcript_observation_available: true
                };
            }
            return {
                ...base,
                alignment_status: null,
                target_observations: [],
                transcript_observation_available: false
            };
        }

        buildEvent(observation, recordingResult) {
            const hasTranscript = observation.transcript_state === 'final_result'
                && observation.transcript_text.trim().length > 0;
            const hasRecording = Boolean(recordingResult?.blob && recordingResult.blob.size > 0);
            if (!hasTranscript && !hasRecording) return null;
            const transcriptObservation = this.buildTranscriptEvaluation(observation);
            return {
                schema_version: 1,
                namespace: 'ru_tr_speaking_events_v1',
                event_id: this.attemptId + ':event',
                attempt_id: this.attemptId,
                started_at: this.startedAt,
                completed_at: getNow(this),
                skill: 'speaking',
                exercise_type: this.currentExercise.exercise_type,
                attempt_status: 'completed',
                targets: cloneValue(this.currentExercise.targets || []),
                expected_text: this.currentExercise.expected_text ?? null,
                transcript_text: observation.transcript_text,
                transcript_state: observation.transcript_state,
                recording: {
                    available: hasRecording,
                    mime_type: recordingResult?.mime_type ?? null,
                    duration_ms: Number(recordingResult?.duration_ms) || 0,
                    stored: false,
                    uploaded: false,
                    retention: 'session_only'
                },
                evaluation_availability: transcriptObservation.available
                    ? 'transcript_observation'
                    : 'none',
                evaluation: {
                    transcript_observation: transcriptObservation,
                    pronunciation: 'not_evaluated',
                    stress: 'not_evaluated',
                    fluency: 'not_evaluated',
                    overall: 'insufficient_evidence'
                },
                ...(this.currentExercise.publication ? {
                    exercise_id: this.currentExercise.exercise_id,
                    content_version: this.currentExercise.content_version,
                    candidate_id: this.currentExercise.candidate_id,
                    pilot_id: this.currentExercise.pilot_id,
                    source_reference: cloneValue(this.currentExercise.source)
                } : {}),
                ...(this.currentExercise?.trki_context ? { trki_context: cloneValue(this.currentExercise.trki_context) } : {})
            };
        }

        buildTranscriptEvaluation(observation) {
            if (!observation.transcript_observation_available) {
                return {
                    available: false,
                    evidence_scope: 'none',
                    assertion_scope: 'none',
                    detection_method: 'none',
                    verification_status: 'not_evaluated',
                    adaptive_eligible: false,
                    exercise_eligible: false,
                    observations: []
                };
            }
            const observations = observation.exercise_type === 'read_aloud'
                ? [{ kind: 'alignment', status: observation.alignment_status }]
                : observation.target_observations.map((target) => ({
                    kind: 'target_presence',
                    status: target.observed ? 'observed' : 'not_observed',
                    lexical_unit_id: target.lexical_unit_id,
                    sense_id: target.sense_id
                }));
            return {
                available: true,
                evidence_scope: 'stt_final_transcript',
                assertion_scope: observation.exercise_type === 'read_aloud'
                    ? 'transcript_alignment'
                    : 'target_presence_in_transcript',
                detection_method: 'deterministic',
                verification_status: 'verified',
                adaptive_eligible: false,
                exercise_eligible: false,
                observations
            };
        }

        bridgeFinalObservation(observation) {
            if (!observation.transcript_observation_available) return;
            if (observation.exercise_type === 'read_aloud') {
                if (observation.alignment_status === 'mismatch') {
                    this.errorBridge.recordObservation({
                        observation,
                        errorStore: root.errorNotebookStore
                    });
                }
                return;
            }
            observation.target_observations
                .filter((target) => target.observed === false)
                .forEach((target) => this.errorBridge.recordObservation({
                    observation: {
                        ...observation,
                        target_observation: target
                    },
                    errorStore: root.errorNotebookStore
                }));
        }

        async cancel() {
            if (this.cancelPromise) return this.cancelPromise;
            this.cancelPromise = (async () => {
                this.attemptGeneration += 1;
                this.speechAdapter?.cancel?.();
                const recorderCancel = this.recorderAdapter?.cancel?.();
                this.recorderAdapter?.release?.();
                await Promise.allSettled([Promise.resolve(recorderCancel)]);
                this.state = 'idle';
                this.attemptId = null;
                this.startedAt = null;
                this.adaptiveCompletion = null;
                this.lastStoredEvent = null;
                this.render();
            })().finally(() => {
                this.cancelPromise = null;
            });
            return this.cancelPromise;
        }

        async releaseAdapters() {
            this.speechAdapter?.dispose?.();
            this.recorderAdapter?.release?.();
            this.adapterAvailability = { speech: false, recorder: false };
        }

        async cancelAdapterPair(speechAdapter, recorderAdapter) {
            speechAdapter?.dispose?.();
            await Promise.allSettled([Promise.resolve(recorderAdapter?.cancel?.())]);
            recorderAdapter?.release?.();
        }

        dispose() {
            this.browserWindow.removeEventListener?.('pagehide', this.pagehideHandler);
            void this.cancel();
            this.recorderAdapter?.release?.();
            this.render();
        }

        render() {
            const typeElement = this.document?.getElementById('speakingExerciseType');
            if (!typeElement) return;
            const exerciseType = this.currentExercise?.exercise_type
                ?? (this.currentExercise?.topic_id ? 'free_speech' : 'none');
            const isReadAloud = exerciseType === 'read_aloud';
            typeElement.textContent = TYPE_LABELS[exerciseType] ?? 'Speaking';
            this.renderExerciseSurface(isReadAloud);
            this.renderCaptureControls(isReadAloud);
            this.renderStatus(isReadAloud);
            this.renderTranscriptTarget(isReadAloud);
            this.renderEvaluation(isReadAloud);
            this.renderPrivacyNotice();
        }

        renderExerciseSurface(isReadAloud) {
            const readAloudElement = this.document.getElementById('speakingReadAloudInteraction');
            const promptElement = this.document.getElementById('speakingPrompt');
            const targetsElement = this.document.getElementById('speakingTargets');
            const statusGrid = this.document.getElementById('speakingStatusGrid');
            setHidden(readAloudElement, !isReadAloud);
            setHidden(promptElement, isReadAloud);
            setHidden(targetsElement, isReadAloud);
            setHidden(statusGrid, isReadAloud);
            promptElement.textContent = this.currentExercise?.expected_text
                || this.currentExercise?.prompt
                || this.currentExercise?.prompt_tr
                || 'Speaking exercise';
            targetsElement.textContent = (this.currentExercise?.targets || [])
                .map((target) => target.target_surface)
                .join(' · ') || 'No explicit lexical targets';
        }

        renderCaptureControls(isReadAloud) {
            const startButton = this.document.getElementById('speakingStart');
            const stopButton = this.document.getElementById('speakingStop');
            const cancelButton = this.document.getElementById('speakingCancel');
            const nextButton = this.document.getElementById('speakingNext');
            const isBusy = ['requesting_permission', 'processing'].includes(this.state);
            startButton.textContent = isReadAloud
                ? this.getReadAloudButtonLabel()
                : 'Start';
            startButton.disabled = isBusy || (!isReadAloud && this.state === 'recording');
            startButton.setAttribute?.('aria-pressed', String(isReadAloud && this.state === 'recording'));
            setHidden(startButton, false);
            setHidden(stopButton, isReadAloud);
            setHidden(cancelButton, isReadAloud);
            if (nextButton) setHidden(nextButton, this.state !== 'result');
            stopButton.disabled = this.state !== 'recording';
            cancelButton.disabled = !['recording', 'processing', 'requesting_permission'].includes(this.state);
        }

        getReadAloudButtonLabel() {
            if (this.state === 'requesting_permission') return 'Mikrofon izni bekleniyor…';
            if (this.state === 'recording') return '⏹ Dinlemeyi bitir';
            if (this.state === 'processing') return 'Transcript bekleniyor…';
            if (this.state === 'result') return 'Tekrar dene';
            if (['permission_denied', 'unsupported', 'error'].includes(this.state)) return 'Yeniden dene';
            return '🎙️ Mikrofonu başlat';
        }

        renderStatus(isReadAloud) {
            const recordingElement = this.document.getElementById('speakingRecordingState');
            const transcriptElement = this.document.getElementById('speakingTranscriptState');
            const resultElement = this.document.getElementById('speakingResult');
            const messageElement = this.document.getElementById('speakingMessage');
            const transcriptState = this.state === 'result'
                ? this.lastStoredEvent?.transcript_state
                : this.speechAdapter?.getSnapshot?.().transcript_state;
            recordingElement.textContent = 'Recording: ' + this.state;
            transcriptElement.textContent = 'Transcript: ' + (transcriptState || 'not_attempted');
            resultElement.textContent = this.state !== 'result'
                ? ''
                : this.lastStoredEvent?.evaluation_availability === 'transcript_observation'
                    ? 'Transcript observation saved; acoustic skills remain not evaluated.'
                    : 'Speaking attempt saved; no final transcript was available. Acoustic skills remain not evaluated.';
            setHidden(resultElement, isReadAloud);
            setHidden(messageElement, !isReadAloud);
            messageElement.textContent = isReadAloud
                ? getReadAloudMessage(this, transcriptState)
                : '';
        }

        renderTranscriptTarget(isReadAloud) {
            if (!isReadAloud) return;
            const container = this.document.getElementById('speakingTranscriptTarget');
            const expectedText = this.currentExercise?.expected_text ?? '';
            const snapshot = this.state === 'result'
                ? {
                    final_transcript: this.lastStoredEvent?.transcript_state === 'final_result'
                        ? this.lastStoredEvent.transcript_text
                        : '',
                    partial_transcript: ''
                }
                : this.speechAdapter?.getSnapshot?.() ?? {};
            const tokenStates = buildTokenStates(
                expectedText,
                snapshot.final_transcript,
                snapshot.partial_transcript,
                this.state === 'result'
            );
            renderSentenceTokens(this.document, container, expectedText, tokenStates);
        }

        renderEvaluation(isReadAloud) {
            const evaluation = this.document.getElementById('speakingEvaluation');
            setHidden(evaluation, isReadAloud);
            setHidden(this.document.getElementById('speakingPronunciation'), isReadAloud);
            setHidden(this.document.getElementById('speakingStress'), isReadAloud);
            setHidden(this.document.getElementById('speakingFluency'), isReadAloud);
            this.document.getElementById('speakingPronunciation').textContent = 'Pronunciation: not_evaluated';
            this.document.getElementById('speakingStress').textContent = 'Stress: not_evaluated';
            this.document.getElementById('speakingFluency').textContent = 'Fluency: not_evaluated';
        }

        renderPrivacyNotice() {
            const privacyElement = this.document.getElementById('speakingPrivacyNotice');
            privacyElement.textContent = 'Audio is kept only in session memory by this app. Browser speech-service processing may follow browser policy.';
        }
    }

    root.SpeakingMode = SpeakingMode;
    root.speakingController = root.speakingController instanceof SpeakingMode
        ? root.speakingController
        : new SpeakingMode();
})(typeof window !== 'undefined' ? window : globalThis);
