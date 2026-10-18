(function exposeProductionCore(root) {
    const CONTROLLED_PUNCTUATION = /[«»„“”"'.,!?;:…()[\]{}]/gu;

    function normalizeSurfaceText(value) {
        return String(value ?? '')
            .normalize('NFC')
            .toLocaleLowerCase('ru-RU')
            .replace(CONTROLLED_PUNCTUATION, ' ')
            .replace(/\s+/gu, ' ')
            .trim();
    }

    /**
     * @param {string} value Text to compare.
     * @returns {string} Case, punctuation and ё/е normalized comparison text.
     */
    function normalizeText(value) {
        return normalizeSurfaceText(value).replace(/ё/gu, 'е');
    }

    function tokenize(value) {
        const normalized = normalizeText(value);
        return normalized ? normalized.split(' ') : [];
    }

    function containsTokenSequence(tokens, targetTokens) {
        if (targetTokens.length === 0 || targetTokens.length > tokens.length) return false;
        for (let start = 0; start <= tokens.length - targetTokens.length; start += 1) {
            const candidate = tokens.slice(start, start + targetTokens.length);
            if (candidate.every((token, index) => token === targetTokens[index])) return true;
        }
        return false;
    }

    function matchVerbForm(exercise, userAnswer) {
        const record = exercise?.verb_forms;
        if (!record) return { result: 'target_not_detected' };
        if (exercise.entry_type !== 'lemma' || record.lexical_unit_id !== exercise.lexical_unit_id
            || record.sense_id !== exercise.sense_id || record.target_form !== exercise.target_form
            || record.verification_status !== 'verified' || !record.data_version || !record.source_revision
            || !Array.isArray(record.forms)) return { result: 'needs_review' };
        const verifiedForms = new Set(record.forms.map(normalizeText));
        const surface = normalizeSurfaceText(userAnswer).split(' ').find(token => verifiedForms.has(normalizeText(token)));
        if (!surface) return { result: 'target_not_detected' };
        return { result: 'completed', matched_surface: surface, match_type: 'verified_verb_form',
            form_data_version: record.data_version, form_source_revision: record.source_revision };
    }

    /**
     * Observe canonical or dictionary-attested target presence, independently of grammar.
     * @param {object} options Target, answer and optional identity-bound exercise.
     * @returns {object} Presence observation; never a tense, person, aspect or grammar score.
     */
    function evaluateTargetPresence({ targetForm, userAnswer, exercise }) {
        const normalizedTarget = normalizeText(targetForm);
        const normalizedAnswer = normalizeText(userAnswer);
        const baseResult = {
            target_form: String(targetForm ?? ''),
            user_answer: String(userAnswer ?? ''),
            normalized_target: normalizedTarget,
            normalized_answer: normalizedAnswer
        };

        if (!normalizedTarget) return { ...baseResult, result: 'needs_review' };
        if (!normalizedAnswer) return { ...baseResult, result: 'empty_answer' };
        const tokens = tokenize(normalizedAnswer);
        if (containsTokenSequence(tokens, tokenize(normalizedTarget))) {
            return { ...baseResult, result: 'completed', matched_surface: normalizedTarget, match_type: 'canonical' };
        }
        if (exercise && normalizeText(exercise.target_form) !== normalizedTarget) return { ...baseResult, result: 'needs_review' };
        return { ...baseResult, ...matchVerbForm(exercise, userAnswer) };
    }

    root.ProductionCore = Object.freeze({ normalizeText, evaluateTargetPresence });
})(typeof window !== 'undefined' ? window : globalThis);
