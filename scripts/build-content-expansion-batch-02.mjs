import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRECTORY = 'data/content-coverage/expansion-batch-02-candidates';
const REPORT = 'docs/content-expansion-batch-02-review-2026-10-16.md';
const SEEDS = readJson(`${DIRECTORY}/authoring-seeds.v1.json`);
const TRKI_SEEDS = readJson(`${DIRECTORY}/trki-authoring-seeds.v1.json`);
const LEXICAL_SOURCES = readJson(`${DIRECTORY}/research-observations.v1.json`).sources;
const CONNECTOR_SOURCES = readJson(`${DIRECTORY}/conjunction-source-observations.v1.json`).sources;
const LEXICON = readJson('data/vocabulary/lexical-units.v1.json');
const REGISTRY = readJson('data/content-coverage/coverage-registry.v1.json');
const CONJUNCTIONS = readJson('data/conjunctions/conjunctions.v1.json');
const AUTHORED_SOURCE = 'src:expansion02:authored';
const FORMAT_SOURCE = 'src:official:pushkin-trki-overview';
const GUARD = Object.freeze({ verification_status: 'candidate', exercise_eligible: false });
const ORIGINAL = Object.freeze({ content_origin: 'original_authored', official_exam_question: false, source_text_reproduced: false });
const EXPECTED_GROWTH = { contrast: 3, cause: 0, result: 2, concession: 2, purpose: 2, condition: 2, 'addition-order': 3, 'example-summary': 3 };
const canonicalSenses = new Map(LEXICON.lexical_units.flatMap(unit => unit.senses.map(sense => [sense.sense_id, { unit, sense }])));
const coverageSenses = new Map(REGISTRY.units.flatMap(unit => unit.senses.map(sense => [sense.sense_id, sense])));

const lexicalReview = SEEDS.lexical_seeds.map(buildLexicalReview);
const sentences = SEEDS.lexical_seeds.map(buildSentence);
const speaking = sentences.map(buildSpeaking);
const conjunctions = SEEDS.conjunction_seeds.map(buildConjunction);
const passages = TRKI_SEEDS.passages.map(buildPassage);
const trki = passages.flatMap(passage => passage.questions).concat(buildTestQuestions('grammar'), buildTestQuestions('lexicon'));
const selection = buildSelection();
const catalog = buildSourceCatalog();
const outputs = {
    'selection-and-lexical-review.v1.json': artifact('lexical-selection-review', { entries: lexicalReview, selection }),
    'sentence-candidates.v1.json': artifact('sentence-practice-candidate-content', { direction_counts: { 'tr->ru': 30, 'ru->tr': 20 }, candidates: sentences }),
    'speaking-candidates.v1.json': artifact('speaking-read-aloud-candidate-content', { candidates: speaking }),
    'conjunction-candidates.v1.json': artifact('conjunction-candidate-content', { existing_distribution: selection.existing_conjunction_distribution, proposed_growth: EXPECTED_GROWTH, candidates: conjunctions }),
    'trki-candidates.v1.json': artifact('trki-study-candidate-content', { passages: passages.map(({ questions, ...passage }) => passage), exercises: trki }),
    'source-catalog.v1.json': artifact('candidate-source-catalog', { sources: catalog })
};
for (const [name, contents] of Object.entries(outputs)) writeOrCheck(`${DIRECTORY}/${name}`, serialize(contents));
writeOrCheck(REPORT, buildReviewReport());
process.stdout.write(JSON.stringify({ mode: process.argv.includes('--write') ? 'write' : 'check', counts: { meanings: lexicalReview.length, sentence: sentences.length, speaking: speaking.length, conjunction: conjunctions.length, reading: 10, grammar: 10, lexicon: 10 }, output_directory: DIRECTORY, report: REPORT }) + '\n');

function readJson(relativePath) { return JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), 'utf8')); }
function serialize(value) { return JSON.stringify(value, null, 2) + '\n'; }
function sha256(relativePath) { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relativePath))).digest('hex'); }
function tokens(text) { return text.trim().split(/\s+/u); }
function idNumber(value) { return String(value).padStart(2, '0'); }
function artifact(kind, fields) { return { schema_version: 1, artifact_type: kind, artifact_version: `expansion02-${kind}-v1`, ...GUARD, runtime_loaded: false, independent_human_review: false, ...fields }; }
function sourceFor(seed) { return LEXICAL_SOURCES.find(source => source.source_id === seed.source_id); }

