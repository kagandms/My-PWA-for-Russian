import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = process.cwd();

function createStorage(initial = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: key => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key),
        clear: () => values.clear(),
        entries: () => Object.fromEntries(values),
        keys: () => [...values.keys()]
    };
}

function loadStorageManager(localStorage, additionalGlobals = {}) {
    const window = { localStorage, WORDS: [], ...additionalGlobals };
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), {
        window,
        globalThis: window,
        localStorage,
        console,
        ...additionalGlobals
    }, { filename: 'storage.js' });
    return window.storageManager;
}

function createSampleLearningData() {
    return {
        favorites: JSON.stringify(['word:привет::selam', 'word:мир::dunya']),
        stats: JSON.stringify({
            totalCorrect: 42,
            totalWrong: 5,
            masteredWords: ['word:привет::selam'],
            wordProgress: { 'word:привет::selam': { correct: 5, wrong: 0 } }
        }),
        goals: JSON.stringify({ dailyGoal: 20, streak: 7, lastCompletedDate: '2026-10-10' }),
        ru_tr_srs_data: JSON.stringify({
            'word:привет::selam': { interval: 6, repetitions: 3, easeFactor: 2.5, dueDate: '2026-10-16' }
        }),
        ru_tr_tracker_data: JSON.stringify({
            '2026-10-10': { totalMinutes: 25, modes: { typedRecall: 15, production: 10 } }
        }),
        ru_tr_study_selector: JSON.stringify({ category: 'b1_core', mode: 'typedRecall' }),
        ru_tr_user_words: JSON.stringify([
            { id: 'usr-1', russian: 'чайник', turkish: 'caydanlik', key: 'word:чайник::caydanlik' }
        ]),
        ru_tr_deleted_words: JSON.stringify([
            { id: 'del-1', wordKey: 'word:ненужный::gereksiz', russian: 'ненужный', turkish: 'gereksiz' }
        ]),
        ru_tr_hard_deleted_words: JSON.stringify(['word:ненужный::gereksiz']),
        ru_tr_speaking_events_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_speaking_events_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            events: [{
                schema_version: 1,
                namespace: 'ru_tr_speaking_events_v1',
                event_id: 'speaking:event:1',
                attempt_id: 'spk-att-1',
                started_at: '2026-10-10T09:59:50.000Z',
                completed_at: '2026-10-10T10:00:00.000Z',
                skill: 'speaking',
                exercise_type: 'read_aloud',
                attempt_status: 'completed',
                targets: [{
                    lexical_unit_id: 'lex-1',
                    sense_id: 'sense:1',
                    target_surface: 'привет',
                    accepted_forms: ['привет']
                }],
                expected_text: 'привет',
                transcript_text: 'привет',
                transcript_state: 'final_result',
                recording: {
                    available: false,
                    mime_type: null,
                    duration_ms: 0,
                    stored: false,
                    uploaded: false,
                    retention: 'session_only'
                },
                evaluation_availability: 'transcript_observation',
                evaluation: {
                    transcript_observation: {
                        available: true,
                        evidence_scope: 'stt_final_transcript',
                        assertion_scope: 'transcript_alignment',
                        detection_method: 'deterministic',
                        verification_status: 'verified',
                        adaptive_eligible: false,
                        exercise_eligible: false,
                        observations: [{
                            kind: 'alignment',
                            status: 'exact'
                        }]
                    },
                    pronunciation: 'not_evaluated',
                    stress: 'not_evaluated',
                    fluency: 'not_evaluated',
                    overall: 'insufficient_evidence'
                }
            }]
        }),
        ru_tr_speaking_mastery_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_speaking_mastery_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            lexical_mastery: { 'lex-1': { status: 'observed', overall: 'sufficient_evidence' } },
            sessions: {}
        }),
        ru_tr_error_notebook_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_error_notebook_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            events: [{
                error_id: 'err-1',
                lexical_unit_id: 'lex-1',
                exercise_type: 'typedRecall',
                error_type: 'lexical_mismatch',
                detection_method: 'deterministic',
                verification_status: 'verified',
                exercise_eligible: false
            }],
            lifecycle_updates: []
        }),
        ru_tr_skill_progress_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_skill_progress_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            attempts: [{
                event_id: 'att-1',
                lexical_unit_id: 'lex-1',
                exercise_type: 'typedRecall',
                skill: 'recall',
                result: 'correct'
            }],
            mastery: {}
        }),
        ru_tr_grammar_progress_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_grammar_progress_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            attempts: [{
                event_id: 'g-att-1',
                exercise_id: 'genitive_plural',
                result: 'correct'
            }]
        }),
        ru_tr_mastery_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_mastery_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            records: { 'lex-1|sense:unknown|recall': { level: 'mastered' } }
        }),
        ru_tr_adaptive_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_adaptive_sessions_v1',
            active_session_id: 'adap-1',
            sessions: [{ session_id: 'adap-1', completed_items: [] }]
        }),
        ru_tr_trki_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_sessions_v1',
            active_session_id: 'trki-1',
            sessions: [{ session_id: 'trki-1', completed_items: [] }]
        }),
        ru_tr_trki_attempts_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_attempts_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            attempts: [{
                attempt_id: 'trki-att-1',
                session_id: 'trki-1',
                exercise_id: 'q-1',
                level: 'B1',
                section: 'lexis_grammar',
                result: 'correct'
            }]
        }),
        ru_tr_trki_profile_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_profile_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            target_level: 'B1',
            objective_attempt_count: 0,
            practice_attempt_count: 0,
            objective_score_total: 0,
            section_progress: {}
        }),
        ru_tr_trki_listening_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_sessions_v1',
            active_session_id: 'list-sess-1',
            sessions: [{
                session_id: 'list-sess-1',
                mode: 'study',
                level: 'B1',
                current_index: 1,
                planned_items: [{ item_id: 'item-1' }],
                completed_items: [{ item_id: 'item-1', completed_at: '2026-10-10T10:30:00.000Z' }],
                audio_bindings: {
                    'audio-1': {
                        audio_id: 'audio-1',
                        storage_mode: 'local_restricted',
                        availability: 'awaiting_audio_reselection',
                        sha256: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
                        mime_type: 'audio/mpeg',
                        size_bytes: 4096
                    }
                }
            }]
        }),
        ru_tr_trki_listening_attempts_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_attempts_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            attempts: [{
                attempt_id: 'list-att-1',
                session_id: 'list-sess-1',
                section: 'listening',
                level: 'B1',
                identity: { key: 'pkg1|1.0|t1|a1|q1' },
                result: 'correct'
            }]
        }),
        dailyWordsDate: '2026-10-10',
        dailyWordsIds: JSON.stringify(['word:привет::selam', 'word:мир::dunya']),
        theme: 'dark'
    };
}

