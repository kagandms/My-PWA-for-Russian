import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import puppeteer from 'puppeteer';

const url = process.argv[process.argv.indexOf('--url') + 1];
const output = process.argv[process.argv.indexOf('--output') + 1];
assert.ok(process.argv.includes('--url') && /^http:\/\/(127\.0\.0\.1|localhost):\d+/u.test(url), 'Use an explicit local application URL.');
assert.ok(process.argv.includes('--output'), 'Provide an evidence output directory.');
await fs.mkdir(output, { recursive: true });
const manifest = JSON.parse(await fs.readFile('data/content-coverage/pilot-study-publication.v1.json', 'utf8'));
const sentenceArtifact = JSON.parse(await fs.readFile('data/sentences/sentence-exercises.v1.json', 'utf8'));
const trkiArtifact = JSON.parse(await fs.readFile('data/trki/exercises.v1.json', 'utf8'));
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'rutr-pilot-browser-'));
const browser = await puppeteer.launch({ headless: false, userDataDir: profile, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const page = await browser.newPage();
const errors = [];
const evidence = { actual_index_html: true, isolated_profile: true, speech_evidence: 'controlled SpeechRecognition double and Chrome fake microphone; not real STT/pronunciation UAT', sentence_ids: [], speaking_ids: [], reading_ids: [], test_ids: [] };
page.on('pageerror', error => errors.push(error.message));
try {
    await page.setViewport({ width: 1200, height: 900 });
    await installControlledSpeech();
    await prepareMigration();
    await verifySentenceDirection('tr->ru');
    await verifySentenceDirection('ru->tr');
    await verifySpeaking();
    await verifyTrkiStudy('reading', 'reading_ids');
    await verifyTrkiStudy('test', 'test_ids');
    await verifyExam();
    await verifyOffline();
    assert.equal(evidence.sentence_ids.length, 24);
    assert.equal(evidence.speaking_ids.length, 24);
    assert.equal(evidence.reading_ids.length, 8);
    assert.equal(evidence.test_ids.length, 8);
    assert.deepEqual(errors, [], 'The actual application must not produce page errors.');
    evidence.page_errors = errors;
    evidence.browser_version = await browser.version();
    await fs.writeFile(path.join(output, 'browser-results.json'), JSON.stringify(evidence, null, 2) + '\n');
    process.stdout.write(JSON.stringify(evidence, null, 2) + '\n');
} catch (error) {
    await page.screenshot({ path: path.join(output, 'failure.png'), fullPage: true });
    process.stderr.write(JSON.stringify({ url: page.url(), body: (await page.$eval('body', element => element.innerText)).slice(0, 3500), errors }) + '\n');
    throw error;
} finally { await browser.close(); }

async function installControlledSpeech() {
    await page.evaluateOnNewDocument(() => {
        class ControlledRecognition {
            start() { this.onstart?.(); }
            stop() {
                const transcript = document.getElementById('speakingTranscriptTarget').textContent;
                const result = Object.assign([{ transcript, confidence: 1 }], { isFinal: true });
                this.onresult?.({ resultIndex: 0, results: [result] });
                this.onend?.();
            }
            abort() { this.onend?.(); }
        }
        window.SpeechRecognition = ControlledRecognition;
        window.webkitSpeechRecognition = ControlledRecognition;
    });
}

async function prepareMigration() {
    await page.goto(new URL('manifest.json', url).href);
    await page.evaluate(async () => {
        localStorage.setItem('ru_tr_pilot_test_preservation', 'isolated-sentinel');
        const prior = await caches.open('rutr-v90');
        await prior.put(new Request(location.origin + '/index.html'), new Response('v90-before-pilot'));
    });
    await page.goto(url, { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const keys = await page.evaluate(() => caches.keys());
    assert.ok(keys.includes('rutr-v91') && !keys.includes('rutr-v90'));
    await capture('01-home');
}

async function click(selector) {
    await page.waitForSelector(selector, { visible: true });
    await page.click(selector);
}

async function capture(name) {
    await page.screenshot({ path: path.join(output, name + '.png'), fullPage: true });
}

async function verifySentenceDirection(direction) {
    await click('[data-mode="sentencePractice"]');
    await click(`[data-sentence-direction="${direction}"]`);
    while (await page.evaluate(() => window.sentenceMode.state === 'active')) {
        const id = await page.evaluate(() => window.sentenceMode.currentSession.exercise_id);
        const exercise = sentenceArtifact.exercises.find(item => item.exercise_id === id);
        if (exercise.publication) await answerSentence(exercise);
        else await click('#sentenceSkipBtn');
        await click('#sentenceContinueBtn');
    }
    assert.equal(await page.evaluate(() => window.sentenceMode.state), 'completed');
    await capture(direction === 'tr->ru' ? '03-sentence-tr-ru-summary' : '05-sentence-ru-tr-summary');
    await click('#sentenceDoneBtn');
    await page.waitForSelector('#mainMenu', { visible: true });
}

async function answerSentence(exercise) {
    for (const token of exercise.accepted_token_sequences.at(-1)) {
        const selector = await page.evaluate(({ token, direction }) => {
            const language = direction === 'tr->ru' ? 'ru' : 'tr';
            const normalize = value => window.SentenceCore.normalizeToken(value, language);
            const tile = [...document.querySelectorAll('#sentenceBank button')].find(button => normalize(button.textContent) === normalize(token));
            if (!tile) throw new Error('Missing real UI tile: ' + token);
            return '[data-tile-id="' + CSS.escape(tile.dataset.tileId) + '"]';
        }, { token, direction: exercise.direction });
        await click(selector);
    }
    await click('#sentenceCheckBtn');
    assert.match(await page.$eval('#sentenceFeedback', element => element.innerText), /Doğru!/u);
    evidence.sentence_ids.push(exercise.exercise_id);
    if (exercise.candidate_id === 'pilot-sentence:15') await capture('02-sentence-bus-feedback');
    if (exercise.candidate_id === 'pilot-sentence:19') await capture('04-sentence-ru-tr-feedback');
}

async function verifySpeaking() {
    await click('[data-mode="speaking"]');
    await page.waitForFunction(() => window.speakingController.currentExercise?.publication);
    const expected = manifest.entries.filter(entry => entry.mode === 'speaking').map(entry => entry.exercise_id);
    for (const exerciseId of expected) {
        assert.equal(await page.evaluate(() => window.speakingController.currentExercise.exercise_id), exerciseId);
        await click('#speakingStart');
        await page.waitForFunction(() => window.speakingController.state === 'recording');
        await click('#speakingStart');
        await page.waitForFunction(() => window.speakingController.state === 'result');
        const stored = await page.evaluate(() => window.speakingController.lastStoredEvent);
        assert.equal(stored.exercise_id, exerciseId);
        assert.equal(stored.evaluation.pronunciation, 'not_evaluated');
        assert.equal(stored.evaluation.transcript_observation.exercise_eligible, false);
        assert.equal(stored.source_reference.source_sha256, manifest.runtime_source.source_sha256);
        assert.equal(stored.recording.stored, false);
        evidence.speaking_ids.push(exerciseId);
        if (expected.indexOf(exerciseId) === 0) await capture('06-speaking-controlled-transcript');
        await click('#speakingNext');
    }
    assert.equal(await page.evaluate(() => window.speakingController.currentExercise.exercise_id), 'speaking:read-aloud:line-4-0');
    await click('#speakingMode [data-back]');
    await page.waitForSelector('#mainMenu', { visible: true });
}

async function openTrkiRoute(route, mode) {
    await click('[data-mode="trkiHub"]');
    await click(`[data-trki-route="${route}"]`);
    await page.select('#trkiLevel', 'B1');
    await click(mode === 'exam' ? '#trkiExamStart' : '#trkiStudyStart');
}

async function exitTrki() {
    await click('#trkiMode [data-back]');
    await click('#trkiHubMode [data-back]');
    await page.waitForSelector('#mainMenu', { visible: true });
}

async function verifyTrkiStudy(route, evidenceKey) {
    await openTrkiRoute(route, 'study');
    while (await page.evaluate(() => window.trkiController.session.session_status === 'active')) {
        const exerciseId = await page.evaluate(() => window.trkiController.getCurrentExercise().exercise_id);
        const exercise = trkiArtifact.exercises.find(item => item.exercise_id === exerciseId);
        await click(`#trkiOptions button:nth-child(${exercise.answer_key.option_index + 1})`);
        await click('#trkiSubmit');
        if (exercise.publication) {
            const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem('ru_tr_trki_attempts_v1')).attempts);
            const recorded = attempts.at(-1);
            assert.equal(recorded.exercise_id, exerciseId);
            assert.equal(recorded.score, null);
            for (const flag of ['objective_scoreable', 'mastery_eligible', 'error_notebook_eligible']) assert.equal(recorded[flag], false);
            assert.match(await page.$eval('#trkiFeedback', element => element.textContent), /İncelenen yanıt/u);
            evidence[evidenceKey].push(exerciseId);
            if (evidence[evidenceKey].length === 1) await capture(route === 'reading' ? '07-reading-practice-feedback' : '08-test-practice-feedback');
        }
        await click('#trkiNext');
    }
    await exitTrki();
}

async function verifyExam() {
    await openTrkiRoute('test', 'exam');
    const queue = await page.evaluate(() => window.trkiController.queue);
    assert.ok(queue.length > 0 && queue.every(exercise => !exercise.publication && exercise.exercise_eligible));
    evidence.exam_ids = queue.map(exercise => exercise.exercise_id);
    while (await page.evaluate(() => window.trkiController.session.session_status === 'active')) {
        const index = await page.evaluate(() => window.trkiController.getCurrentExercise().answer_key.option_index);
        await click(`#trkiOptions button:nth-child(${index + 1})`);
        await click('#trkiSubmit');
        await click('#trkiNext');
    }
    await capture('09-exam-legacy-only-summary');
    await exitTrki();
}

async function verifyOffline() {
    await page.setOfflineMode(true);
    await page.reload({ waitUntil: 'networkidle0' });
    await page.waitForSelector('[data-mode="sentencePractice"]', { visible: true });
    const state = await page.evaluate(async () => {
        const cache = await caches.open('rutr-v91');
        const requests = await cache.keys();
        return { sentinel: localStorage.getItem('ru_tr_pilot_test_preservation'), urls: requests.map(request => request.url), text: await (await cache.match('data/study/pilot-sources.v1.json')).text(), sentence_count: window.sentenceRepository.getExercises().length, trki_count: window.trkiRepository.getAllExercises().length };
    });
    assert.equal(state.sentinel, 'isolated-sentinel');
    assert.equal(state.sentence_count, 53);
    assert.equal(state.trki_count, 32);
    assert.equal(state.urls.some(asset => /\/candidates\/|\/tests\/|coverage-registry|pilot-study-publication/u.test(asset)), false);
    assert.equal(crypto.createHash('sha256').update(state.text).digest('hex'), manifest.runtime_source.source_sha256);
    await click('[data-mode="speaking"]');
    await page.waitForFunction(() => window.speakingController.currentExercise?.publication);
    assert.equal(await page.evaluate(() => window.speakingController.exerciseRepository.getReadAloudExercises().length), 324);
    await capture('10-offline-speaking-original-source');
    await click('#speakingMode [data-back]');
    evidence.offline = { cache: 'rutr-v91', old_v90_removed: true, sentence_count: 53, read_aloud_count: 324, trki_count: 32, authored_source_hash_verified: true, candidate_and_harness_precache: false, isolated_localStorage_preserved: true };
}
