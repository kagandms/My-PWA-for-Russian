import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

class FakeElement {
    constructor(id) {
        this.id = id;
        this.textContent = '';
        this.innerHTML = '';
        this.hidden = false;
        this.disabled = false;
        this.dataset = {};
        this.listeners = {};
        this.children = [];
        this.classes = new Set();
        this.classList = {
            toggle: (name, value) => {
                const shouldAdd = value ?? !this.classes.has(name);
                if (shouldAdd) this.classes.add(name);
                else this.classes.delete(name);
                return shouldAdd;
            },
            add: (name) => { this.classes.add(name); },
            remove: (name) => { this.classes.delete(name); },
            contains: (name) => this.classes.has(name)
        };
    }

    addEventListener(type, handler) {
        this.listeners[type] = handler;
    }

    click() {
        return this.listeners.click?.({ preventDefault() {} });
    }

    appendChild(child) { this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
}

class FakeDocument {
    constructor() {
        this.elements = new Map();
    }

    getElementById(id) {
        if (!this.elements.has(id)) this.elements.set(id, new FakeElement(id));
        return this.elements.get(id);
    }

    createElement(tagName) {
        return new FakeElement(tagName);
    }
}

class FakeSpeechAdapter {
    constructor(options = {}) {
        this.options = options;
        this.starts = 0;
        this.stops = 0;
        this.cancels = 0;
        this.snapshot = options.snapshot ?? {
            runtime: 'started',
            transcript: 'Я вижу дом.',
            final_transcript: 'Я вижу дом.',
            partial_transcript: '',
            transcript_state: 'final_result'
        };
    }

    start() {
        this.starts += 1;
        if (this.options.startError) return Promise.reject(this.options.startError);
        return Promise.resolve(this.snapshot);
    }

    stop() {
        this.stops += 1;
        return this.snapshot;
    }

    cancel() {
        this.cancels += 1;
    }

    dispose() {
        this.cancels += 1;
    }

    getSnapshot() {
        return { ...this.snapshot };
    }

    emitSnapshot(snapshot) {
        this.snapshot = { ...snapshot };
        this.options.onUpdate?.(this.getSnapshot());
    }

    emitError(error) {
        this.options.onError?.(error);
    }
}

class DeferredSpeechAdapter extends FakeSpeechAdapter {
    constructor(options = {}) {
        super(options);
        this.resolveStop = null;
    }

    stop() {
        this.stops += 1;
        return new Promise((resolve) => {
            this.resolveStop = resolve;
        });
    }

    resolvePendingStop(snapshot = this.snapshot) {
        this.snapshot = { ...snapshot };
        this.resolveStop?.(this.snapshot);
        this.resolveStop = null;
    }

    emitLateFinal(transcript) {
        this.snapshot = {
            runtime: 'final_result',
            transcript,
            final_transcript: transcript,
            partial_transcript: '',
            transcript_state: 'final_result'
        };
    }
}

class ResettingSpeechAdapter extends FakeSpeechAdapter {
    dispose() {
        super.dispose();
        this.snapshot = {
            runtime: 'not_attempted',
            transcript: '',
            final_transcript: '',
            partial_transcript: '',
            transcript_state: 'no_result'
        };
    }
}

class FakeRecorderAdapter {
    constructor(options = {}) {
        this.options = options;
        this.starts = 0;
        this.stops = 0;
        this.cancels = 0;
        this.releases = 0;
        this.snapshot = options.snapshot ?? {
            runtime: 'stopped',
            recording: false,
            blob: { size: 10 },
            mime_type: 'audio/webm',
            duration_ms: 1000,
            microphone_capture: 'granted'
        };
    }

    start() {
        this.starts += 1;
        if (this.options.startError) return Promise.reject(this.options.startError);
        return Promise.resolve(this.snapshot);
    }

    stop() {
        this.stops += 1;
        if (this.options.stopError) return Promise.reject(this.options.stopError);
        return Promise.resolve({
            blob: this.snapshot.blob,
            mime_type: this.snapshot.mime_type,
            duration_ms: this.snapshot.duration_ms
        });
    }

    cancel() {
        this.cancels += 1;
        return Promise.resolve(null);
    }

    release() {
        this.releases += 1;
        this.snapshot = { ...this.snapshot, blob: null };
    }