test('round-trip: export -> import into fresh storage -> re-export preserves all learning data identically', () => {
    const sampleData = createSampleLearningData();
    const sourceStorage = createStorage(sampleData);
    const sourceManager = loadStorageManager(sourceStorage);

    const firstExport = sourceManager.createUserDataSnapshot();
    assert.equal(firstExport.schemaVersion, 1);
    assert.ok(typeof firstExport.exportedAt === 'string');

    // Yeni temiz depoya import et
    const targetStorage = createStorage();
    const targetManager = loadStorageManager(targetStorage);
    targetManager.applyImportedData(firstExport);

    // Yeni depodan yeniden export al
    const secondExport = targetManager.createUserDataSnapshot();
    assert.equal(secondExport.schemaVersion, 1);
    assert.ok(typeof secondExport.exportedAt === 'string');

    // Öğrenme verilerinin eşitliğini doğrula
    assert.deepEqual(JSON.parse(JSON.stringify(firstExport.data)), JSON.parse(JSON.stringify(secondExport.data)));

    // Her bir anahtarın hedef depoda birebir bulunduğunu kontrol et
    for (const [key, value] of Object.entries(sampleData)) {
        assert.equal(targetStorage.getItem(key), value, `Key ${key} must match sample data in target storage`);
    }

    // Zaman damgalarının bağımsız geçerli tarihler olduğunu doğrula
    assert.ok(!Number.isNaN(Date.parse(firstExport.exportedAt)));
    assert.ok(!Number.isNaN(Date.parse(secondExport.exportedAt)));
});

test('backward compatibility: importing an older backup with missing keys preserves existing unmentioned keys', () => {
    const existingData = {
        favorites: JSON.stringify(['word:eski::fav']),
        ru_tr_skill_progress_v1: JSON.stringify({ schema_version: 1, namespace: 'ru_tr_skill_progress_v1', attempts: [{ id: 'att-exist' }] }),
        ru_tr_trki_listening_sessions_v1: JSON.stringify({ schema_version: 1, namespace: 'ru_tr_trki_listening_sessions_v1', sessions: [{ session_id: 'list-exist' }] }),
        theme: 'light'
    };
    const storage = createStorage(existingData);
    const manager = loadStorageManager(storage);

    // Eski yedek: sadece favorites ve stats içeriyor, listening veya skill_progress yok
    const oldBackup = {
        schemaVersion: 1,
        exportedAt: '2026-01-01T00:00:00.000Z',
        data: {
            favorites: JSON.stringify(['word:yeni::fav']),
            theme: 'dark'
        }
    };

    manager.applyImportedData(oldBackup);

    // Yedeğe dahil edilen anahtarlar güncellendi
    assert.equal(storage.getItem('favorites'), JSON.stringify(['word:yeni::fav']));
    assert.equal(storage.getItem('theme'), 'dark');

    // Eski yedekte bulunmayan mevcut anahtarlar kesinlikle silinmedi
    assert.equal(storage.getItem('ru_tr_skill_progress_v1'), existingData.ru_tr_skill_progress_v1);
    assert.equal(storage.getItem('ru_tr_trki_listening_sessions_v1'), existingData.ru_tr_trki_listening_sessions_v1);
});

test('rejects corrupted JSON and leaves storage untouched', async () => {
    const initialStorage = createStorage({ favorites: JSON.stringify(['keep-me']) });
    const manager = loadStorageManager(initialStorage);

    // 1. Bozuk dosya metni
    await assert.rejects(
        async () => {
            await manager.importUserDataBackup({
                text: async () => '{"schemaVersion": 1, "data": { broken json',
                size: 30
            });
        },
        /bozuk JSON/
    );
    assert.equal(initialStorage.getItem('favorites'), JSON.stringify(['keep-me']));

    // 2. data alanı içinde bozuk JSON değeri
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    favorites: '["valid"]',
                    stats: '{invalid-json'
                }
            });
        },
        /Bozuk veri: stats/
    );
    assert.equal(initialStorage.getItem('favorites'), JSON.stringify(['keep-me']));
});

test('rejects unsupported schema version without modifying storage', () => {
    const initialStorage = createStorage({ theme: 'dark' });
    const manager = loadStorageManager(initialStorage);

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 2,
                data: { theme: 'light' }
            });
        },
        /Desteklenmeyen yedek sürümü: 2/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark');

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 'invalid',
                data: { theme: 'light' }
            });
        },
        /Desteklenmeyen yedek sürümü/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark');
});

test('rejects wrong namespace structure without modifying storage', () => {
    const initialStorage = createStorage({ theme: 'dark' });
    const manager = loadStorageManager(initialStorage);

    // Yanlış namespace adı
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    ru_tr_skill_progress_v1: JSON.stringify({
                        schema_version: 1,
                        namespace: 'ru_tr_other_namespace',
                        attempts: []
                    })
                }
            });
        },
        /Yanlış namespace yapısı: ru_tr_skill_progress_v1/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark');

    // Yanlış iç sürüm numarası
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    ru_tr_error_notebook_v1: JSON.stringify({
                        schema_version: 99,
                        namespace: 'ru_tr_error_notebook_v1',
                        events: [],
                        lifecycle_updates: []
                    })
                }
            });
        },
        /Desteklenmeyen veri alanı sürümü: ru_tr_error_notebook_v1/
    );

    // Bozuk koleksiyon yapısı (attempts dizi değil)
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    ru_tr_grammar_progress_v1: JSON.stringify({
                        schema_version: 1,
                        namespace: 'ru_tr_grammar_progress_v1',
                        attempts: 'not-an-array'
                    })
                }
            });
        },
        /Bozuk veri: ru_tr_grammar_progress_v1\.attempts/
    );
});

