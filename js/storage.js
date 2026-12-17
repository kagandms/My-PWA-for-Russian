/**
 * Kullanıcı verisi, kelime kimliği migrasyonu ve yedekleme yönetimi.
 */
class StorageManager {
    constructor(options = {}) {
        this.schemaVersion = 1;
        this.storage = options.storage || null;
        this.userDataKeys = [
            'favorites',
            'stats',
            'goals',
            'ru_tr_srs_data',
            'ru_tr_tracker_data',
            'ru_tr_study_selector',
            'ru_tr_user_words',
            'ru_tr_deleted_words',
            'ru_tr_hard_deleted_words',
            'ru_tr_speaking_events_v1',
            'ru_tr_speaking_mastery_v1',
            'ru_tr_error_notebook_v1',
            'ru_tr_skill_progress_v1',
            'ru_tr_grammar_progress_v1',
            'ru_tr_mastery_v1',
            'ru_tr_adaptive_sessions_v1',
            'ru_tr_trki_sessions_v1',
            'ru_tr_trki_attempts_v1',
            'ru_tr_trki_profile_v1',
            'ru_tr_trki_listening_sessions_v1',
            'ru_tr_trki_listening_attempts_v1',
            'ru_tr_sentence_attempts_v1',
            'ru_tr_conjunction_attempts_v1',
            'ru_tr_prefix_attempts_v1',
            'dailyWordsDate',
            'dailyWordsIds',
            'theme'
        ];
        this.isImporting = false;
    }

    getStorage() {
        if (this.storage) return this.storage;
        if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
        if (typeof localStorage !== 'undefined') return localStorage;
        return null;
    }

    canResolveWordKeys() {
        return Array.isArray(window.WORDS) && window.WORDS.length > 0;
    }

    normalizeText(value) {
        return String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
    }

    buildWordStorageKey(word) {
        const russian = this.normalizeText(word?.russian);
        const turkish = this.normalizeText(word?.turkish);
        if (!russian || !turkish) return '';
        return `word:${russian}::${turkish}`;
    }

    getWordById(wordId) {
        if (!this.canResolveWordKeys()) return null;
        return window.WORDS.find(word => String(word.id) === String(wordId)) || null;
    }

    getWordStorageKey(wordId) {
        if (typeof wordId === 'string' && wordId.startsWith('word:')) return wordId;
        if (wordId && typeof wordId === 'object') return this.buildWordStorageKey(wordId);

        const word = this.getWordById(wordId);
        if (word) return this.buildWordStorageKey(word);

        return String(wordId || '');
    }

    getWordKeyAliases(wordId) {
        const aliases = [
            this.getWordStorageKey(wordId),
            String(wordId)
        ];
        const numericId = Number(wordId);

        if (Number.isInteger(numericId)) aliases.push(numericId);

        return [...new Set(aliases.filter(Boolean))];
    }

    readJson(key, fallback) {
        try {
            const storage = this.getStorage();
            const rawValue = storage ? storage.getItem(key) : null;
            return rawValue ? JSON.parse(rawValue) : fallback;
        } catch (error) {
            console.error(`Storage read failed for ${key}`, error);
            return fallback;
        }
    }

    writeJson(key, value) {
        const storage = this.getStorage();
        if (storage) {
            storage.setItem(key, JSON.stringify(value));
        }
    }

    normalizeWordKeyList(keys) {
        if (!Array.isArray(keys)) return [];

        const normalizedKeys = keys
            .map(key => this.getWordStorageKey(key))
            .filter(Boolean);

        return [...new Set(normalizedKeys)];
    }

    normalizeWordRecordMap(recordMap) {
        if (!recordMap || typeof recordMap !== 'object' || Array.isArray(recordMap)) return {};

        return Object.entries(recordMap).reduce((normalizedMap, [rawKey, value]) => {
            const wordKey = this.getWordStorageKey(rawKey);
            if (!wordKey) return normalizedMap;

            normalizedMap[wordKey] = value;
            return normalizedMap;
        }, {});
    }