function writeOrCheck(relativePath, contents) {
    const fullPath = path.join(ROOT, relativePath);
    if (!process.argv.includes('--write')) {
        assert.equal(fs.readFileSync(fullPath, 'utf8'), contents, `Stale candidate output: ${relativePath}`);
        return;
    }
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, contents);
}

function reviewMetadata(notes, remaining = 'Somut bağlam/anlam uyuşmazlığı saptanmadı; yayın kararı bekleniyor.') {
    return {
        reviewer_type: 'ai_editorial', independent_human_review: false,
        review_status: 'source_supported_candidate_review', review_notes_tr: notes,
        remaining_specific_issue_tr: remaining, owner_publication_decision: 'not_requested_in_this_task',
        publication_recommendation: remaining.startsWith('Somut') ? 'propose_study_after_owner_review' : 'hold_for_specific_review'
    };
}

function buildLexicalReview(seed) {
    const resolved = canonicalSenses.get(seed.sense_id);
    assert.equal(resolved?.unit.id, seed.lexical_unit_id, `Invalid identity ${seed.batch_id}`);
    for (const record of [resolved.unit, resolved.sense]) {
        assert.equal(record.verification_status, 'reviewed');
        assert.equal(record.exercise_eligible, true);
    }
    assert.ok(resolved.sense.definitions.includes(seed.target_meaning_tr));
    const prior = coverageSenses.get(seed.sense_id);
    assert.ok(prior && Object.values(prior.modes).every(mode => mode.target_usage.length === 0));
    assert.equal(sourceFor(seed)?.research_status, 'article_content_retrieved');
    return {
        batch_id: seed.batch_id, lexical_unit_id: seed.lexical_unit_id, sense_id: seed.sense_id,
        headword: seed.headword, target_meaning_tr: seed.target_meaning_tr,
        canonical_part_of_speech: 'unknown', entry_type: resolved.unit.entry_type,
        reviewed_part_of_speech: { value: seed.part_of_speech, status: 'source_supported_ai_editorial', source_id: seed.source_id },
        usage_claim_tr: seed.usage_claim_tr, source: sourceFor(seed),
        mode_suitability: { sentence: suitability(seed), speaking: suitability(seed), trki: { status: 'context_scoped_only_if_referenced', reason: 'Yalnız aşağıdaki özgün hedef/bağlam eşleşmeleri için incelenir; her moda dağıtım yok.' }, conjunctions: { status: 'unknown', reason: 'Bağlaç hedefi olarak incelenmedi.' } },
        prior_target_counts: Object.fromEntries(Object.entries(prior.modes).map(([mode, reference]) => [mode, reference.target_usage.length])),
        prior_context_counts: Object.fromEntries(Object.entries(prior.modes).map(([mode, reference]) => [mode, reference.context_usage.length])),
        review: reviewMetadata(seed.usage_claim_tr), ...GUARD
    };
}

function suitability(seed) {
    return { status: 'supported_for_this_authored_example', reviewer_type: 'ai_editorial', independent_human_review: false, reason: `${seed.usage_claim_tr} Hedef biçim bu örnekte ${seed.russian_surface_in_sentence}; bu karar sözlüğün tüm kullanımlarını onaylamaz.`, source_id: seed.source_id };
}

