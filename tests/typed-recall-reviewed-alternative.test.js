import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();
const PROMPT_UNIT_ID = 'lu:c48c79b7c926d3af657c';
const PROMPT_SENSE_ID = 'sense:19516d806206e6b5de8a';
const ANSWER_UNIT_ID = 'lu:67d545e784b207a97da3';
const ANSWER_SENSE_ID = 'sense:efcc6412402a4b592974';

function readJsonArtifact(requestedPath) {
    const filePath = path.join(ROOT, String(requestedPath).replace(/^\.\//u, ''));
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function createRepositoryContext() {
    const fetch = async requestedPath => ({
        ok: true,
        status: 200,
        json: async () => readJsonArtifact(requestedPath)
    });
    const window = { fetch, console };
    const context = { window, globalThis: window, console, fetch, Promise, URL, structuredClone };
    const repositorySource = fs.readFileSync(path.join(ROOT, 'js/vocabulary-repository.js'), 'utf8');
    vm.runInNewContext(repositorySource, context, { filename: 'vocabulary-repository.js' });
    return { context, window };
}

function loadBrowserCore(context, fileName, globalName) {
    const source = fs.readFileSync(path.join(ROOT, `js/${fileName}.js`), 'utf8');
    vm.runInNewContext(source, context, { filename: `${fileName}.js` });
    return context.window[globalName];
}

test('loads the reviewed dispute alternative for only its exact Typed Recall prompt and sense', async () => {
    const { context, window } = createRepositoryContext();
    const acceptedArtifact = readJsonArtifact('data/vocabulary/typed-recall-accepted-answers.v1.json');
    const loaded = await window.vocabularyRepository.load();
    const questions = window.vocabularyRepository.getTypedRecallQuestions();
    const promptQuestion = questions.find(question => question.lexical_unit_id === PROMPT_UNIT_ID
        && question.sense_id === PROMPT_SENSE_ID);
    const reverseQuestion = questions.find(question => question.lexical_unit_id === ANSWER_UNIT_ID
        && question.sense_id === ANSWER_SENSE_ID);
    const recallCore = loadBrowserCore(context, 'typed-recall-core', 'TypedRecallCore');
    const errorNotebookCore = loadBrowserCore(context, 'error-notebook-core', 'ErrorNotebookCore');

    assert.equal(loaded, true);
    assert.equal(acceptedArtifact.records.length, 1);
    assert.equal(acceptedArtifact.records[0].verification_status, 'verified');
    assert.equal(acceptedArtifact.records[0].exercise_eligible, true);
    assert.match(acceptedArtifact.records[0].evidence.source_reference, /Малый академический словарь/u);
    assert.match(acceptedArtifact.records[0].evidence.source_reference, /jeck\.ru\/tools\/SynonymsDictionary\/%D0%B4%D0%B8%D1%81%D0%BA%D1%83%D1%81%D1%81%D0%B8%D1%8F/u);
    assert.match(acceptedArtifact.records[0].evidence.source_reference, /jeck\.ru\/tools\/SynonymsDictionary\/%D1%81%D0%BF%D0%BE%D1%80/u);
    assert.match(acceptedArtifact.records[0].evidence.source_reference, /mysynonyms\.ru\/s-letter\/spor-139528/u);
    assert.equal(window.vocabularyRepository.getDiagnostics().accepted_answer_status, 'verified');
    assert.deepEqual(Array.from(promptQuestion.accepted_answers), ['Дискуссия']);
    assert.deepEqual(Array.from(promptQuestion.verified_accepted_alternatives, alternative => alternative.answer), ['Спор']);
    assert.deepEqual(Array.from(reverseQuestion.verified_accepted_alternatives), []);

    const canonicalResult = recallCore.evaluateAnswer({ question: promptQuestion, userAnswer: 'дискуссия' });
    const alternativeResult = recallCore.evaluateAnswer({ question: promptQuestion, userAnswer: 'спор' });

    assert.equal(canonicalResult.result, 'correct');
    assert.equal(canonicalResult.matched_sense_id, PROMPT_SENSE_ID);
    assert.equal(alternativeResult.result, 'correct');
    assert.equal(alternativeResult.matched_answer, 'Спор');
    assert.equal(alternativeResult.matched_lexical_unit_id, ANSWER_UNIT_ID);
    assert.equal(alternativeResult.matched_sense_id, ANSWER_SENSE_ID);
    assert.equal(alternativeResult.matched_record_id, acceptedArtifact.records[0].record_id);
    assert.equal(errorNotebookCore.createTypedRecallError({
        attempt: {
            event_id: 'attempt:reviewed-alternative', lexical_unit_id: PROMPT_UNIT_ID,
            sense_id: PROMPT_SENSE_ID, skill: 'recall', exercise_type: 'typed_recall',
            result: alternativeResult.result, user_answer: 'спор', expected_answers: Array.from(alternativeResult.expected_answers),
            timestamp: '2026-09-24T12:00:00.000Z'
        },
        result: alternativeResult
    }), null);

    const unrelatedSameGloss = questions.filter(question => question.prompt === promptQuestion.prompt
        && question.sense_id !== PROMPT_SENSE_ID);
    assert.ok(unrelatedSameGloss.length > 0);
    assert.ok(unrelatedSameGloss.every(question => question.verified_accepted_alternatives.length === 0));
    const unrelatedResult = recallCore.evaluateAnswer({ question: unrelatedSameGloss[0], userAnswer: 'спор' });
    assert.equal(unrelatedResult.result, 'correct');
    assert.equal(unrelatedResult.matched_sense_id, unrelatedSameGloss[0].sense_id);
    assert.equal(unrelatedResult.matched_record_id, undefined);
    assert.notEqual(recallCore.evaluateAnswer({ question: reverseQuestion, userAnswer: 'дискуссия' }).result, 'correct');
    assert.ok(questions.filter(question => question.sense_id !== PROMPT_SENSE_ID)
        .every(question => question.verified_accepted_alternatives.length === 0));
    assert.ok(acceptedArtifact.records.every(record => record.prompt_lexical_unit_id === PROMPT_UNIT_ID
        && record.prompt_sense_id === PROMPT_SENSE_ID
        && record.accepted_lexical_unit_id === ANSWER_UNIT_ID
        && record.accepted_sense_id === ANSWER_SENSE_ID));
});