    normalizeProgressMap(progressMap) {
        if (!progressMap || typeof progressMap !== 'object' || Array.isArray(progressMap)) return {};

        return Object.entries(progressMap).reduce((normalizedMap, [rawKey, value]) => {
            const wordKey = this.getWordStorageKey(rawKey);
            if (!wordKey) return normalizedMap;

            const current = normalizedMap[wordKey] || { correct: 0, wrong: 0 };
            normalizedMap[wordKey] = {
                correct: current.correct + (Number(value?.correct) || 0),
                wrong: current.wrong + (Number(value?.wrong) || 0)
            };
            return normalizedMap;
        }, {});
    }

    normalizeStats(stats) {
        const defaults = {
            totalCorrect: 0,
            totalWrong: 0,
            masteredWords: [],
            wordProgress: {}
        };
        const safeStats = stats && typeof stats === 'object' ? stats : {};

        return {
            ...defaults,
            ...safeStats,
            masteredWords: this.normalizeWordKeyList(safeStats.masteredWords),
            wordProgress: this.normalizeProgressMap(safeStats.wordProgress)
        };
    }

    migrateUserData(targetKeys = null) {
        if (!this.canResolveWordKeys()) return;

        const shouldMigrate = key => !targetKeys || targetKeys.has(key);

        if (shouldMigrate('favorites')) {
            const favorites = this.readJson('favorites', null);
            if (favorites !== null) {
                this.writeJson('favorites', this.normalizeWordKeyList(favorites));
            }
        }
        if (shouldMigrate('stats')) {
            const stats = this.readJson('stats', null);
            if (stats !== null) {
                this.writeJson('stats', this.normalizeStats(stats));
            }
        }
        if (shouldMigrate('ru_tr_srs_data')) {
            const srsData = this.readJson('ru_tr_srs_data', null);
            if (srsData !== null) {
                this.writeJson('ru_tr_srs_data', this.normalizeWordRecordMap(srsData));
            }
        }
    }

    isRawAudioUrl(value) {
        if (typeof value !== 'string') return false;
        const trimmed = value.trim();
        return /^blob:/i.test(trimmed) || /^data:audio\//i.test(trimmed);
    }

    hasRawAudioContent(val, key = '') {
        const RAW_AUDIO_KEYS = new Set([
            'audio_blob',
            'blob',
            'file',
            'media_stream',
            'stream',
            'object_url',
            'upload_url',
            'raw_audio'
        ]);

        if (RAW_AUDIO_KEYS.has(key)) return true;
        if (typeof val === 'string') {
            return this.isRawAudioUrl(val);
        }
        if (val && typeof val === 'object') {
            for (const [childKey, childVal] of Object.entries(val)) {
                if (this.hasRawAudioContent(childVal, childKey)) return true;
            }
        }
        return false;
    }

    sanitizeDataForExport(data, key = '') {
        const RAW_AUDIO_KEYS = new Set([
            'audio_blob',
            'blob',
            'file',
            'media_stream',
            'stream',
            'object_url',
            'upload_url',
            'raw_audio'
        ]);

        if (RAW_AUDIO_KEYS.has(key)) {
            return undefined;
        }

        if (typeof data === 'string') {
            if (this.isRawAudioUrl(data)) {
                return undefined;
            }
            return data;
        }

        if (!data || typeof data !== 'object') {
            return data;
        }

        if (Array.isArray(data)) {
            return data
                .map(item => this.sanitizeDataForExport(item))
                .filter(item => item !== undefined);
        }

        const clean = {};
        for (const [childKey, childVal] of Object.entries(data)) {
            if (RAW_AUDIO_KEYS.has(childKey)) {
                continue;
            }
            const sanitizedChild = this.sanitizeDataForExport(childVal, childKey);
            if (sanitizedChild !== undefined) {
                clean[childKey] = sanitizedChild;
            }
        }
        return clean;
    }