function buildSentence(seed, index) {
    const isRussianAnswer = seed.direction === 'tr->ru';
    const answer = isRussianAnswer ? seed.sentence_ru : seed.sentence_tr;
    const accepted = [tokens(answer), ...(seed.alternative_answer ? [tokens(seed.alternative_answer)] : [])];
    const distractors = pickDistractors(seed, answer);
    return {
        candidate_id: `expansion02-sentence:${idNumber(index + 1)}`, batch_id: seed.batch_id,
        lexical_unit_id: seed.lexical_unit_id, sense_id: seed.sense_id, target_meaning_tr: seed.target_meaning_tr,
        sentence_ru: seed.sentence_ru, sentence_tr: seed.sentence_tr, russian_surface_in_sentence: seed.russian_surface_in_sentence,
        direction: seed.direction, prompt: buildSentencePrompt(seed),
        ...(seed.prompt_context_tr ? { prompt_context_tr: seed.prompt_context_tr } : {}),
        target_tokens: tokens(answer), accepted_token_sequences: accepted, distractors,
        tile_inventory: tokens(answer).concat(distractors).map((token, number) => ({ tile_id: `expansion02-tile:${index + 1}:${number}`, token, source: number < tokens(answer).length ? 'target' : 'distractor' })),
        distractor_review: distractors.map(token => ({ token, reviewer_type: 'ai_editorial', decision: 'reject_for_translation', reason_tr: 'Bu ek zaman/sıklık ifadesi kaynak cümlede yok; çeviri eşdeğerliği kapsamındaki çeldiricidir, Rusça gramer teşhisi değildir.' })),
        ambiguity_handling: { type: 'reviewed_orders_with_undetermined_fallback', notes: 'Listelenmeyen muhtemel sıra gramer hatası sayılmaz; needs_review/undetermined yolu korunur.' + (seed.prompt_context_tr ? ' Açık bağlam: ' + seed.prompt_context_tr : '') },
        unlisted_answer_policy: 'needs_review', all_known_natural_orders_reviewed: false,
        answer_rationale_tr: `${seed.usage_claim_tr} Türkçe karşılık bu bağlam anlamına göre yazıldı; kabul edilen sıralar aynı taş envanterini kullanır.`,
        source_text_status: 'originally_authored_for_expansion02', shared_original_sentence_id: `expansion02-source-sentence:${idNumber(index + 1)}`,
        sources: [sourceFor(seed)], review: reviewMetadata(seed.usage_claim_tr), ...ORIGINAL, ...GUARD
    };
}

function buildSentencePrompt(seed) {
    if (seed.direction === 'ru->tr') return seed.sentence_ru;
    if (seed.prompt_context_tr) return `Bağlam: ${seed.prompt_context_tr}\n${seed.sentence_tr}`;
    return seed.sentence_tr;
}

function pickDistractors(seed, answer) {
    const pool = seed.direction === 'tr->ru' ? ['ежедневно', 'позавчера', 'никогда', 'ежегодно'] : ['dün', 'asla', 'daima', 'yarın'];
    return pool.filter(token => !tokens(answer).some(word => word.toLocaleLowerCase('tr-TR').replace(/[.,]/gu, '') === token)).slice(0, 2);
}

function buildSpeaking(sentence, index) {
    return {
        candidate_id: `expansion02-speaking:${idNumber(index + 1)}`, batch_id: sentence.batch_id,
        lexical_unit_id: sentence.lexical_unit_id, sense_id: sentence.sense_id, target_meaning_tr: sentence.target_meaning_tr,
        expected_text: sentence.sentence_ru, sentence_tr: sentence.sentence_tr, russian_surface_in_sentence: sentence.russian_surface_in_sentence,
        ...(sentence.prompt_context_tr ? { meaning_context_tr: sentence.prompt_context_tr } : {}),
        task_type: 'read_aloud', shared_source_sentence_id: sentence.candidate_id,
        shared_original_sentence_id: sentence.shared_original_sentence_id,
        source_text_status: sentence.source_text_status, sources: sentence.sources,
        response_contract: { kind: 'transcript_alignment_only', pronunciation: 'not_evaluated', grammar: 'not_evaluated', fluency: 'not_evaluated', mastery_eligible: false, raw_audio_persistence: false },
        answer_rationale_tr: 'Hedef yüzey, kimlik ve anlam ortak özgün kaynak cümleyle eşleşir. Transcript gözlemi telaffuz veya dilbilgisi puanı değildir.',
        review: reviewMetadata(`${sentence.russian_surface_in_sentence}: ${sentence.target_meaning_tr}. Ortak kaynak cümle ve ayrı read-aloud sözleşmesi kontrol edildi.`),
        ...ORIGINAL, ...GUARD
    };
}

function normalizeExpression(value) { return value.toLocaleLowerCase('ru-RU').replace(/,/gu, '').replace(/\s+/gu, ' ').trim(); }
function connectorSource(expression) { return CONNECTOR_SOURCES.find(source => normalizeExpression(source.expression) === normalizeExpression(expression)); }

