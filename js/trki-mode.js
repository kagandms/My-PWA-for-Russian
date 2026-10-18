(function exposeTrkiMode(root) {
    function getElement(id) {
        return root.document?.getElementById(id) || null;
    }

    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function formatSeconds(seconds) {
        const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
        const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, '0');
        const remainder = String(safeSeconds % 60).padStart(2, '0');
        return `${minutes}:${remainder}`;
    }

    class TrkiMode {
        constructor(options = {}) {
            this.repository = options.repository || root.trkiRepository;
            this.sessionStore = options.sessionStore || root.trkiSessionStore;
            this.attemptStore = options.attemptStore || root.trkiAttemptStore;
            this.profileStore = options.profileStore || root.trkiProfileStore;
            this.errorBridge = options.errorBridge || root.TrkiErrorBridge;
            this.errorNotebook = options.errorNotebook || root.errorNotebookStore;
            this.queue = [];
            this.session = null;
            this.mode = 'study';
            this.selectedSection = 'all';
            this.pendingSessionChoice = null;
            this.selectedOption = null;
            this.hasSubmitted = false;
            this.timerHandle = null;
            this.isBound = false;
        }

        init() {
            this.pendingSessionChoice = null;
            this.hideSessionChoice();
            this.bindControls();
            this.showStartPanel();
            this.renderTimer();
        }

        bindControls() {
            if (this.isBound) return;
            this.isBound = true;
            getElement('trkiStudyStart').onclick = () => this.start('study');
            getElement('trkiExamStart').onclick = () => this.start('exam');
            getElement('trkiSubmit').onclick = () => this.submit();
            getElement('trkiNext').onclick = () => this.next();
            getElement('trkiPause').onclick = () => this.togglePause();
            getElement('trkiRestart').onclick = () => this.reset();
            getElement('trkiWritingInput').oninput = () => this.renderWritingCount();
            getElement('trkiResumeSession').onclick = () => this.resumePendingSession();
            getElement('trkiSwitchSession').onclick = () => this.switchPendingSession();
        }

        start(mode) {
            const requested = {
                mode,
                level: getElement('trkiLevel')?.value || 'B1',
                section: getElement('trkiSection')?.value || 'all'
            };
            const existingSession = this.getExistingSession();
            if (existingSession) {
                const existingQueue = existingSession.session_id === this.session?.session_id
                    ? this.queue
                    : this.resolveSessionQueue(existingSession);
                if (existingQueue.length !== existingSession.planned_items.length) {
                    this.setStatus('Devam eden TRKI oturumu için içerik bulunamadı.');
                    return;
                }
                const existingSection = this.getSessionSection(existingSession, existingQueue);
                const isSameDestination = existingSession.mode === requested.mode
                    && existingSession.level === requested.level
                    && existingSection === requested.section;
                if (!isSameDestination) {
                    this.showSessionChoice(existingSession, existingQueue, existingSection, requested);
                    this.syncModeTitle(requested.section);
                    return;
                }
                this.hideSessionChoice();
                return this.restoreSession(existingSession, existingQueue, existingSection);
            }
            this.pendingSessionChoice = null;
            this.hideSessionChoice();
            this.mode = requested.mode;
            this.selectedSection = requested.section;
            this.syncModeTitle(requested.section);
            this.queue = this.buildQueue(requested.level, requested.section, requested.mode);
            if (this.queue.length === 0) {
                this.setStatus('Bu seçim için doğrulanmış TRKI içeriği yok.');
                return;
            }
            this.session = this.sessionStore.createSession({
                mode: requested.mode,
                level: requested.level,
                section: requested.section,
                duration_seconds: requested.mode === 'exam' ? 45 * 60 : 20 * 60,
                planned_items: this.queue.map(exercise => ({ exercise_id: exercise.exercise_id }))
            });
            this.startTimerRefresh();
            this.renderExercise();
        }

        getExistingSession() {
            if (['active', 'paused'].includes(this.session?.session_status)) return this.session;
            return this.sessionStore.getActiveSession?.() || null;
        }

        resolveSessionQueue(session) {
            const allExercises = this.repository.getAllExercises();
            const exerciseById = new Map(allExercises.map(exercise => [exercise.exercise_id, exercise]));
            return session.planned_items.map(item => exerciseById.get(item.exercise_id)).filter(Boolean);
        }

        getSessionSection(session, queue) {
            if (session.section) return session.section;
            const sections = [...new Set(queue.map(exercise => exercise.section))];
            if (sections.every(section => ['grammar', 'lexicon'].includes(section))) return 'objective';
            return sections.length === 1 ? sections[0] : 'all';
        }

        showSessionChoice(session, queue, sessionSection, requested) {
            this.pendingSessionChoice = { session, queue, sessionSection, requested };
            const sectionName = section => ({
                objective: 'TRKI Test', reading: 'Reading', writing: 'Writing', all: 'Tümü', grammar: 'Grammar', lexicon: 'Lexicon'
            }[section] || section);
            getElement('trkiSessionChoiceMessage').textContent =
                `Devam eden ${sectionName(sessionSection)} oturumu var. ${sectionName(requested.section)} bölümüne geçmek isterseniz oturum kayıtları korunarak mevcut oturum bırakılır.`;
            const choice = getElement('trkiSessionChoice');
            if (choice) {
                choice.hidden = false;
                choice.classList.remove('hidden');
            }
        }

        resumePendingSession() {
            const choice = this.pendingSessionChoice;
            if (!choice) return;
            this.pendingSessionChoice = null;
            this.hideSessionChoice();
            return this.restoreSession(choice.session, choice.queue, choice.sessionSection);
        }

        switchPendingSession() {
            const choice = this.pendingSessionChoice;
            if (!choice) return;
            const section = getElement('trkiSection')?.value || 'all';
            const level = getElement('trkiLevel')?.value || 'B1';
            if (section !== choice.requested.section || level !== choice.requested.level) {
                this.pendingSessionChoice = null;
                this.hideSessionChoice();
                return this.start(choice.requested.mode);
            }
            this.sessionStore.abandon(choice.session.session_id);
            this.disposeTimer();
            this.session = null;
            this.queue = [];
            this.pendingSessionChoice = null;
            getElement('trkiSection').value = choice.requested.section;
            getElement('trkiLevel').value = choice.requested.level;
            this.hideSessionChoice();
            return this.start(choice.requested.mode);
        }

        hideSessionChoice() {
            const choice = getElement('trkiSessionChoice');
            if (choice) {
                choice.hidden = true;
                choice.classList.add('hidden');
            }
        }

        restoreSession(session, queue, section = this.getSessionSection(session, queue)) {
            const restoredSession = session.session_status === 'paused'
                ? this.sessionStore.resume(session.session_id)
                : session;
            this.session = restoredSession;
            this.mode = restoredSession.mode;
            this.selectedSection = section;
            this.queue = queue;
            getElement('trkiSection').value = section;
            getElement('trkiLevel').value = restoredSession.level;
            this.syncModeTitle(section);
            this.startTimerRefresh();
            this.renderExercise();
        }

        syncModeTitle(section) {
            const title = {
                reading: 'TRKI · Reading',
                objective: 'TRKI Test · Grammar / Lexicon',
                writing: 'TRKI · Writing'
            }[section] || 'TRKI';
            const heading = getElement('trkiModeTitle');
            if (heading) heading.textContent = title;
        }

        buildQueue(level, section, mode) {
            return this.repository.getAllExercises()
                .filter(exercise => exercise.level === level && this.matchesSection(exercise, section))
                .filter(exercise => mode === 'study'
                    || exercise.section === 'writing'
                    || (exercise.verification_status === 'verified' && exercise.exercise_eligible === true));
        }

        matchesSection(exercise, section) {
            if (section === 'all') return true;
            if (section === 'objective') return ['grammar', 'lexicon'].includes(exercise.section);
            return exercise.section === section;
        }

        getCurrentExercise() {
            return this.queue[this.session?.current_index || 0] || null;
        }

        renderExercise() {
            const exercise = this.getCurrentExercise();
            if (!exercise) return this.finish();
            this.showExercisePanel();
            this.hasSubmitted = false;
            this.selectedOption = null;
            getElement('trkiProgress').textContent = `${this.session.current_index + 1}/${this.queue.length}`;
            getElement('trkiSectionLabel').textContent = `${exercise.level} · ${exercise.section} · ${exercise.exercise_type}`;
            getElement('trkiSourceMeta').textContent = this.formatSourceMeta(exercise);
            this.renderOfficialSourceLink(exercise);
            getElement('trkiPrompt').textContent = exercise.prompt;
            getElement('trkiPassage').textContent = exercise.passage || '';
            this.renderOptions(exercise);
            this.renderWritingInput(exercise);
            getElement('trkiFeedback').textContent = '';
            getElement('trkiNext').classList.add('hidden');
            getElement('trkiSubmit').classList.remove('hidden');
            getElement('trkiPause').disabled = this.mode === 'exam';
            getElement('trkiPause').textContent = 'Duraklat';
        }

        renderOptions(exercise) {
            const options = getElement('trkiOptions');
            options.innerHTML = '';
            if (typeof options.replaceChildren === 'function') options.replaceChildren();
            if (Array.isArray(options.children)) options.children = [];
            (exercise.options || []).forEach((option, index) => {
                const button = root.document.createElement('button');
                button.type = 'button';
                button.className = 'modal-btn trki-option';
                button.textContent = option;
                button.onclick = () => { this.selectedOption = index; };
                options.appendChild(button);
            });
        }

        renderWritingInput(exercise) {
            const input = getElement('trkiWritingInput');
            const isWriting = exercise.section === 'writing';
            input.classList.toggle('hidden', !isWriting);
            if (isWriting) input.value = '';
            getElement('trkiWritingMeta').classList.toggle('hidden', !isWriting);
            getElement('trkiOptions').classList.toggle('hidden', isWriting);
            this.renderWritingCount();
        }

        renderWritingCount() {
            const input = getElement('trkiWritingInput');
            const words = input.value.trim() ? input.value.trim().split(/\s+/u).length : 0;
            getElement('trkiWritingCount').textContent = `Kelime sayısı: ${words}`;
        }

        formatSourceMeta(exercise) {
            const sourceId = exercise.source_reference?.source_id || 'unknown';
            const status = exercise.verification_status || 'unknown';
            const scoring = exercise.exercise_eligible === true && exercise.scoring?.mode === 'objective'
                ? 'objective'
                : 'practice-only';
            return `Kaynak referansı: ${sourceId} · Provenance: ${status} · ${scoring}`;
        }

        renderOfficialSourceLink(exercise) {
            const link = getElement('trkiSourceLink');
            if (!link) return;
            const basisIds = new Set((exercise.source_basis || []).map(item => item.source_id));
            const source = (this.repository.getSourceCatalog?.() || []).find(item => basisIds.has(item.source_id)
                && item.official_trki_provenance === true
                && typeof item.url === 'string'
                && item.url.startsWith('https://'));
            link.classList.toggle('hidden', !source);
            link.removeAttribute?.('href');
            if (!source) return;
            link.href = source.url;
            link.textContent = `Resmî biçim kaynağı: ${source.title}`;
        }

        submit() {
            if (this.hasSubmitted) return;
            const exercise = this.getCurrentExercise();
            if (!exercise) return;
            const attempt = this.createAttempt(exercise);
            if (!attempt) return;
            this.attemptStore.recordAttempt(attempt);
            this.profileStore.applyAttempt(attempt);
            this.recordNotebookError(exercise, attempt);
            this.hasSubmitted = true;
            this.renderFeedback(exercise, attempt);
        }

        createAttempt(exercise) {
            const attemptId = `trki-attempt:${this.session.session_id}:${exercise.exercise_id}:${this.session.current_index}`;
            if (exercise.section === 'writing') {
                const userAnswer = getElement('trkiWritingInput').value.trim();
                if (!userAnswer) return null;
                return this.createPracticeAttempt(exercise, attemptId, userAnswer);
            }
            if (this.selectedOption === null) {
                this.setStatus('Önce bir seçenek seçin.');
                return null;
            }
            const acceptedOptions = exercise.answer_key?.accepted_option_indices || [exercise.answer_key?.option_index];
            const isCorrect = acceptedOptions.includes(this.selectedOption);
            const objectiveScoreable = exercise.verification_status === 'verified' && exercise.exercise_eligible === true;
            if (!objectiveScoreable) return this.createPracticeAttempt(exercise, attemptId, exercise.options[this.selectedOption]);
            return {
                attempt_id: attemptId,
                session_id: this.session.session_id,
                exercise_id: exercise.exercise_id,
                level: exercise.level,
                section: exercise.section,
                exercise_type: exercise.exercise_type,
                user_answer: exercise.options[this.selectedOption],
                result: isCorrect ? 'correct' : 'incorrect',
                scoring_status: 'scored',
                objective_scoreable: true,
                score: isCorrect ? exercise.scoring.points : 0,
                mastery_eligible: true,
                error_notebook_eligible: true,
                adaptive_eligible: false,
                answered_at: new Date().toISOString()
            };
        }

        createPracticeAttempt(exercise, attemptId, userAnswer) {
            return {
                attempt_id: attemptId,
                session_id: this.session.session_id,
                exercise_id: exercise.exercise_id,
                level: exercise.level,
                section: exercise.section,
                exercise_type: exercise.exercise_type,
                user_answer: userAnswer,
                result: 'practice_submitted',
                scoring_status: 'practice_only',
                objective_scoreable: false,
                score: null,
                mastery_eligible: false,
                error_notebook_eligible: false,
                adaptive_eligible: false,
                answered_at: new Date().toISOString(),
                ...(exercise.publication ? {
                    content_version: exercise.content_version, candidate_id: exercise.candidate_id,
                    source_reference: { ...exercise.source_reference }
                } : {})
            };
        }

        recordNotebookError(exercise, attempt) {
            const error = this.errorBridge?.createNotebookError?.({ exercise, attempt });
            if (error) this.errorNotebook?.recordError?.(error);
        }

        renderFeedback(exercise, attempt) {
            const feedback = getElement('trkiFeedback');
            if (this.mode === 'exam') {
                feedback.textContent = 'Yanıt kaydedildi. Sonuçlar oturum tamamlandığında gösterilir.';
            } else if (attempt.scoring_status === 'practice_only') {
                feedback.textContent = 'Practice-only kayıt oluşturuldu; skor, mastery ve Error Notebook etkisi yok.';
                if (exercise.publication?.scope === 'personal-study-only') {
                    const accepted = exercise.answer_key.accepted_option_indices.map(index => exercise.options[index]);
                    feedback.textContent += ` İncelenen yanıt: ${accepted.join(' / ')} Gerekçe: ${exercise.answer_explanation}`;
                }
            } else {
                feedback.textContent = attempt.result === 'correct' ? 'Doğru.' : `Yanlış. Doğru seçenek: ${exercise.options[exercise.answer_key.option_index]}`;
            }
            getElement('trkiSubmit').classList.add('hidden');
            getElement('trkiNext').classList.remove('hidden');
        }

        next() {
            if (!this.hasSubmitted) return;
            const item = this.session.planned_items[this.session.current_index];
            this.session = this.sessionStore.completeItem(this.session.session_id, item.exercise_id);
            if (this.session.session_status === 'completed') return this.finish();
            this.renderExercise();
        }

        togglePause() {
            if (this.mode === 'exam' || !this.session) return;
            if (this.session.session_status === 'active') {
                this.session = this.sessionStore.pause(this.session.session_id);
                getElement('trkiPause').textContent = 'Devam et';
                return;
            }
            this.session = this.sessionStore.resume(this.session.session_id);
            getElement('trkiPause').textContent = 'Duraklat';
        }

        renderTimer() {
            if (!this.session) return;
            const elapsed = this.sessionStore.getElapsedSeconds(this.session.session_id);
            getElement('trkiTimer').textContent = `Süre: ${formatSeconds(elapsed)}`;
        }

        startTimerRefresh() {
            this.disposeTimer();
            this.renderTimer();
            this.timerHandle = root.setInterval?.(() => this.renderTimer(), 1000) || null;
        }

        disposeTimer() {
            if (this.timerHandle !== null) root.clearInterval?.(this.timerHandle);
            this.timerHandle = null;
        }

        finish() {
            this.disposeTimer();
            this.showCompletionPanel();
            const attempts = this.attemptStore.getSnapshot?.().attempts || [];
            const sessionAttempts = attempts.filter(attempt => attempt.session_id === this.session?.session_id);
            const score = sessionAttempts
                .filter(attempt => attempt.scoring_status === 'scored')
                .reduce((total, attempt) => total + attempt.score, 0);
            const maximum = this.queue
                .filter(exercise => exercise.exercise_eligible === true && exercise.scoring?.mode === 'objective')
                .reduce((total, exercise) => total + exercise.scoring.points, 0);
            getElement('trkiSummary').textContent = `TRKI oturumu tamamlandı. Yerel pratik sonucu: ${score}/${maximum}. Resmî sertifika skoru değildir.`;
        }

        reset() {
            this.disposeTimer();
            this.session = null;
            this.queue = [];
            this.showStartPanel();
        }

        showStartPanel() {
            getElement('trkiStartPanel')?.classList.remove('hidden');
            getElement('trkiExercisePanel')?.classList.add('hidden');
            getElement('trkiCompletionPanel')?.classList.add('hidden');
        }

        showExercisePanel() {
            getElement('trkiStartPanel')?.classList.add('hidden');
            getElement('trkiExercisePanel')?.classList.remove('hidden');
            getElement('trkiCompletionPanel')?.classList.add('hidden');
        }

        showCompletionPanel() {
            getElement('trkiStartPanel')?.classList.add('hidden');
            getElement('trkiExercisePanel')?.classList.add('hidden');
            getElement('trkiCompletionPanel')?.classList.remove('hidden');
        }

        setStatus(message) {
            const status = getElement('trkiStatus');
            if (status) status.textContent = message;
        }

        dispose() {
            this.disposeTimer();
        }
    }

    root.TrkiMode = TrkiMode;
    root.trkiController = new TrkiMode();
})(typeof window !== 'undefined' ? window : globalThis);
