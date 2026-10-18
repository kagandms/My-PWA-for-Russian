(function exposeConjunctionCore(root) {
    function evaluateChoice(exercise, selectedOptionId) {
        if (!exercise || !selectedOptionId || !Array.isArray(exercise.accepted_option_ids)) return 'undetermined';
        if (exercise.assessment_status !== 'reviewed') return 'undetermined';
        return exercise.accepted_option_ids.includes(selectedOptionId) ? 'correct' : 'incorrect';
    }

    root.ConjunctionCore = Object.freeze({ evaluateChoice });
})(typeof window !== 'undefined' ? window : globalThis);