function buildConjunction(seed, index) {
    const [groupId, expression, sentence, choices, accepted, meaning, usage, rationales] = seed;
    const group = CONJUNCTIONS.groups.find(item => item.id === groupId);
    const target = group.conjunctions.find(item => normalizeExpression(item.russian) === expression);
    assert.ok(target, `Unknown conjunction ${expression}`);
    const options = choices.map((text_ru, number) => ({ option_id: `option-${number + 1}`, text_ru }));
    const completed = accepted.map(number => ({ option_id: options[number].option_id, sentence_ru: sentence.replace('___', choices[number]), meaning_tr: meaning, nuance_tr: rationales[number], grammar_review: 'ai_editorial_no_mismatch_found', naturalness_review: 'ai_editorial_plausible_in_context' }));
    const linked = [...new Set([expression, ...accepted.map(number => normalizeExpression(choices[number]))])].map(connectorSource);
    assert.ok(linked.every(Boolean), `Missing expression-specific source for ${expression}`);
    return {
        candidate_id: `expansion02-conjunction:${idNumber(index + 1)}`, content_version: 'expansion02-candidate-v1',
        group_id: groupId, conjunction_id: target.conjunction_id,
        lexical_unit_id: target.lexical_unit_id, sense_id: target.sense_id, canonical_word_id: target.canonical_word_id,
        grammatical_type: target.grammatical_type, structure_case: target.structure_case,
        source_note_image: group.source_note_image, dictionary_status: target.dictionary_status,
        sentence_ru: sentence, options, accepted_option_ids: completed.map(answer => answer.option_id),
        completed_sentence_ru: completed[0].sentence_ru, accepted_completed_sentences: completed,
        meaning_tr: meaning, usage_note_tr: usage, answer_rationale_tr: usage,
        option_reviews: options.map((option, number) => ({ option_id: option.option_id, decision: accepted.includes(number) ? 'accept' : 'reject_in_this_context', rationale_tr: rationales[number] })),
        sources: linked, example_provenance: 'Original AI-assisted sentence; references support construction/meaning/punctuation only, no source example copied.',
        assessment_status: 'candidate', ambiguity_status: accepted.length > 1 ? 'multiple_valid_options_explicitly_accepted' : 'single_answer_editorial_review',
        review: reviewMetadata(usage), ...ORIGINAL, ...GUARD
    };
}

function lexicalReference(number, role) {
    const seed = SEEDS.lexical_seeds[number - 1];
    return { batch_id: seed.batch_id, lexical_unit_id: seed.lexical_unit_id, sense_id: seed.sense_id, role, usage: role, source_id: seed.source_id };
}

function buildPassage(seed) {
    const passageId = `expansion02-trki-passage:${idNumber(seed.number)}`;
    const contexts = seed.context_batch_numbers.map((number, index) => ({
        ...lexicalReference(number, 'context'), observed_surface: seed.context_surfaces[index], identity_assignment: 'explicit_editorial_link'
    }));
    return {
        passage_id: passageId, text: seed.text, meaning_tr: seed.meaning_tr,
        level: 'B1', level_basis: 'editorial_estimate_not_official_CEFR', format_scope: 'short Study microtext; not an official exam-length passage',
        lexical_references: contexts, source_reference: authoredReference(`passages/${seed.number}`),
        sources: seed.context_batch_numbers.map(number => sourceFor(SEEDS.lexical_seeds[number - 1])),
        review: reviewMetadata('Sorular yalnız açık metin bilgisini ölçer; kelimenin metinde bulunması sözcük anlamı ölçümü değildir.'),
        ...ORIGINAL, ...GUARD,
        questions: seed.questions.map(question => buildReadingQuestion({ question, seed, passageId, contexts }))
    };
}

function buildReadingQuestion({ question, seed, passageId, contexts }) {
    const identity = `expansion02-trki-reading:${idNumber(seed.number)}-q${question.number}`;
    return {
        ...baseTrkiQuestion({ identity, section: 'reading', question }),
        passage: seed.text, passage_meaning_tr: seed.meaning_tr,
        passage_alignment: { passage_id: passageId, paragraph_ids: ['paragraph-1'] },
        reading_answer_support: { original_text_span: question.answer_support_span, explanation_tr: question.rationale_tr },
        target_references: [], context_references: contexts,
        lexical_measurement: 'reading comprehension; context occurrence is not evidence of lexical mastery',
        language_sources: seed.context_batch_numbers.map(number => sourceFor(SEEDS.lexical_seeds[number - 1])),
        skill_target: 'read explicit details, purpose, sequence or reference from an original microtext'
    };
}