test('includes conjunction attempts in safe backup import and validates records', () => {
    const storage = createStorage();
    const manager = loadStorageManager(storage);
    const snapshot = {
        schema_version: 1,
        namespace: 'ru_tr_conjunction_attempts_v1',
        updated_at: '2026-10-14T00:00:00.000Z',
        attempts: [{
            attempt_id: 'attempt:1', exercise_id: 'conj-ex:1', content_version: '1.0',
            direction: 'ru-cloze', selected_option_id: 'opt:1', outcome: 'correct', assistance_level: 'none', timestamp: '2026-10-14T00:00:00.000Z'
        }]
    };

    manager.applyImportedData({ schemaVersion: 1, data: { ru_tr_conjunction_attempts_v1: JSON.stringify(snapshot) } });

    assert.equal(JSON.parse(storage.getItem('ru_tr_conjunction_attempts_v1')).attempts[0].exercise_id, 'conj-ex:1');
    assert.throws(() => manager.applyImportedData({
        schemaVersion: 1,
        data: { ru_tr_conjunction_attempts_v1: JSON.stringify({ ...snapshot, attempts: [{ ...snapshot.attempts[0], direction: 'tr->ru' }] }) }
    }), /geçerli kayıtlar içermelidir/u);
});

test('includes prefix attempts in safe backup import and validates records', () => {
    const storage = createStorage();
    const manager = loadStorageManager(storage);
    const snapshot = {
        schema_version: 1,
        namespace: 'ru_tr_prefix_attempts_v1',
        updated_at: '2026-12-17T00:00:00.000Z',
        attempts: [{
            attempt_id: 'attempt:1', exercise_id: 'prefix-ex:1', content_version: '1.0',
            direction: 'tr-ru-meaning', selected_option_id: 'войти', outcome: 'correct', assistance_level: 'none', timestamp: '2026-12-17T00:00:00.000Z'
        }]
    };

    manager.applyImportedData({ schemaVersion: 1, data: { ru_tr_prefix_attempts_v1: JSON.stringify(snapshot) } });

    assert.equal(JSON.parse(storage.getItem('ru_tr_prefix_attempts_v1')).attempts[0].exercise_id, 'prefix-ex:1');
    assert.throws(() => manager.applyImportedData({
        schemaVersion: 1,
        data: { ru_tr_prefix_attempts_v1: JSON.stringify({ ...snapshot, attempts: [{ ...snapshot.attempts[0], direction: 'tr->ru' }] }) }
    }), /geçerli kayıtlar içermelidir/u);
});

test('unknown keys and device id are prevented from being written to storage', () => {
    const storage = createStorage({ theme: 'dark' });
    const manager = loadStorageManager(storage);

    manager.applyImportedData({
        schemaVersion: 1,
        data: {
            theme: 'light',
            unknown_random_key: JSON.stringify({ evil: true }),
            ru_tr_push_device_id: 'device-secret-token-1234',
            ru_tr_trki_source_content_v1: 'restricted-exam-data'
        }
    });

    // İzinli anahtar güncellendi
    assert.equal(storage.getItem('theme'), 'light');

    // Bilinmeyen veya hariç tutulan anahtarlar ASLA yazılmadı
    assert.equal(storage.getItem('unknown_random_key'), null);
    assert.equal(storage.getItem('ru_tr_push_device_id'), null);
    assert.equal(storage.getItem('ru_tr_trki_source_content_v1'), null);
});

test('storage write error triggers atomic rollback: previous values are restored and no partial state is left', () => {
    const storage = createStorage({
        theme: 'dark',
        favorites: JSON.stringify(['keep-me'])
    });

    let failOnKey = 'stats';
    const originalSetItem = storage.setItem;
    storage.setItem = (key, value) => {
        if (key === failOnKey) {
            throw new Error('QuotaExceededError: Simulated storage full');
        }
        originalSetItem(key, value);
    };

    const manager = loadStorageManager(storage);

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    favorites: JSON.stringify(['overwritten']),
                    stats: JSON.stringify({ totalCorrect: 999 }),
                    goals: JSON.stringify({ dailyGoal: 50 })
                }
            });
        },
        /Yedek geri yüklenirken hata oluştu.*QuotaExceededError/
    );

    // Rollback kontrolü: theme ve favorites eski haline getirildi
    assert.equal(storage.getItem('theme'), 'dark');
    assert.equal(storage.getItem('favorites'), JSON.stringify(['keep-me']));

    // Yeni yazılmaya çalışılan ama tamamlanamayan stats ve goals depoda yok
    assert.equal(storage.getItem('stats'), null);
    assert.equal(storage.getItem('goals'), null);
});

test('listening resume state: local restricted audio is normalized to awaiting_audio_reselection, progress preserved', async () => {
    const initialStorage = createStorage({
        ru_tr_trki_listening_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_sessions_v1',
            active_session_id: 'sess-1',
            sessions: [{
                session_id: 'sess-1',
                mode: 'study',
                level: 'B1',
                current_index: 2,
                completed_items: [{ item_id: 'item-1' }, { item_id: 'item-2' }],
                audio_bindings: {
                    'audio-alpha': {
                        audio_id: 'audio-alpha',
                        storage_mode: 'local_restricted',
                        availability: 'available', // Eski cihazda available idi
                        sha256: 'sha256:expectedhash123'
                    }
                }
            }]
        }),
        ru_tr_trki_listening_attempts_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_attempts_v1',
            attempts: [{ id: 'att-1', score: 1 }, { id: 'att-2', score: 1 }]
        })
    });
    const manager = loadStorageManager(initialStorage);

    // 1. Export aşamasında local_restricted ses bağları awaiting_audio_reselection olur
    const snapshot = manager.createUserDataSnapshot();
    const exportedSessions = JSON.parse(snapshot.data.ru_tr_trki_listening_sessions_v1);
    assert.equal(exportedSessions.sessions[0].audio_bindings['audio-alpha'].availability, 'awaiting_audio_reselection');

    // 2. Yeni depoya import edildiğinde de awaiting_audio_reselection korunur
    const newStorage = createStorage();
    const newManager = loadStorageManager(newStorage);
    newManager.applyImportedData(snapshot);

    const importedSessions = JSON.parse(newStorage.getItem('ru_tr_trki_listening_sessions_v1'));
    assert.equal(importedSessions.sessions[0].audio_bindings['audio-alpha'].availability, 'awaiting_audio_reselection');
    // Oturum ilerlemesi ve tamamlanan sorular eksiksiz korunur
    assert.equal(importedSessions.sessions[0].current_index, 2);
    assert.equal(importedSessions.sessions[0].completed_items.length, 2);

    // Attempt geçmişi korunur
    const importedAttempts = JSON.parse(newStorage.getItem('ru_tr_trki_listening_attempts_v1'));
    assert.equal(importedAttempts.attempts.length, 2);
});

