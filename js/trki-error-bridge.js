(function exposeTrkiErrorBridge(root) {
    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function isVerifiedMapping(exercise) {
        const mapping = exercise?.error_mapping;
        return exercise?.verification_status === 'verified'
            && exercise?.exercise_eligible === true
            && typeof mapping?.error_type === 'string'
            && root.TrkiErrorTaxonomy?.ERROR_TYPES.includes(mapping.error_type)
            && mapping.analytics_only !== true;
    }

    function isIncorrect(attempt) {
        return attempt?.result === 'incorrect';
    }

    function createBaseRecord({ exercise, attempt, mapping }) {
        const expectedOptionIndex = exercise.answer_key?.option_index;
        return {
            error_id: `trki:error:${attempt.attempt_id}:${exercise.exercise_id}`,
            mode: 'trki',
            lexical_unit_id: `trki:${exercise.exercise_id}`,
            sense_id: null,
            skill: `trki:${exercise.section}`,
            exercise_type: exercise.exercise_type,
            item_identity: { exercise_id: exercise.exercise_id },
            error_type: mapping.error_type,
            error_subtype: mapping.error_subtype || 'unclassified',
            detection_method: 'deterministic',
            verification_status: 'verified',
            confidence: 'high',
            exercise_eligible: false,
            adaptive_eligible: false,
            evidence_scope: 'trki_objective_answer',
            assertion_scope: 'trki_verified_mapping',
            created_at: attempt.answered_at || attempt.recorded_at || new Date().toISOString(),
            source: 'trki_verified_answer_key',
            source_reference: cloneValue(exercise.source_reference),
            expected_reference: {
                exercise_id: exercise.exercise_id,
                option_index: expectedOptionIndex,
                answer: exercise.options?.[expectedOptionIndex] ?? null
            },
            user_observation: { answer: attempt.user_answer ?? '' },
            evidence: {
                attempt_id: attempt.attempt_id,
                exercise_id: exercise.exercise_id,
                user_answer: attempt.user_answer ?? '',
                source_reference: cloneValue(exercise.source_reference)
            }
        };
    }

    function createNotebookError({ exercise, attempt }) {
        if (!isIncorrect(attempt)
            || attempt?.objective_scoreable !== true
            || attempt.error_notebook_eligible === false
            || exercise?.verification_status !== 'verified'
            || exercise.exercise_eligible !== true) return null;
        if (isVerifiedMapping(exercise)) return createBaseRecord({ exercise, attempt, mapping: exercise.error_mapping });
        return root.ErrorNotebookCore?.createObjectiveMismatch?.({
            mode: 'trki',
            exercise,
            attempt,
            itemIdentity: { exercise_id: exercise.exercise_id },
            sourceReference: exercise.source_reference,
            expectedReference: {
                exercise_id: exercise.exercise_id,
                option_index: exercise.answer_key?.option_index,
                answer: exercise.options?.[exercise.answer_key?.option_index]
            },
            userObservation: { answer: attempt.user_answer ?? '' },
            errorId: `trki:error:${attempt.attempt_id}:${exercise.exercise_id}`
        }) || null;
    }

    function createListeningNotebookError({ item, attempt }) {
        const evaluation = attempt?.evaluation;
        const expectedOptionIndex = evaluation?.answer_key_snapshot?.option_index;
        const selectedOptionIndex = attempt?.submitted_answer?.option_index;
        const options = item?.question?.options;
        if (!Array.isArray(options)
            || !Number.isInteger(expectedOptionIndex)
            || !Number.isInteger(selectedOptionIndex)
            || typeof options[expectedOptionIndex] !== 'string'
            || typeof options[selectedOptionIndex] !== 'string') return null;

        return root.ErrorNotebookCore?.createObjectiveMismatch?.({
            mode: 'trki_listening',
            exercise: {
                exercise_type: attempt.exercise_type,
                verification_status: evaluation.verification_status,
                exercise_eligible: evaluation.exercise_eligible
            },
            attempt,
            itemIdentity: cloneValue(attempt.identity),
            sourceReference: evaluation.source_reference,
            expectedReference: {
                identity: cloneValue(attempt.identity),
                answer_key_snapshot: cloneValue(evaluation.answer_key_snapshot),
                answer: options[expectedOptionIndex]
            },
            userObservation: {
                submitted_answer: cloneValue(attempt.submitted_answer),
                selected_option: options[selectedOptionIndex]
            },
            errorId: `trki-listening:error:${attempt.attempt_id}`
        }) || null;
    }

    function createAnalyticsEvent({ exercise, attempt }) {
        const mapping = exercise?.error_mapping;
        if (!isIncorrect(attempt) || mapping?.analytics_only !== true || mapping.error_type !== 'trki.word_formation') return null;
        return {
            analytics_only: true,
            event_id: `trki:analytics:${attempt.attempt_id}:${exercise.exercise_id}`,
            error_type: mapping.error_type,
            exercise_id: exercise.exercise_id,
            attempt_id: attempt.attempt_id,
            user_answer: attempt.user_answer ?? '',
            created_at: attempt.answered_at || attempt.recorded_at || new Date().toISOString()
        };
    }

    root.TrkiErrorBridge = Object.freeze({
        createNotebookError,
        createListeningNotebookError,
        createAnalyticsEvent
    });
})(typeof window !== 'undefined' ? window : globalThis);