    createUserDataSnapshot() {
        const storage = this.getStorage();
        const data = this.userDataKeys.reduce((snapshot, key) => {
            let value = storage ? storage.getItem(key) : null;
            if (value === null || value === undefined) return snapshot;

            // Direct check on primitive string values that are pure blob / data:audio URLs
            if (typeof value === 'string' && this.isRawAudioUrl(value)) {
                return snapshot;
            }

            let parsed = null;
            let wasJson = false;
            try {
                parsed = JSON.parse(value);
                wasJson = true;
            } catch (_) {
                // Not JSON (e.g. theme: 'dark', dailyWordsDate: '2026-10-10')
            }

            if (wasJson && parsed && typeof parsed === 'object') {
                // TRKI Listening oturumları: ham ses taşınamaz, yerel ses bağları 'awaiting_audio_reselection' olarak normalize edilir
                if (key === 'ru_tr_trki_listening_sessions_v1' && Array.isArray(parsed.sessions)) {
                    parsed.sessions.forEach(session => {
                        if (session && session.audio_bindings && typeof session.audio_bindings === 'object') {
                            Object.values(session.audio_bindings).forEach(binding => {
                                if (binding && binding.storage_mode === 'local_restricted') {
                                    binding.availability = 'awaiting_audio_reselection';
                                }
                            });
                        }
                    });
                }

                // Yapısal filtreleme: ham ses / geçici referansları yapısal olarak temizle,
                // metinde "blob:" geçtiği için bütün namespace'i sessizce atlama!
                const sanitized = this.sanitizeDataForExport(parsed);
                snapshot[key] = JSON.stringify(sanitized);
            } else {
                snapshot[key] = value;
            }

            return snapshot;
        }, {});

        const exportedAt = new Date().toISOString();
        return {
            schemaVersion: this.schemaVersion,
            exportedAt: exportedAt,
            wordCount: (typeof window !== 'undefined' && Array.isArray(window.WORDS)) ? window.WORDS.length : 0,
            data
        };
    }

    getBackupFileName() {
        const date = new Date().toISOString().slice(0, 10);
        return `ru-tr-pwa-backup-${date}.json`;
    }