test('rejects raw audio binaries, blobs, and object URLs in payload', () => {
    const storage = createStorage();
    const manager = loadStorageManager(storage);

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    ru_tr_trki_listening_sessions_v1: JSON.stringify({
                        schema_version: 1,
                        namespace: 'ru_tr_trki_listening_sessions_v1',
                        sessions: [{ url: 'blob:https://app.test/1234-5678' }]
                    })
                }
            });
        },
        /Desteklenmeyen ikili veya ses nesnesi bulundu/
    );

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'dark',
                    favorites: JSON.stringify(['data:audio/mp3;base64,AAA...'])
                }
            });
        },
        /Desteklenmeyen ikili veya ses nesnesi bulundu/
    );
});

test('successful import triggers store and read-model refresh in the active application environment', () => {
    let appReloaded = false;
    let favoritesReloaded = false;
    let notebookReloaded = false;

    const mockApp = {
        reloadUserDataManagers() { appReloaded = true; },
        updateStatsDisplay() {}
    };
    const mockFavoritesManager = {
        reload() { favoritesReloaded = true; }
    };
    const mockErrorNotebookStore = {
        loadSnapshot() {
            notebookReloaded = true;
            return { events: [], lifecycle_updates: [] };
        }
    };

    const storage = createStorage({ theme: 'dark' });
    const manager = loadStorageManager(storage, {
        app: mockApp,
        favoritesManager: mockFavoritesManager,
        errorNotebookStore: mockErrorNotebookStore
    });

    manager.applyImportedData({
        schemaVersion: 1,
        data: {
            theme: 'light',
            favorites: JSON.stringify(['word:a::b']),
            ru_tr_error_notebook_v1: JSON.stringify({
                schema_version: 1,
                namespace: 'ru_tr_error_notebook_v1',
                events: [{ error_id: 'err-new' }],
                lifecycle_updates: []
            })
        }
    });

    assert.equal(appReloaded, true, 'app.reloadUserDataManagers must be invoked');
    assert.equal(favoritesReloaded, true, 'favoritesManager.reload must be invoked');
    assert.equal(notebookReloaded, true, 'errorNotebookStore snapshot must be refreshed');
});

test('rejects empty object {} and null attempts before any writes', () => {
    const initialStorage = createStorage({
        theme: 'dark',
        favorites: JSON.stringify(['word:keep::me'])
    });
    const manager = loadStorageManager(initialStorage);

    // 1. {} girdisi reddedilmeli
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    ru_tr_skill_progress_v1: "{}"
                }
            });
        },
        /Yanlış namespace yapısı: ru_tr_skill_progress_v1/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark', 'storage must not be modified');
    assert.equal(initialStorage.getItem('favorites'), JSON.stringify(['word:keep::me']));

    // 2. attempts: [null] girdisi reddedilmeli
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    ru_tr_skill_progress_v1: JSON.stringify({
                        schema_version: 1,
                        namespace: 'ru_tr_skill_progress_v1',
                        attempts: [null]
                    })
                }
            });
        },
        /Bozuk veri: ru_tr_skill_progress_v1\.attempts/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark', 'storage must not be modified');

    // 3. Error notebook {} girdisi reddedilmeli
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    ru_tr_error_notebook_v1: "{}"
                }
            });
        },
        /Yanlış namespace yapısı: ru_tr_error_notebook_v1/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark');

    // 4. Error notebook events: [null] girdisi reddedilmeli
    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    ru_tr_error_notebook_v1: JSON.stringify({
                        schema_version: 1,
                        namespace: 'ru_tr_error_notebook_v1',
                        events: [null],
                        lifecycle_updates: []
                    })
                }
            });
        },
        /Bozuk veri: ru_tr_error_notebook_v1\.events/
    );
    assert.equal(initialStorage.getItem('theme'), 'dark');
});

test('theme-only backup preserves favorites, stats, and SRS in both success and error paths', () => {
    const existingFavorites = JSON.stringify(['word:привет::selam']);
    const existingStats = JSON.stringify({
        totalCorrect: 10,
        totalWrong: 2,
        masteredWords: ['word:привет::selam'],
        wordProgress: { 'word:привет::selam': { correct: 10, wrong: 2 } }
    });
    const existingSrs = JSON.stringify({
        'word:привет::selam': { interval: 6, repetitions: 3, easeFactor: 2.5, dueDate: '2026-10-16' }
    });

    // Başarı yolu:
    const storageSuccess = createStorage({
        theme: 'light',
        favorites: existingFavorites,
        stats: existingStats,
        ru_tr_srs_data: existingSrs
    });
    const words = [{ id: 1, russian: 'привет', turkish: 'selam' }];
    const managerSuccess = loadStorageManager(storageSuccess, { WORDS: words });

    managerSuccess.applyImportedData({
        schemaVersion: 1,
        data: {
            theme: 'dark'
        }
    });

    assert.equal(storageSuccess.getItem('theme'), 'dark');
    assert.equal(storageSuccess.getItem('favorites'), existingFavorites, 'favorites must remain untouched');
    assert.equal(storageSuccess.getItem('stats'), existingStats, 'stats must remain untouched');
    assert.equal(storageSuccess.getItem('ru_tr_srs_data'), existingSrs, 'ru_tr_srs_data must remain untouched');

    // Hata yolu:
    const storageError = createStorage({
        theme: 'light',
        favorites: existingFavorites,
        stats: existingStats,
        ru_tr_srs_data: existingSrs
    });
    storageError.setItem = (key, value) => {
        if (key === 'theme' && value === 'dark') {
            throw new Error('Simulated write failure for theme');
        }
        createStorage().setItem(key, value);
    };
    const managerError = loadStorageManager(storageError, { WORDS: words });

    assert.throws(
        () => {
            managerError.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'dark'
                }
            });
        },
        /Yedek geri yüklenirken hata oluştu/
    );

    assert.equal(storageError.getItem('theme'), 'light');
    assert.equal(storageError.getItem('favorites'), existingFavorites, 'favorites must remain untouched on failure');
    assert.equal(storageError.getItem('stats'), existingStats, 'stats must remain untouched on failure');
    assert.equal(storageError.getItem('ru_tr_srs_data'), existingSrs, 'ru_tr_srs_data must remain untouched on failure');
});

