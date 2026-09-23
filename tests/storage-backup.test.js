import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();
const LEARNING_KEYS = [
    'ru_tr_error_notebook_v1',
    'ru_tr_skill_progress_v1',
    'ru_tr_grammar_progress_v1',
    'ru_tr_mastery_v1'
];

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)),
        entries: () => Object.fromEntries(values)
    };
}

function loadStorageManager(localStorage) {
    const window = { localStorage, WORDS: [] };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), {
        window,
        globalThis: window,
        localStorage,
        console
    }, { filename: 'storage.js' });
    return window.storageManager;
}

test('backup and import preserve Error Notebook and learning-history namespaces', () => {
    const originalValues = Object.fromEntries(LEARNING_KEYS.map((key, index) => [key, JSON.stringify({ sequence: index + 1 })]));
    const originalStorage = createStorage({
        ...originalValues,
        ru_tr_trki_listening_sessions_v1: '{"restricted":true}',
        ru_tr_trki_listening_attempts_v1: '{"restricted":true}',
        ru_tr_trki_source_content_v1: 'restricted'
    });
    const manager = loadStorageManager(originalStorage);

    const backup = manager.createUserDataSnapshot();
    const importedStorage = createStorage();
    const importer = loadStorageManager(importedStorage);
    importer.applyImportedData(backup);

    for (const key of LEARNING_KEYS) {
        assert.equal(backup.data[key], originalValues[key]);
        assert.equal(importedStorage.getItem(key), originalValues[key]);
    }
    assert.equal(Object.hasOwn(backup.data, 'ru_tr_trki_listening_sessions_v1'), false);
    assert.equal(Object.hasOwn(backup.data, 'ru_tr_trki_listening_attempts_v1'), false);
    assert.equal(Object.hasOwn(backup.data, 'ru_tr_trki_source_content_v1'), false);
});
