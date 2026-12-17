import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('Home exposes only the approved practice cards and one TRKI hub', () => {
    const index = read('index.html');
    const home = index.match(/<div class="mode-grid">([\s\S]*?)<\/div>/u)?.[1] || '';
    const modes = [...home.matchAll(/data-mode="([^"]+)"/gu)].map((match) => match[1]);

    assert.deepEqual(modes, [
        'quiz', 'typedRecall', 'production', 'speaking', 'analytics',
        'errorNotebook', 'trkiHub', 'categories', 'sentencePractice', 'conjunctions', 'prefixLab'
    ]);
    assert.equal((home.match(/data-mode="trkiHub"/gu) || []).length, 1);
    assert.doesNotMatch(home, /Grammar Lab|TRKI Listening|Префиксы|Bugünkü Çalışmam|TRKI B1\/B2|TRKI Speaking/u);
});

test('TRKI hub routes each entry to existing modes without duplicating engines', () => {
    const index = read('index.html');
    const app = read('js/app.js');
    const hub = index.match(/<section id="trkiHubMode"[\s\S]*?<\/section>/u)?.[0] || '';
    const routes = [...hub.matchAll(/data-trki-route="([^"]+)"/gu)].map((match) => match[1]);

    assert.deepEqual(routes, ['reading', 'test', 'writing', 'listening', 'speaking']);
    assert.match(hub, /Reading/u);
    assert.match(hub, /TRKI Test/u);
    assert.match(hub, /Writing/u);
    assert.match(hub, /Listening/u);
    assert.match(hub, /Speaking/u);
    assert.match(app, /data-trki-route/u);
    assert.match(app, /reading: \{ mode: 'trki', section: 'reading'/u);
    assert.match(app, /test: \{ mode: 'trki', section: 'objective'/u);
    assert.match(app, /writing: \{ mode: 'trki', section: 'writing'/u);
    assert.match(app, /listening: \{ mode: 'trkiListening' \}/u);
    assert.match(app, /speaking: \{ mode: 'trkiSpeaking' \}/u);
    assert.match(read('js/trki-mode.js'), /section === 'objective'/u);
});