    dispose() {
        this.cancels += 1;
        this.release();
    }

    getSnapshot() {
        return { ...this.snapshot };
    }
}

function createRepository() {
    const readAloud = {
        exercise_id: 'speaking:read:1',
        exercise_type: 'read_aloud',
        prompt: null,
        expected_text: 'Я вижу ёлку.',
        verification_status: 'verified',
        exercise_eligible: true,
        targets: [{ lexical_unit_id: 'lu:tree', sense_id: 'sense:tree', target_surface: 'ёлка' }]
    };
    const prompted = {
        exercise_id: 'speaking:prompted:1',
        exercise_type: 'prompted_speech',
        prompt: 'Используйте слова.',
        expected_text: null,
        verification_status: 'verified',
        exercise_eligible: true,
        targets: [
            { lexical_unit_id: 'lu:tree', sense_id: 'sense:tree', target_surface: 'ёлка' },
            { lexical_unit_id: 'lu:house', sense_id: 'sense:house', target_surface: 'дом' }
        ]
    };
    const free = {
        topic_id: 'speaking:free:1',
        prompt_ru: 'Расскажите о своём дне.',
        prompt_tr: 'Gününüzü anlatın.',
        duration_seconds: 45
    };
    return {
        readAloud,
        prompted,
        free,
        async load() {},
        getReadAloudExercises: () => [readAloud],
        getPromptedExercises: () => [prompted],
        getFreeSpeechTopics: () => [free]
    };
}

function loadMode() {
    const window = {
        addEventListener() {},
        removeEventListener() {},
        console
    };
    const context = { window, globalThis: window, console, structuredClone };
    for (const file of ['js/speaking-core.js', 'js/speaking-mode.js']) {
        const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
        vm.runInNewContext(source, context, { filename: file });
    }
    return window.SpeakingMode;
}

function createMode(overrides = {}) {
    const document = new FakeDocument();
    const repository = createRepository();
    const recordedEvents = [];
    const bridgeCalls = [];
    const speechOptions = overrides.speechOptions ?? {};
    const recorderOptions = overrides.recorderOptions ?? {};
    const window = {
        addEventListener: overrides.addEventListener ?? (() => {}),
        removeEventListener: overrides.removeEventListener ?? (() => {}),
        console
    };
    const SpeakingMode = loadMode();
    const mode = new SpeakingMode({
        window,
        document,
        exerciseRepository: repository,
        capabilityDetector: { detect: () => ({ processing_mode: 'browser_managed_unspecified' }) },
        speechAdapterFactory: overrides.speechAdapterFactory
            ?? ((adapterOptions) => new FakeSpeechAdapter({ ...speechOptions, ...adapterOptions })),
        recorderAdapterFactory: overrides.recorderAdapterFactory
            ?? ((adapterOptions) => new FakeRecorderAdapter({ ...recorderOptions, ...adapterOptions })),
        eventStore: {
            recordEvent: (event) => {
                recordedEvents.push(event);
                return event;
            }
        },
        errorBridge: {
            recordObservation: (input) => {
                bridgeCalls.push(input.observation);
                return { error_id: 'speaking:error:1' };
            }
        },
        now: () => '2026-09-20T10:00:10.000Z',
        idFactory: () => 'speaking:attempt:test'
    });
    return { mode, document, repository, recordedEvents, bridgeCalls };
}

test('preserves the authored exercise identity and source version without changing recording or transcript evidence', async () => {
    const published = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/speaking/read-aloud-exercises.v1.json'), 'utf8')).scored_read_aloud.find(exercise => exercise.publication);
    const { mode, recordedEvents } = createMode({ speechOptions: { snapshot: {
        runtime: 'started', transcript: published.expected_text,
        final_transcript: published.expected_text, partial_transcript: '', transcript_state: 'final_result'
    } } });
    await mode.init();
    mode.currentExercise = { ...published, exercise_type: 'read_aloud' };

    await mode.start();
    await mode.stop();

    const event = recordedEvents[0];
    assert.equal(event.exercise_id, published.exercise_id);
    assert.equal(event.candidate_id, published.candidate_id);
    assert.equal(event.content_version, published.content_version);
    assert.equal(event.source_reference.source_sha256, published.source.source_sha256);
    assert.equal(event.evaluation.pronunciation, 'not_evaluated');
    assert.equal(event.evaluation.transcript_observation.adaptive_eligible, false);
    assert.equal(event.evaluation.transcript_observation.exercise_eligible, false);
    assert.equal(event.recording.stored, false);
    assert.equal(event.recording.uploaded, false);
});

test('renders Read Aloud, Prompted Speech, and Free Speech without starting capture during init', async () => {
    const { mode, document, repository } = createMode();

    await mode.init();
    assert.match(document.getElementById('speakingExerciseType').textContent, /Read Aloud/);

    mode.currentExercise = repository.prompted;
    mode.render();
    assert.match(document.getElementById('speakingExerciseType').textContent, /Prompted/);

    mode.currentExercise = repository.free;
    mode.render();
    assert.match(document.getElementById('speakingExerciseType').textContent, /Free/);
    assert.equal(document.getElementById('speakingStart').disabled, false);
});

test('uses one microphone toggle for the Read Aloud lifecycle', async () => {
    const { mode, document } = createMode();
    await mode.init();

    const microphone = document.getElementById('speakingStart');
    assert.equal(microphone.textContent, '🎙️ Mikrofonu başlat');
    assert.equal(document.getElementById('speakingStop').hidden, true);
    assert.equal(document.getElementById('speakingCancel').hidden, true);
    assert.equal(document.getElementById('speakingStatusGrid').classList.contains('hidden'), true);

    await microphone.click();
    assert.equal(mode.state, 'recording');
    assert.equal(microphone.textContent, '⏹ Dinlemeyi bitir');

    await microphone.click();
    assert.equal(mode.state, 'result');
    assert.equal(microphone.textContent, 'Tekrar dene');
});

test('updates sequence-aware interim and confirmed-final token states without persisting interim text', async () => {
    const { mode, document, repository, recordedEvents } = createMode();
    repository.readAloud.expected_text = 'да, да, дом.';
    await mode.init();

    const target = document.getElementById('speakingTranscriptTarget');
    const getTokenStates = () => target.children
        .filter((element) => element.dataset.tokenState)
        .map((element) => ({ text: element.textContent, state: element.dataset.tokenState }));
    assert.deepEqual(getTokenStates().map(({ state }) => state), ['pending', 'pending', 'pending']);

    await mode.start();
    mode.speechAdapter.emitSnapshot({
        runtime: 'partial_only', transcript: 'да', final_transcript: '',
        partial_transcript: 'да', transcript_state: 'partial_only'
    });

    assert.deepEqual(JSON.parse(JSON.stringify(getTokenStates())), [
        { text: 'да', state: 'detected_interim' },
        { text: 'да', state: 'pending' },
        { text: 'дом', state: 'pending' }
    ]);
    assert.equal(recordedEvents.length, 0);

    mode.speechAdapter.emitSnapshot({
        runtime: 'final_result', transcript: 'да да дом', final_transcript: 'да да дом',
        partial_transcript: '', transcript_state: 'final_result'
    });
    assert.deepEqual(getTokenStates().map(({ state }) => state), [
        'confirmed_final', 'confirmed_final', 'confirmed_final'
    ]);
    assert.equal(recordedEvents.length, 0);

    await mode.stop();

    assert.equal(recordedEvents.length, 1);
    assert.equal(recordedEvents[0].transcript_state, 'final_result');
});

test('aligns interim words after a final-prefix substitution without losing live matches', async () => {
    const { mode, document, repository } = createMode();
    repository.readAloud.expected_text = 'Я вижу дом';
    await mode.init();
    await mode.start();

    mode.speechAdapter.emitSnapshot({
        runtime: 'started',
        transcript: 'ты вижу дом',
        final_transcript: 'ты',
        partial_transcript: 'вижу дом',
        transcript_state: 'partial_only'
    });

    const tokenStates = document.getElementById('speakingTranscriptTarget').children
        .filter(element => element.dataset.tokenState)
        .map(element => element.dataset.tokenState);
    assert.deepEqual(tokenStates, ['pending', 'detected_interim', 'detected_interim']);
});

test('renders final missing target tokens as unmatched without pronunciation scoring', async () => {
    const { mode, document } = createMode({
        speechOptions: {
            snapshot: {
                runtime: 'final_result', transcript: 'Я вижу.', final_transcript: 'Я вижу.',
                partial_transcript: '', transcript_state: 'final_result'
            }
        }
    });
    await mode.init();
    await mode.start();
    await mode.stop();

    const tokens = document.getElementById('speakingTranscriptTarget').children
        .filter((element) => element.dataset.tokenState);
    assert.deepEqual(tokens.map((element) => element.dataset.tokenState), [
        'confirmed_final', 'confirmed_final', 'unmatched'
    ]);
    assert.equal(document.getElementById('speakingPronunciation').hidden, true);
    assert.doesNotMatch(document.getElementById('speakingMessage').textContent, /pronunciation|telaffuz/iu);
});

test('permission denial and unsupported speech recognition create no transcript event or linguistic error', async () => {
    for (const [startError, expectedState, messagePattern] of [
        [Object.assign(new Error('blocked'), { code: 'not-allowed' }), 'permission_denied', /izni verilmedi/u],
        [Object.assign(new Error('missing'), { code: 'unsupported' }), 'unsupported', /desteklemiyor/u]
    ]) {
        const { mode, document, recordedEvents, bridgeCalls } = createMode({
            speechOptions: { startError },
            recorderOptions: { startError }
        });
        await mode.init();
        await mode.start();

        assert.equal(mode.state, expectedState);
        assert.match(document.getElementById('speakingMessage').textContent, messagePattern);
        assert.equal(recordedEvents.length, 0);
        assert.equal(bridgeCalls.length, 0);
    }
});

test('does not save Read Aloud audio as a fallback after live STT failure', async () => {
    const { mode, recordedEvents, bridgeCalls } = createMode();
    await mode.init();
    await mode.start();

    mode.speechAdapter.emitError(Object.assign(new Error('blocked'), { code: 'not-allowed' }));
    await mode.stop();

    assert.equal(mode.state, 'permission_denied');
    assert.equal(recordedEvents.length, 0);
    assert.equal(bridgeCalls.length, 0);
});

test('starts microphone and speech adapters only after explicit start', async () => {
    const { mode } = createMode();
    await mode.init();

    assert.equal(mode.speechAdapter, null);
    assert.equal(mode.recorderAdapter, null);

    await mode.start();

    assert.equal(mode.speechAdapter.starts, 1);
    assert.equal(mode.recorderAdapter.starts, 1);
    assert.equal(mode.state, 'recording');
});

test('commits a validated final transcript event and bridges only the final mismatch', async () => {
    const { mode, recordedEvents, bridgeCalls } = createMode();
    await mode.init();
    await mode.start();
    await mode.stop();

    assert.equal(mode.state, 'result');
    assert.equal(recordedEvents.length, 1);
    assert.equal(bridgeCalls.length, 1);
    assert.equal(bridgeCalls[0].transcript_state, 'final_result');
    assert.equal(recordedEvents[0].recording.stored, false);
    assert.equal(recordedEvents[0].recording.uploaded, false);
    assert.equal(recordedEvents[0].recording.retention, 'session_only');
    assert.equal(recordedEvents[0].evaluation.transcript_observation.adaptive_eligible, false);
});

test('commits the final transcript that arrives asynchronously after normal Stop', async () => {
    let speech;
    const { mode, recordedEvents } = createMode({
        speechAdapterFactory: () => {
            speech = new DeferredSpeechAdapter();
            return speech;
        }
    });

    await mode.init();
    await mode.start();
    const stopPromise = mode.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(recordedEvents.length, 0);

    speech.resolvePendingStop({
        runtime: 'final_result',
        transcript: 'Я вижу дом.',
        final_transcript: 'Я вижу дом.',
        partial_transcript: '',
        transcript_state: 'final_result'
    });
    await stopPromise;

    assert.equal(recordedEvents.length, 1);
    assert.equal(recordedEvents[0].transcript_state, 'final_result');
    assert.equal(recordedEvents[0].transcript_text, 'Я вижу дом.');
});

test('renders the committed final transcript state after adapter cleanup', async () => {
    const { mode, document } = createMode({
        speechAdapterFactory: () => new ResettingSpeechAdapter()
    });

    await mode.init();
    await mode.start();
    await mode.stop();

    assert.equal(mode.state, 'result');
    assert.equal(
        document.getElementById('speakingTranscriptState').textContent,
        'Transcript: final_result'
    );
});

test('commits partial-only insufficient evidence when Stop ends without a final transcript', async () => {
    let speech;
    const { mode, recordedEvents, bridgeCalls } = createMode({
        speechAdapterFactory: () => {
            speech = new DeferredSpeechAdapter();
            return speech;
        }
    });

    await mode.init();
    await mode.start();
    const stopPromise = mode.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));
    speech.resolvePendingStop({
        runtime: 'partial_only',
        transcript: 'Я вижу',
        final_transcript: '',
        partial_transcript: 'Я вижу',
        transcript_state: 'partial_only'
    });
    await stopPromise;

