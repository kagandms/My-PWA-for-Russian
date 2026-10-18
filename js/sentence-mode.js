(function exposeSentenceMode(root) {
    class SentenceMode {
        constructor(options = {}) {
            this.document = options.document ?? root.document;
            this.window = options.window ?? root;
            this.repository = options.repository ?? root.sentenceRepository;
            this.core = options.core ?? root.SentenceCore;
            this.attemptStore = options.attemptStore ?? root.sentenceAttemptStore;
            this.onExit = options.onExit ?? null;

            this.exercises = [];
            this.availableExercises = [];
            this.currentIndex = 0;
            this.currentSession = null;
            this.state = 'idle'; // 'idle' | 'active' | 'answered' | 'completed'
            this.startTime = null;
            this.lastRecordedAttempt = null;
            this.isFixtureHarness = options.isFixtureHarness === true;
            this.sessionAttempts = [];
            this.direction = null;

            this.boundEvents = false;
        }

        init(configuredExercises = null) {
            this.bindEvents();

            if (Array.isArray(configuredExercises)) {
                this.availableExercises = [...configuredExercises];
            } else if (this.repository?.hasExercises?.()) {
                this.availableExercises = this.repository.getExercises();
            } else {
                this.availableExercises = [];
            }
            this.exercises = [...this.availableExercises];

            this.currentIndex = 0;
            this.currentSession = null;
            this.state = 'idle';
            this.lastRecordedAttempt = null;
            this.sessionAttempts = [];
            this.direction = null;

            if (Array.isArray(configuredExercises) && this.exercises.length > 0) {
                this.direction = this.exercises[0].direction;
                this.startExercise(0);
                return;
            }

            this.renderDirectionSelection();
        }

        startDirection(direction) {
            if (!['tr->ru', 'ru->tr'].includes(direction)) return;
            this.direction = direction;
            this.exercises = this.availableExercises.filter(exercise => exercise.direction === direction);
            this.sessionAttempts = [];
            if (this.exercises.length === 0) {
                this.renderEmptyState();
                return;
            }
            this.startExercise(0);
        }

        renderDirectionSelection() {
            const container = this.getContainer();
            if (!container) return;
            const countFor = direction => this.availableExercises.filter(exercise => exercise.direction === direction).length;
            container.innerHTML = `
                <div class="sentence-header"><button id="sentenceExitBtn" class="back-btn" type="button" aria-label="Geri">←</button><h2>Cümle Kurma</h2></div>
                <div class="sentence-direction-picker" role="group" aria-label="Çeviri yönü">
                    <p>Çalışma yönünü seçin.</p>
                    <button class="next-btn" type="button" data-sentence-direction="tr->ru">Türkçe → Rusça <span>(${countFor('tr->ru')})</span></button>
                    <button class="next-btn" type="button" data-sentence-direction="ru->tr">Rusça → Türkçe <span>(${countFor('ru->tr')})</span></button>
                    ${this.availableExercises.length === 0 ? '<p role="status">Henüz onaylanmış alıştırma yok. İçerik incelemesi tamamlandığında burada görünecektir.</p>' : ''}
                </div>`;
            container.querySelectorAll('[data-sentence-direction]').forEach(button => {
                button.addEventListener('click', () => this.startDirection(button.dataset.sentenceDirection));
            });
            this.document.getElementById('sentenceExitBtn')?.addEventListener('click', () => this.exit());
        }

        bindEvents() {
            if (this.boundEvents || !this.document) return;
            this.boundEvents = true;

            // Keyboard navigation
            this.document.addEventListener('keydown', (e) => {
                this.handleKeyDown(e);
            });
        }

        handleKeyDown(e) {
            if (this.state !== 'active' && this.state !== 'answered') return;

            // Check if focus is inside an input, textarea or modal
            const activeTag = this.document.activeElement?.tagName?.toLowerCase();
            const isEditing = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';
            if (isEditing) return;

            if (e.key === 'Escape' && this.state === 'active') {
                e.preventDefault();
                this.skipCurrentExercise();
                return;
            }

            if (e.key === 'Enter') {
                e.preventDefault();
                if (this.state === 'active') {
                    this.checkAnswer();
                } else if (this.state === 'answered') {
                    this.nextExercise();
                }
                return;
            }

            if (e.key === 'Backspace' && this.state === 'active') {
                e.preventDefault();
                if (this.currentSession?.rack?.length > 0) {
                    const lastTile = this.currentSession.rack[this.currentSession.rack.length - 1];
                    this.returnTile(lastTile.tile_id);
                }
                return;
            }

            // Number keys 1-9 select bank tiles
            const num = parseInt(e.key, 10);
            if (num >= 1 && num <= 9 && this.state === 'active') {
                const targetTile = this.currentSession?.bank?.[num - 1];
                if (targetTile) {
                    e.preventDefault();
                    this.selectTile(targetTile.tile_id);
                }
            }
        }

        startExercise(index) {
            if (index < 0 || index >= this.exercises.length) {
                this.completeSession();
                return;
            }

            this.currentIndex = index;
            const exData = this.exercises[index];
            this.currentSession = this.core.createExerciseSession(exData);
            this.state = 'active';
            this.startTime = Date.now();
            this.lastRecordedAttempt = null;

            this.renderExercise();
        }

        selectTile(tileId) {
            if (this.state !== 'active') return;
            this.currentSession = this.core.selectTile(this.currentSession, tileId);
            this.renderTiles();
            this.updateActionButtons();
        }

        returnTile(tileId) {
            if (this.state !== 'active') return;
            this.currentSession = this.core.returnTile(this.currentSession, tileId);
            this.renderTiles();
            this.updateActionButtons();
        }

        clearAnswer() {
            if (this.state !== 'active') return;
            this.currentSession = this.core.clearRack(this.currentSession);
            this.renderTiles();
            this.updateActionButtons();
        }

        checkAnswer() {
            if (this.state !== 'active') return;
            if (this.currentSession.rack.length === 0) return;

            const evalResult = this.core.evaluateRack(this.currentSession);
            if (!evalResult || evalResult.outcome === 'incomplete') return;

            const durationMs = Date.now() - (this.startTime || Date.now());
            this.state = 'answered';

            // Record attempt
            const attemptPayload = {
                exercise_id: this.currentSession.exercise_id,
                content_version: '1.0',
                direction: this.currentSession.direction,
                assistance_level: 'tiles',
                hint_used: false,
                outcome: evalResult.outcome,
                assessment: evalResult.assessment,
                is_completed: evalResult.is_completed,
                duration_ms: durationMs,
                user_tokens: evalResult.user_tokens,
                timestamp: new Date().toISOString(),
                is_fixture: this.isFixtureHarness
            };

            this.lastRecordedAttempt = this.attemptStore?.recordAttempt?.(attemptPayload);
            this.sessionAttempts.push(attemptPayload);
            this.renderFeedback(evalResult);
        }

        skipCurrentExercise() {
            if (this.state !== 'active') return;

            const skipResult = this.core.skipExercise(this.currentSession);
            const durationMs = Date.now() - (this.startTime || Date.now());
            this.state = 'answered';

            const attemptPayload = {
                exercise_id: this.currentSession.exercise_id,
                content_version: '1.0',
                direction: this.currentSession.direction,
                assistance_level: 'tiles',
                hint_used: false,
                outcome: skipResult.outcome,
                assessment: skipResult.assessment,
                is_completed: skipResult.is_completed,
                duration_ms: durationMs,
                user_tokens: skipResult.user_tokens,
                timestamp: new Date().toISOString(),
                is_fixture: this.isFixtureHarness
            };

            this.lastRecordedAttempt = this.attemptStore?.recordAttempt?.(attemptPayload);
            this.sessionAttempts.push(attemptPayload);
            this.renderFeedback(skipResult);
        }

        nextExercise() {
            if (this.currentIndex + 1 < this.exercises.length) {
                this.startExercise(this.currentIndex + 1);
            } else {
                this.completeSession();
            }
        }

        playAudio() {
            if (!this.currentSession || !this.window.speechSynthesis) return;
            try {
                const textToSpeak = this.currentSession.direction === 'ru->tr'
                    ? this.currentSession.prompt
                    : (this.currentSession.accepted_token_sequences?.[0]?.join(' ') || '');

                if (!textToSpeak) return;

                const utterance = new this.window.SpeechSynthesisUtterance(textToSpeak);
                utterance.lang = this.currentSession.direction === 'ru->tr' ? 'ru-RU' : 'ru-RU';
                utterance.rate = 0.9;
                this.window.speechSynthesis.speak(utterance);
            } catch (err) {
                // Non-blocking fallback
                if (this.window.console?.warn) {
                    this.window.console.warn('TTS playback note:', err);
                }
            }
        }

        // ================= UI RENDERING =================

        getContainer() {
            return this.document.getElementById('sentencePracticeMode');
        }

        renderEmptyState() {
            const container = this.getContainer();
            if (!container) return;

            container.innerHTML = `
                <div class="sentence-header">
                    <button id="sentenceExitBtn" class="back-btn" type="button" aria-label="Geri">←</button>
                    <h2>Cümle Kurma</h2>
                </div>
                <div class="sentence-empty-card" role="status">
                    <div class="sentence-empty-icon">📖</div>
                    <h3>Henüz Alıştırma Yok</h3>
                    <p class="sentence-empty-text">Henüz incelenmiş ve onaylanmış cümle alıştırması bulunmuyor. Yeni alıştırmalar onaylandığında burada görünecektir.</p>
                    <button id="sentenceEmptyBack" class="modal-btn" type="button">Yön Seçimine Dön</button>
                </div>
            `;

            this.document.getElementById('sentenceExitBtn')?.addEventListener('click', () => this.exit());
            this.document.getElementById('sentenceEmptyBack')?.addEventListener('click', () => this.renderDirectionSelection());
        }

        renderExercise() {
            const container = this.getContainer();
            if (!container || !this.currentSession) return;

            const directionLabel = this.currentSession.direction === 'tr->ru'
                ? 'Türkçe → Rusça'
                : 'Rusça → Türkçe';

            const progressText = `${this.currentIndex + 1} / ${this.exercises.length}`;

            container.innerHTML = `
                <div class="sentence-header">
                    <button id="sentenceExitBtn" class="back-btn" type="button" aria-label="Geri">←</button>
                    <span class="sentence-direction-badge">${directionLabel}</span>
                    <span class="sentence-progress-badge">${progressText}</span>
                </div>

                <div class="sentence-prompt-card">
                    <div class="sentence-prompt-row">
                        <button id="sentenceAudioBtn" class="sentence-audio-btn" type="button" title="Tarayıcı Seslendirmesi (Sentetik)">🔊</button>
                        <p class="sentence-prompt-text" id="sentencePrompt">${this.escapeHtml(this.currentSession.prompt)}</p>
                    </div>
                    <span class="sentence-audio-disclaimer">Tarayıcı Seslendirmesi (Sentetik)</span>
                </div>

                <div class="sentence-rack-container" id="sentenceRackArea" aria-label="Seçilen kelimeler">
                    <div class="sentence-rack" id="sentenceRack"></div>
                </div>

                <div class="sentence-bank-container" id="sentenceBankArea" aria-label="Kullanılabilir kelimeler">
                    <div class="sentence-bank" id="sentenceBank"></div>
                </div>

                <div id="sentenceFeedback" class="sentence-feedback hidden" role="status" aria-live="polite"></div>

                <div class="sentence-actions">
                    <button id="sentenceSkipBtn" class="modal-btn sentence-skip-btn" type="button">Atla</button>
                    <button id="sentenceClearBtn" class="modal-btn" type="button" ${this.currentSession.rack.length === 0 ? 'disabled' : ''}>Yanıtı Temizle</button>
                    <button id="sentenceCheckBtn" class="next-btn sentence-check-btn" type="button" disabled>Kontrol Et</button>
                    <button id="sentenceContinueBtn" class="next-btn sentence-continue-btn hidden" type="button">Devam Et →</button>
                </div>
            `;

            this.document.getElementById('sentenceExitBtn')?.addEventListener('click', () => this.exit());
            this.document.getElementById('sentenceAudioBtn')?.addEventListener('click', () => this.playAudio());
            this.document.getElementById('sentenceSkipBtn')?.addEventListener('click', () => this.skipCurrentExercise());
            this.document.getElementById('sentenceClearBtn')?.addEventListener('click', () => this.clearAnswer());
            this.document.getElementById('sentenceCheckBtn')?.addEventListener('click', () => this.checkAnswer());
            this.document.getElementById('sentenceContinueBtn')?.addEventListener('click', () => this.nextExercise());

            this.renderTiles();
        }

        renderTiles() {
            const rackEl = this.document.getElementById('sentenceRack');
            const bankEl = this.document.getElementById('sentenceBank');
            if (!rackEl || !bankEl || !this.currentSession) return;

            // Render Rack Tiles
            rackEl.innerHTML = '';
            if (this.currentSession.rack.length === 0) {
                rackEl.innerHTML = '<span class="sentence-rack-placeholder">Kelimeleri buraya dizin</span>';
            } else {
                this.currentSession.rack.forEach((tile, index) => {
                    const btn = this.document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'sentence-tile sentence-tile-rack';
                    btn.dataset.tileId = tile.tile_id;
                    btn.textContent = tile.token;
                    btn.setAttribute('aria-label', `${tile.token}, sırası ${index + 1}. Geri göndermek için tıklayın.`);
                    btn.addEventListener('click', () => {
                        this.returnTile(tile.tile_id);
                    });
                    rackEl.appendChild(btn);
                });
            }

            // Render Bank Tiles
            bankEl.innerHTML = '';
            this.currentSession.bank.forEach((tile, index) => {
                const btn = this.document.createElement('button');
                btn.type = 'button';
                btn.className = 'sentence-tile sentence-tile-bank';
                btn.dataset.tileId = tile.tile_id;
                btn.textContent = tile.token;
                btn.setAttribute('aria-label', `${tile.token}, kelime ${index + 1}. Eklemek için tıklayın.`);
                btn.addEventListener('click', () => {
                    this.selectTile(tile.tile_id);
                });
                bankEl.appendChild(btn);
            });
        }

        updateActionButtons() {
            const checkBtn = this.document.getElementById('sentenceCheckBtn');
            const clearBtn = this.document.getElementById('sentenceClearBtn');
            if (!checkBtn || !this.currentSession) return;
            checkBtn.disabled = this.currentSession.rack.length === 0;
            if (clearBtn) clearBtn.disabled = this.currentSession.rack.length === 0;
        }

        renderFeedback(evalResult) {
            const feedbackEl = this.document.getElementById('sentenceFeedback');
            const checkBtn = this.document.getElementById('sentenceCheckBtn');
            const skipBtn = this.document.getElementById('sentenceSkipBtn');
            const continueBtn = this.document.getElementById('sentenceContinueBtn');

            if (!feedbackEl) return;

            if (checkBtn) checkBtn.classList.add('hidden');
            if (skipBtn) skipBtn.classList.add('hidden');
            if (continueBtn) {
                continueBtn.classList.remove('hidden');
                continueBtn.focus();
            }

            feedbackEl.classList.remove('hidden', 'feedback-correct', 'feedback-incorrect', 'feedback-undetermined', 'feedback-skipped');

            let bannerClass = 'feedback-undetermined';
            let title = '';
            let details = '';

            if (evalResult.outcome === 'accepted_reviewed_answer') {
                bannerClass = 'feedback-correct';
                title = 'Doğru!';
                details = evalResult.feedback_message || '';
            } else if (evalResult.outcome === 'objectively_invalid_under_exercise_constraints') {
                bannerClass = 'feedback-incorrect';
                title = 'Kural Uyuşmazlığı';
                details = evalResult.feedback_message || 'Alıştırmanın dilbilgisi kuralına uymuyor.';
                const expected = this.currentSession.accepted_token_sequences?.[0]?.join(' ');
                if (expected) details += `<br><strong>Beklenen cümle:</strong> ${this.escapeHtml(expected)}`;
            } else if (evalResult.outcome === 'unrecognized_answer_needs_review') {
                bannerClass = 'feedback-undetermined';
                title = 'Doğrulanmamış Yanıt';
                details = 'Bu yanıt doğrulanmış yanıt listemizde bulunamadı.';
                const expected = this.currentSession.accepted_token_sequences?.[0]?.join(' ');
                if (expected) details += `<br><strong>Örnek cümle:</strong> ${this.escapeHtml(expected)}`;
            } else if (evalResult.outcome === 'skipped') {
                bannerClass = 'feedback-skipped';
                title = 'Atlandı';
                details = 'Bu alıştırma atlandı ve doğru sayılmadı.';
                const expected = this.currentSession.accepted_token_sequences?.[0]?.join(' ');
                if (expected) details += `<br><strong>Doğru cümle:</strong> ${this.escapeHtml(expected)}`;
            }

            feedbackEl.classList.add(bannerClass);
            feedbackEl.innerHTML = `<p class="sentence-feedback-title">${title}</p><p class="sentence-feedback-desc">${details}</p>`;
        }

        completeSession() {
            this.state = 'completed';
            const container = this.getContainer();
            if (!container) return;

            const correctCount = this.sessionAttempts.filter(attempt => attempt.assessment === 'correct').length;
            const undeterminedCount = this.sessionAttempts.filter(attempt => attempt.assessment === 'undetermined').length;
            const skippedCount = this.sessionAttempts.filter(attempt => attempt.assessment === 'not_assessed').length;

            container.innerHTML = `
                <div class="sentence-header">
                    <h2>Çalışma Tamamlandı</h2>
                </div>
                <div class="sentence-summary-card">
                    <div class="sentence-summary-icon">🎉</div>
                    <h3>Tebrikler!</h3>
                    <p class="sentence-summary-text">${this.exercises.length} alıştırma · ${correctCount} kabul edildi · ${undeterminedCount} inceleme gerekli · ${skippedCount} atlandı</p>
                    <button id="sentenceRestartBtn" class="next-btn" type="button">Tekrar Çalış</button>
                    <button id="sentenceDirectionBtn" class="modal-btn" type="button">Yön Değiştir</button>
                    <button id="sentenceDoneBtn" class="modal-btn" type="button">Ana Menüye Dön</button>
                </div>
            `;

            this.document.getElementById('sentenceRestartBtn')?.addEventListener('click', () => {
                this.startDirection(this.direction);
            });
            this.document.getElementById('sentenceDirectionBtn')?.addEventListener('click', () => this.renderDirectionSelection());
            this.document.getElementById('sentenceDoneBtn')?.addEventListener('click', () => {
                this.exit();
            });
        }

        exit() {
            this.state = 'idle';
            const container = this.getContainer();
            if (container) container.classList.add('hidden');
            if (typeof this.onExit === 'function') {
                this.onExit();
            } else if (root.app?.closeMode) {
                root.app.closeMode();
            }
        }

        escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }
    }

    root.SentenceMode = SentenceMode;
    root.createSentenceMode = (opts) => new SentenceMode(opts);
    root.sentenceMode = new SentenceMode();
})(typeof window !== 'undefined' ? window : globalThis);