test('migration failure when window.WORDS is populated triggers full rollback of touched keys', () => {
    const existingTheme = 'dark';
    const existingStats = JSON.stringify({
        totalCorrect: 1,
        totalWrong: 0,
        masteredWords: [],
        wordProgress: {}
    });
    const existingFavorites = JSON.stringify(['word:keep::this']);

    const storage = createStorage({
        theme: existingTheme,
        stats: existingStats,
        favorites: existingFavorites
    });

    const words = [{ id: 10, russian: 'привет', turkish: 'selam' }];

    let writeCount = 0;
    const originalSetItem = storage.setItem;
    storage.setItem = (key, value) => {
        // İlk direct write turunu geçir, migrateUserData sırasında stats yazarken hata fırlat
        if (key === 'stats') {
            writeCount++;
            if (writeCount === 2) {
                throw new Error('QuotaExceeded during migration step');
            }
        }
        originalSetItem(key, value);
    };

    const manager = loadStorageManager(storage, { WORDS: words });

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    stats: JSON.stringify({
                        totalCorrect: 50,
                        totalWrong: 2,
                        masteredWords: [10],
                        wordProgress: {}
                    })
                }
            });
        },
        /Yedek geri yüklenirken hata oluştu.*QuotaExceeded during migration step/
    );

    // Rollback kontrolü: theme ve stats eski hallerine döndürüldü
    assert.equal(storage.getItem('theme'), existingTheme);
    assert.equal(storage.getItem('stats'), existingStats);
    // Yedeğe dahil olmayan favorites kesinlikle değişmedi
    assert.equal(storage.getItem('favorites'), existingFavorites);
});

test('explicit error reporting when rollback itself fails', () => {
    const storage = createStorage({
        theme: 'dark'
    });

    const originalSetItem = storage.setItem;
    storage.setItem = (key, value) => {
        if (key === 'stats') {
            throw new Error('Initial write error');
        }
        if (key === 'theme' && value === 'dark') {
            throw new Error('Rollback failure on theme');
        }
        originalSetItem(key, value);
    };

    const manager = loadStorageManager(storage);

    assert.throws(
        () => {
            manager.applyImportedData({
                schemaVersion: 1,
                data: {
                    theme: 'light',
                    stats: JSON.stringify({
                        totalCorrect: 10
                    })
                }
            });
        },
        /geri alma \(rollback\) kısmen başarısız oldu: theme/
    );
});

test('real store and controller instances read history after successful import', () => {
    const learningStorage = createStorage();
    const env = {
        localStorage: learningStorage,
        console,
        WORDS: []
    };
    env.window = env;
    env.globalThis = env;

    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/error-notebook.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/learning-progress.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/grammar-progress.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/adaptive-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-timer.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-attempt-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-listening-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-listening-attempt-store.js'), 'utf8'), env);

    const sampleData = createSampleLearningData();
    env.storageManager.applyImportedData({
        schemaVersion: 1,
        exportedAt: '2026-10-10T10:00:00.000Z',
        data: sampleData
    });

    // 1. ErrorNotebookStore
    const errStore = new env.ErrorNotebookStore({ storage: learningStorage });
    const errors = errStore.getErrors();
    assert.equal(errors.length, 1);
    assert.equal(errors[0].error_id, 'err-1');

    // 2. LearningProgressStore
    const lpStore = new env.LearningProgressStore({ storage: learningStorage });
    const skillAttempts = lpStore.getSnapshot().attempts;
    assert.equal(skillAttempts.length, 1);
    assert.equal(skillAttempts[0].event_id, 'att-1');

    // 3. GrammarProgressStore
    const gpStore = new env.GrammarProgressStore({ storage: learningStorage });
    const grammarAttempts = gpStore.getAttempts();
    assert.equal(grammarAttempts.length, 1);
    assert.equal(grammarAttempts[0].event_id, 'g-att-1');

    // 4. SpeakingEventStore
    const spkStore = new env.SpeakingEventStore({ storage: learningStorage });
    const speakingEvents = spkStore.getSnapshot().events;
    assert.equal(speakingEvents.length, 1);
    assert.equal(speakingEvents[0].attempt_id, 'spk-att-1');

    // 5. AdaptiveSessionStore
    const adapStore = new env.AdaptiveSessionStore({ storage: learningStorage });
    const adapSession = adapStore.getSession('adap-1');
    assert.ok(adapSession);
    assert.equal(adapSession.session_id, 'adap-1');

    // 6. TrkiSessionStore
    const trkiStore = new env.TrkiSessionStore({ storage: learningStorage });
    const trkiSession = trkiStore.getSession('trki-1');
    assert.ok(trkiSession);
    assert.equal(trkiSession.session_id, 'trki-1');

    // 7. TrkiAttemptStore
    const trkiAttStore = new env.TrkiAttemptStore({ storage: learningStorage });
    const trkiAttempts = trkiAttStore.getSnapshot().attempts;
    assert.equal(trkiAttempts.length, 1);
    assert.equal(trkiAttempts[0].attempt_id, 'trki-att-1');

    // 8. TrkiListeningSessionStore
    const trkiListStore = new env.TrkiListeningSessionStore({ storage: learningStorage });
    const listSession = trkiListStore.getSession('list-sess-1');
    assert.ok(listSession);
    assert.equal(listSession.session_id, 'list-sess-1');

    // 9. TrkiListeningAttemptStore
    const trkiListAttStore = new env.TrkiListeningAttemptStore({ storage: learningStorage });
    const listAttempts = trkiListAttStore.getSnapshot().attempts;
    assert.equal(listAttempts.length, 1);
    assert.equal(listAttempts[0].attempt_id, 'list-att-1');
});