    assert.equal(recordedEvents.length, 1);
    assert.equal(recordedEvents[0].transcript_state, 'partial_only');
    assert.equal(recordedEvents[0].evaluation_availability, 'none');
    assert.equal(recordedEvents[0].evaluation.overall, 'insufficient_evidence');
    assert.equal(JSON.stringify(recordedEvents[0].evaluation.transcript_observation.observations), '[]');
    assert.equal(bridgeCalls.length, 0);
});

test('cancellation invalidates pending normal completion and creates no learning event', async () => {
    let speech;
    const { mode, recordedEvents } = createMode({
        speechAdapterFactory: () => {
            speech = new DeferredSpeechAdapter();
            return speech;
        }
    });

    await mode.init();
    await mode.start();
    const stopPromise = mode.stop();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await mode.cancel();
    speech.resolvePendingStop({
        runtime: 'final_result',
        transcript: 'Я вижу дом.',
        final_transcript: 'Я вижу дом.',
        partial_transcript: '',
        transcript_state: 'final_result'
    });
    await stopPromise;

    assert.equal(mode.state, 'idle');
    assert.equal(recordedEvents.length, 0);
});

test('cancels an active recorder when Read Aloud cannot start speech recognition', async () => {
    const recorderAdapter = new FakeRecorderAdapter({
        snapshot: { runtime: 'started', recording: true, blob: null, mime_type: 'audio/webm', duration_ms: 0 }
    });
    const { mode } = createMode({
        speechOptions: { startError: Object.assign(new Error('unsupported'), { code: 'unsupported' }) },
        recorderAdapterFactory: () => recorderAdapter
    });
    await mode.init();

    await mode.start();

    assert.equal(mode.state, 'unsupported');
    assert.equal(recorderAdapter.cancels, 1);
    assert.equal(recorderAdapter.releases, 1);
});