function buildTestQuestions(section) {
    return TRKI_SEEDS[section].map(([batchNumber, prompt, options, rationales], index) => {
        const identity = `expansion02-trki-${section}:${idNumber(index + 1)}`;
        const seed = SEEDS.lexical_seeds[batchNumber - 1];
        const question = { prompt, options, accepted_option_indices: [0], rationale_tr: rationales[0], option_rationales_tr: rationales };
        return {
            ...baseTrkiQuestion({ identity, section, question }),
            lexical_unit_id: seed.lexical_unit_id, sense_id: seed.sense_id, batch_id: seed.batch_id,
            target_meaning_tr: seed.target_meaning_tr, target_references: [lexicalReference(batchNumber, 'target')], context_references: [],
            language_sources: [sourceFor(seed)], skill_target: section === 'grammar' ? seed.usage_claim_tr : `Lexical meaning in the stated context: ${seed.target_meaning_tr}`
        };
    });
}

function baseTrkiQuestion({ identity, section, question }) {
    return {
        candidate_id: identity, exercise_id: identity, content_version: 'expansion02-candidate-v1',
        level: 'B1', level_basis: 'editorial_estimate_not_official_CEFR', section, exercise_type: 'multiple_choice',
        prompt: question.prompt, options: question.options,
        answer_key: { option_index: question.accepted_option_indices[0], accepted_option_indices: question.accepted_option_indices },
        answer_explanation: question.rationale_tr,
        option_reviews: question.options.map((text, index) => ({ option_index: index, text, decision: question.accepted_option_indices.includes(index) ? 'accept' : 'reject_in_this_context', rationale_tr: question.option_rationales_tr[index] })),
        source_reference: authoredReference(`questions/${identity}`),
        source_basis: [{ source_id: FORMAT_SOURCE, claim: 'Official subtest names and everyday sociocultural skill domains only. Original multiple-choice micro-practice; no official item or answer key copied.' }],
        independent_linguistic_review: false, independent_human_review: false,
        review_status: 'ai_editorial_candidate_pending_owner_decision', review: reviewMetadata(question.rationale_tr),
        scoring: { mode: 'practice_only', points: 0 }, score: null, objective_scoreable: false,
        study_design: 'unscored_practice_only_if_later_published', exam_eligible: false, mastery_eligible: false,
        error_notebook_eligible: false, adaptive_eligible: false, ...ORIGINAL, ...GUARD
    };
}

function authoredReference(locator) { return { source_id: AUTHORED_SOURCE, document_id: 'doc:expansion02:original-content', version: 'expansion02-original-v1', locator }; }

function buildSourceCatalog() {
    const official = readJson('data/trki/source-catalog.v1.json').sources.find(source => source.source_id === FORMAT_SOURCE);
    return [
        ...[...LEXICAL_SOURCES, ...CONNECTOR_SOURCES].map(source => ({ ...source,
            document_id: `doc:${source.source_id}`, version: 'access-2026-10-14', publisher: source.institution,
            license: source.license_status, provenance_status: 'candidate'
        })),
        { ...official, usage_role: 'five subtests and everyday communication domains only; not proof of item CEFR calibration or exact task length', checked_on: '2026-10-14', redistribution: 'metadata and link only; no redistribution permission established' },
        { source_id: AUTHORED_SOURCE, document_id: 'doc:expansion02:original-content', version: 'expansion02-original-v1', title: 'Original expansion02 authoring seeds', publisher: 'Ru-Tr AI-assisted candidate authoring', source_type: 'original_authored', license: 'project-original candidate; no publication permission in this task', provenance_status: 'candidate', source_paths: [`${DIRECTORY}/authoring-seeds.v1.json`, `${DIRECTORY}/trki-authoring-seeds.v1.json`], source_sha256: { lexical_and_conjunction: sha256(`${DIRECTORY}/authoring-seeds.v1.json`), trki: sha256(`${DIRECTORY}/trki-authoring-seeds.v1.json`) }, independent_human_review: false }
    ];
}

