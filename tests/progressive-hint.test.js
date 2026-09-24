import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

function loadHint() {
    const filePath = path.join(process.cwd(), 'js/progressive-hint.js');
    const source = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
    const window = {};
    vm.runInNewContext(source, { window, globalThis: window });
    assert.equal(typeof window.ProgressiveHint?.format, 'function');
    return window.ProgressiveHint;
}

test('reveals exactly one more canonical Cyrillic character per press', () => {
    const hint = loadHint();

    assert.equal(hint.format('дискуссия', 0).text, '_________');
    assert.equal(hint.format('дискуссия', 1).text, 'д________');
    assert.equal(hint.format('дискуссия', 3).text, 'дис______');
    assert.equal(hint.format('дискуссия', 1).totalCharacters, 9);
});

test('keeps separators visible while counting only letters and numbers', () => {
    const hint = loadHint();

    assert.equal(hint.format('день-рождения 2', 0).text, '____-________ _');
    assert.equal(hint.format('день-рождения 2', 5).text, 'день-р_______ _');
    assert.equal(hint.format('день-рождения 2', 5).totalCharacters, 13);
});

test('clamps reveal counts and empty targets', () => {
    const hint = loadHint();

    assert.equal(hint.format('дом', 99).text, 'дом');
    assert.equal(hint.format('дом', 99).revealedCharacters, 3);
    assert.equal(hint.format('дом', -2).revealedCharacters, 0);
    assert.equal(hint.format('', 1).totalCharacters, 0);
});