test('cancels a recorder that starts after its Speaking attempt was invalidated', async () => {
    const recorderAdapter = new FakeRecorderAdapter({
        snapshot: { runtime: 'started', recording: true, blob: null, mime_type: 'audio/webm', duration_ms: 0 }
    });
    let resolveRecorderStart;
    recorderAdapter.start = () => new Promise(resolve => {
        resolveRecorderStart = () => resolve(recorderAdapter.snapshot);
    });
    const { mode } = createMode({ recorderAdapterFactory: () => recorderAdapter });
    await mode.init();
    const startPromise = mode.start();

    await Promise.resolve();
    mode.handleSpeechError(Object.assign(new Error('unsupported'), { code: 'unsupported' }));
    resolveRecorderStart();
    await startPromise;

    assert.equal(recorderAdapter.cancels, 2);
    assert.equal(recorderAdapter.releases, 2);
});

test('late speech callbacks after commit cannot create or mutate a second event', async () => {
    let speech;
    const { mode, recordedEvents } = createMode({
        speechAdapterFactory: () => {
            speech = new DeferredSpeechAdapter();
            return speech;
        }
    });

    await mode.init();
    await mode.start();
    const stopPromise = mode.stop();
    speech.resolvePendingStop({
        runtime: 'final_result',
        transcript: 'Я вижу дом.',
        final_transcript: 'Я вижу дом.',
        partial_transcript: '',
        transcript_state: 'final_result'
    });
    await stopPromise;
    const committedEvent = JSON.stringify(recordedEvents[0]);

    speech.emitLateFinal('поздний callback');
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(recordedEvents.length, 1);
    assert.equal(JSON.stringify(recordedEvents[0]), committedEvent);
});

