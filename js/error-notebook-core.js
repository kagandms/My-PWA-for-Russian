(function exposeErrorNotebookCore(root) {
    function cloneValue(value) {
        if (typeof structuredClone === 'function') return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function createTypedRecallError({ attempt, result }) {
        if (!attempt || !result) return null;
        const isMismatch = result.result === 'incorrect';
        const isTypo = result.result === 'almost_correct' && result.typo === true && result.reason === 'typo';
        if (!isMismatch && !isTypo) return null;
        const errorType = isTypo ? 'spelling' : 'recall.mismatch';
        const subtype = isTypo ? 'typo' : 'unclassified';
        return {
            error_id: `error:${attempt.event_id || `${attempt.lexical_unit_id}:${attempt.timestamp}`}`,
            lexical_unit_id: attempt.lexical_unit_id,
            sense_id: attempt.sense_id || null,
            skill: attempt.skill,
            exercise_type: attempt.exercise_type,
            error_type: errorType,
            error_subtype: subtype,
            detection_method: 'deterministic',
            verification_status: 'verified',
            confidence: 'high',
            exercise_eligible: false,
            created_at: attempt.timestamp,
            source: 'typed_recall_evaluator',
            evidence: {
                attempt_id: attempt.event_id || null,
                evaluator_result: cloneValue(result),
                user_answer: attempt.user_answer ?? result.user_answer ?? '',
                expected_answers: [...(attempt.expected_answers || result.expected_answers || [])]
            }
        };
    }

    function createObjectiveMismatch({
        mode,
        exercise,
        attempt,
        itemIdentity,
        lexicalUnitId = null,
        senseId = null,
        sourceReference = null,
        expectedReference,
        userObservation,
        errorId = null
    } = {}) {
        const hasSourceReference = typeof sourceReference === 'string'
            ? sourceReference.trim().length > 0
            : Boolean(sourceReference && typeof sourceReference === 'object'
                && !Array.isArray(sourceReference) && Object.keys(sourceReference).length > 0);
        if (attempt?.result !== 'incorrect'
            || attempt.objective_scoreable !== true
            || attempt.error_notebook_eligible === false
            || exercise?.verification_status !== 'verified'
            || exercise.exercise_eligible !== true
            || typeof mode !== 'string'
            || !mode
            || !exercise.exercise_type
            || (!itemIdentity && !lexicalUnitId)
            || !hasSourceReference
            || !expectedReference
            || !userObservation) return null;

        const attemptId = attempt.attempt_id || attempt.event_id;
        if (!attemptId) return null;

        const expected = cloneValue(expectedReference);
        const observed = cloneValue(userObservation);
        return {
            error_id: errorId || `${mode}:objective:${attemptId}`,
            mode,
            lexical_unit_id: lexicalUnitId,
            sense_id: senseId,
            skill: mode,
            exercise_type: exercise.exercise_type,
            item_identity: cloneValue(itemIdentity || { lexical_unit_id: lexicalUnitId, sense_id: senseId }),
            error_type: 'objective.mismatch',
            error_subtype: 'unclassified',
            detection_method: 'deterministic',
            verification_status: 'verified',
            confidence: 'high',
            exercise_eligible: false,
            adaptive_eligible: false,
            evidence_scope: 'verified_objective_answer',
            assertion_scope: 'answer_key_mismatch',
            source_reference: cloneValue(sourceReference),
            expected_reference: expected,
            user_observation: observed,
            created_at: attempt.answered_at || attempt.timestamp || attempt.recorded_at || null,
            source: `${mode}_verified_answer_key`,
            evidence: {
                attempt_id: attemptId,
                expected_reference: expected,
                user_observation: observed
            }
        };
    }

    root.ErrorNotebookCore = Object.freeze({ createTypedRecallError, createObjectiveMismatch });
})(typeof window !== 'undefined' ? window : globalThis);
