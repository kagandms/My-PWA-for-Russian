import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const code = fs.readFileSync(path.join(ROOT, 'js/prefix-core.js'), 'utf8');
const scope = {};
new Function('window', code)(scope);

test('scores an accepted option as correct and others as incorrect', () => {
    const exercise = { ambiguity_status: 'resolved', accepted_option_ids: ['вошёл'] };

    assert.equal(scope.PrefixLabCore.evaluateChoice(exercise, 'вошёл'), 'correct');
    assert.equal(scope.PrefixLabCore.evaluateChoice(exercise, 'вышел'), 'incorrect');
});

test('does not diagnose an unresolved or missing choice as a language error', () => {
    assert.equal(scope.PrefixLabCore.evaluateChoice({ ambiguity_status: 'needs_review', accepted_option_ids: ['a'] }, 'b'), 'undetermined');
    assert.equal(scope.PrefixLabCore.evaluateChoice({ ambiguity_status: 'resolved', accepted_option_ids: ['a'] }, ''), 'undetermined');
    assert.equal(scope.PrefixLabCore.evaluateChoice(null, 'a'), 'undetermined');
});

test('tags only incorrect outcomes as prefix-choice errors', () => {
    assert.equal(scope.PrefixLabCore.errorTagFor('incorrect'), 'prefix-choice');
    assert.equal(scope.PrefixLabCore.errorTagFor('correct'), null);
    assert.equal(scope.PrefixLabCore.errorTagFor('undetermined'), null);
});