test('late callbacks from a previous attempt generation cannot overwrite the current attempt', async () => {
    const adapters = [];
    const { mode, recordedEvents } = createMode({
        speechAdapterFactory: () => {
            const adapter = new DeferredSpeechAdapter();
            adapters.push(adapter);
            return adapter;
        }
    });

    await mode.init();
    await mode.start();
    await mode.cancel();
    await mode.start();
    const stopPromise = mode.stop();
    adapters[0].emitLateFinal('старый callback');
    adapters[1].resolvePendingStop({
        runtime: 'final_result',
        transcript: 'текущий callback',
        final_transcript: 'текущий callback',
        partial_transcript: '',
        transcript_state: 'final_result'
    });
    await stopPromise;

    assert.equal(recordedEvents.length, 1);
    assert.equal(recordedEvents[0].transcript_text, 'текущий callback');
});

test('does not bridge partial transcript and does not persist an incomplete learning event', async () => {
    const { mode, recordedEvents, bridgeCalls } = createMode({
        speechOptions: {
            snapshot: {
                runtime: 'partial_only',
                transcript: 'Я вижу',
                final_transcript: '',
                partial_transcript: 'Я вижу',
                transcript_state: 'partial_only'
            }
        },
        recorderOptions: { snapshot: { runtime: 'stopped', recording: false, blob: null, mime_type: null, duration_ms: 0 } }
    });
    await mode.init();
    await mode.start();
    await mode.stop();

    assert.equal(bridgeCalls.length, 0);
    assert.equal(recordedEvents.length, 0);
});

