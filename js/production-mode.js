(function exposeProductionMode(root) {
    const OUTCOME_CATEGORIES = Object.freeze([
        'target_detected_unassisted',
        'target_detected_after_hint',
        'target_not_detected',
        'empty_or_skipped',
        'needs_review'
    ]);

    function getApplication() {
        if (typeof root.app?.closeMode === 'function' || typeof root.app?.shuffleArray === 'function') {
            return root.app;
        }
        if (typeof app !== 'undefined'
            && (typeof app.closeMode === 'function' || typeof app.shuffleArray === 'function')) return app;
        return null;
    }

    class ProductionMode {
        constructor() {
            this.exercises = [];
            this.currentIndex = 0;
            this.selectedCount = 0;
            this.answered = false;
            this.hintUsed = false;
            this.hintRevealedChars = 0;
            this.outcomes = [];
            this.state = 'idle';
        }

        init(questionCount = null) {
            const available = this.selectExercises(root.vocabularyRepository?.getProductionExercises?.() || []);
            const requestedCount = Number(questionCount);
            this.selectedCount = Number.isInteger(requestedCount) && requestedCount > 0
                ? requestedCount
                : available.length;
            this.exercises = available.slice(0, this.selectedCount);
            this.currentIndex = 0;
            this.answered = false;
            this.hintUsed = false;
            this.hintRevealedChars = 0;
            this.outcomes = [];
            this.setupEventListeners();
            if (this.selectedCount === 0 || this.exercises.length < this.selectedCount) {
                this.showInsufficientPool(available.length);
                return;
            }
            this.showExercise();
        }

        selectExercises(exercises) {
            const application = getApplication();
            const shuffled = application?.shuffleArray ? application.shuffleArray(exercises) : [...exercises];
            const seenIds = new Set();
            return shuffled.filter((exercise) => {
                if (exercise?.exercise_eligible !== true || !exercise.exercise_id || seenIds.has(exercise.exercise_id)) return false;
                seenIds.add(exercise.exercise_id);
                return true;
            });
        }

        setupEventListeners() {
            const input = document.getElementById('productionInput');
            const submit = document.getElementById('productionSubmit');
            const next = document.getElementById('productionNext');
            if (!input || !submit || !next) return;
            submit.onclick = () => this.submitAnswer();
            next.onclick = () => this.nextExercise();
            document.getElementById('productionHint').onclick = () => this.revealTarget();
            document.getElementById('productionRestart').onclick = () => this.restart();
            document.getElementById('productionExit').onclick = () => this.exit();
            input.onkeydown = (event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) this.submitAnswer();
            };
        }

        showExercise() {
            const exercise = this.exercises[this.currentIndex];
            if (!exercise) return this.completeSession();
            this.state = 'active_unanswered';
            this.answered = false;
            this.hintUsed = false;
            this.hintRevealedChars = 0;
            this.setVisible('productionExercisePanel', true);
            this.setVisible('productionSummary', false);
            this.setVisible('productionStatus', false);
            document.getElementById('productionPrompt').textContent = exercise.prompt;
            document.getElementById('productionProgress').textContent = `${this.currentIndex + 1}/${this.selectedCount}`;
            document.getElementById('productionInput').value = '';
            document.getElementById('productionInput').disabled = false;
            document.getElementById('productionSubmit').disabled = false;
            document.getElementById('productionFeedback').textContent = '';
            document.getElementById('productionFeedback').dataset.result = '';
            document.getElementById('productionFeedback').classList.add('hidden');
            document.getElementById('productionNext').classList.add('hidden');
            this.renderHint();
            document.getElementById('productionInput').focus();
        }

        showInsufficientPool(availableCount) {
            this.state = 'insufficient_pool';
            this.exercises = [];
            this.setVisible('productionExercisePanel', false);
            this.setVisible('productionSummary', false);
            this.setVisible('productionStatus', true);
            document.getElementById('productionSubmit').disabled = true;
            document.getElementById('productionInput').disabled = true;
            document.getElementById('productionHint').disabled = true;
            document.getElementById('productionStatus').textContent =
                `${this.selectedCount} egzersiz seçildi; şu anda yalnızca ${availableCount} uygun, tekrarsız Production egzersizi var. Oturum başlatılmadı.`;
        }

        setVisible(elementId, isVisible) {
            document.getElementById(elementId)?.classList.toggle('hidden', !isVisible);
        }

        revealTarget() {
            if (this.state !== 'active_unanswered') return;
            const exercise = this.exercises[this.currentIndex];
            const nextHint = root.ProgressiveHint.format(exercise?.target_form, this.hintRevealedChars + 1);
            if (nextHint.revealedCharacters === this.hintRevealedChars) return;
            this.hintRevealedChars = nextHint.revealedCharacters;
            this.hintUsed = true;
            this.renderHint();
        }

        renderHint() {
            const exercise = this.exercises[this.currentIndex];
            const hint = root.ProgressiveHint.format(exercise?.target_form, this.hintRevealedChars);
            const button = document.getElementById('productionHint');
            const target = document.getElementById('productionHintTarget');
            button.textContent = `Harf göster · ${hint.revealedCharacters}/${hint.totalCharacters}`;
            button.disabled = this.state !== 'active_unanswered' || hint.revealedCharacters >= hint.totalCharacters;
            target.textContent = hint.text;
            target.classList.toggle('hidden', hint.totalCharacters === 0);
        }

        submitAnswer() {
            if (this.state !== 'active_unanswered') return;
            const exercise = this.exercises[this.currentIndex];
            const input = document.getElementById('productionInput');
            if (!exercise || !input || !root.ProductionCore) return;
            const result = root.ProductionCore.evaluateTargetPresence({ targetForm: exercise.target_form, userAnswer: input.value });
            const category = this.getOutcomeCategory(result.result);
            this.outcomes.push({ category, result: result.result, hint_used: this.hintUsed });
            this.recordAttempt(exercise, result, input.value, category);
            this.renderFeedback(exercise, result);
            this.state = 'active_answered';
            input.disabled = true;
            document.getElementById('productionSubmit').disabled = true;
            document.getElementById('productionHint').disabled = true;
            if (this.outcomes.length === this.selectedCount) this.completeSession();
            else document.getElementById('productionNext').classList.remove('hidden');
        }

        getOutcomeCategory(result) {
            if (result === 'completed') return this.hintUsed ? 'target_detected_after_hint' : 'target_detected_unassisted';
            if (result === 'target_not_detected') return 'target_not_detected';
            if (result === 'empty_answer') return 'empty_or_skipped';
            return 'needs_review';
        }

        recordAttempt(exercise, result, userAnswer, category) {
            try {
                root.learningProgressStore?.recordAttempt({
                    exercise_id: exercise.exercise_id,
                    lexical_unit_id: exercise.lexical_unit_id,
                    sense_id: exercise.sense_id,
                    skill: 'production',
                    exercise_type: exercise.exercise_type,
                    result: result.result,
                    timestamp: new Date().toISOString(),
                    user_answer: userAnswer,
                    target_form: exercise.target_form,
                    expected_answers: [exercise.target_form].filter(Boolean),
                    hint_used: this.hintUsed,
                    hint_revealed_chars: this.hintRevealedChars,
                    mastery_eligible: !this.hintUsed,
                    outcome_category: category
                });
            } catch (error) {
                console.error('Production progress could not be recorded.', error);
            }
        }

        renderFeedback(exercise, result) {
            const feedback = document.getElementById('productionFeedback');
            const answer = result.user_answer || '(boş)';
            feedback.dataset.result = result.result;
            if (result.result === 'completed') feedback.textContent = 'Hedef biçim yanıt metninde bulundu; bu dil bilgisi değerlendirmesi değildir.';
            else if (result.result === 'empty_answer') feedback.textContent = 'Yanıt boş olarak kaydedildi.';
            else if (result.result === 'needs_review') feedback.textContent = 'Bu hedef güvenle denetlenemedi; ek inceleme gerekli.';
            else feedback.textContent = `Hedef biçim otomatik metin taramasında bulunamadı: ${exercise.target_form}. Yanıt: ${answer}`;
            feedback.classList.remove('hidden');
        }

        nextExercise() {
            if (this.state !== 'active_answered') return;
            this.currentIndex += 1;
            this.showExercise();
        }

        completeSession() {
            if (this.outcomes.length !== this.selectedCount || this.state === 'summary') return;
            this.state = 'completed';
            this.setVisible('productionExercisePanel', false);
            this.setVisible('productionStatus', false);
            this.setVisible('productionSummary', true);
            document.getElementById('productionProgress').textContent = `${this.selectedCount}/${this.selectedCount}`;
            const summary = this.buildSummary();
            document.getElementById('productionUnassistedRate').textContent = summary.unassistedRate;
            document.getElementById('productionSummaryRows').replaceChildren(...summary.rows.map(({ text, isReview }) => {
                const row = document.createElement('li');
                row.textContent = text;
                if (isReview) row.className = 'production-summary-row--review';
                return row;
            }));
            this.state = 'summary';
        }

        buildSummary() {
            const counts = Object.fromEntries(OUTCOME_CATEGORIES.map((category) => [category, 0]));
            this.outcomes.forEach(({ category }) => { counts[category] += 1; });
            const format = (label, count) => `${label}: ${count} / ${this.selectedCount} — ${Math.round((count / this.selectedCount) * 100)}%`;
            const rows = [
                { text: format('Hedef ipucusuz kullanıldı', counts.target_detected_unassisted) },
                { text: format('Hedef ipucuyla kullanıldı', counts.target_detected_after_hint) },
                { text: format('Hedef bulunamadı', counts.target_not_detected) },
                { text: format('Boş / geçildi', counts.empty_or_skipped) }
            ];
            if (counts.needs_review > 0) {
                rows.push({ text: format('Ek inceleme gerekli', counts.needs_review), isReview: true });
            }
            return {
                unassistedRate: `${counts.target_detected_unassisted} / ${this.selectedCount} — ${Math.round((counts.target_detected_unassisted / this.selectedCount) * 100)}%`,
                rows
            };
        }

        restart() {
            if (this.selectedCount > 0) this.init(this.selectedCount);
        }

        exit() {
            this.state = 'exited';
            const application = getApplication();
            application?.closeMode?.();
        }
    }

    root.ProductionMode = ProductionMode;
    root.productionMode = new ProductionMode();
})(typeof window !== 'undefined' ? window : globalThis);