test('export preserves learning records even when text contains the substring blob: without dropping namespace', () => {
    const storage = createStorage({
        ru_tr_user_words: JSON.stringify([
            {
                id: 'usr-blob-1',
                russian: 'капля',
                turkish: 'damla',
                notes: 'Bu kelimede blob: substringi var ama URL değil.'
            }
        ]),
        ru_tr_speaking_events_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_speaking_events_v1',
            updated_at: '2026-10-10T10:00:00.000Z',
            events: [{
                attempt_id: 'spk-1',
                completed_at: '2026-10-10T10:00:00.000Z',
                targets: [],
                user_transcript: 'A sentence mentioning blob: as normal speech',
                audio_blob: 'fake-binary-data',
                temp_url: 'blob:https://app.test/temp-audio-123'
            }]
        })
    });
    const manager = loadStorageManager(storage);
    const snapshot = manager.createUserDataSnapshot();

    // 1. ru_tr_user_words ASLA atlanmadı
    assert.ok(snapshot.data.ru_tr_user_words, 'ru_tr_user_words must be included in export');
    const exportedUserWords = JSON.parse(snapshot.data.ru_tr_user_words);
    assert.equal(exportedUserWords[0].russian, 'капля');
    assert.equal(exportedUserWords[0].notes, 'Bu kelimede blob: substringi var ama URL değil.');

    // 2. ru_tr_speaking_events_v1 ASLA atlanmadı, etkinlik korundu
    assert.ok(snapshot.data.ru_tr_speaking_events_v1, 'ru_tr_speaking_events_v1 must be included in export');
    const exportedEvents = JSON.parse(snapshot.data.ru_tr_speaking_events_v1);
    assert.equal(exportedEvents.events.length, 1);
    assert.equal(exportedEvents.events[0].attempt_id, 'spk-1');
    assert.equal(exportedEvents.events[0].user_transcript, 'A sentence mentioning blob: as normal speech');

    // 3. Ancak ham ses alanları (audio_blob) ve blob URL (temp_url) yapısal olarak temizlendi
    assert.equal(exportedEvents.events[0].audio_blob, undefined);
    assert.equal(exportedEvents.events[0].temp_url, undefined);
});

test('regression: active store instances created before import reload and read new history through reloadActiveStores', () => {
    const storage = createStorage();
    const env = {
        localStorage: storage,
        console,
        WORDS: []
    };
    env.window = env;
    env.globalThis = env;

    // Load store definitions
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/error-notebook.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/learning-progress.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/grammar-progress.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-mode.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/adaptive-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-timer.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-attempt-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-listening-session-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/trki-listening-attempt-store.js'), 'utf8'), env);

    // Initial baseline data (History A)
    const initialData = createSampleLearningData();
    env.storageManager.applyImportedData({
        schemaVersion: 1,
        exportedAt: '2026-10-10T10:00:00.000Z',
        data: initialData
    });

    // 1. Import öncesinde gerçek store örneklerini oluştur
    const errStore = new env.ErrorNotebookStore({ storage });
    const lpStore = new env.LearningProgressStore({ storage });
    const gpStore = new env.GrammarProgressStore({ storage });
    const spkStore = new env.SpeakingEventStore({ storage });
    const adapStore = new env.AdaptiveSessionStore({ storage });
    const trkiStore = new env.TrkiSessionStore({ storage });
    const trkiAttStore = new env.TrkiAttemptStore({ storage });
    const trkiListStore = new env.TrkiListeningSessionStore({ storage });
    const trkiListAttStore = new env.TrkiListeningAttemptStore({ storage });

    env.errorNotebookStore = errStore;
    env.learningProgressStore = lpStore;
    env.grammarProgressStore = gpStore;
    env.speakingController = new env.SpeakingMode({ eventStore: spkStore });
    env.adaptiveSessionStore = adapStore;
    env.trkiSessionStore = trkiStore;
    env.trkiAttemptStore = trkiAttStore;
    env.trkiListeningSessionStore = trkiListStore;
    env.trkiListeningAttemptStore = trkiListAttStore;

    // Başlangıç durumunda History A kayıtlarının okunduğunu kontrol et
    assert.equal(errStore.getErrors()[0].error_id, 'err-1');
    assert.equal(lpStore.getSnapshot().attempts[0].event_id, 'att-1');
    assert.equal(gpStore.getAttempts()[0].event_id, 'g-att-1');
    assert.equal(spkStore.getSnapshot().events[0].attempt_id, 'spk-att-1');
    assert.ok(adapStore.getSession('adap-1'));
    assert.ok(trkiStore.getSession('trki-1'));
    assert.equal(trkiAttStore.getSnapshot().attempts[0].attempt_id, 'trki-att-1');
    assert.ok(trkiListStore.getSession('list-sess-1'));
    assert.equal(trkiListAttStore.getSnapshot().attempts[0].attempt_id, 'list-att-1');

    // 2. Farklı geçmiş (History B) içeren yedeği import et
    const historyB = {
        ...initialData,
        ru_tr_error_notebook_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_error_notebook_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            events: [{ error_id: 'err-history-B' }],
            lifecycle_updates: []
        }),
        ru_tr_skill_progress_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_skill_progress_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            attempts: [{
                event_id: 'att-history-B',
                lexical_unit_id: 'lex-B',
                exercise_type: 'typedRecall',
                skill: 'recall',
                result: 'correct'
            }],
            mastery: {}
        }),
        ru_tr_grammar_progress_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_grammar_progress_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            attempts: [{
                event_id: 'g-att-history-B',
                exercise_id: 'instrumental_case',
                result: 'correct'
            }]
        }),
        ru_tr_speaking_events_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_speaking_events_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            events: [{
                schema_version: 1,
                namespace: 'ru_tr_speaking_events_v1',
                event_id: 'speaking:event:B',
                attempt_id: 'spk-history-B',
                started_at: '2026-10-12T11:59:50.000Z',
                completed_at: '2026-10-12T12:00:00.000Z',
                skill: 'speaking',
                exercise_type: 'read_aloud',
                attempt_status: 'completed',
                targets: [{
                    lexical_unit_id: 'lex-B',
                    sense_id: 'sense:B',
                    target_surface: 'пока',
                    accepted_forms: ['пока']
                }],
                expected_text: 'пока',
                transcript_text: 'пока',
                transcript_state: 'final_result',
                recording: {
                    available: false,
                    mime_type: null,
                    duration_ms: 0,
                    stored: false,
                    uploaded: false,
                    retention: 'session_only'
                },
                evaluation_availability: 'transcript_observation',
                evaluation: {
                    transcript_observation: {
                        available: true,
                        evidence_scope: 'stt_final_transcript',
                        assertion_scope: 'transcript_alignment',
                        detection_method: 'deterministic',
                        verification_status: 'verified',
                        adaptive_eligible: false,
                        exercise_eligible: false,
                        observations: [{ kind: 'alignment', status: 'exact' }]
                    },
                    pronunciation: 'not_evaluated',
                    stress: 'not_evaluated',
                    fluency: 'not_evaluated',
                    overall: 'insufficient_evidence'
                }
            }]
        }),
        ru_tr_adaptive_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_adaptive_sessions_v1',
            active_session_id: 'adap-history-B',
            sessions: [{ session_id: 'adap-history-B', completed_items: [] }]
        }),
        ru_tr_trki_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_sessions_v1',
            active_session_id: 'trki-history-B',
            sessions: [{ session_id: 'trki-history-B', completed_items: [] }]
        }),
        ru_tr_trki_attempts_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_attempts_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            attempts: [{
                attempt_id: 'trki-att-history-B',
                session_id: 'trki-history-B',
                exercise_id: 'q-B',
                level: 'B1',
                section: 'reading',
                result: 'correct'
            }]
        }),
        ru_tr_trki_listening_sessions_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_sessions_v1',
            active_session_id: 'list-sess-history-B',
            sessions: [{
                session_id: 'list-sess-history-B',
                mode: 'study',
                level: 'B1',
                current_index: 1,
                planned_items: [{ item_id: 'item-B' }],
                completed_items: []
            }]
        }),
        ru_tr_trki_listening_attempts_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_trki_listening_attempts_v1',
            updated_at: '2026-10-12T12:00:00.000Z',
            attempts: [{
                attempt_id: 'list-att-history-B',
                session_id: 'list-sess-history-B',
                section: 'listening',
                level: 'B1',
                identity: { key: 'pkgB|1.0|tB|aB|qB' },
                result: 'correct'
            }]
        })
    };

    const importResult = env.storageManager.applyImportedData({
        schemaVersion: 1,
        exportedAt: '2026-10-12T12:00:00.000Z',
        data: historyB
    });

    assert.equal(importResult.success, true);
    assert.equal(importResult.reloaded, true);
    assert.equal(importResult.failedStores.length, 0);
    assert.ok(importResult.reloadedStores.includes('speakingController.eventStore'));

    // 3. Aynı örneklerin yeni geçmişi (History B) okuduğunu doğrula
    assert.equal(errStore.getErrors()[0].error_id, 'err-history-B');
    assert.equal(lpStore.getSnapshot().attempts[0].event_id, 'att-history-B');
    assert.equal(gpStore.getAttempts()[0].event_id, 'g-att-history-B');
    assert.equal(spkStore.getSnapshot().events[0].attempt_id, 'spk-history-B');
    assert.ok(adapStore.getSession('adap-history-B'));
    assert.equal(adapStore.getSession('adap-1'), null);
    assert.ok(trkiStore.getSession('trki-history-B'));
    assert.equal(trkiStore.getSession('trki-1'), null);
    assert.equal(trkiAttStore.getSnapshot().attempts[0].attempt_id, 'trki-att-history-B');
    assert.ok(trkiListStore.getSession('list-sess-history-B'));
    assert.equal(trkiListStore.getSession('list-sess-1'), null);
    assert.equal(trkiListAttStore.getSnapshot().attempts[0].attempt_id, 'list-att-history-B');
});