test('reports a saved attempt instead of a saved transcript observation when no final transcript exists', async () => {
    const { mode, document } = createMode({
        speechOptions: {
            snapshot: {
                runtime: 'partial_only',
                transcript: 'Я вижу',
                final_transcript: '',
                partial_transcript: 'Я вижу',
                transcript_state: 'partial_only'
            }
        }
    });

    await mode.init();
    await mode.start();
    await mode.stop();

    assert.equal(mode.state, 'result');
    assert.equal(
        document.getElementById('speakingResult').textContent,
        'Speaking attempt saved; no final transcript was available. Acoustic skills remain not evaluated.'
    );
});

test('does not persist permission denial or cancellation', async () => {
    const denied = createMode({
        speechOptions: { startError: new Error('denied') },
        recorderOptions: { startError: new Error('denied') }
    });
    await denied.mode.init();
    await denied.mode.start();
    assert.equal(denied.recordedEvents.length, 0);

    const cancelled = createMode();
    await cancelled.mode.init();
    await cancelled.mode.start();
    await cancelled.mode.cancel();
    assert.equal(cancelled.recordedEvents.length, 0);
});

test('deduplicates stop submission and releases recorder result after commit', async () => {
    const { mode, recordedEvents } = createMode();
    await mode.init();
    await mode.start();
    const firstStop = mode.stop();
    const secondStop = mode.stop();
    assert.equal(firstStop, secondStop);
    await firstStop;

    assert.equal(recordedEvents.length, 1);
    assert.equal(mode.recorderAdapter.releases, 1);
});

test('presents speech recognition match as objective match percentage without pronunciation correctness claims', async () => {
    // 5 words expected: "Один два три четыре пять."
    // 4 words match (80%): "Один два три четыре шесть."
    const { mode, document } = createMode({
        speechOptions: {
            snapshot: {
                runtime: 'started',
                transcript: 'Один два три четыре шесть.',
                final_transcript: 'Один два три четыре шесть.',
                transcript_state: 'final_result'
            }
        }
    });

    await mode.init();
    mode.exercisePool = [{
        exercise_id: 'speaking:read:test-80',
        exercise_type: 'read_aloud',
        expected_text: 'Один два три четыре пять.',
        verification_status: 'verified',
        exercise_eligible: true,
        targets: [{ lexical_unit_id: 'lu:1', sense_id: 'sense:1', target_surface: 'один' }]
    }];
    mode.currentExercise = mode.exercisePool[0];
    mode.render();

    await mode.start();
    await mode.stop();

    const message = document.getElementById('speakingMessage').textContent;
    assert.match(message, /Konuşma tanıma metni hedef cümleyle %80 eşleşti \(hedef eşik: %80 sağlandı\)\./u);
    assert.doesNotMatch(message, /doğru okundu/iu);
    assert.doesNotMatch(message, /tebrikler/iu);
    assert.doesNotMatch(message, /başarılı/iu);
});