function buildSelection() {
    const before = Object.fromEntries(CONJUNCTIONS.groups.map(group => [group.id, CONJUNCTIONS.exercises.filter(exercise => exercise.group_id === group.id).length]));
    assert.equal(CONJUNCTIONS.groups.reduce((sum, group) => sum + group.conjunctions.length, 0), 45);
    assert.equal(CONJUNCTIONS.exercises.length, 7);
    for (const [group, count] of Object.entries(EXPECTED_GROWTH)) assert.equal(before[group] + count, 3);
    return {
        selection_policy: '50 explicit reviewed canonical identity pairs with zero existing identity-bound target references; example-scoped suitability reviewed separately',
        requested_meanings: 50, selected_meanings: lexicalReview.length, shortage: 0,
        needs_review_included: false, surfaces_used_to_generate_identity: false,
        existing_conjunction_distribution: before, hypothetical_combined_distribution: Object.fromEntries(Object.keys(before).map(group => [group, 3])),
        excluded_during_research: [{ headword: 'Восхищаться', sense_id: 'sense:213ec5905cee3126830b', reason: 'Retrieved results primarily described the noun восхищение or perfective восхититься; not accepted as evidence for this distinct imperfective verb. Replaced with separately sourced Находиться.' }],
        source_artifacts: ['data/vocabulary/lexical-units.v1.json', 'data/content-coverage/coverage-registry.v1.json', 'data/conjunctions/conjunctions.v1.json'].map(sourcePath => ({ path: sourcePath, version: readJson(sourcePath).artifact_version || readJson(sourcePath).content_version || readJson(sourcePath).import_batch_id, sha256: sha256(sourcePath) }))
    };
}

function buildReviewReport() {
    return [...reviewIntroduction(), ...reviewDecisions(), ...reviewContent(), ...reviewFooter()].join('\n');
}

function reviewIntroduction() {
    return [
        '# Bağlaç ve sözlük genişletme — batch 02 aday incelemesi',
        '', 'İlk kaynak araştırması 2026-10-14; paket tamamlama 2026-10-16. Yalnız aday teslimi: yayın/deploy yetkisi yok. Tüm yeni içerik candidate / exercise_eligible:false. AI editoryal değerlendirme insan veya bağımsız uzman onayı değildir.',
        '', '## Sayımlar ve sözleşmeler', '',
        '147 alıştırma adayı: 17 Bağlaç + 50 Cümle Kurma (30 TR→RU, 20 RU→TR) + 50 Speaking + 10 Reading + 10 Grammar + 10 Lexicon. Reading için 5 özgün kısa metin var. Yeni anlam sayısı 50, eksik 0. Bu sayılar yayın havuzlarına eklenmedi.',
        '', table(['Grup', 'Mevcut', 'Yeni aday', 'Onaylanırsa toplam'], Object.entries(selection.existing_conjunction_distribution).map(([group, count]) => [group, count, EXPECTED_GROWTH[group], 3])),
        '', 'Mevcut sözlükte part_of_speech yok; entry_type tür sayılmadı. Canonical part_of_speech unknown kaldı. Ayrı metadata yalnız maddeye özgü kaynakla desteklenen tür/kullanım ve bu özgün bağlamın mod uygunluğunu kaydeder. Global sicil uygunluğu yükseltilmedi; needs_review birim/anlam seçilmedi. Önceki hedef kullanımı tüm dört modda 0 olan kimlikler seçildi; yüzeyin başka metinlerde hiç geçmediği iddia edilmez.',
        '', '## Kaynak ve lisans sınırları', '',
        'Her dil kaynağı aşağıda maddeye bağlıdır. Kaynaklar anlam, tür, çekim/yönetim ve noktalama kanıtıdır; yeni cümleleri onayladıkları iddia edilmez. Türkçe hedef anlam mevcut sözlükten, bağlamsal çeviri AI editoryal değerlendirmeden gelir; bağımsız iki dilli doğrulama yok. Gramota doğrudan sayfa isteklerinde 403/429 görülebildi; web aracının döndürdüğü sözlük madde metinleri incelendi. Erişilen madde içeriği ile yalnız bağlantı bulunması ayrı tutuldu. Üçüncü taraf örnek cümleleri aktarılmadı; açık yeniden dağıtım izni saptanmadı.',
        '', `[Puşkin Enstitüsü](https://www.pushkin.institute/certificates/trki/) yalnız beş alt test ve günlük/sosyokültürel beceri alanlarını destekler. B1 editoryal öneridir; mikro-metinler resmî sınav uzunluğunda değildir. Güncel B1 PDF bağlantısı araçta açılamadı; PDF'den soru/şık/anahtar aktarılmadı ve ayrıntılı resmî MCQ biçimi doğrulaması iddia edilmedi.`,
    ];
}