test('regression: store reload failure distinguishes storage success from reload failure and avoids unconditional success message', async () => {
    const storage = createStorage({
        theme: 'dark',
        favorites: JSON.stringify(['word:eski::fav'])
    });

    const statusUpdates = [];
    let reloadScheduled = false;

    const mockApp = {
        setSettingsStatus(message, type = 'info') {
            statusUpdates.push({ message, type });
        },
        async importUserData(file) {
            try {
                const result = await env.storageManager?.importUserDataBackup(file);
                if (result && result.reloaded === false) {
                    const failedNames = (result.failedStores || []).map(s => s.name).join(', ');
                    this.setSettingsStatus(`Резервная копия сохранена в хранилище, но некоторые компоненты не обновились (${failedNames || 'ошибка обновления'}). Приложение перезапускается для применения изменений.`, 'warning');
                    env.setTimeout(() => env.location.reload(), 500);
                    return result;
                }
                this.setSettingsStatus('Резервная копия восстановлена. Приложение перезапускается.', 'success');
                env.setTimeout(() => env.location.reload(), 500);
                return result;
            } catch (error) {
                this.setSettingsStatus('Не удалось прочитать файл резервной копии.', 'error');
                throw error;
            }
        }
    };

    const env = {
        localStorage: storage,
        console,
        WORDS: [],
        app: mockApp,
        setTimeout: (fn) => { reloadScheduled = true; },
        location: { reload: () => {} }
    };
    env.window = env;
    env.globalThis = env;

    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), env);

    // Kasıtlı olarak loadSnapshot() çağrısında hata fırlatan aktif bir store ekle
    env.errorNotebookStore = {
        loadSnapshot() {
            throw new Error('Simulated snapshot load error in memory');
        }
    };

    const filePayload = JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2026-10-12T12:00:00.000Z',
        data: {
            theme: 'light',
            favorites: JSON.stringify(['word:yeni::fav'])
        }
    });

    const mockFile = {
        text: async () => filePayload
    };

    // İçe aktarmayı çalıştır
    const result = await mockApp.importUserData(mockFile);

    // 1. Depolamaya yazma başarıyla tamamlanmıştır (veri depolamada güncellendi)
    assert.equal(storage.getItem('theme'), 'light');
    assert.equal(storage.getItem('favorites'), JSON.stringify(['word:yeni::fav']));

    // 2. Yenileme sonucu başarısızlığı ve hatalı store'u raporlar
    assert.equal(result.reloaded, false);
    assert.ok(result.failedStores.some(f => f.name === 'errorNotebookStore'));

    // 3. Koşulsuz başarı mesajı ASLA verilmedi
    const unconditionalSuccess = statusUpdates.find(s => s.type === 'success' || s.message.includes('Резервная копия восстановлена.'));
    assert.equal(unconditionalSuccess, undefined, 'Unconditional success message must NOT be shown when reload fails');

    // 4. Yenileme sorunu depolama hatası ('error') olarak gösterilmedi; depolamanın kaydedildiği 'warning' ile bildirildi
    const warningUpdate = statusUpdates.find(s => s.type === 'warning');
    assert.ok(warningUpdate, 'A warning status message must be presented to user');
    assert.ok(warningUpdate.message.includes('сохранена в хранилище'), 'Must indicate that storage write succeeded');
    assert.ok(warningUpdate.message.includes('errorNotebookStore'), 'Must name the failed store');

    // 5. Mevcut sayfa yenileme yolu tetiklendi
    assert.equal(reloadScheduled, true, 'Page reload must be scheduled');
});

