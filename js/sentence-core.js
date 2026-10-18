(function exposeSentenceCore(root) {
    const MODALITY_PUNCTUATION = /[?!]/u;
    const EDGE_PUNCTUATION = /^[«»„“”"'.,…]+|[«»„“”"'.,…]+$/gu;

    function normalizeRussianText(value) {
        return String(value ?? '')
            .normalize('NFC')
            .toLocaleLowerCase('ru-RU')
            .replace(/ё/gu, 'е')
            .replace(EDGE_PUNCTUATION, '')
            .replace(/\s+/gu, ' ')
            .trim();
    }

    function normalizeTurkishText(value) {
        return String(value ?? '')
            .normalize('NFC')
            .toLocaleLowerCase('tr-TR')
            .replace(EDGE_PUNCTUATION, '')
            .replace(/\s+/gu, ' ')
            .trim();
    }

    function normalizeToken(token, language = 'ru') {
        const lang = String(language).toLowerCase().startsWith('tr') ? 'tr' : 'ru';
        return lang === 'tr' ? normalizeTurkishText(token) : normalizeRussianText(token);
    }

    function normalizeTokenSequence(tokens, language = 'ru') {
        return (tokens || []).map(token => normalizeToken(token, language)).filter(Boolean);
    }

    function sequencesMatch(seqA, seqB, language = 'ru') {
        const normA = normalizeTokenSequence(seqA, language);
        const normB = normalizeTokenSequence(seqB, language);
        if (normA.length !== normB.length) return false;
        return normA.every((token, idx) => token === normB[idx]);
    }

    function createTile(token, index, source = 'target') {
        return {
            tile_id: `tile:${index}:${token}`,
            token: String(token),
            source: source,
            index: index
        };
    }

    function shuffleArray(array, rng = Math.random) {
        const copy = [...array];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function createExerciseSession({
        exercise_id,
        direction = 'tr->ru',
        prompt,
        target_tokens = [],
        accepted_token_sequences = [],
        distractors = [],
        constraints = [],
        ambiguity_notes = null,
        rng = Math.random
    }) {
        let tileIndex = 0;
        const allTiles = [];

        // Target tiles
        for (const token of target_tokens) {
            allTiles.push(createTile(token, tileIndex++, 'target'));
        }
        // Distractor tiles
        for (const token of distractors) {
            allTiles.push(createTile(token, tileIndex++, 'distractor'));
        }

        // Shuffle the bank
        const bankTiles = shuffleArray(allTiles, rng);

        return {
            exercise_id: String(exercise_id || 'unidentified'),
            direction: direction === 'ru->tr' ? 'ru->tr' : 'tr->ru',
            prompt: String(prompt || ''),
            target_tokens: [...target_tokens],
            accepted_token_sequences: accepted_token_sequences.length > 0
                ? accepted_token_sequences.map(seq => [...seq])
                : [target_tokens],
            constraints: Array.isArray(constraints) ? constraints.map(c => ({ ...c })) : [],
            ambiguity_notes: ambiguity_notes || null,
            bank: bankTiles,
            rack: [],
            evaluation: null,
            is_completed: false
        };
    }

    function selectTile(state, tileId) {
        if (!state || state.is_completed) return state;
        const bankIndex = state.bank.findIndex(t => t.tile_id === tileId);
        if (bankIndex === -1) return state;

        const tile = state.bank[bankIndex];
        const newBank = [...state.bank.slice(0, bankIndex), ...state.bank.slice(bankIndex + 1)];
        const newRack = [...state.rack, tile];

        return {
            ...state,
            bank: newBank,
            rack: newRack,
            evaluation: null
        };
    }

    function returnTile(state, tileId) {
        if (!state || state.is_completed) return state;
        const rackIndex = state.rack.findIndex(t => t.tile_id === tileId);
        if (rackIndex === -1) return state;

        const tile = state.rack[rackIndex];
        const newRack = [...state.rack.slice(0, rackIndex), ...state.rack.slice(rackIndex + 1)];
        const newBank = [...state.bank, tile];

        return {
            ...state,
            bank: newBank,
            rack: newRack,
            evaluation: null
        };
    }

    function returnTileByIndex(state, rackIndex) {
        if (!state || state.is_completed) return state;
        if (rackIndex < 0 || rackIndex >= state.rack.length) return state;
        const tile = state.rack[rackIndex];
        return returnTile(state, tile.tile_id);
    }

    function reorderRack(state, fromIndex, toIndex) {
        if (!state || state.is_completed) return state;
        if (fromIndex < 0 || fromIndex >= state.rack.length) return state;
        if (toIndex < 0 || toIndex >= state.rack.length) return state;
        if (fromIndex === toIndex) return state;

        const newRack = [...state.rack];
        const [moved] = newRack.splice(fromIndex, 1);
        newRack.splice(toIndex, 0, moved);

        return {
            ...state,
            rack: newRack,
            evaluation: null
        };
    }

    function clearRack(state) {
        if (!state || state.is_completed || state.rack.length === 0) return state;
        return {
            ...state,
            bank: [...state.bank, ...state.rack],
            rack: [],
            evaluation: null
        };
    }

    /**
     * Evaluates current rack against exercise constraints and accepted token sequences.
     * Outcomes:
     * - 'accepted_reviewed_answer': matches an entry in accepted_token_sequences
     * - 'objectively_invalid_under_exercise_constraints': violates a machine-checkable reviewed constraint
     * - 'unrecognized_answer_needs_review': valid tokens, but sequence not in accepted list and no proven constraint violation
     * - 'incomplete': rack is empty
     * - 'skipped': explicitly skipped by learner
     */
    function evaluateRack(state) {
        if (!state) return null;
        const rackTokens = state.rack.map(t => t.token);
        const language = state.direction === 'tr->ru' ? 'ru' : 'tr';

        if (rackTokens.length === 0) {
            return {
                outcome: 'incomplete',
                assessment: 'not_assessed',
                is_correct: false,
                is_completed: false,
                user_tokens: [],
                matched_sequence: null,
                violation: null,
                feedback_message: 'Lütfen önce kelimeleri yerleştirin.'
            };
        }

        // 1. Check if it matches any accepted token sequence
        const acceptedMatch = state.accepted_token_sequences.find(seq => (
            sequencesMatch(rackTokens, seq, language)
        ));

        if (acceptedMatch) {
            return {
                outcome: 'accepted_reviewed_answer',
                assessment: 'correct',
                is_correct: true,
                is_completed: true,
                user_tokens: rackTokens,
                matched_sequence: [...acceptedMatch],
                violation: null,
                feedback_message: 'Doğru!'
            };
        }

        // 2. Check for machine-checkable reviewed constraints
        // Each constraint must be explicit, reviewed, and machine-checkable
        for (const constraint of state.constraints || []) {
            if (constraint.type === 'forbidden_token') {
                const normForbidden = normalizeToken(constraint.token, language);
                const found = rackTokens.some(t => normalizeToken(t, language) === normForbidden);
                if (found) {
                    return {
                        outcome: 'objectively_invalid_under_exercise_constraints',
                        assessment: 'incorrect',
                        is_correct: false,
                        is_completed: true,
                        user_tokens: rackTokens,
                        matched_sequence: null,
                        violation: {
                            constraint_id: constraint.constraint_id,
                            description: constraint.description,
                            violated_token: constraint.token
                        },
                        feedback_message: constraint.feedback_message || 'Bu alıştırmanın dilbilgisi koşulunu sağlamıyor.'
                    };
                }
            } else if (constraint.type === 'required_token_sequence') {
                // Must contain sequence in exact relative or adjacent order
                const normReq = normalizeTokenSequence(constraint.sequence, language);
                const normUser = normalizeTokenSequence(rackTokens, language);
                const reqString = normReq.join(' ');
                const userString = normUser.join(' ');
                if (!userString.includes(reqString)) {
                    return {
                        outcome: 'objectively_invalid_under_exercise_constraints',
                        assessment: 'incorrect',
                        is_correct: false,
                        is_completed: true,
                        user_tokens: rackTokens,
                        matched_sequence: null,
                        violation: {
                            constraint_id: constraint.constraint_id,
                            description: constraint.description,
                            missing_sequence: constraint.sequence
                        },
                        feedback_message: constraint.feedback_message || 'Gerekli kelime grubu veya çekim kalıbı eksik.'
                    };
                }
            } else if (constraint.type === 'token_count') {
                if (rackTokens.length < constraint.min_tokens) {
                    return {
                        outcome: 'objectively_invalid_under_exercise_constraints',
                        assessment: 'incorrect',
                        is_correct: false,
                        is_completed: true,
                        user_tokens: rackTokens,
                        matched_sequence: null,
                        violation: {
                            constraint_id: constraint.constraint_id,
                            description: `En az ${constraint.min_tokens} kelime kullanılmalıdır.`
                        },
                        feedback_message: constraint.feedback_message || `Cümle tamamlanmamış; eksik kelimeler var.`
                    };
                }
            }
        }

        // 3. Fallback: unmatched tokens without a proven constraint violation
        // We do NOT call this objectively incorrect or grammar error.
        return {
            outcome: 'unrecognized_answer_needs_review',
            assessment: 'undetermined',
            is_correct: false, // In assessment terms it is undetermined, not proven correct
            is_completed: true,
            user_tokens: rackTokens,
            matched_sequence: null,
            violation: null,
            feedback_message: 'Bu yanıt doğrulanmış yanıt listemizde bulunamadı.'
        };
    }

    function skipExercise(state) {
        if (!state) return null;
        return {
            outcome: 'skipped',
            assessment: 'not_assessed',
            is_correct: false,
            is_completed: true,
            user_tokens: state.rack.map(t => t.token),
            matched_sequence: null,
            violation: null,
            feedback_message: 'Alıştırma atlandı.'
        };
    }

    root.SentenceCore = Object.freeze({
        normalizeRussianText,
        normalizeTurkishText,
        normalizeToken,
        normalizeTokenSequence,
        sequencesMatch,
        createTile,
        createExerciseSession,
        selectTile,
        returnTile,
        returnTileByIndex,
        reorderRack,
        clearRack,
        evaluateRack,
        skipExercise
    });
})(typeof window !== 'undefined' ? window : globalThis);
