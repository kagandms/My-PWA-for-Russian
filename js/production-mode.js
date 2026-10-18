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
            const input2 = document.getElementById('productionInput2');
            const input3 = document.getElementById('productionInput3');
            const submit = document.getElementById('productionSubmit');
            const next = document.getElementById('productionNext');
            if (!input || !submit || !next) return;
            submit.onclick = () => this.submitAnswer();
            next.onclick = () => this.nextExercise();
            document.getElementById('productionHint').onclick = () => this.revealTarget();
            document.getElementById('productionRestart').onclick = () => this.restart();
            document.getElementById('productionExit').onclick = () => this.exit();
            [input, input2, input3].filter(Boolean).forEach(el => {
                el.onkeydown = (event) => {
                    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) this.submitAnswer();
                };
            });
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
            const input1 = document.getElementById('productionInput');
            const input2 = document.getElementById('productionInput2');
            const input3 = document.getElementById('productionInput3');
            [input1, input2, input3].filter(Boolean).forEach(el => {
                el.value = '';
                el.disabled = false;
            });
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
            const inputs = ['productionInput', 'productionInput2', 'productionInput3']
                .map(elementId => document.getElementById(elementId)).filter(Boolean);
            if (!exercise || !inputs.length || !root.ProductionCore) return;
            const submission = this.prepareSubmission(exercise, inputs);
            if (!submission) return;
            const { result, userAnswer } = submission;
            const category = this.getOutcomeCategory(result.result);
            this.outcomes.push({ category, result: result.result, hint_used: this.hintUsed });
            this.recordAttempt({ exercise, result, userAnswer, category });
            this.renderFeedback(exercise, result);
            this.state = 'active_answered';
            inputs.forEach(input => { input.disabled = true; });
            document.getElementById('productionSubmit').disabled = true;
            document.getElementById('productionHint').disabled = true;
            if (this.outcomes.length === this.selectedCount) this.completeSession();
            else document.getElementById('productionNext').classList.remove('hidden');
        }

        prepareSubmission(exercise, inputs) {
            if (inputs.length !== 3) {
                return { result: this.evaluateSentence(exercise, inputs[0].value), userAnswer: inputs[0].value };
            }
            const sentences = inputs.map(input => (input.value || '').trim());
            if (sentences.every(sentence => !sentence)) {
                return { result: { target_form: exercise.target_form, user_answer: '', result: 'empty_answer' }, userAnswer: '' };
            }
            if (sentences.some(sentence => !sentence)) {
                this.showInputFeedback('empty_answer', 'Lütfen 3 ayrı cümlenin hepsini yazın (3 cümle zorunludur).');
                return null;
            }
            const normalizedSentences = sentences.map(root.ProductionCore.normalizeText);
            if (new Set(normalizedSentences).size !== 3) {
                this.showInputFeedback('target_not_detected', 'Cümleler birbirinden farklı olmalıdır. Lütfen 3 ayrı ve özgün cümle yazın.');
                return null;
            }
            return { result: this.evaluateSentences(exercise, sentences), userAnswer: sentences.join('\n---\n') };
        }

        showInputFeedback(result, message) {
            const feedback = document.getElementById('productionFeedback');
            feedback.dataset.result = result;
            feedback.textContent = message;
            feedback.classList.remove('hidden');
        }

        evaluateSentence(exercise, userAnswer) {
            return root.ProductionCore.evaluateTargetPresence({ targetForm: exercise.target_form, userAnswer, exercise });
        }

        evaluateSentences(exercise, sentences) {
            const observations = sentences.map(sentence => this.evaluateSentence(exercise, sentence));
            const missing = observations.flatMap((observation, index) => observation.result === 'completed' ? [] : [index + 1]);
            const hasReview = observations.some(observation => observation.result === 'needs_review');
            return {
                target_form: exercise.target_form,
                user_answer: sentences.join('\n---\n'),
                result: hasReview ? 'needs_review' : missing.length ? 'target_not_detected' : 'completed',
                multiple_sentences: true,
                missing_sentences: missing,
                sentence_results: observations
            };
        }

        getOutcomeCategory(result) {
            if (result === 'completed') return this.hintUsed ? 'target_detected_after_hint' : 'target_detected_unassisted';
            if (result === 'target_not_detected') return 'target_not_detected';
            if (result === 'empty_answer') return 'empty_or_skipped';
            return 'needs_review';
        }

        recordAttempt({ exercise, result, userAnswer, category }) {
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
                    outcome_category: category,
                    target_observations: result.sentence_results || [result]
                });
            } catch (error) {
                console.error('Production progress could not be recorded.', error);
            }
        }

        renderFeedback(exercise, result) {
            this.showInputFeedback(result.result, this.describeFeedback(exercise, result));
        }

        describeFeedback(exercise, result) {
            const disclaimer = 'Bu sonuç zaman, kişi, görünüş veya cümlenin dil bilgisi doğruluğunu onaylamaz.';
            if (result.sentence_results) {
                return result.sentence_results.map((observation, index) =>
                    `${index + 1}. cümle: ${this.describeObservation(observation)}`).join('\n') + `\n${disclaimer}`;
            }
            if (result.match_type === 'verified_verb_form') return `${this.describeObservation(result)} ${disclaimer}`;
            if (result.result === 'completed') {
                return 'Hedef biçim yanıt metninde bulundu; bu dil bilgisi doğruluğu veya doğal Rusça değerlendirmesi değildir.';
            }
            if (result.result === 'empty_answer') return 'Yanıt boş olarak kaydedildi.';
            if (result.result === 'needs_review') return this.describeObservation(result);
            return `Hedef biçim otomatik metin taramasında bulunamadı: ${exercise.target_form}. Yanıt: ${result.user_answer || '(boş)'}`;
        }

        describeObservation(observation) {
            if (observation.match_type === 'verified_verb_form') {
                return `Hedef fiilin doğrulanmış biçimi bulundu: ${observation.matched_surface}.`;
            }
            if (observation.result === 'completed') return 'Hedef biçim yanıt metninde bulundu.';
            if (observation.result === 'needs_review') return 'Hedef otomatik tanınamadı; biçim verisi yetersiz, ek inceleme gerekli.';
            return 'Hedef otomatik tanınamadı.';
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