test('nextExercise safely cancels active recording and cleans up all state for the new exercise', async () => {
    const { mode } = createMode();

    await mode.init();
    mode.exercisePool = [
        {
            exercise_id: 'speaking:read:1',
            exercise_type: 'read_aloud',
            expected_text: 'Первое предложение.',
            verification_status: 'verified',
            exercise_eligible: true,
            targets: []
        },
        {
            exercise_id: 'speaking:read:2',
            exercise_type: 'read_aloud',
            expected_text: 'Второе предложение.',
            verification_status: 'verified',
            exercise_eligible: true,
            targets: []
        }
    ];
    mode.exerciseIndex = 0;
    mode.currentExercise = mode.exercisePool[0];
    mode.render();

    await mode.start();
    assert.equal(mode.state, 'recording');
    const oldSpeechAdapter = mode.speechAdapter;
    const oldRecorderAdapter = mode.recorderAdapter;

    mode.nextExercise();

    assert.equal(mode.state, 'idle');
    assert.equal(mode.currentExercise.exercise_id, 'speaking:read:2');
    assert.equal(mode.speechAdapter, null);
    assert.equal(mode.recorderAdapter, null);
    assert.equal(oldSpeechAdapter.cancels >= 1, true);
    assert.equal(oldRecorderAdapter.cancels >= 1, true);
    assert.equal(mode.lastStoredEvent, null);
    assert.equal(mode.lastObservation, null);
});

test('nextExercise clears previous transcript, tokens, and result message so nothing leaks into the next exercise', async () => {
    const { mode, document } = createMode();

    await mode.init();
    mode.exercisePool = [
        {
            exercise_id: 'speaking:read:1',
            exercise_type: 'read_aloud',
            expected_text: 'Первое предложение.',
            verification_status: 'verified',
            exercise_eligible: true,
            targets: []
        },
        {
            exercise_id: 'speaking:read:2',
            exercise_type: 'read_aloud',
            expected_text: 'Второе предложение.',
            verification_status: 'verified',
            exercise_eligible: true,
            targets: []
        }
    ];
    mode.exerciseIndex = 0;
    mode.currentExercise = mode.exercisePool[0];
    mode.render();

    await mode.start();
    await mode.stop();
    assert.equal(mode.state, 'result');
    assert.notEqual(mode.lastStoredEvent, null);

    mode.nextExercise();

    assert.equal(mode.state, 'idle');
    assert.equal(mode.currentExercise.exercise_id, 'speaking:read:2');
    assert.equal(mode.lastStoredEvent, null);
    assert.equal(mode.lastObservation, null);
    assert.equal(document.getElementById('speakingMessage').textContent, 'Cümleyi sesli okuyun; başlatmak için mikrofona dokunun.');
    assert.equal(document.getElementById('speakingResult').textContent, '');
    const tokens = document.getElementById('speakingTranscriptTarget').children;
    for (const token of tokens) {
        if (token.className.includes('speaking-token--')) {
            assert.equal(token.dataset.tokenState, 'pending');
        }
    }
});

test('mismatch is bridged to Error Notebook even if match_ratio meets the 80% threshold', async () => {
    const { mode, bridgeCalls } = createMode({
        speechOptions: {
            snapshot: {
                runtime: 'started',
                transcript: 'Один два три четыре шесть.',
                final_transcript: 'Один два три четыре шесть.',
                transcript_state: 'final_result'
            }
        }
    });
    mode.exercisePool = [{
        exercise_id: 'speaking:read:test-80-bridge',
        exercise_type: 'read_aloud',
        expected_text: 'Один два три четыре пять.',
        verification_status: 'verified',
        exercise_eligible: true,
        targets: [{ lexical_unit_id: 'lu:1', sense_id: 'sense:1', target_surface: 'один' }]
    }];
    mode.currentExercise = mode.exercisePool[0];

    await mode.init();
    await mode.start();
    await mode.stop();

    // Although match_ratio is 0.8 (80%), there is an alignment mismatch.
    // The 80% threshold must NOT suppress the deterministic Error Notebook mismatch event.
    assert.equal(bridgeCalls.length, 1);
    assert.equal(bridgeCalls[0].alignment_status, 'mismatch');
});
