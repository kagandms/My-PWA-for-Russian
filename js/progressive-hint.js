(function exposeProgressiveHint(root) {
    const REVEALABLE = /[\p{L}\p{N}]/u;

    function format(target, revealedCharacters) {
        const characters = Array.from(String(target ?? '').normalize('NFC'));
        const totalCharacters = characters.filter(character => REVEALABLE.test(character)).length;
        const requestedCount = Number.isFinite(revealedCharacters) ? Math.trunc(revealedCharacters) : 0;
        const safeCount = Math.max(0, Math.min(requestedCount, totalCharacters));
        let seenCharacters = 0;
        const text = characters.map(character => {
            if (!REVEALABLE.test(character)) return character;
            seenCharacters += 1;
            return seenCharacters <= safeCount ? character : '_';
        }).join('');
        return { text, revealedCharacters: safeCount, totalCharacters };
    }

    root.ProgressiveHint = Object.freeze({ format });
})(typeof window !== 'undefined' ? window : globalThis);
