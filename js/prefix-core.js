(function exposePrefixLabCore(root) {
    function evaluateChoice(exercise, selectedOptionId) {
        if (!exercise || !selectedOptionId || !Array.isArray(exercise.accepted_option_ids)) return 'undetermined';
        if (exercise.ambiguity_status !== 'resolved') return 'undetermined';
        return exercise.accepted_option_ids.includes(selectedOptionId) ? 'correct' : 'incorrect';
    }

    function errorTagFor(outcome) {
        return outcome === 'incorrect' ? 'prefix-choice' : null;
    }

    root.PrefixLabCore = Object.freeze({ evaluateChoice, errorTagFor });
})(typeof window !== 'undefined' ? window : globalThis);
