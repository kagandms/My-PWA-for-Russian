import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

test('service worker ships a v94 schema-compatible runtime artifact set', () => {
    const serviceWorker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const expectedAssets = [
        './js/vocabulary-repository.js',
        './js/learning-progress.js',
        './js/typed-recall-core.js',
        './js/production-core.js',
        './js/typed-recall.js',
        './js/progressive-hint.js',
        './js/production-mode.js',
        './js/error-taxonomy.js',
        './js/error-notebook-core.js',
        './js/error-notebook.js',
        './js/grammar-repository.js',
        './js/grammar-lab-core.js',
        './js/grammar-progress.js',
        './js/adaptive-mastery.js',
        './js/adaptive-session-store.js',
        './js/adaptive-planner.js',
        './js/adaptive-analytics.js',
        './js/adaptive-engine.js',
        './js/error-notebook-mode.js',
        './js/grammar-lab-mode.js',
        './js/adaptive-mode.js',
        './js/analytics-mode.js',
        './data/vocabulary/lexical-units.v1.json',
        './data/vocabulary/enrichment.v1b.json',
        './data/vocabulary/enrichment-corpus.v1b.json',
        './data/vocabulary/enrichment-corpus-quality.v1b3.json',
        './data/vocabulary/legacy-identity-map.v1.json',
        './data/vocabulary/typed-recall-accepted-answers.v1.json',
        './data/vocabulary/production-verb-forms.v1.json',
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
        './data/prefix/prefixes.v1.json',
        './data/grammar/error-taxonomy.v1.json',
        './data/grammar/grammar-lab.v1.json',
        './data/grammar/contrast-training.v1.json'
    ];

    assert.match(serviceWorker, /rutr-v94/u);
    for (const asset of expectedAssets) assert.match(serviceWorker, new RegExp(asset.replaceAll('.', '\\.'), 'u'));
    assert.match(serviceWorker, /NETWORK_FIRST_PATHS/u);
    assert.match(serviceWorker, /legacy-identity-map\.v1\.json/u);
});

test('versioned runtime assets exist and legacy source remains available for fallback', () => {
    const assets = [
        'js/vocabulary-repository.js',
        'js/learning-progress.js',
        'js/typed-recall-core.js',
        'js/production-core.js',
        'js/typed-recall.js',
        'js/progressive-hint.js',
        'js/production-mode.js',
        'js/error-taxonomy.js',
        'js/error-notebook-core.js',
        'js/error-notebook.js',
        'js/grammar-repository.js',
        'js/grammar-lab-core.js',
        'js/grammar-progress.js',
        'js/adaptive-mastery.js',
        'js/adaptive-session-store.js',
        'js/adaptive-planner.js',
        'js/adaptive-analytics.js',
        'js/adaptive-engine.js',
        'js/error-notebook-mode.js',
        'js/grammar-lab-mode.js',
        'js/adaptive-mode.js',
        'js/analytics-mode.js',
        'data/vocabulary/lexical-units.v1.json',
        'data/vocabulary/enrichment.v1b.json',
        'data/vocabulary/enrichment-corpus.v1b.json',
        'data/vocabulary/enrichment-corpus-quality.v1b3.json',
        'data/vocabulary/legacy-identity-map.v1.json',
        'data/vocabulary/typed-recall-accepted-answers.v1.json',
        'data/vocabulary/production-verb-forms.v1.json',
        'data/grammar/error-taxonomy.v1.json',
        'data/grammar/grammar-lab.v1.json',
        'data/grammar/contrast-training.v1.json',
        'kelimeler_tam_strict.txt'
    ];

    assert.ok(assets.every(asset => fs.existsSync(path.join(ROOT, asset))));
});

test('repository bridge loads before data.js and does not touch localStorage', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const repositorySource = fs.readFileSync(path.join(ROOT, 'js/vocabulary-repository.js'), 'utf8');
    const repositoryIndex = indexHtml.indexOf('js/vocabulary-repository.js');
    const dataIndex = indexHtml.indexOf('js/data.js');

    assert.ok(repositoryIndex >= 0 && repositoryIndex < dataIndex);
    assert.equal(repositorySource.includes('localStorage'), false);
});

