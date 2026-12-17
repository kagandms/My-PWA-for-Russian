import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function readServiceWorker() {
    return fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
}

function getAssets(source) {
    const block = source.match(/const ASSETS = \[(.*?)\];/s)?.[1] || '';
    return [...block.matchAll(/^\s*['"](\.\/[^'"]+)['"],?$/gm)].map(match => match[1]);
}

test('ships sentence and conjunction practice runtimes and versioned content in Service Worker ASSETS', () => {
    const source = readServiceWorker();
    const assets = getAssets(source);
    const expectedAssets = [
        './js/sentence-core.js',
        './js/sentence-attempt-store.js',
        './js/sentence-repository.js',
        './js/sentence-mode.js',
        './data/sentences/sentence-exercises.v1.json',
        './js/conjunction-repository.js',
        './js/conjunction-attempt-store.js',
        './js/conjunction-core.js',
        './js/conjunction-mode.js',
        './js/prefix-repository.js',
        './js/prefix-attempt-store.js',
        './js/prefix-core.js',
        './js/prefix-mode.js',
        './data/conjunctions/conjunctions.v1.json',
        './data/prefix/prefixes.v1.json'
    ];

    for (const asset of expectedAssets) {
        assert.ok(assets.includes(asset), `missing asset: ${asset}`);
        assert.equal(fs.existsSync(path.join(ROOT, asset.slice(2))), true, `missing file on disk: ${asset}`);
    }

    assert.equal(new Set(assets).size, assets.length, 'assets list contains duplicates');
});

test('strictly excludes test fixtures, harnesses, and candidate drafts from Service Worker precaching', () => {
    const source = readServiceWorker();
    const assets = getAssets(source);

    // Fixtures and candidates must never be precached
    assert.equal(assets.some(a => a.includes('fixture')), false, 'fixtures must not be in ASSETS');
    assert.equal(assets.some(a => a.includes('candidate')), false, 'candidates must not be in ASSETS');
    assert.equal(assets.some(a => a.includes('harness')), false, 'harnesses must not be in ASSETS');
});

test('configures production sentence exercises as network-first', () => {
    const source = readServiceWorker();
    const networkFirst = source.match(/const NETWORK_FIRST_PATHS = new Set\(\[(.*?)\]\);/s)?.[1] || '';

    assert.match(networkFirst, /\/data\/sentences\/sentence-exercises\.v1\.json/u);
    assert.match(networkFirst, /\/data\/conjunctions\/conjunctions\.v1\.json/u);
    assert.doesNotMatch(networkFirst, /fixture|candidate|harness/u);
});

test('bumps cache version to rutr-v94 for the Önek Lab runtime and content', () => {
    const source = readServiceWorker();
    assert.match(source, /const CACHE_NAME = 'rutr-v94';/u);
});