    downloadUserDataBackup() {
        const snapshot = this.createUserDataSnapshot();
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
            type: 'application/json'
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = this.getBackupFileName();
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    readFileAsText(file) {
        if (file && typeof file.text === 'function') {
            return file.text();
        }
        return new Promise((resolve, reject) => {
            if (typeof FileReader === 'undefined') {
                return reject(new Error('FileReader desteklenmiyor.'));
            }
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(reader.error || new Error('Dosya okunamadı'));
            reader.readAsText(file);
        });
    }

    validateV1Namespace(key, parsed) {
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error(`Yanlış namespace yapısı: ${key} bir nesne olmalıdır.`);
        }
        if (parsed.namespace !== key) {
            throw new Error(`Yanlış namespace yapısı: ${key} zorunlu namespace alanı '${key}' olmalıdır, bulunan '${parsed.namespace}'`);
        }
        if (parsed.schema_version !== 1) {
            throw new Error(`Desteklenmeyen veri alanı sürümü: ${key} sürüm ${parsed.schema_version}`);
        }

        switch (key) {
            case 'ru_tr_sentence_attempts_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const attempt of parsed.attempts) {
                    if (!attempt || typeof attempt !== 'object' || Array.isArray(attempt)) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof attempt.attempt_id !== 'string' || !attempt.attempt_id.trim() ||
                        typeof attempt.exercise_id !== 'string' || !attempt.exercise_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.attempts kayıtlarında attempt_id ve exercise_id zorunludur.`);
                    }
                    if (attempt.is_fixture === true || attempt.exercise_id.startsWith('fixture:') || attempt.exercise_id.startsWith('candidate:')) {
                        throw new Error(`Bozuk veri: ${key}.attempts fixture veya aday içeremez.`);
                    }
                }
                break;
            }
            case 'ru_tr_conjunction_attempts_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const attempt of parsed.attempts) {
                    if (!attempt || typeof attempt !== 'object' || Array.isArray(attempt) ||
                        typeof attempt.attempt_id !== 'string' || !attempt.attempt_id.trim() ||
                        typeof attempt.exercise_id !== 'string' || !attempt.exercise_id.trim() ||
                        typeof attempt.content_version !== 'string' || !attempt.content_version.trim() ||
                        typeof attempt.selected_option_id !== 'string' ||
                        !['none', 'hint'].includes(attempt.assistance_level) ||
                        attempt.direction !== 'ru-cloze' ||
                        !['correct', 'incorrect', 'undetermined', 'skipped'].includes(attempt.outcome) ||
                        typeof attempt.timestamp !== 'string' || !attempt.timestamp.trim()) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    if (attempt.is_fixture === true || attempt.exercise_id.startsWith('fixture:') || attempt.exercise_id.startsWith('candidate:')) {
                        throw new Error(`Bozuk veri: ${key}.attempts fixture veya aday içeremez.`);
                    }
                }
                break;
            }
            case 'ru_tr_prefix_attempts_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const attempt of parsed.attempts) {
                    if (!attempt || typeof attempt !== 'object' || Array.isArray(attempt) ||
                        typeof attempt.attempt_id !== 'string' || !attempt.attempt_id.trim() ||
                        typeof attempt.exercise_id !== 'string' || !attempt.exercise_id.trim() ||
                        typeof attempt.content_version !== 'string' || !attempt.content_version.trim() ||
                        typeof attempt.selected_option_id !== 'string' ||
                        !['none', 'hint'].includes(attempt.assistance_level) ||
                        !['ru-cloze', 'tr-ru-meaning'].includes(attempt.direction) ||
                        !['correct', 'incorrect', 'undetermined', 'skipped'].includes(attempt.outcome) ||
                        typeof attempt.timestamp !== 'string' || !attempt.timestamp.trim()) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    if (attempt.is_fixture === true || attempt.exercise_id.startsWith('fixture:') || attempt.exercise_id.startsWith('candidate:')) {
                        throw new Error(`Bozuk veri: ${key}.attempts fixture veya aday içeremez.`);
                    }
                }
                break;
            }
            case 'ru_tr_error_notebook_v1': {
                if (!Array.isArray(parsed.events)) {
                    throw new Error(`Bozuk veri: ${key}.events zorunlu bir dizi olmalıdır.`);
                }
                for (const ev of parsed.events) {
                    if (!ev || typeof ev !== 'object' || Array.isArray(ev)) {
                        throw new Error(`Bozuk veri: ${key}.events geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof ev.error_id !== 'string' || !ev.error_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.events kayıtlarında error_id zorunludur.`);
                    }
                }
                if (!Array.isArray(parsed.lifecycle_updates)) {
                    throw new Error(`Bozuk veri: ${key}.lifecycle_updates zorunlu bir dizi olmalıdır.`);
                }
                for (const up of parsed.lifecycle_updates) {
                    if (!up || typeof up !== 'object' || Array.isArray(up)) {
                        throw new Error(`Bozuk veri: ${key}.lifecycle_updates geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof up.error_id !== 'string' || !up.error_id.trim() || typeof up.status !== 'string') {
                        throw new Error(`Bozuk veri: ${key}.lifecycle_updates kayıtlarında error_id ve status zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_skill_progress_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const att of parsed.attempts) {
                    if (!att || typeof att !== 'object' || Array.isArray(att)) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    const id = att.lexical_unit_id || att.id || att.event_id;
                    if (!id) {
                        throw new Error(`Bozuk veri: ${key}.attempts kayıtlarında kimlik zorunludur.`);
                    }
                }
                if (parsed.mastery !== undefined && (typeof parsed.mastery !== 'object' || parsed.mastery === null || Array.isArray(parsed.mastery))) {
                    throw new Error(`Bozuk veri: ${key}.mastery bir nesne olmalıdır.`);
                }
                break;
            }
            case 'ru_tr_grammar_progress_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const att of parsed.attempts) {
                    if (!att || typeof att !== 'object' || Array.isArray(att)) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    const id = att.exercise_id || att.rule_id || att.id || att.event_id;
                    if (!id) {
                        throw new Error(`Bozuk veri: ${key}.attempts kayıtlarında egzersiz kimliği zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_speaking_events_v1': {
                if (!Array.isArray(parsed.events)) {
                    throw new Error(`Bozuk veri: ${key}.events zorunlu bir dizi olmalıdır.`);
                }
                for (const ev of parsed.events) {
                    if (!ev || typeof ev !== 'object' || Array.isArray(ev)) {
                        throw new Error(`Bozuk veri: ${key}.events geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof ev.attempt_id !== 'string' || !ev.attempt_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.events kayıtlarında attempt_id zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_speaking_mastery_v1': {
                if (!parsed.lexical_mastery || typeof parsed.lexical_mastery !== 'object' || Array.isArray(parsed.lexical_mastery)) {
                    throw new Error(`Bozuk veri: ${key}.lexical_mastery bir nesne olmalıdır.`);
                }
                if (!parsed.sessions || typeof parsed.sessions !== 'object' || Array.isArray(parsed.sessions)) {
                    throw new Error(`Bozuk veri: ${key}.sessions bir nesne olmalıdır.`);
                }
                break;
            }
            case 'ru_tr_mastery_v1': {
                if (!parsed.records || typeof parsed.records !== 'object' || Array.isArray(parsed.records)) {
                    throw new Error(`Bozuk veri: ${key}.records bir nesne olmalıdır.`);
                }
                break;
            }
            case 'ru_tr_adaptive_sessions_v1': {
                if (!Array.isArray(parsed.sessions)) {
                    throw new Error(`Bozuk veri: ${key}.sessions zorunlu bir dizi olmalıdır.`);
                }
                for (const sess of parsed.sessions) {
                    if (!sess || typeof sess !== 'object' || Array.isArray(sess)) {
                        throw new Error(`Bozuk veri: ${key}.sessions geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof sess.session_id !== 'string' || !sess.session_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.sessions kayıtlarında session_id zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_trki_sessions_v1': {
                if (!Array.isArray(parsed.sessions)) {
                    throw new Error(`Bozuk veri: ${key}.sessions zorunlu bir dizi olmalıdır.`);
                }
                for (const sess of parsed.sessions) {
                    if (!sess || typeof sess !== 'object' || Array.isArray(sess)) {
                        throw new Error(`Bozuk veri: ${key}.sessions geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof sess.session_id !== 'string' || !sess.session_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.sessions kayıtlarında session_id zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_trki_attempts_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const att of parsed.attempts) {
                    if (!att || typeof att !== 'object' || Array.isArray(att)) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    const id = att.attempt_id || att.id;
                    if (!id) {
                        throw new Error(`Bozuk veri: ${key}.attempts kayıtlarında attempt_id zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_trki_profile_v1': {
                if (parsed.section_progress !== undefined && (typeof parsed.section_progress !== 'object' || parsed.section_progress === null || Array.isArray(parsed.section_progress))) {
                    throw new Error(`Bozuk veri: ${key}.section_progress bir nesne olmalıdır.`);
                }
                break;
            }
            case 'ru_tr_trki_listening_sessions_v1': {
                if (!Array.isArray(parsed.sessions)) {
                    throw new Error(`Bozuk veri: ${key}.sessions zorunlu bir dizi olmalıdır.`);
                }
                for (const sess of parsed.sessions) {
                    if (!sess || typeof sess !== 'object' || Array.isArray(sess)) {
                        throw new Error(`Bozuk veri: ${key}.sessions geçerli kayıtlar içermelidir.`);
                    }
                    if (typeof sess.session_id !== 'string' || !sess.session_id.trim()) {
                        throw new Error(`Bozuk veri: ${key}.sessions kayıtlarında session_id zorunludur.`);
                    }
                }
                break;
            }
            case 'ru_tr_trki_listening_attempts_v1': {
                if (!Array.isArray(parsed.attempts)) {
                    throw new Error(`Bozuk veri: ${key}.attempts zorunlu bir dizi olmalıdır.`);
                }
                for (const att of parsed.attempts) {
                    if (!att || typeof att !== 'object' || Array.isArray(att)) {
                        throw new Error(`Bozuk veri: ${key}.attempts geçerli kayıtlar içermelidir.`);
                    }
                    const id = att.attempt_id || att.id;
                    if (!id) {
                        throw new Error(`Bozuk veri: ${key}.attempts kayıtlarında attempt_id zorunludur.`);
                    }
                }
                break;
            }
        }
    }

    validateLegacyDataKey(key, parsed, rawValue) {
        if (key === 'theme' || key === 'dailyWordsDate') {
            if (typeof rawValue !== 'string' || !rawValue.trim()) {
                throw new Error(`Bozuk veri: ${key} metin tipinde olmalıdır.`);
            }
            return;
        }

        if (['favorites', 'dailyWordsIds', 'ru_tr_hard_deleted_words'].includes(key)) {
            if (!Array.isArray(parsed)) {
                throw new Error(`Bozuk veri: ${key} bir dizi olmalıdır.`);
            }
            for (const item of parsed) {
                if (item === null || item === undefined || (typeof item !== 'string' && typeof item !== 'number')) {
                    throw new Error(`Bozuk veri: ${key} geçerli kelime anahtarları içermelidir.`);
                }
            }
            return;
        }

        if (key === 'ru_tr_user_words') {
            if (!Array.isArray(parsed)) {
                throw new Error(`Bozuk veri: ${key} bir dizi olmalıdır.`);
            }
            for (const item of parsed) {
                if (!item || typeof item !== 'object' || Array.isArray(item)) {
                    throw new Error(`Bozuk veri: ${key} geçerli kelime nesneleri içermelidir.`);
                }
            }
            return;
        }

        if (key === 'ru_tr_deleted_words') {
            if (!Array.isArray(parsed)) {
                throw new Error(`Bozuk veri: ${key} bir dizi olmalıdır.`);
            }
            for (const item of parsed) {
                if (!item) {
                    throw new Error(`Bozuk veri: ${key} geçerli silinmiş kelime kayıtları içermelidir.`);
                }
            }
            return;
        }

        if (['stats', 'goals', 'ru_tr_srs_data', 'ru_tr_tracker_data', 'ru_tr_study_selector'].includes(key)) {
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                throw new Error(`Bozuk veri: ${key} bir nesne olmalıdır.`);
            }
            return;
        }
    }

    validateImportPayload(payload) {
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
            throw new Error('Yedek dosyası geçersiz.');
        }

        if ('schemaVersion' in payload) {
            const version = payload.schemaVersion;
            if (typeof version !== 'number' || version !== 1) {
                throw new Error(`Desteklenmeyen yedek sürümü: ${version}`);
            }
        }

        if (!payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
            throw new Error('Yedek verisi bulunamadı.');
        }

        for (const [key, value] of Object.entries(payload.data)) {
            if (!this.userDataKeys.includes(key)) {
                continue;
            }

            if (value === null || value === undefined) {
                throw new Error(`Bozuk veri: ${key} boş olamaz.`);
            }

            let parsed = null;
            if (typeof value === 'string') {
                if (key === 'theme' || key === 'dailyWordsDate') {
                    parsed = value;
                } else {
                    try {
                        parsed = JSON.parse(value);
                    } catch (e) {
                        throw new Error(`Bozuk veri: ${key} geçerli bir JSON içermiyor.`);
                    }
                }
            } else if (typeof value === 'object') {
                parsed = value;
            } else {
                throw new Error(`Bozuk veri: ${key} geçersiz veri tipine sahip.`);
            }

            if (this.hasRawAudioContent(parsed, key)) {
                throw new Error(`Desteklenmeyen ikili veya ses nesnesi bulundu: ${key}`);
            }

            if (key.endsWith('_v1')) {
                this.validateV1Namespace(key, parsed);
            } else {
                this.validateLegacyDataKey(key, parsed, value);
            }
        }
    }

    removeSentenceFixtureAttempts(payload) {
        const cleaned = JSON.parse(JSON.stringify(payload));
        const rawAttempts = cleaned.data?.ru_tr_sentence_attempts_v1;
        if (rawAttempts === undefined) return cleaned;
        const parsed = typeof rawAttempts === 'string' ? JSON.parse(rawAttempts) : rawAttempts;
        if (!parsed || !Array.isArray(parsed.attempts)) return cleaned;
        parsed.attempts = parsed.attempts.filter(attempt => (
            attempt && attempt.is_fixture !== true &&
            !String(attempt.exercise_id || '').startsWith('fixture:') &&
            !String(attempt.exercise_id || '').startsWith('candidate:')
        ));
        cleaned.data.ru_tr_sentence_attempts_v1 = typeof rawAttempts === 'string'
            ? JSON.stringify(parsed)
            : parsed;
        return cleaned;
    }

    applyImportedData(payload) {
        const importPayload = this.removeSentenceFixtureAttempts(payload);
        this.validateImportPayload(importPayload);

        this.isImporting = true;
        const storage = this.getStorage();
        if (!storage) {
            this.isImporting = false;
            throw new Error('Tarayıcı depolaması bulunamadı.');
        }

        const validEntries = Object.entries(importPayload.data)
            .filter(([key]) => this.userDataKeys.includes(key));

        const targetKeysToMigrate = new Set();
        for (const [key] of validEntries) {
            if (['favorites', 'stats', 'ru_tr_srs_data'].includes(key)) {
                targetKeysToMigrate.add(key);
            }
        }

        const previousValues = new Map();
        for (const [key] of validEntries) {
            previousValues.set(key, storage.getItem(key));
        }

        try {
            for (const [key, value] of validEntries) {
                let storageValue = typeof value === 'string' ? value : JSON.stringify(value);

                if (key === 'ru_tr_trki_listening_sessions_v1') {
                    try {
                        const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                        if (parsed && Array.isArray(parsed.sessions)) {
                            parsed.sessions.forEach(session => {
                                if (session && session.audio_bindings && typeof session.audio_bindings === 'object') {
                                    Object.values(session.audio_bindings).forEach(binding => {
                                        if (binding && binding.storage_mode === 'local_restricted') {
                                            binding.availability = 'awaiting_audio_reselection';
                                        }
                                    });
                                }
                            });
                            storageValue = JSON.stringify(parsed);
                        }
                    } catch (parseErr) {
                        console.warn('TRKI listening sessions audio normalization warning:', parseErr);
                    }
                }

                storage.setItem(key, storageValue);
            }

            this.migrateUserData(targetKeysToMigrate);
        } catch (error) {
            const rollbackFailures = [];
            for (const [key, prevValue] of previousValues.entries()) {
                try {
                    if (prevValue === null) {
                        storage.removeItem(key);
                    } else {
                        storage.setItem(key, prevValue);
                    }
                } catch (rollbackError) {
                    rollbackFailures.push({ key, error: rollbackError });
                    console.error(`Rollback failed for ${key}`, rollbackError);
                }
            }
            if (rollbackFailures.length > 0) {
                const failedKeys = rollbackFailures.map(f => f.key).join(', ');
                throw new Error(`Yedek geri yüklenirken hata oluştu ve geri alma (rollback) kısmen başarısız oldu: ${failedKeys}. Asıl hata: ${error?.message || error}`);
            }
            throw new Error(`Yedek geri yüklenirken hata oluştu: ${error?.message || error}`);
        } finally {
            this.isImporting = false;
        }

        const reloadResult = this.reloadActiveStores();

        return {
            success: true,
            storageUpdated: true,
            reloaded: reloadResult.reloaded,
            reloadedStores: reloadResult.reloadedStores,
            failedStores: reloadResult.failedStores
        };
    }

    reloadActiveStores() {
        const root = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null);
        if (!root) {
            return {
                success: true,
                reloaded: true,
                reloadedStores: [],
                failedStores: []
            };
        }

        const candidateTargets = [
            { name: 'errorNotebookStore', get: () => root.errorNotebookStore },
            { name: 'learningProgressStore', get: () => root.learningProgressStore },
            { name: 'grammarProgressStore', get: () => root.grammarProgressStore },
            { name: 'speakingController.eventStore', get: () => root.speakingController?.eventStore },
            { name: 'speakingMasteryReadModel', get: () => root.speakingMasteryReadModel },
            { name: 'adaptiveSessionStore', get: () => root.adaptiveSessionStore },
            { name: 'adaptiveMasteryReadModel', get: () => root.adaptiveMasteryReadModel },
            { name: 'trkiSessionStore', get: () => root.trkiSessionStore },
            { name: 'trkiAttemptStore', get: () => root.trkiAttemptStore },
            { name: 'trkiProfileStore', get: () => root.trkiProfileStore },
            { name: 'trkiListeningAttemptStore', get: () => root.trkiListeningAttemptStore },
            { name: 'trkiListeningSessionStore', get: () => root.trkiListeningSessionStore },
            { name: 'trkiListeningController.sessionStore', get: () => root.trkiListeningController?.sessionStore },
            { name: 'trkiListeningController.attemptStore', get: () => root.trkiListeningController?.attemptStore },
            { name: 'favoritesManager', get: () => root.favoritesManager, call: (m) => m?.reload?.() },
            { name: 'srsManager', get: () => root.srsManager, call: (m) => m?.reload?.() },
            { name: 'app.userDataManagers', get: () => root.app, call: (a) => a?.reloadUserDataManagers?.() },
            { name: 'app.statsDisplay', get: () => root.app, call: (a) => a?.updateStatsDisplay?.() },
            { name: 'goalsManager', get: () => root.goalsManager, call: (g) => g?.updateDisplay?.() }
        ];

        const reloadedStores = [];
        const failedStores = [];
        const seenInstances = new Set();

        for (const target of candidateTargets) {
            let instance = null;
            try {
                instance = target.get();
            } catch (err) {
                failedStores.push({ name: target.name, error: err });
                console.error(`Store access failed for ${target.name}:`, err);
                continue;
            }

            if (!instance) continue;
            if (seenInstances.has(instance) && !target.call) continue;
            if (!target.call) seenInstances.add(instance);

            try {
                if (typeof target.call === 'function') {
                    target.call(instance);
                } else if (typeof instance.reload === 'function') {
                    instance.reload();
                } else if (typeof instance.loadSnapshot === 'function') {
                    instance.snapshot = instance.loadSnapshot();
                }
                reloadedStores.push(target.name);
            } catch (err) {
                failedStores.push({ name: target.name, error: err });
                console.error(`Active store reload failed for ${target.name}:`, err);
            }
        }

        const isFullyReloaded = failedStores.length === 0;
        return {
            success: isFullyReloaded,
            reloaded: isFullyReloaded,
            reloadedStores,
            failedStores
        };
    }

    async importUserDataBackup(file) {
        const fileText = await this.readFileAsText(file);
        let payload;
        try {
            payload = JSON.parse(fileText);
        } catch (e) {
            throw new Error('Yedek dosyası bozuk JSON içeriyor.');
        }

        this.validateImportPayload(payload);
        return this.applyImportedData(payload);
    }

}

const defaultStorageManager = new StorageManager();
if (typeof window !== 'undefined') {
    window.storageManager = defaultStorageManager;
}
if (typeof globalThis !== 'undefined') {
    globalThis.storageManager = defaultStorageManager;
}