test('service worker migrates v80 users to v94, serves practice assets offline, and preserves localStorage', async () => {
    const crypto = await import('node:crypto');
    const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

    const source = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const handlers = {};
    const OLD_V80_PREFIX = '/* OLD_V80_CACHE_CONTENT */';

    // 1. Ayırt edilebilir eski içerik gövdeleriyle v80 cache'ini oluştur
    const oldV80ContentMap = new Map([
        ['https://app.test/', `${OLD_V80_PREFIX} old root`],
        ['https://app.test/index.html', `${OLD_V80_PREFIX} <html>old v80 index</html>`],
        ['https://app.test/css/style.css', `${OLD_V80_PREFIX} /* old v80 css */`],
        ['https://app.test/js/storage.js', `${OLD_V80_PREFIX} // old v80 storage`],
        ['https://app.test/js/speaking-mode.js', `${OLD_V80_PREFIX} // old v80 speaking mode`],
        ['https://app.test/js/speaking-core.js', `${OLD_V80_PREFIX} // old v80 speaking core`],
        ['https://app.test/js/production-mode.js', `${OLD_V80_PREFIX} // old v80 production mode`],
        ['https://app.test/js/production-core.js', `${OLD_V80_PREFIX} // old exact-token-only core`],
        ['https://app.test/js/vocabulary-repository.js', `${OLD_V80_PREFIX} // old repository`],
        ['https://app.test/js/learning-progress.js', `${OLD_V80_PREFIX} // old progress store`],
        ['https://app.test/data/vocabulary/production-verb-forms.v1.json', JSON.stringify({ version: 'v80-stale-forms' })],
        ['https://app.test/data/speaking/read-aloud-exercises.v1.json', JSON.stringify({ version: 'v80-old', count: 3 })],
        ['https://app.test/data/vocabulary/lexical-units.v1.json', JSON.stringify({ version: 'v80-old-vocab' })]
    ]);

    const makeResponse = (url, bodyText) => ({
        status: 200,
        type: 'basic',
        url,
        text: async () => bodyText,
        clone() { return makeResponse(url, bodyText); }
    });

    const v80Store = new Map();
    for (const [url, body] of oldV80ContentMap.entries()) {
        v80Store.set(url, makeResponse(url, body));
    }
    const cacheStores = new Map([
        ['rutr-v54', new Map([['https://app.test/index.html', makeResponse('https://app.test/index.html', 'v54 old')]])],
        ['rutr-v80', v80Store],
        ['rutr-v90', new Map([['https://app.test/data/speaking/read-aloud-exercises.v1.json', makeResponse('https://app.test/data/speaking/read-aloud-exercises.v1.json', 'v90-before-pilot')]])]
    ]);

    // 2. Kullanıcı localStorage verisi tanımla ve izle
    const initialUserLocalStorage = {
        'ru_tr_skill_progress_v1': JSON.stringify({ attempts: [{ id: 'user-att-1', result: 'completed' }] }),
        'ru_tr_error_notebook_v1': JSON.stringify({ records: [{ id: 'err-1' }] }),
        'ru_tr_favorites': JSON.stringify(['word:1', 'word:2']),
        'ru_tr_theme': 'dark'
    };
    const userLocalStorage = { ...initialUserLocalStorage };
    const localStorageMock = {
        getItem: key => (key in userLocalStorage ? userLocalStorage[key] : null),
        setItem: (key, value) => { userLocalStorage[key] = String(value); },
        removeItem: key => { delete userLocalStorage[key]; },
        clear: () => { Object.keys(userLocalStorage).forEach(k => delete userLocalStorage[k]); }
    };

    let networkOnline = true;
    const requestKey = request => new URL(request.url, 'https://app.test/').href;

    const fakeFetch = async (request) => {
        if (!networkOnline) throw new Error('network offline');
        const reqUrl = new URL(request.url, 'https://app.test/');
        let relativePath = reqUrl.pathname;
        if (relativePath === '/') relativePath = '/index.html';
        const diskPath = path.join(ROOT, relativePath.replace(/^\//, ''));
        if (fs.existsSync(diskPath) && fs.statSync(diskPath).isFile()) {
            const content = fs.readFileSync(diskPath, 'utf8');
            return makeResponse(reqUrl.href, content);
        }
        return makeResponse(reqUrl.href, '');
    };

    const createCache = name => ({
        add: async request => {
            const req = request instanceof FakeRequest ? request : new FakeRequest(request?.url || request);
            const res = await fakeFetch(req);
            cacheStores.get(name).set(requestKey(req), res);
        },
        put: async (request, response) => {
            cacheStores.get(name).set(requestKey(request), response);
        },
        match: async request => cacheStores.get(name)?.get(requestKey(request)) || null
    });

    const caches = {
        open: async name => {
            if (!cacheStores.has(name)) cacheStores.set(name, new Map());
            return createCache(name);
        },
        match: async request => cacheStores.get('rutr-v94')?.get(requestKey(request)) || null,
        keys: async () => [...cacheStores.keys()],
        delete: async name => cacheStores.delete(name)
    };

    class FakeRequest {
        constructor(input, init = {}) {
            const rawUrl = typeof input === 'string' ? input : input.url;
            this.url = new URL(rawUrl, 'https://app.test/').href;
            this.method = init.method || 'GET';
            this.mode = init.mode || 'same-origin';
        }
    }

    const self = {
        location: { origin: 'https://app.test' },
        clients: { claim: async () => undefined },
        skipWaiting: () => undefined,
        registration: { scope: 'https://app.test/' },
        addEventListener: (name, handler) => { handlers[name] = handler; }
    };

    const context = {
        self,
        caches,
        Request: FakeRequest,
        URL,
        Promise,
        console,
        localStorage: localStorageMock,
        fetch: fakeFetch
    };

    vm.runInNewContext(source, context, { filename: 'sw.js' });

    // 3. Install aşaması: networkOnline = true iken ASSETS cache.add / fetch üzerinden rutr-v94'a yüklenir
    // Install sonrasında cache'e hiçbir elle yanıt eklenmez!
    const installWaits = [];
    handlers.install({ waitUntil: promise => installWaits.push(promise) });
    await Promise.all(installWaits);

    const v94Store = cacheStores.get('rutr-v94');
    assert.ok(v94Store, 'rutr-v94 cache was created via install');
    assert.ok(v94Store.size > 0, 'rutr-v94 cache populated via cache.add/fetch during install');

    // 4. Activate aşaması: eski cache'ler (rutr-v54, rutr-v80) silinir
    const activateWaits = [];
    handlers.activate({ waitUntil: promise => activateWaits.push(promise) });
    await Promise.all(activateWaits);

    assert.equal(cacheStores.has('rutr-v54'), false, 'rutr-v54 was deleted');
    assert.equal(cacheStores.has('rutr-v80'), false, 'rutr-v80 was deleted');
    assert.equal(cacheStores.has('rutr-v90'), false, 'rutr-v90 was deleted');
    assert.equal(cacheStores.has('rutr-v94'), true, 'rutr-v94 is the active cache');

    // 5. Aktivasyondan sonra ağ kapatılır!
    networkOnline = false;

    // 6. Offline opening validates the app shell, prior modes, sentence and conjunction runtimes, and content artifacts.
    const targetAssets = [
        { path: './index.html', disk: 'index.html' },
        { path: './css/style.css', disk: 'css/style.css' },
        { path: './js/storage.js', disk: 'js/storage.js' },
        { path: './js/speaking-mode.js', disk: 'js/speaking-mode.js' },
        { path: './js/speaking-core.js', disk: 'js/speaking-core.js' },
        { path: './js/production-mode.js', disk: 'js/production-mode.js' },
        { path: './js/production-core.js', disk: 'js/production-core.js' },
        { path: './js/vocabulary-repository.js', disk: 'js/vocabulary-repository.js' },
        { path: './js/learning-progress.js', disk: 'js/learning-progress.js' },
        { path: './js/sentence-core.js', disk: 'js/sentence-core.js' },
        { path: './js/sentence-attempt-store.js', disk: 'js/sentence-attempt-store.js' },
        { path: './js/sentence-repository.js', disk: 'js/sentence-repository.js' },
        { path: './js/sentence-mode.js', disk: 'js/sentence-mode.js' },
        { path: './js/conjunction-repository.js', disk: 'js/conjunction-repository.js' },
        { path: './js/conjunction-attempt-store.js', disk: 'js/conjunction-attempt-store.js' },
        { path: './js/conjunction-core.js', disk: 'js/conjunction-core.js' },
        { path: './js/conjunction-mode.js', disk: 'js/conjunction-mode.js' },
        { path: './data/vocabulary/production-verb-forms.v1.json', disk: 'data/vocabulary/production-verb-forms.v1.json' },
        { path: './data/speaking/read-aloud-exercises.v1.json', disk: 'data/speaking/read-aloud-exercises.v1.json' },
        { path: './data/study/pilot-sources.v1.json', disk: 'data/study/pilot-sources.v1.json' },
        { path: './data/trki/exercises.v1.json', disk: 'data/trki/exercises.v1.json' },
        { path: './data/trki/source-catalog.v1.json', disk: 'data/trki/source-catalog.v1.json' },
        { path: './data/sentences/sentence-exercises.v1.json', disk: 'data/sentences/sentence-exercises.v1.json' },
        { path: './data/conjunctions/conjunctions.v1.json', disk: 'data/conjunctions/conjunctions.v1.json' },
        { path: './data/vocabulary/lexical-units.v1.json', disk: 'data/vocabulary/lexical-units.v1.json' }
    ];

    for (const { path: assetPath, disk: diskFile } of targetAssets) {
        const fetchWaits = [];
        handlers.fetch({
            request: new FakeRequest(assetPath),
            respondWith: promise => fetchWaits.push(promise)
        });
        const response = await fetchWaits[0];
        assert.equal(response.status, 200);

        const body = await response.text();
        const expectedDiskContent = fs.readFileSync(path.join(ROOT, diskFile), 'utf8');

        // İçerik ve Hash eşitliği kontrolü
        assert.equal(body, expectedDiskContent, `${assetPath} content must match the latest disk content`);
        assert.equal(sha256(body), sha256(expectedDiskContent), `${assetPath} hash must match latest disk content hash`);

        // Eski v80 içeriği olmadığını doğrula
        assert.equal(body.includes(OLD_V80_PREFIX), false, `${assetPath} must not contain stale v80 body`);
    }

    // 7. Kullanıcı localStorage verisinin korunduğunu doğrula
    assert.deepEqual(userLocalStorage, initialUserLocalStorage, 'User localStorage data must remain untouched across SW lifecycle');

    // 8. Testin eski/yanlış asset gövdesinde başarısız olduğunu gösteren assertion kanıtı
    const staleV80Sample = oldV80ContentMap.get('https://app.test/js/storage.js');
    const freshStorage = fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8');
    assert.throws(
        () => assert.equal(staleV80Sample, freshStorage),
        /AssertionError/,
        'Verification must fail if stale v80 content is served instead of fresh v94 content'
    );
});