function reviewDecisions() {
    return [
        '', '### Somut bekleyen kararlar', '',
        '- Bağlaç 15 ilk taslakta а именно alternatifini de içeriyordu. Açıklayıcı listenin kapsamı ve noktalaması farklı bir soru oluşturduğundan bu seçenek çıkarıldı; kullanım ve çeviri в частности örneklemesine sabitlendi. Diğer beş soruda birden fazla doğal seçenek kabul ediliyor.',
        '- Cümle/Speaking 23: булочка küçük hamur işidir; kuru üzümlü çörek bağlamı seçildi. Görsel veya daha yerelleştirilmiş karşılık isteği varsa bu bir sunum tercihidir; saptanmış cevap hatası değil.',
        '- Cümle/Speaking 46: вслух duyulabilir okumadır; mevcut sözlüğün yüksek sesle karşılığı korunur, bağırma veya ses şiddeti/telaffuz ölçümü iddiası yoktur. Sesli gibi daha nötr bir karşılık istenirse yeni taş envanteri ayrıca incelenmelidir.',
        '- Kaynak taramasında Восхищаться seçilmedi: isim veya farklı görünüşteki fiilden tür/yönetim kanıtı aktarılmadı. Находиться ayrı kaynakla onun yerine seçildi; seçilen 50 için sayı açığı yok.',
        '- с целью kalıbının özellikle adlaştırma/mastar tercihi bu batch içinde karara bağlanmadı; yeni amaç sorusu в целях + genitif ile kuruldu. Tüm 45 ifadenin yeni kapsamla onaylandığı iddia edilmez.',
        '- Tüm yeni alıştırmalar için sahip yayın kararı bekleniyor. Bu ortak onay kapısı aşağıdaki somut madde sorunlarından ayrıdır. CEFR ve çeldirici zorluğu kalibre edilmedi; özellikle yalın tür/uyum soruları B1 için kolay olabilir.',
    ];
}

function reviewContent() {
    return [
        '', '## 50 anlam: kimlik, kaynak, tür ve bağlam', '',
        table(['Batch / kimlikler', 'Anlam / tür / kaynak iddiası', 'RU / TR', 'Kaynak'], lexicalReview.map((entry, index) => [entry.batch_id + '<br>' + entry.lexical_unit_id + '<br>' + entry.sense_id, entry.headword + ' — ' + entry.target_meaning_tr + '<br>' + entry.reviewed_part_of_speech.value + '<br>' + entry.usage_claim_tr, sentences[index].sentence_ru + '<br>' + sentences[index].sentence_tr + (sentences[index].prompt_context_tr ? '<br>Açık bağlam: ' + sentences[index].prompt_context_tr : ''), link(entry.source)])),
        '', '## Bağlaç soruları (17)', '',
        ...conjunctions.flatMap(renderConjunction),
        '', '## Cümle Kurma / Speaking: madde bazlı 100 karar', '',
        table(['Aday', 'İnceleme / cevap / alternatif', 'Somut kalan nokta', 'Karar'], sentences.flatMap((sentence, index) => [
            [sentence.candidate_id, sentence.review.review_notes_tr + '<br>Yön: ' + sentence.direction + '<br>Kabul edilen sıra: ' + sentence.accepted_token_sequences.map(sequence => sequence.join(' ')).join(' / ') + '<br>Çeldiriciler: ' + sentence.distractors.join(', ') + '; yalnız kaynakta olmayan anlam eklerler. Kaynak: ' + link(sentence.sources[0]), sentence.review.remaining_specific_issue_tr, sentence.review.publication_recommendation],
            [speaking[index].candidate_id, speaking[index].review.review_notes_tr + '<br>Read-aloud: ' + speaking[index].expected_text + '<br>Aynı özgün cümle; transcript_alignment_only; kaynak: ' + link(sentence.sources[0]), speaking[index].review.remaining_specific_issue_tr, speaking[index].review.publication_recommendation]
        ])),
        '', '## Reading mikro-metinleri (5) ve soruları (10)', '', ...passages.flatMap(renderPassage),
        '', '## Grammar / Lexicon (20)', '', ...trki.filter(question => question.section !== 'reading').flatMap(renderQuestion),
    ];
}

