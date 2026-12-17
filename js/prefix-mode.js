(function exposePrefixLabMode(root) {
    const SESSION_LENGTHS = [5, 10, 20];
    const CANDIDATE_NOTE = 'Taslak: Türkçe karşılık ve çeviri henüz doğrulanmadı.';
    const PRAISE = ['🎉 Harika!', '👏 Tam isabet!', '🔥 Böyle devam!', '✨ Doğru!', '💪 Çok iyi!'];
    const ENCOURAGE = ['🙈 Olmadı, önek anlamına bir daha bak.', '🤔 Yaklaştın, farkı not et.', '💡 Hata öğrenmenin parçası.'];

    function toneFor(text) {
        const word = String(text || '').trim().toLowerCase();
        if (word.startsWith('вы')) return 'vy';
        if (word.startsWith('при')) return 'pri';
        if (word.startsWith('у')) return 'u';
        if (word.startsWith('в')) return 'v';
        return 'other';
    }

    class PrefixLabMode {
        constructor(options = {}) {
            this.document = options.document ?? root.document;
            this.repository = options.repository ?? root.prefixLabRepository;
            this.attemptStore = options.attemptStore ?? root.prefixLabAttemptStore;
            this.core = options.core ?? root.PrefixLabCore;
            this.onExit = options.onExit ?? null;
            this.rng = options.rng ?? Math.random;
            this.exercises = [];
            this.groupId = 'mixed';
            this.index = 0;
            this.selectedOptionId = null;
            this.hintUsed = false;
            this.attempts = [];
            this.streak = 0;
            this.bestStreak = 0;
            this.state = 'idle';
        }

        init(options = {}) {
            if (typeof options.onExit === 'function') this.onExit = options.onExit;
            this.exercises = [];
            this.attempts = [];
            this.streak = 0;
            this.bestStreak = 0;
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
            container.innerHTML = `<div class="prefix-header"><button id="prefixExit" class="back-btn" type="button">← Ana Sayfa</button><h2>Önek Lab</h2></div>
                <div class="prefix-picker"><p>Hareket fiillerinde при-, у-, в- ve вы- öneklerinin anlamını ayırt et.</p>
                <label for="prefixGroup">Fiil grubu</label><select id="prefixGroup"><option value="mixed"${this.groupId === 'mixed' ? ' selected' : ''}>Karışık (${this.repository?.getExercises?.('mixed')?.length || 0})</option>${groupOptions}</select>
                <div class="prefix-session-length" aria-label="Oturum uzunluğu">${SESSION_LENGTHS.map(count => `<button type="button" data-prefix-count="${count}">${count} soru</button>`).join('')}</div>
                <p class="prefix-empty" role="status">${availableCount ? '' : 'Bu havuzda henüz yayımlanabilir soru yok.'}</p></div>`;
            this.document.getElementById('prefixExit')?.addEventListener('click', () => this.exit());
            this.document.getElementById('prefixGroup')?.addEventListener('change', event => {
                this.groupId = event.target.value || 'mixed';
                this.renderSelection();
            });
            container.querySelectorAll('[data-prefix-count]').forEach(button => button.addEventListener('click', () => {
                this.groupId = this.document.getElementById('prefixGroup')?.value || 'mixed';
                this.startSession(Number(button.dataset.prefixCount));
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
            this.streak = 0;
            this.bestStreak = 0;
            this.renderQuestion();
        }

        promptFor(exercise) {
            return exercise.type === 'meaning' ? `Anlamı: ${exercise.prompt_tr}` : exercise.sentence_ru;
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
            const options = this.shuffle(exercise.options).map(option => `<button type="button" class="prefix-option prefix-tone-${toneFor(option.text_ru)}" data-option-id="${this.escapeHtml(option.option_id)}" aria-pressed="false">${this.escapeHtml(option.text_ru)}</button>`).join('');
            this.getContainer().innerHTML = `<div class="prefix-header"><button id="prefixExit" class="back-btn" type="button">← Çıkış</button><h2>Önek Lab</h2><span class="prefix-score" aria-live="polite">${this.streak >= 2 ? `🔥 ${this.streak}` : ''} ${this.index + 1}/${this.exercises.length}</span></div>
                <div class="prefix-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${this.exercises.length}" aria-valuenow="${this.index}"><div id="prefixProgressBar" class="prefix-progress-bar" style="width:${Math.round((this.index / this.exercises.length) * 100)}%"></div></div>
                <article class="prefix-question prefix-enter"><p class="prefix-group">${this.escapeHtml(exercise.group_label_tr || '')}</p><p class="prefix-sentence">${this.escapeHtml(this.promptFor(exercise))}</p>
                <div class="prefix-options" role="group" aria-label="Rusça fiil seçenekleri">${options}</div>
                <p id="prefixHint" class="prefix-hint hidden"></p>
                <div class="prefix-actions"><button id="prefixHintButton" type="button">İpucu</button><button id="prefixCheck" class="next-btn" type="button" disabled>Kontrol et</button></div>
                <div id="prefixFeedback" class="prefix-feedback hidden" role="status" aria-live="polite"></div>
                <button id="prefixNext" class="next-btn hidden" type="button">Sonraki →</button></article>`;
            this.document.getElementById('prefixExit')?.addEventListener('click', () => this.exit());
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => button.addEventListener('click', () => this.selectOption(button.dataset.optionId)));
            this.document.getElementById('prefixHintButton')?.addEventListener('click', () => this.showHint());
            this.document.getElementById('prefixCheck')?.addEventListener('click', () => this.checkAnswer());
            this.document.getElementById('prefixNext')?.addEventListener('click', () => this.nextQuestion());
        }

        selectOption(optionId) {
            if (this.state !== 'active') return;
            this.selectedOptionId = optionId;
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => {
                const selected = button.dataset.optionId === optionId;
                button.setAttribute('aria-pressed', String(selected));
                button.classList.toggle('selected', selected);
            });
            this.document.getElementById('prefixCheck').disabled = false;
        }

        showHint() {
            if (this.state !== 'active') return;
            const exercise = this.exercises[this.index];
            const hint = this.document.getElementById('prefixHint');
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
                direction: exercise.type === 'meaning' ? 'tr-ru-meaning' : 'ru-cloze',
                selected_option_id: this.selectedOptionId,
                outcome,
                error_tag: this.core.errorTagFor?.(outcome) ?? null,
                hint_used: this.hintUsed
            });
            if (attempt) this.attempts.push(attempt);
            this.streak = outcome === 'correct' ? this.streak + 1 : 0;
            this.bestStreak = Math.max(this.bestStreak, this.streak);
            this.state = 'answered';
            this.markOptions(exercise);
            this.renderFeedback(exercise, outcome);
        }

        markOptions(exercise) {
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => {
                const id = button.dataset.optionId;
                if (exercise.accepted_option_ids.includes(id)) button.classList.add('correct');
                else if (id === this.selectedOptionId) button.classList.add('wrong');
            });
            const bar = this.document.getElementById('prefixProgressBar');
            if (bar?.style) bar.style.width = `${Math.round(((this.index + 1) / this.exercises.length) * 100)}%`;
        }

        pick(list) {
            return list[Math.floor(this.rng() * list.length)] ?? list[0];
        }

        renderFeedback(exercise, outcome) {
            const feedback = this.document.getElementById('prefixFeedback');
            feedback.classList.add(outcome === 'correct' ? 'prefix-feedback-correct' : 'prefix-feedback-wrong');
            const streak = outcome === 'correct' && this.streak >= 3 ? ` (${this.streak} üst üste)` : '';
            const label = outcome === 'correct' ? `${this.pick(PRAISE)}${streak}` : outcome === 'incorrect' ? this.pick(ENCOURAGE) : 'Bu yanıt için sonuç belirlenemedi; içerik incelemesi gerekli.';
            const candidate = exercise.is_candidate ? `<p class="prefix-candidate">${CANDIDATE_NOTE}</p>` : '';
            feedback.innerHTML = `<strong>${label}</strong><p>${this.escapeHtml(exercise.completed_sentence_ru)}</p><p><strong>Türkçesi:</strong> ${this.escapeHtml(exercise.meaning_tr)}</p><p>${this.escapeHtml(exercise.usage_note_tr)}</p>${candidate}`;
            feedback.classList.remove('hidden');
            this.getContainer().querySelectorAll('[data-option-id]').forEach(button => { button.disabled = true; });
            this.document.getElementById('prefixCheck').classList.add('hidden');
            this.document.getElementById('prefixHintButton').disabled = true;
            this.document.getElementById('prefixNext').classList.remove('hidden');
            this.document.getElementById('prefixNext').focus();
        }

        nextQuestion() {
            if (this.state !== 'answered') return;
            this.index += 1;
            this.renderQuestion();
        }

        renderSummary() {
            this.state = 'completed';
            const correct = this.attempts.filter(attempt => attempt.outcome === 'correct').length;
            const wrong = this.attempts.filter(attempt => attempt.outcome === 'incorrect').length;
            const total = this.attempts.length || 1;
            const percent = Math.round((correct / total) * 100);
            const stars = percent >= 90 ? '⭐⭐⭐' : percent >= 60 ? '⭐⭐' : '⭐';
            const message = percent >= 90 ? 'Harikasın, önekler oturuyor!' : percent >= 60 ? 'İyi gidiyorsun, bir tur daha!' : 'Tekrar ettikçe oturacak.';
            this.getContainer().innerHTML = `<div class="prefix-header"><h2>Çalışma tamamlandı</h2></div><div class="prefix-summary"><p class="prefix-stars" aria-hidden="true">${stars}</p><p class="prefix-percent">%${percent}</p><p>${this.escapeHtml(message)}</p><p>${this.attempts.length} soru · ${correct} doğru · ${wrong} yanlış · en uzun seri ${this.bestStreak}</p><button id="prefixRestart" class="next-btn" type="button">Tekrar çalış</button><button id="prefixSummaryExit" class="modal-btn" type="button">Ana menüye dön</button></div>`;
            this.document.getElementById('prefixRestart')?.addEventListener('click', () => this.startSession(this.exercises.length));
            this.document.getElementById('prefixSummaryExit')?.addEventListener('click', () => this.exit());
        }

        shuffle(items) {
            const shuffled = [...items];
            for (let index = shuffled.length - 1; index > 0; index -= 1) {
                const swapIndex = Math.floor(this.rng() * (index + 1));
                [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
            }
            return shuffled;
        }

        getContainer() { return this.document?.getElementById('prefixLabMode') || null; }
        exit() {
            this.state = 'idle';
            this.onExit?.();
        }
        escapeHtml(value) {
            return String(value ?? '').replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&#039;');
        }
    }

    root.PrefixLabMode = PrefixLabMode;
    root.createPrefixLabMode = options => new PrefixLabMode(options);
    root.prefixLabMode = new PrefixLabMode();
})(typeof window !== 'undefined' ? window : globalThis);
