(function exposeConjunctionMode(root) {
    const SESSION_LENGTHS = [5, 10, 20];

    class ConjunctionMode {
        constructor(options = {}) {
            this.document = options.document ?? root.document;
            this.repository = options.repository ?? root.conjunctionRepository;
            this.attemptStore = options.attemptStore ?? root.conjunctionAttemptStore;
            this.core = options.core ?? root.ConjunctionCore;
            this.onExit = options.onExit ?? null;
            this.rng = options.rng ?? Math.random;
            this.exercises = [];
            this.groupId = 'mixed';
            this.index = 0;
            this.selectedOptionId = null;
            this.hintUsed = false;
            this.attempts = [];
            this.state = 'idle';
        }

        init(options = {}) {
            if (typeof options.onExit === 'function') this.onExit = options.onExit;
            this.exercises = [];
            this.attempts = [];
            this.state = 'idle';
            this.renderSelection();
        }

        renderSelection() {
            const container = this.getContainer();
            if (!container) return;
            const groups = this.repository?.getGroups?.() || [];
            const groupOptions = groups.map(group => {
                const count = this.repository.getExercises(group.id).length;
                const selected = this.groupId === group.id ? ' selected' : '';
                return `<option value="${this.escapeHtml(group.id)}"${selected}>${this.escapeHtml(group.label_tr)} (${count})</option>`;
            }).join('');
            const availableCount = this.repository?.getExercises?.(this.groupId)?.length || 0;
            container.innerHTML = `<div class="conjunction-header"><button id="conjunctionExit" class="back-btn" type="button">← Ana Sayfa</button><h2>Bağlaçlar</h2></div>
                <div class="conjunction-picker"><p>Karışık çalışın veya anlam grubunu seçin.</p>
                <label for="conjunctionGroup">Anlam grubu</label><select id="conjunctionGroup"><option value="mixed"${this.groupId === 'mixed' ? ' selected' : ''}>Karışık (${this.repository?.getExercises?.('mixed')?.length || 0})</option>${groupOptions}</select>
                <div class="conjunction-session-length" aria-label="Oturum uzunluğu">${SESSION_LENGTHS.map(count => `<button type="button" data-conjunction-count="${count}">${count} soru</button>`).join('')}</div>
                <p class="conjunction-empty" role="status">${availableCount ? '' : 'Bu havuzda henüz kaynakları incelenmiş ve yayın için onaylanmış soru yok. İçerik incelemesi tamamlandığında burada görünecek.'}</p></div>`;
            this.document.getElementById('conjunctionExit')?.addEventListener('click', () => this.exit());
            this.document.getElementById('conjunctionGroup')?.addEventListener('change', event => {
                this.groupId = event.target.value || 'mixed';
                this.renderSelection();
            });
            container.querySelectorAll('[data-conjunction-count]').forEach(button => button.addEventListener('click', () => {
                this.groupId = this.document.getElementById('conjunctionGroup')?.value || 'mixed';
                this.startSession(Number(button.dataset.conjunctionCount));
            }));
        }

        startSession(requestedCount) {
            const available = this.repository?.getExercises?.(this.groupId) || [];
            if (available.length === 0) {
                this.renderSelection();
                return;
            }
            this.exercises = this.shuffle(available).slice(0, Math.min(requestedCount, available.length));
            this.index = 0;
            this.attempts = [];
            this.renderQuestion();
        }

        renderQuestion() {
            const exercise = this.exercises[this.index];
            if (!exercise) {
                this.renderSummary();
                return;
            }
            this.state = 'active';
            this.selectedOptionId = null;
            this.hintUsed = false;
            const options = exercise.options.map(option => `<button type="button" class="conjunction-option" data-option-id="${this.escapeHtml(option.option_id)}" aria-pressed="false">${this.escapeHtml(option.text_ru)}</button>`).join('');
            this.getContainer().innerHTML = `<div class="conjunction-header"><button id="conjunctionExit" class="back-btn" type="button">← Çıkış</button><h2>Bağlaçlar</h2><span>${this.index + 1}/${this.exercises.length}</span></div>
                <article class="conjunction-question"><p class="conjunction-group">${this.escapeHtml(exercise.group_label_tr || '')}</p><p class="conjunction-sentence">${this.escapeHtml(exercise.sentence_ru)}</p>
                <div class="conjunction-options" role="group" aria-label="Rusça bağlaç seçenekleri">${options}</div>
                <p id="conjunctionHint" class="conjunction-hint hidden"></p>
                <div class="conjunction-actions"><button id="conjunctionHintButton" type="button">İpucu</button><button id="conjunctionCheck" class="next-btn" type="button" disabled>Kontrol et</button></div>
                <div id="conjunctionFeedback" class="conjunction-feedback hidden" role="status" aria-live="polite"></div>
                <button id="conjunctionNext" class="next-btn hidden" type="button">Sonraki →</button></article>`;
            this.document.getElementById('conjunctionExit')?.addEventListener('click', () => this.exit());
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => button.addEventListener('click', () => this.selectOption(button.dataset.optionId)));
            this.document.getElementById('conjunctionHintButton')?.addEventListener('click', () => this.showHint());
            this.document.getElementById('conjunctionCheck')?.addEventListener('click', () => this.checkAnswer());
            this.document.getElementById('conjunctionNext')?.addEventListener('click', () => this.nextQuestion());
        }

        selectOption(optionId) {
            if (this.state !== 'active') return;
            this.selectedOptionId = optionId;
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => {
                const selected = button.dataset.optionId === optionId;
                button.setAttribute('aria-pressed', String(selected));
                button.classList.toggle('selected', selected);
            });
            this.document.getElementById('conjunctionCheck').disabled = false;
        }

        showHint() {
            if (this.state !== 'active') return;
            const exercise = this.exercises[this.index];
            const hint = this.document.getElementById('conjunctionHint');
            if (!exercise.hint_tr || !hint) return;
            this.hintUsed = true;
            hint.textContent = exercise.hint_tr;
            hint.classList.remove('hidden');
        }

        checkAnswer() {
            if (this.state !== 'active' || !this.selectedOptionId) return;
            const exercise = this.exercises[this.index];
            const outcome = this.core.evaluateChoice(exercise, this.selectedOptionId);
            const attempt = this.attemptStore?.recordAttempt?.({
                exercise_id: exercise.exercise_id,
                content_version: exercise.content_version || this.repository.getContentVersion(),
                direction: 'ru-cloze',
                selected_option_id: this.selectedOptionId,
                outcome,
                hint_used: this.hintUsed
            });
            if (attempt) this.attempts.push(attempt);
            this.state = 'answered';
            this.renderFeedback(exercise, outcome);
        }

        renderFeedback(exercise, outcome) {
            const feedback = this.document.getElementById('conjunctionFeedback');
            const selected = exercise.options.find(option => option.option_id === this.selectedOptionId);
            const conjunction = selected?.text_ru || '___';
            const completed = exercise.completed_sentence_ru.replace('___', conjunction);
            const label = outcome === 'correct' ? 'Bu bağlaç, incelenmiş yanıtlar arasında.' : outcome === 'incorrect' ? 'Bu seçenek, incelenmiş yanıtlar arasında değil.' : 'Bu yanıt için sonuç belirlenemedi; içerik incelemesi gerekli.';
            feedback.innerHTML = `<strong>${label}</strong><p>${this.escapeHtml(completed)}</p><p><strong>Türkçesi:</strong> ${this.escapeHtml(exercise.meaning_tr)}</p><p>${this.escapeHtml(exercise.usage_note_tr)}</p>`;
            feedback.classList.remove('hidden');
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => { button.disabled = true; });
            this.document.getElementById('conjunctionCheck').classList.add('hidden');
            this.document.getElementById('conjunctionHintButton').disabled = true;
            this.document.getElementById('conjunctionNext').classList.remove('hidden');
            this.document.getElementById('conjunctionNext').focus();
        }

        nextQuestion() {
            if (this.state !== 'answered') return;
            this.index += 1;
            this.renderQuestion();
        }

        renderSummary() {
            this.state = 'completed';
            const correct = this.attempts.filter(attempt => attempt.outcome === 'correct').length;
            const review = this.attempts.filter(attempt => attempt.outcome === 'undetermined').length;
            this.getContainer().innerHTML = `<div class="conjunction-header"><h2>Çalışma tamamlandı</h2></div><div class="conjunction-summary"><p>${this.attempts.length} soru · ${correct} incelenmiş yanıt · ${review} inceleme gerekli</p><button id="conjunctionRestart" class="next-btn" type="button">Tekrar çalış</button><button id="conjunctionSummaryExit" class="modal-btn" type="button">Ana menüye dön</button></div>`;
            this.document.getElementById('conjunctionRestart')?.addEventListener('click', () => this.startSession(this.exercises.length));
            this.document.getElementById('conjunctionSummaryExit')?.addEventListener('click', () => this.exit());
        }

        shuffle(items) {
            const shuffled = [...items];
            for (let index = shuffled.length - 1; index > 0; index -= 1) {
                const swapIndex = Math.floor(this.rng() * (index + 1));
                [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
            }
            return shuffled;
        }

        getContainer() { return this.document?.getElementById('conjunctionsMode') || null; }
        exit() {
            this.state = 'idle';
            this.onExit?.();
        }
        escapeHtml(value) {
            return String(value ?? '').replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&#039;');
        }
    }

    root.ConjunctionMode = ConjunctionMode;
    root.createConjunctionMode = options => new ConjunctionMode(options);
    root.conjunctionMode = new ConjunctionMode();
})(typeof window !== 'undefined' ? window : globalThis);