function reviewFooter() {
    return [
        '', '## TRKI / yayın sınırı', '',
        '30 yeni soru candidate, exercise_eligible:false, scoring.mode:practice_only, points:0, score:null, objective_scoreable:false, exam_eligible:false, mastery_eligible:false olarak tasarlandı. Özgün kaynak kataloğu yalnız bu aday klasöründedir. Mevcut repository/validator ve controller testleriyle Study kuyruğu ve puansız attempt yolu izole edilir; gerçek kullanıcı verisine yazılmaz. Runtime havuzuna, Service Worker listesine veya backup kapsamına eklenmez.',
        '', '## Yeniden üretim ve kontrol', '',
        '```sh', 'node scripts/build-content-expansion-batch-02.mjs --write', 'node scripts/build-content-expansion-batch-02.mjs --check', 'node --test tests/content-expansion-batch-02.test.js', 'git diff --check', '```',
        '', 'Kaynak authoring-seeds dosyaları açık kimlikler içerir; üretici bu kimlikleri sözlük ve sicille doğrular, yüzey benzerliğinden sense_id üretmez. Teknik kontroller dilsel doğruluğun kanıtı değildir. Doğrulama sonuçları ayrı teslim notunda kaydedilir.', ''
    ];
}

function link(source) { return `[${source.source_id}](${source.url})`; }
function table(headers, rows) { return ['| ' + headers.join(' | ') + ' |', '| ' + headers.map(() => '---').join(' | ') + ' |', ...rows.map(row => '| ' + row.map(cell => String(cell).replace(/\|/gu, '\\|').replace(/\n/gu, '<br>')).join(' | ') + ' |')].join('\n'); }

function renderConjunction(exercise) {
    return [
        `### ${exercise.candidate_id} — ${exercise.group_id}`, '', exercise.sentence_ru, '',
        `Tür / yapı: ${exercise.grammatical_type}; ${exercise.structure_case}. Mevcut ifade kimliği: ${exercise.conjunction_id}. Sözlük: ${exercise.dictionary_status}; eksik kimlik tahmin edilmedi.`, '',
        table(['Seçenek', 'Cümle / karar', 'Gerekçe'], exercise.options.map(option => {
            const completed = exercise.accepted_completed_sentences.find(answer => answer.option_id === option.option_id);
            return [option.text_ru, completed ? completed.sentence_ru : 'Bu bağlamda kabul dışı', exercise.option_reviews.find(review => review.option_id === option.option_id).rationale_tr];
        })), '', `TR: ${exercise.meaning_tr}`, '', `Kullanım: ${exercise.usage_note_tr}`, '',
        'Kaynaklar: ' + exercise.sources.map(link).join('; '), '',
        `İnceleme: ${exercise.review.review_notes_tr} Kalan: ${exercise.review.remaining_specific_issue_tr} Karar: ${exercise.review.publication_recommendation}.`, ''
    ];
}

function renderPassage(passage) {
    return [`### ${passage.passage_id}`, '', passage.text, '', passage.meaning_tr, '',
        'Açık context kimlikleri: ' + passage.lexical_references.map(reference => `${reference.batch_id} / ${reference.lexical_unit_id} / ${reference.sense_id}`).join('; '), '',
        'Dil kaynakları: ' + passage.sources.map(link).join('; '), '', ...passage.questions.flatMap(renderQuestion)];
}

function renderQuestion(question) {
    return [`#### ${question.candidate_id}`, '', question.prompt, '',
        table(['Seçenek', 'Karar', 'Gerekçe'], question.option_reviews.map(review => [review.text, review.decision, review.rationale_tr])), '',
        'Cevap gerekçesi: ' + question.answer_explanation, '',
        'Hedef: ' + (question.target_references.map(reference => reference.sense_id).join(', ') || 'yok; Reading context, sözcük anlamı/mastery ölçümü değil') + '. Kaynaklar: ' + question.language_sources.map(link).join('; '), '',
        `Kalan: ${question.review.remaining_specific_issue_tr} Karar: ${question.review.publication_recommendation}.`, ''];
}
