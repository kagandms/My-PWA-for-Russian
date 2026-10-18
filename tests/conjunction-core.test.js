import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const code = fs.readFileSync(path.join(ROOT, 'js/conjunction-core.js'), 'utf8');
const scope = {};
new Function('window', code)(scope);

test('scores every reviewed valid option as accepted without forcing one answer', () => {
    const exercise = { assessment_status: 'reviewed', accepted_option_ids: ['option:a', 'option:b'] };

    assert.equal(scope.ConjunctionCore.evaluateChoice(exercise, 'option:a'), 'correct');
    assert.equal(scope.ConjunctionCore.evaluateChoice(exercise, 'option:b'), 'correct');
});

test('does not diagnose an unreviewed or missing choice as a language error', () => {
    assert.equal(scope.ConjunctionCore.evaluateChoice({ assessment_status: 'needs_review', accepted_option_ids: ['option:a'] }, 'option:b'), 'undetermined');
    assert.equal(scope.ConjunctionCore.evaluateChoice({ assessment_status: 'reviewed', accepted_option_ids: ['option:a'] }, ''), 'undetermined');
});

test('rejects a reviewed option that is outside the accepted answer set', () => {
    assert.equal(scope.ConjunctionCore.evaluateChoice({ assessment_status: 'reviewed', accepted_option_ids: ['option:a'] }, 'option:b'), 'incorrect');
});