test('regression: speakingController.eventStore reloads upon import and fails when wrong speakingMode name is used', () => {
    const storage = createStorage();
    const env = {
        localStorage: storage,
        console,
        WORDS: []
    };
    env.window = env;
    env.globalThis = env;

    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-store.js'), 'utf8'), env);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-mode.js'), 'utf8'), env);

    const oldSpeakingEvent = {
        schema_version: 1,
        namespace: 'ru_tr_speaking_events_v1',
        event_id: 'speaking:event:old',
        attempt_id: 'spk-old-attempt',
        started_at: '2026-10-10T10:00:00.000Z',
        completed_at: '2026-10-10T10:01:00.000Z',
        skill: 'speaking',
        exercise_type: 'read_aloud',
        attempt_status: 'completed',
        targets: [{
            lexical_unit_id: 'lex-1',
            sense_id: 'sense:1',
            target_surface: 'привет',
            accepted_forms: ['привет']
        }],
        expected_text: 'привет',
        transcript_text: 'привет',
        transcript_state: 'final_result',
        recording: {
            available: false,
            mime_type: null,
            duration_ms: 0,
            stored: false,
            uploaded: false,
            retention: 'session_only'
        },
        evaluation_availability: 'transcript_observation',
        evaluation: {
            transcript_observation: {
                available: true,
                evidence_scope: 'stt_final_transcript',
                assertion_scope: 'transcript_alignment',
                detection_method: 'deterministic',
                verification_status: 'verified',
                adaptive_eligible: false,
                exercise_eligible: false,
                observations: [{ kind: 'alignment', status: 'exact' }]
            },
            pronunciation: 'not_evaluated',
            stress: 'not_evaluated',
            fluency: 'not_evaluated',
            overall: 'insufficient_evidence'
        }
    };

    // 1. Import öncesinde speakingController.eventStore'u eski geçmişle oluştur
    storage.setItem('ru_tr_speaking_events_v1', JSON.stringify({
        schema_version: 1,
        namespace: 'ru_tr_speaking_events_v1',
        updated_at: '2026-10-10T10:01:00.000Z',
        events: [oldSpeakingEvent]
    }));

    const liveStoreInstance = new env.SpeakingEventStore({ storage });
    env.speakingController = new env.SpeakingMode({ eventStore: liveStoreInstance });

    assert.equal(env.speakingController.eventStore, liveStoreInstance);
    assert.equal(liveStoreInstance.getSnapshot().events[0].attempt_id, 'spk-old-attempt');

    // 2. Yeni geçmişi import et
    const newSpeakingEvent = {
        ...oldSpeakingEvent,
        event_id: 'speaking:event:new',
        attempt_id: 'spk-new-attempt',
        expected_text: 'пока',
        transcript_text: 'пока'
    };

    const importData = {
        schemaVersion: 1,
        exportedAt: '2026-10-12T12:00:00.000Z',
        data: {
            ru_tr_speaking_events_v1: JSON.stringify({
                schema_version: 1,
                namespace: 'ru_tr_speaking_events_v1',
                updated_at: '2026-10-12T12:00:00.000Z',
                events: [newSpeakingEvent]
            })
        }
    };

    const result = env.storageManager.applyImportedData(importData);
    assert.equal(result.success, true);
    assert.equal(result.reloaded, true);
    assert.ok(result.reloadedStores.includes('speakingController.eventStore'));

    // 3. Aynı store örneğinin yeni geçmişi gördüğünü doğrula
    assert.equal(liveStoreInstance.getSnapshot().events[0].attempt_id, 'spk-new-attempt');
    assert.equal(env.speakingController.eventStore.getSnapshot().events[0].attempt_id, 'spk-new-attempt');

    // 4. Test, yanlış speakingMode adı kullanıldığında başarısız olmalı:
    // İzole ortamda speakingController yerine kasıtlı olarak yanlış speakingMode adı kullanıldığında:
    const wrongStorage = createStorage({
        ru_tr_speaking_events_v1: JSON.stringify({
            schema_version: 1,
            namespace: 'ru_tr_speaking_events_v1',
            updated_at: '2026-10-10T10:01:00.000Z',
            events: [oldSpeakingEvent]
        })
    });
    const wrongEnv = {
        localStorage: wrongStorage,
        console,
        WORDS: []
    };
    wrongEnv.window = wrongEnv;
    wrongEnv.globalThis = wrongEnv;

    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/storage.js'), 'utf8'), wrongEnv);
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/speaking-store.js'), 'utf8'), wrongEnv);

    const wrongStoreInstance = new wrongEnv.SpeakingEventStore({ storage: wrongStorage });
    // Kasıtlı olarak yanlış isim speakingMode kullanılıyor:
    wrongEnv.speakingMode = { eventStore: wrongStoreInstance };
    delete wrongEnv.speakingController;

    const wrongResult = wrongEnv.storageManager.applyImportedData(importData);
    assert.equal(wrongResult.reloadedStores.includes('speakingController.eventStore'), false);
    assert.equal(wrongResult.reloadedStores.includes('speakingMode.eventStore'), false);

    // Yanlış isim kullanıldığında aynı store örneği yeni geçmişi göremez (eski geçmişte kalır):
    assert.equal(wrongStoreInstance.getSnapshot().events[0].attempt_id, 'spk-old-attempt');
    // Eğer bir kontrol yanlış speakingMode örneğinin yeni geçmişi okuduğunu beklerse, test başarısız olur:
    assert.throws(
        () => assert.equal(wrongStoreInstance.getSnapshot().events[0].attempt_id, 'spk-new-attempt'),
        /AssertionError/
    );
});
