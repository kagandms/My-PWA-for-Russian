import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createLexicalIndex } from '../lib/content-coverage/registry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PILOT_PATH = 'data/content-coverage/pilot-selection.v1.json';
const LEXICON_PATH = 'data/vocabulary/lexical-units.v1.json';
const OUTPUT = 'data/content-coverage/candidates';
const TASK_SOURCE = 'src:trki-format-pushkin-2026';
const AUTHORING_SOURCE = 'src:authoring-and-lexical-review';
const COLLEGE_CONTEXT_SOURCE = {
    source_id: 'src:gramota:context-kolledzh', institution: 'Gramota.ru',
    title: 'колледж — Большой толковый словарь / метасловарь', url: 'https://gramota.ru/meta/kolledzh',
    source_type: 'dictionary_entry', source_role: 'context-language review only; no lexical identity assignment',
    usage_role: 'explains country-dependent institution meaning; does not validate the Turkish institutional translation',
    observed_claim: 'The entry distinguishes educational institutions in Russia from English-speaking-country usage; the original sentence does not state a country.',
    license_status: 'reference-only; no open redistribution license identified', redistribution: 'link and paraphrased claim metadata only', accessed_on: '2026-10-14'
};
const lexicalPilot = readJson(PILOT_PATH);
const lexicon = readJson(LEXICON_PATH);
const index = createLexicalIndex(lexicon);
const lexicalEntries = lexicalPilot.entries.map(enrichLexicalEntry);

const sentenceSeeds = [
    ['pilot-01','tr->ru','Geçici çözüm, binanın yeniden açılmasına kadar çalışmamıza yardımcı olacak.','Временное решение поможет нам работать до повторного открытия здания.','Geçici çözüm, binanın yeniden açılmasına kadar çalışmamıza yardımcı olacak.',['Временное решение поможет нам работать до повторного открытия здания.'],['долгое','вчера']],
    ['pilot-02','tr->ru','Kız kardeşim bu yıl şehirdeki bir kolejde okuyor.','Моя сестра в этом году учится в городском колледже.','Kız kardeşim bu yıl şehirdeki bir kolejde okuyor.',['Моя сестра в этом году учится в городском колледже.'],['учит','новом']],
    ['pilot-03','tr->ru','Deniz şu sıralar araba kullanmayı öğreniyor.','Дениз сейчас учится водить машину.','Deniz şu sıralar araba kullanmayı öğreniyor.',['Дениз сейчас учится водить машину.'],['ездит','водит']],
    ['pilot-04','tr->ru','İlya yazın ekmek pişirmeyi öğrendi.','Илья летом научился печь хлеб.','İlya yazın ekmek pişirmeyi öğrendi.',['Илья летом научился печь хлеб.'],['учился','печёт']],
    ['pilot-05','tr->ru','Timur hafta sonları özel ders vererek para kazanıyor.','По выходным Тимур зарабатывает частными уроками.','Timur hafta sonları özel ders vererek para kazanıyor.',['По выходным Тимур зарабатывает частными уроками.'],['теряет','регулярными']],
    ['pilot-06','tr->ru','Artem yaz stajında ilk maaşını kazandı.','На летней стажировке Артём заработал первую зарплату.','Artem yaz stajında ilk maaşını kazandı.',['На летней стажировке Артём заработал первую зарплату.'],['зарабатывал','последнюю']],
    ['pilot-07','tr->ru','Lena çarşamba günleri arşive tramvayla gider.','По средам Лена ездит в архив на трамвае.','Lena çarşamba günleri arşive tramvayla gider.',['По средам Лена ездит в архив на трамвае.'],['ходит','редко']],
    ['pilot-08','tr->ru','Sabah erkenden balıkçılar limana döndü.','Ранним утром рыбаки вернулись в порт.','Balıkçılar sabah erkenden limana döndü.',['Ранним утром рыбаки вернулись в порт.'],['вечером','приехали']],
    ['pilot-09','tr->ru','Atölye gündüz kapalıdır, siparişimi akşam alacağım.','Днём мастерская закрыта, а заказ я заберу вечером.','Atölye gündüz kapalıdır, siparişimi akşam alacağım.',['Днём мастерская закрыта, а заказ я заберу вечером.'],['ночью','оставлю']],
    ['pilot-10','tr->ru','Antrenmandan sonra Vera akşam evde yemek yapar.','После тренировки Вера вечером готовит дома ужин.','Antrenmandan sonra Vera akşam evde yemek yapar.',['После тренировки Вера вечером готовит дома ужин.'],['утром','завтракает']],
    ['pilot-11','tr->ru','Geç saate rağmen birkaç konuk kafede kalmaya devam etti.','Несмотря на поздний час, несколько гостей всё ещё оставались в кафе.','Geç saate rağmen birkaç konuk hâlâ kafede kalıyordu.',['Несмотря на поздний час, несколько гостей всё ещё оставались в кафе.'],['ушли','вокзале']],
    ['pilot-12','tr->ru','Toplantıdan sonra Denis raporu bitirmek için ofiste kalmaya karar verdi.','После встречи Денис решил остаться в офисе, чтобы закончить отчёт.','Toplantıdan sonra Denis raporu bitirmek için ofiste kalmaya karar verdi.',['После встречи Денис решил остаться в офисе, чтобы закончить отчёт.'],['уехать','начать']],
    ['pilot-13','tr->ru','Dina görüşmeden önce organizatöre kısa bir mesaj yazdı.','Перед встречей Дина написала организатору короткое сообщение.','Dina görüşmeden önce organizatöre kısa bir mesaj yazdı.',['Перед встречей Дина написала организатору короткое сообщение.'],['позвонила','длинное']],
    ['pilot-14','tr->ru','Trafik sakinken Lena saat yedideki otobüse yetişiyor.','Когда на дорогах спокойно, Лена успевает на автобус в семь.','Trafik sakinken Lena saat yedideki otobüse yetişiyor.',['Когда на дорогах спокойно, Лена успевает на автобус в семь.'],['опаздывает','поезд']],
    ['pilot-15','tr->ru','Durakta on iki numaralı otobüs gelene kadar bekledik.','На остановке мы дождались автобуса номер двенадцать.','Durakta on iki numaralı otobüs gelene kadar bekledik.',['На остановке мы дождались автобуса номер двенадцать.'],['автобус','пропустили']],
    ['pilot-16','ru->tr','Извините, не подскажете, где находится ближайшая остановка?','Affedersiniz, en yakın durağın nerede olduğunu söyler misiniz?',['Affedersiniz,','en','yakın','durağın','nerede','olduğunu','söyler','misiniz?'],['Affedersiniz, en yakın durağın nerede olduğunu söyler misiniz?'],['hangisi','istasyon']],
    ['pilot-17','ru->tr','На собеседовании Илья волнуется, но отвечает спокойно.','İş görüşmesinde İlya endişeleniyor ama sakin cevap veriyor.',['İş','görüşmesinde','İlya','endişeleniyor','ama','sakin','cevap','veriyor.'],['İş görüşmesinde İlya endişeleniyor ama sakin cevap veriyor.'],['sonra','heyecanlı']],
    ['pilot-18','ru->tr','Соседи радуются тому, что во дворе посадили новые деревья.','Komşular avluya yeni ağaçlar dikilmesine seviniyor.',['Komşular','avluya','yeni','ağaçlar','dikilmesine','seviniyor.'],['Komşular avluya yeni ağaçlar dikilmesine seviniyor.'],['üzülüyor','bahçede']],
    ['pilot-19','ru->tr','Мой друг Игорь помог мне починить велосипед перед поездкой.','Arkadaşım İgor yolculuktan önce bisikleti tamir etmeme yardım etti.',['Arkadaşım','İgor','yolculuktan','önce','bisikleti','tamir','etmeme','yardım','etti.'],['Arkadaşım İgor yolculuktan önce bisikleti tamir etmeme yardım etti.'],['düşmanım','satın']],
    ['pilot-20','ru->tr','В этот день музей работает до девяти вечера.','O gün müze akşam dokuza kadar açık.',['O','gün','müze','akşam','dokuza','kadar','açık.'],['O gün müze akşam dokuza kadar açık.'],['her gün','kapalı']],
    ['pilot-21','ru->tr','После обеда начался дождь, и матч перенесли в спортивный зал.','Öğle yemeğinden sonra yağmur başladı ve maç spor salonuna alındı.',['Öğle','yemeğinden','sonra','yağmur','başladı','ve','maç','spor','salonuna','alındı.'],['Öğle yemeğinden sonra yağmur başladı ve maç spor salonuna alındı.'],['kar','iptal']],
    ['pilot-22','ru->tr','В объявлении сказано, что мастерской нужен электрик с опытом.','İlanda atölyenin deneyimli bir elektrikçiye ihtiyacı olduğu yazıyor.',['İlanda','atölyenin','deneyimli','bir','elektrikçiye','ihtiyacı','olduğu','yazıyor.'],['İlanda atölyenin deneyimli bir elektrikçiye ihtiyacı olduğu yazıyor.'],['sözleşmede','öğrenci']],
    ['pilot-23','ru->tr','Собеседование в книжном магазине назначено на четверг.','Kitapçıdaki iş görüşmesi perşembe gününe planlandı.',['Kitapçıdaki','iş','görüşmesi','perşembe','gününe','planlandı.'],['Kitapçıdaki iş görüşmesi perşembe gününe planlandı.'],['ders','çarşamba']],
    ['pilot-24','ru->tr','В машине аптечка лежит рядом с запасным колесом.','Arabada ilk yardım çantası yedek lastiğin yanında duruyor.',['Arabada','ilk','yardım','çantası','yedek','lastiğin','yanında','duruyor.'],['Arabada ilk yardım çantası yedek lastiğin yanında duruyor.'],['valiz','bagaj']],
    ['pilot-25','ru->tr','Первого числа каждого месяца Павел оплачивает счёт за интернет через приложение.','Pavel her ayın birinde internet faturasını uygulamadan ödüyor.',['Pavel','her','ayın','birinde','internet','faturasını','uygulamadan','ödüyor.'],['Pavel her ayın birinde internet faturasını uygulamadan ödüyor.'],['geciktiriyor','nakit']]
];

const sentenceCandidates = sentenceSeeds.map((seed, position) => buildSentenceCandidate(seed, position));
const speakingCandidates = sentenceCandidates.map(candidate => ({
    candidate_id: `pilot-speaking:${candidate.candidate_id.slice(-2)}`,
    pilot_id: candidate.pilot_id,
    lexical_unit_id: candidate.lexical_unit_id,
    sense_id: candidate.sense_id,
    target_meaning_tr: candidate.target_meaning_tr,
    expected_text: candidate.sentence_ru,
    sentence_tr: candidate.sentence_tr,
    russian_surface_in_sentence: candidate.russian_surface_in_sentence,
    task_type: 'read_aloud',
    shared_source_sentence_id: candidate.candidate_id,
    source_text_status: 'originally_authored_for_this_pilot',
    dictionary_source_ids: candidate.dictionary_source_ids,
    sources: candidate.sources,
    review: candidate.review,
    editorial_review: { ...candidate.editorial_review, remaining_uncertainty: candidate.pilot_id === 'pilot-02' ? candidate.editorial_review.remaining_uncertainty : 'Somut metin/hedef biçim uyuşmazlığı saptanmadı.', scope_note: 'Transcript/text alignment is the only textual check; it is not pronunciation, fluency, grammar, or mastery evidence.' },
    verification_status: 'candidate',
    exercise_eligible: false
}));

const readingPassages = [
    {
        id: 'pilot-trki-reading-01', level: 'B1_editorial_estimate', skill: 'reading_for_explicit_details',
        text: 'В этот день в районном центре открыли временный пункт выдачи книг. Он будет работать до конца ремонта в библиотеке. Утром посетителей было мало, но после обеда пришли родители с детьми. Сотрудники попросили возвращать книги в тот же пункт.',
        tr: 'O gün ilçe merkezinde geçici bir kitap teslim noktası açıldı. Kütüphanedeki tadilat bitene kadar çalışacak. Sabah az ziyaretçi vardı; öğleden sonra çocuklu aileler geldi. Çalışanlar kitapların aynı noktaya iade edilmesini istedi.',
        targets: ['pilot-01','pilot-20'], context: [],
        questions: [
            mcq('pilot-trki-reading-01-q1','До какого события будет работать временный пункт выдачи книг?',['До конца ремонта в библиотеке.','До конца лета.','До возвращения всех книг.'],0,'Текст прямо устанавливает срок работы пункта: до конца ремонта в библиотеке.',['pilot-01']),
            mcq('pilot-trki-reading-01-q2','Когда в пункт пришли родители с детьми?',['Утром.','После обеда.','До открытия.'],1,'Текст прямо сообщает, что родители с детьми пришли после обеда.',['pilot-20'])
        ]
    },
    {
        id: 'pilot-trki-reading-02', level: 'B1_editorial_estimate', skill: 'reading_for_purpose_and_outcome',
        text: 'В городском чате появилось объявление о вакансии помощника в книжном магазине. Дина отправила резюме и получила приглашение на собеседование. На встрече работодатель спросил её об опыте работы и графике. После разговора он попросил прислать рекомендации.',
        tr: 'Şehir sohbet grubunda kitapçı için yardımcı aranmasına dair bir ilan çıktı. Dina özgeçmişini gönderdi ve iş görüşmesine davet aldı. Görüşmede işveren ona iş deneyimini ve çalışma saatlerini sordu. Sonra referanslarını göndermesini istedi.',
        targets: ['pilot-22','pilot-23'], context: [],
        questions: [
            mcq('pilot-trki-reading-02-q1','О какой вакансии было объявление?',['Помощника в книжном магазине.','Преподавателя в колледже.','Водителя автобуса.'],0,'Название вакансии указано в первом предложении.',['pilot-22']),
            mcq('pilot-trki-reading-02-q2','О чём работодатель спросил Дину?',['Об опыте работы и графике.','О её поездке в другой город.','О расписании занятий в колледже.'],0,'В тексте прямо сказано, что работодатель спросил об опыте работы и графике.',['pilot-23'])
        ]
    },
    {
        id: 'pilot-trki-reading-03', level: 'B1_editorial_estimate', skill: 'reading_for_cause_and_sequence',
        text: 'В субботу утром школьная команда поехала на автобусе в соседний район. Когда начался сильный дождь, организаторы перенесли игру в спортивный зал. Игроки ждали объявления о новом времени, а тренер попросил родителей не уезжать до сообщения в чате.',
        tr: 'Cumartesi sabahı okul takımı otobüsle komşu ilçeye gitti. Şiddetli yağmur başlayınca düzenleyiciler oyunu spor salonuna taşıdı. Oyuncular yeni saat duyurusunu bekledi; antrenör velilerden sohbet grubundaki mesaj gelene kadar ayrılmamalarını istedi.',
        targets: ['pilot-21'], context: [],
        questions: [
            mcq('pilot-trki-reading-03-q1','Почему игру перенесли в спортивный зал?',['Начался сильный дождь.','Автобус опоздал.','Команда попросила отменить игру.'],0,'Текст связывает перенос игры с начавшимся сильным дождём.',['pilot-21']),
            mcq('pilot-trki-reading-03-q2','Чего ждали игроки?',['Нового автобуса.','Объявления о новом времени.','Окончания тренировки.'],1,'Предмет ожидания назван непосредственно.',['pilot-21'])
        ]
    },
    {
        id: 'pilot-trki-reading-04', level: 'B1_editorial_estimate', skill: 'reading_for_explicit_details_and_intention',
        text: 'Перед собеседованием Илья волновался и несколько раз проверил документы. Его друг Тимур позвонил ему утром и напомнил взять копию диплома. После встречи Илья написал другу, что разговор прошёл спокойно и теперь ему нужно дождаться ответа.',
        tr: 'İş görüşmesinden önce İlya endişelendi ve belgelerini birkaç kez kontrol etti. Arkadaşı Timur sabah onu arayıp diploma kopyasını almasını hatırlattı. Görüşmeden sonra İlya, konuşmanın sakin geçtiğini ve şimdi yanıtı beklemesi gerektiğini arkadaşına yazdı.',
        targets: ['pilot-17','pilot-19'], context: ['pilot-13','pilot-15'],
        questions: [
            mcq('pilot-trki-reading-04-q1','Что напомнил Илье Тимур?',['Взять копию диплома.','Оплатить поездку.','Остаться в офисе.'],0,'В тексте прямо указан предмет напоминания.',['pilot-19']),
            mcq('pilot-trki-reading-04-q2','Что Илья должен сделать после разговора?',['Написать резюме.','Дождаться ответа.','Поехать в колледж.'],1,'Финальная часть сообщает, что после встречи ему нужно ждать ответ.',['pilot-15'])
        ]
    }
];

const grammarQuestions = [
    grammar('pilot-trki-grammar-01','pilot-02','Лейла учится ___ медицинском колледже.',['в','на','из','к'],0,'Учиться в учебном заведении употреблено с предложным падежом: в колледже.',['в учебном заведении']),
    grammar('pilot-trki-grammar-02','pilot-15','Мы долго ждали и наконец дождались ___.',['автобуса','автобус','автобусу','автобусом'],0,'С неодушевлённым существительным автобус здесь нужен родительный падеж: дождаться автобуса. Это не обобщение управления всех одушевлённых дополнений.',['дождаться + родительный падеж']),
    grammar('pilot-trki-grammar-03','pilot-18','Родители радуются ___ дочери.',['успеху','успех','успехом','успеха'],0,'Радоваться чему-либо требует дательного падежа: радоваться успеху.',['радоваться + дательный падеж']),
    grammar('pilot-trki-grammar-04','pilot-25','Обычно Сергей каждый месяц ___ счёт за интернет через приложение.',['оплачивает','оплатил','оплачивать','оплате'],0,'Обычно и каждый месяц задают повторяющееся действие; нужна форма настоящего времени третьего лица единственного числа. Оплачивать употребляется с прямым дополнением счёт.',['оплачивать что-либо'])
];

const lexiconQuestions = [
    lexiconMcq('pilot-trki-lexicon-01','pilot-01','Пункт выдачи будет работать только до конца ремонта, а затем закроется. Какой это пункт?',['временный','постоянный','бессрочный'],0,'Ограниченный период работы соответствует значению «существующий только в течение какого-либо времени»; постоянный и бессрочный противоречат указанному сроку.',['временный']),
    lexiconMcq('pilot-trki-lexicon-02','pilot-22','Как называется размещённое для всеобщего ознакомления сообщение о наборе сотрудника?',['Объявление.','Расписание.','Заявление.'],0,'Фраза сообщает о свободной должности; это содержание объявления о вакансии.',['объявление']),
    lexiconMcq('pilot-trki-lexicon-03','pilot-24','В коробке лежат бинт, пластыри и антисептик на случай небольшой травмы. Что это?',['Аптечка.','Паспорт.','Кошелёк.'],0,'Бинт, пластыри и антисептик объединены назначением — оказанием первой помощи; паспорт и кошелёк к такому набору не относятся.',['аптечка']),
    lexiconMcq('pilot-trki-lexicon-04','pilot-23','Как называется специальная беседа работодателя с кандидатом для оценки его соответствия должности?',['Собеседование.','Совещание.','Лекция.'],0,'Собеседование — беседа с кандидатом при приёме на работу; совещание проводится участниками для обсуждения дела, лекция — учебное выступление.',['собеседование'])
];

const sourceCatalog = {
    schema_version: 1,
    editorial_review_pass: 2,
    artifact_type: 'content-coverage-pilot-source-catalog',
    artifact_version: 'pilot-sources-v1',
    accessed_on: '2026-10-14',
    sources: [
        { source_id: 'src:local-lexicon', institution: 'Ru-Tr canonical vocabulary', title: LEXICON_PATH, url: null, source_type: 'project_dictionary_artifact', usage_role: 'identity pair and Turkish target meaning only', license_status: 'project-owned source artifact; preserve its own provenance', redistribution: 'not duplicated into runtime; referenced by stable lexical IDs', accessed_on: '2026-10-14' },
        { source_id: AUTHORING_SOURCE, institution: 'Ru-Tr pilot authorship', title: 'Original content and editorial review record', url: null, source_type: 'author_authored_content', usage_role: 'records authorship and AI editorial pass; not a linguistic authority', license_status: 'originally_authored_for_this_pilot', redistribution: 'candidate files remain quarantined; no third-party source text copied', accessed_on: '2026-10-14' },
        { source_id: TASK_SOURCE, institution: 'A.S. Pushkin State Russian Language Institute', title: 'TRKI testing and levels', url: 'https://www.pushkin.institute/certificates/trki/', source_type: 'official_exam_format_reference', usage_role: 'supports the existence of Reading and Lexicon/Grammar subtests and level descriptions only', license_status: 'no explicit open redistribution license identified', redistribution: 'metadata/link and format description only; no sample task, passage, option, or key copied', accessed_on: '2026-10-14' },
        { source_id: 'src:gramota-terms', institution: 'Gramota.ru', title: 'Пользовательское соглашение', url: 'https://gramota.ru/polzovatelskoe-soglashenie', source_type: 'terms_of_use', usage_role: 'copyright and reuse boundary for dictionary/reference pages', license_status: 'site terms; not an open content license', redistribution: 'no dictionary examples or extended page text copied; authored examples and link metadata only', accessed_on: '2026-10-14' },
        { source_id: 'src:msu-trki-format', institution: 'M.V. Lomonosov Moscow State University, Russian Language and Culture Institute testing center', title: 'ТРКИ levels and test components', url: 'https://test.irlc.msu.ru/trki/', source_type: 'official_exam_format_reference', usage_role: 'corroborates five-component test structure including Reading and Lexicon/Grammar', license_status: 'no explicit open redistribution license identified', redistribution: 'metadata/link only; no official exam material copied', accessed_on: '2026-10-14' },
        COLLEGE_CONTEXT_SOURCE,
        ...lexicalEntries.map(entry => ({ source_id: entry.gramota_source_id, institution: 'Gramota.ru', title: `Dictionary entry/reference: ${entry.russian_surface}`, url: entry.gramota_url, observed_claim: entry.grammatical_review.evidence_summary, access_note: entry.grammatical_review.access_note, evidence_locator: entry.grammatical_review.evidence_locator, source_type: 'dictionary_entry_or_search', usage_role: 'word-specific POS, lexical definition, aspect/government/inflection when the cited entry exposes it; no example sentence copied', license_status: 'reference-only; no open redistribution license identified', redistribution: 'link and paraphrased claim metadata only; no dictionary example copied', accessed_on: '2026-10-14' }))
    ]
};

const packages = {
    'sentence-candidates.v1.json': { schema_version: 1, artifact_type: 'sentence-practice-candidate-content', artifact_version: 'sentence-practice-candidates-v1', publication_scope: 'candidate-review-only', source_catalog: 'source-catalog.v1.json', candidate_count: sentenceCandidates.length, direction_counts: { 'tr->ru': 15, 'ru->tr': 10 }, candidates: sentenceCandidates },
    'speaking-candidates.v1.json': { schema_version: 1, artifact_type: 'speaking-read-aloud-candidate-content', artifact_version: 'speaking-read-aloud-candidates-v1', publication_scope: 'candidate-review-only', source_catalog: 'source-catalog.v1.json', candidate_count: speakingCandidates.length, candidates: speakingCandidates },
    'trki-reading-candidates.v1.json': { schema_version: 1, artifact_type: 'trki-reading-microtext-candidate-content', artifact_version: 'trki-reading-candidates-v1', publication_scope: 'study-practice-candidate-only', source_catalog: 'source-catalog.v1.json', estimated_level_policy: 'editorial_estimate_not_official_CEFR_or_TRKI_classification', passage_count: readingPassages.length, question_count: readingPassages.reduce((sum, passage) => sum + passage.questions.length, 0), passages: readingPassages.map(buildReadingPassage) },
    'trki-test-candidates.v1.json': { schema_version: 1, artifact_type: 'trki-test-candidate-content', artifact_version: 'trki-test-candidates-v1', publication_scope: 'study-practice-candidate-only', source_catalog: 'source-catalog.v1.json', estimated_level_policy: 'editorial_estimate_not_official_CEFR_or_TRKI_classification', grammar_count: grammarQuestions.length, lexicon_count: lexiconQuestions.length, grammar_questions: grammarQuestions, lexicon_questions: lexiconQuestions }
};

writeJson(path.join(ROOT, OUTPUT, 'pilot-lexical-review.v1.json'), {
    schema_version: 1, artifact_type: 'content-coverage-pilot-lexical-review', artifact_version: 'pilot-lexical-review-v1',
    editorial_review_pass: 2,
    review_notice: 'AI-assisted editorial review only; not independent expert or human approval. Source-specific claims are limited to linked dictionary evidence; unresolved claims remain pending.',
    source_artifacts: [
        { path: PILOT_PATH, sha256: sha256File(PILOT_PATH) },
        { path: LEXICON_PATH, sha256: sha256File(LEXICON_PATH) }
    ],
    candidate_count: lexicalEntries.length, entries: lexicalEntries
});
writeJson(path.join(ROOT, OUTPUT, 'source-catalog.v1.json'), sourceCatalog);
for (const [name, artifact] of Object.entries(packages)) writeJson(path.join(ROOT, OUTPUT, name), { ...artifact, editorial_review_pass: 2 });
writeJson(path.join(ROOT, OUTPUT, 'unlinked-targets-review.v1.json'), buildUnlinkedTargetReview());
fs.writeFileSync(path.join(ROOT, 'docs/content-coverage-pilot-review-2026-10-14.md'), buildReviewReport(), 'utf8');
console.log(JSON.stringify({ output: OUTPUT, lexical_entries: lexicalEntries.length, sentence: sentenceCandidates.length, speaking: speakingCandidates.length, reading_passages: readingPassages.length, reading_questions: packages['trki-reading-candidates.v1.json'].question_count, grammar: grammarQuestions.length, lexicon: lexiconQuestions.length, unlinked_targets: 41 }, null, 2));

function enrichLexicalEntry(entry) {
    const identity = index.senses.get(entry.sense_id);
    if (!identity || identity.unit.id !== entry.lexical_unit_id) throw new Error(`Invalid pilot pair ${entry.pilot_id}`);
    const surface = identity.unit.surface_form;
    const query = surface.toLocaleLowerCase('ru-RU');
    const gramotaUrl = gramotaUrlForPilot(entry.pilot_id, query);
    const notes = grammaticalNotes(entry.pilot_id);
    return {
        pilot_id: entry.pilot_id, lexical_unit_id: entry.lexical_unit_id, sense_id: entry.sense_id,
        russian_surface: surface, target_meaning_tr: identity.sense.definitions.join('; '),
        canonical_word_id: identity.unit.canonical_word_id || null,
        dictionary_status: { unit: identity.unit.verification_status, sense: identity.sense.verification_status, unit_eligible: identity.unit.exercise_eligible === true, sense_eligible: identity.sense.exercise_eligible === true },
        grammatical_review: notes,
        sources: [
            { source_id: 'src:local-lexicon', institution: 'Ru-Tr canonical vocabulary', title: LEXICON_PATH, url: null, source_role: 'identity and Turkish target-meaning source; no independent bilingual cross-check', evidence_claim: 'identity_pair_and_definition' },
            { source_id: `src:gramota:${entry.pilot_id}`, institution: 'Gramota.ru', title: `Dictionary entry/reference: ${surface}`, url: gramotaUrl, source_role: 'Russian lexical/morphological usage reference; not Turkish translation approval', evidence_claim: notes.evidence_claim, observed_claim: notes.evidence_summary, access_note: notes.access_note, evidence_locator: notes.evidence_locator },
            ...(entry.pilot_id === 'pilot-02' ? [COLLEGE_CONTEXT_SOURCE] : [])
        ],
        gramota_source_id: `src:gramota:${entry.pilot_id}`, gramota_url: gramotaUrl,
        review_status: 'candidate_ai_editorial_review',
        independent_human_review: false, verification_status: 'candidate', exercise_eligible: false
    };
}

function gramotaUrlForPilot(pilotId, query) {
    const reviewedPages = {
        'pilot-01': 'https://gramota.ru/meta/vremennyy',
        'pilot-02': 'https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F',
        'pilot-15': 'https://gramota.ru/poisk?mode=all&query=%D0%B4%D0%BE%D0%B6%D0%B4%D0%B0%D1%82%D1%8C%D1%81%D1%8F',
        'pilot-18': 'https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D1%80%D0%B0%D0%B4%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F&simple=0',
        'pilot-22': 'https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D0%BE%D0%B1%D1%8A%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5&simple=0',
        'pilot-23': 'https://gramota.ru/poisk?mode=all&query=%D1%81%D0%BE%D0%B1%D0%B5%D1%81%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5',
        'pilot-24': 'https://gramota.ru/poisk?mode=slovari&query=%D0%B0%D0%BF%D1%82%D0%B5%D1%87%D0%BA%D0%B0',
        'pilot-25': 'https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D0%BF%D0%BB%D0%B0%D1%82%D0%B8%D1%82%D1%8C'
    };
    return reviewedPages[pilotId] || `https://gramota.ru/poisk?mode=slovari&query=${encodeURIComponent(query)}`;
}

function grammaticalNotes(id) {
    const verified = {
        'pilot-01':['adjective','full adjective; agrees in gender/number/case with noun','not applicable','Entry defines temporary-duration sense and lists inflection.'],
        'pilot-02':['verb','imperfective, reflexive, intransitive; educational institution commonly with в + prepositional','not applicable','Entry distinguishes acquiring skills from attending/studying at an institution.'],
        'pilot-03':['verb','imperfective, reflexive, intransitive; учиться + infinitive or dative skill','not applicable','Entry supports the skill-acquisition meaning; do not merge this sense with institutional attendance.'],
        'pilot-04':['verb','perfective, reflexive, intransitive; научиться + infinitive / dative skill','aspect pair candidate with учиться only for the skill sense; keep distinct lexical identities','Cited dictionary gives perfective and skill-acquisition meaning.'],
        'pilot-05':['verb','imperfective; зарабатывать чем, here instrumental частными уроками; recurring earnings','aspect relation to заработать does not merge lexical identities','Большой толковый словарь русского языка, зарабатывать, meaning 2: earning pay from work; instrumental lesson-based earnings is explicitly illustrated.'],
        'pilot-06':['verb','perfective; acquire/earn a stated result or amount','aspect relation to зарабатывать is dictionary-backed; identities and meanings remain distinct','Gramota marks заработать perfective and describes receiving money for work; the new sentence places the earning during the internship.'],
        'pilot-07':['verb','imperfective, intransitive; repeated trips / habitual motion','not applicable','Cited dictionary labels repeated or non-single movement and travel.'],
        'pilot-08':['noun','neuter, inanimate; time-of-day noun','not applicable','Cited dictionary labels утро as a neuter noun and gives the morning-time meaning.'],
        'pilot-09':['adverb','днём is an adverb meaning during daytime; historically related to день, but use this surface as an adverb','not applicable','Cited entry labels днём as an adverb and describes daytime use.'],
        'pilot-10':['adverbial form','вечером functions adverbially as “in the evening”; source surface is not a nominative noun form','not applicable','Cited Gramota entry for вечер lists вечером as adverbial use.'],
        'pilot-11':['verb','imperfective, reflexive, intransitive; remain/stay; location complement commonly в/на + prepositional','aspect pair candidate with остаться; no equivalence inference','Cited entry marks imperfective and gives remain-in-place usage.'],
        'pilot-12':['verb','perfective, reflexive, intransitive; remain/stay as bounded outcome; location complement','aspect pair candidate with оставаться; keep target identity and event view distinct','Cited entry marks perfective and gives stay/remain meaning.'],
        'pilot-13':['verb','perfective, transitive; write something/to someone','aspect pair candidate with писать; not interchangeable without context','Cited entry marks perfective transitive and exposes its paradigm.'],
        'pilot-14':['verb','imperfective, intransitive; have time/manage to arrive or do; к чему / на что for arrival deadline','aspect relation to успеть is a dictionary-backed candidate only','Cited entry distinguishes arrive in time for/on an event and provides usage patterns.'],
        'pilot-15':['verb','perfective, reflexive; дождаться чего/кого; автобуса is genitive singular for the inanimate noun автобус','not applicable','The sentence means wait until bus 12 arrives; Turkish no longer claims they caught it. The linked Gramota usage reference explicitly includes дождаться автобуса.'],
        'pilot-16':['verb form','извините is a polite plural/formal imperative of извинить; pragmatic formula, not a new POS claim','not applicable','Gramota shows both the plural/formal imperative and softening a question as an etiquette formula.'],
        'pilot-17':['verb','imperfective, reflexive; волноваться о ком/чём, за кого/что, перед чем; choose complement by meaning','not applicable','Cited entry shows перед exam/event and из-за reason patterns.'],
        'pilot-18':['verb','imperfective, reflexive; радоваться чему + dative, including тому, что clause','not applicable','The linked Gramota dictionary entry gives dative complements including успеху and also permits a что-clause.'],
        'pilot-19':['noun','masculine, animate; plural друзья, genitive друзей','not applicable','Cited dictionary entry distinguishes friend meaning and gives inflection.'],
        'pilot-20':['noun','masculine, inanimate; temporal accusative in в этот день','not applicable','Cited entry lists день inflection and temporal constructions.'],
        'pilot-21':['noun','masculine, inanimate; weather event; genitive после дождя','not applicable','Cited dictionary identifies rain meaning and inflection.'],
        'pilot-22':['noun','neuter, inanimate; a notice/announcement; the vacancy topic is stated separately with о вакансии','not applicable','The linked Gramota entry defines an announcement as information made public; о вакансии supplies the specific topic in this original context.'],
        'pilot-23':['noun','neuter, inanimate; meeting/interview; собеседование с кем / о чём is context dependent','not applicable','Cited Gramota search supports interview/discussion sense; job-interview restriction is established by local context.'],
        'pilot-24':['noun','feminine, inanimate; first-aid kit, often аптечка в машине','not applicable','The linked Gramota entry gives аптечка as a feminine noun and defines the first-aid/medicine kit sense.'],
        'pilot-25':['verb','imperfective, transitive; оплачивать счёт is a direct-object construction','Source lists оплатить/оплачивать as aspect-related forms; pilot keeps the imperfective identity','Большой универсальный словарь, оплатить, meaning 1.1: payment of an invoice; present imperfective forms and habitual use are shown.']
    }[id];
    return {
        part_of_speech_claim: verified[0], structure_and_government: verified[1],
        aspect_or_relation_note: verified[2], evidence_summary: verified[3],
        evidence_claim: 'dictionary POS/definition/inflection/aspect/government as stated in evidence_summary',
        status: 'source_claim_supported_by_linked_dictionary',
        ...(id === 'pilot-15' ? { evidence_locator: 'Большой универсальный словарь: дождаться 1.0; Gramota reference answer №260462', access_note: 'Dictionary and reference-answer contents were read on Gramota result pages. Direct Q&A URL https://gramota.ru/spravka/vopros/260462 returned 403 in this tool; the link alone is not treated as evidence.' } : {}),
        pending_claims: ['independent human linguistic review', 'pilot Turkish gloss is not independently bilingual-verified'],
        note: 'These fields live only in pilot review metadata. They do not amend the canonical lexical-unit schema.'
    };
}

function buildSentenceCandidate(seed, position) {
    const [pilotId, direction, first, second, third, fourth, distractors] = seed;
    const lexical = lexicalEntries.find(item => item.pilot_id === pilotId);
    const russian = direction === 'tr->ru' ? second : first;
    const turkish = direction === 'tr->ru' ? first : second;
    const accepted = acceptedSequencesFor(pilotId, direction, direction === 'tr->ru' ? fourth : [third]);
    const targetTokens = direction === 'tr->ru' ? tokenize(russian) : third;
    const acceptedSequences = accepted;
    return {
        candidate_id: `pilot-sentence:${String(position + 1).padStart(2,'0')}`,
        pilot_id: pilotId, lexical_unit_id: lexical.lexical_unit_id, sense_id: lexical.sense_id,
        target_meaning_tr: lexical.target_meaning_tr, russian_surface_in_sentence: targetSurface(pilotId),
        direction, prompt: direction === 'tr->ru' ? first : russian,
        sentence_ru: russian, sentence_tr: turkish, target_tokens: targetTokens,
        accepted_token_sequences: acceptedSequences,
        distractors,
        tile_inventory: [...targetTokens, ...distractors].map((token, index) => ({ tile_id: `tile:${position + 1}:${index + 1}`, token })),
        all_known_natural_orders_reviewed: false,
        unlisted_answer_policy: 'unrecognized_answer_needs_review',
        ambiguity_handling: { type: 'fixed_context_and_person', notes: 'One explicit situation and referent; morphology and word-order judgement remain candidate until human review.' },
        dictionary_source_ids: [lexical.gramota_source_id, 'src:local-lexicon', ...(pilotId === 'pilot-02' ? [COLLEGE_CONTEXT_SOURCE.source_id] : [])],
        sources: lexical.sources,
        answer_rationale_tr: pilotId === 'pilot-02' ? 'Учится eğitim görme hedef anlamında kullanılmıştır; колледж kurum adının Türkçe karşılığı henüz karara bağlanmadığından bu aday beklemededir.' : `Rusça cümle “${turkish}” anlamını taşıyor; hedef anlam ${lexical.target_meaning_tr}. Hedefin cümledeki biçimi “${targetSurface(pilotId)}”. Bu, cümlenin tüm dilbilgisinin onaylandığı anlamına gelmez.`,
        shared_original_sentence_id: `pilot-sentence-source:${String(position + 1).padStart(2,'0')}`,
        source_text_status: 'originally_authored_for_this_pilot',
        editorial_review: sentenceEditorialReview(pilotId),
        review: { status: 'candidate_ai_editorial_review', naturalness: 'AI draft review only; human review pending', meaning_alignment: 'draft checked against canonical Turkish gloss', answer_scope: 'listed sequences only; other plausible orders require review', independent_human_review: false },
        verification_status: 'candidate', exercise_eligible: false
    };
}

function buildReadingPassage(passage) {
    return {
        ...passage,
        candidate_status: 'candidate', verification_status: 'candidate', exercise_eligible: false,
        assessment_policy: 'practice_only_unscored_until_owner_and_independent_review',
        source: { source_id: AUTHORING_SOURCE, source_role: 'original-authored-microtext-and-question; Pushkin source supports task format only', source_url: 'https://www.pushkin.institute/certificates/trki/', copyright_status: 'no official passage copied', text_length_note: 'Short micro-text, deliberately not presented as official exam-length passage.' },
        lexical_references: [...passage.targets.map(pilotReference('target')), ...passage.context.map(pilotReference('context'))],
        questions: passage.questions.map(question => buildReadingQuestion(passage, question))
    };
}

function buildReadingQuestion(passage, question) {
    const editorialReview = itemEditorialReview(question.question_id);
    const contextIds = passage.targets.concat(passage.context);
    const answerId = question.options[question.answer_index].option_id;
    const evidenceSentences = { 'pilot-trki-reading-01-q1': [2], 'pilot-trki-reading-01-q2': [3], 'pilot-trki-reading-02-q1': [1], 'pilot-trki-reading-02-q2': [3], 'pilot-trki-reading-03-q1': [2], 'pilot-trki-reading-03-q2': [3], 'pilot-trki-reading-04-q1': [2], 'pilot-trki-reading-04-q2': [3] };
    return {
        ...question, target_pilot_ids: [], context_pilot_ids: contextIds,
        question_scope: { target_pilot_ids: [], context_pilot_ids: contextIds, lexical_measurement: 'Reading comprehension only; passage vocabulary occurrence is not evidence that this question tests that lexical sense.' },
        rationale_tr: editorialReview.rationale,
        text_evidence: { passage_id: passage.id, sentence_indexes_one_based: evidenceSentences[question.question_id], source_role: 'answer evidence from the original passage, not a dictionary-meaning assessment' },
        option_reviews: optionReviews(question.question_id, question.options, question.answer_index), editorial_review: editorialReview,
        source_id: TASK_SOURCE, source_url: 'https://www.pushkin.institute/certificates/trki/', source_role: 'reading subtest format reference only',
        accepted_option_ids: [answerId], answer_key: { option_id: answerId }, answer_review_scope: 'all supplied options; not an exhaustive free-response key',
        all_valid_answers_recorded: true, review_status: 'candidate_ai_editorial_review', independent_human_review: false,
        verification_status: 'candidate', exercise_eligible: false
    };
}

function mcq(id, prompt, optionTexts, answerIndex, rationale, targetIds) {
    return { question_id: id, prompt, options: optionTexts.map((text,index) => ({ option_id: `${id}:o${index+1}`, text })), answer_index: answerIndex, rationale_ru: rationale, target_pilot_ids: targetIds, assessment_type: 'single_best_answer_editorial_candidate' };
}

function grammar(id, pilotId, prompt, optionTexts, answerIndex, rationale, usageClaim) {
    return testQuestion(id, pilotId, 'grammar', prompt, optionTexts, answerIndex, rationale, usageClaim);
}

function lexiconMcq(id, pilotId, prompt, optionTexts, answerIndex, rationale, usageClaim) {
    return testQuestion(id, pilotId, 'lexicon', prompt, optionTexts, answerIndex, rationale, usageClaim);
}

function testQuestion(id, pilotId, section, prompt, optionTexts, answerIndex, rationale, usageClaim) {
    const lexical = lexicalEntries.find(item => item.pilot_id === pilotId);
    const options = optionTexts.map((text,index) => ({ option_id: `${id}:o${index+1}`, text }));
    const editorialReview = itemEditorialReview(id);
    return {
        question_id: id, level: 'B1_editorial_estimate', section, exercise_type: 'multiple_choice',
        pilot_id: pilotId, lexical_unit_id: lexical.lexical_unit_id, sense_id: lexical.sense_id,
        target_meaning_tr: lexical.target_meaning_tr, prompt, options,
        accepted_option_ids: [options[answerIndex].option_id], answer_key: { option_id: options[answerIndex].option_id }, answer_review_scope: 'all supplied options; not an exhaustive free-response key',
        answer_rationale_ru: rationale, answer_rationale_tr: editorialReview.rationale, linguistic_target: usageClaim,
        option_reviews: optionReviews(id, options, answerIndex), editorial_review: editorialReview,
        source: { source_id: TASK_SOURCE, source_url: 'https://www.pushkin.institute/certificates/trki/', source_role: 'official subtest format only; this item and options are original' },
        language_source_ids: [...lexical.sources.map(source => source.source_id), AUTHORING_SOURCE],
        language_sources: lexical.sources,
        originality: 'originally_authored_for_this_pilot; not an official TRKI question',
        review_status: 'candidate_ai_editorial_review', independent_human_review: false,
        verification_status: 'candidate', exercise_eligible: false
    };
}

function acceptedSequencesFor(pilotId, direction, canonical) {
    const russianAlternatives = {
        'pilot-01': ['До повторного открытия здания временное решение поможет нам работать.'],
        'pilot-02': ['В этом году моя сестра учится в городском колледже.'],
        'pilot-03': ['Сейчас Дениз учится водить машину.'],
        'pilot-04': ['Летом Илья научился печь хлеб.'],
        'pilot-05': ['Тимур по выходным зарабатывает частными уроками.'],
        'pilot-06': ['Артём на летней стажировке заработал первую зарплату.'],
        'pilot-07': ['На трамвае Лена по средам ездит в архив.'],
        'pilot-08': ['Рыбаки ранним утром вернулись в порт.'],
        'pilot-09': ['Мастерская днём закрыта, а вечером я заберу заказ.'],
        'pilot-10': ['Вера после тренировки вечером готовит дома ужин.'],
        'pilot-11': ['Несколько гостей всё ещё оставались в кафе, несмотря на поздний час.'],
        'pilot-12': ['Денис после встречи решил остаться в офисе, чтобы закончить отчёт.'],
        'pilot-13': ['Дина перед встречей написала организатору короткое сообщение.'],
        'pilot-14': ['Лена успевает на автобус в семь, когда на дорогах спокойно.']
    };
    const turkishAlternatives = {
        'pilot-19': [['Arkadaşım','İgor','bisikleti','yolculuktan','önce','tamir','etmeme','yardım','etti.']],
        'pilot-20': [['Müze','o','gün','akşam','dokuza','kadar','açık.']],
        'pilot-22': [['Atölyenin','deneyimli','bir','elektrikçiye','ihtiyacı','olduğu','ilanda','yazıyor.']],
        'pilot-24': [['Yedek','lastiğin','yanında','arabada','ilk','yardım','çantası','duruyor.']],
        'pilot-25': [['Her','ayın','birinde','Pavel','internet','faturasını','uygulamadan','ödüyor.']]
    };
    const additions = direction === 'tr->ru'
        ? (russianAlternatives[pilotId] || []).map(tokenize)
        : (turkishAlternatives[pilotId] || []);
    return [...canonical.map(sequence => direction === 'tr->ru' ? tokenize(sequence) : sequence), ...additions];
}

function sentenceEditorialReview(pilotId) {
    const details = {
        'pilot-01':['Sense, временное решение “geçici çözüm” olarak kullanılıyor; çeviri yeniden açılana kadar çalışma sonucunu koruyor.','Düzeltme yok.','Listelenmeyen doğal söz dizimleri ayrıca inceleme gerektirir.'],
        'pilot-02':['Учиться + в + предложный, eğitim kurumunda öğrenim anlamında; Türkçe “okuyor” bağlamı karşılıyor.','Düzeltme yok.','Колледж ile Türkçedeki kolej kurumları tam örtüşmüyor. Bu bağlamı Rusya’daki mesleki eğitim kurumu olarak mı açıklayacağımız, yoksa daha genel meslek okulu karşılığı mı kullanacağımız karara bağlanmalı.'],
        'pilot-03':['Учиться водить машину beceri edinme anlamında ve mastar tamamlayıcılı doğal kullanım.','Düzeltme yok.','Deniz özel adı Rusça yazımda değişmeden kullanıldı.'],
        'pilot-04':['Научился + mastar, yazın edinilmiş sonucu ifade ediyor; Türkçe geçmiş zamanla eşleşiyor.','Düzeltme yok.','Görünüş farkı yalnız bu anlam bağlamında tutulmalı.'],
        'pilot-05':['Kaynak зарабатывать уроками araç hâlini destekler. Düzenli para kazanma anlamı korunuyor.','Gereksiz деньги kaldırıldı; частными уроками yönetimi korundu. Önceki yapı dilbilgisi hatası sayılmadı.','Somut anlam/yönetim sorunu saptanmadı.'],
        'pilot-06':['Заработал первую зарплату sonuç odaklı, staj sırasında gerçekleşmiş bir kazanımı anlatıyor.','Düzeltme yok.','Yaz stajı zamanının tam aralığı belirtilmiyor.'],
        'pilot-07':['Ездить на трамвае ve по средам alışkanlık için doğal; yön в архив.','Düzeltme yok.','Arşivin varış noktası olduğu bağlamdan anlaşılır.'],
        'pilot-08':['Ранним утром balıkçıların limana dönme zamanını doğal biçimde belirtiyor.','Düzeltme yok.','Balıkçıların hangi seferden döndüğü söylenmiyor ve Türkçe de eklemiyor.'],
        'pilot-09':['Днём ... закрыта, а ... заберу karşıt zamanlı iki bilgiyi doğal birleştiriyor.','Düzeltme yok.','Siparişin ne olduğu açık değil; hedef anlamı etkilemiyor.'],
        'pilot-10':['После тренировки ... готовит дома ужин doğal zaman dizimi; Türkçe alışkanlık geniş zamanını kullanıyor.','Düzeltme yok.','Rusça alışkanlık/günlük rutin bilgisi bağlamdan gelir.'],
        'pilot-11':['Несмотря на поздний час ve всё ещё оставались süreklilik anlamını koruyor.','Düzeltme yok.','Konukların niçin kaldığı belirtilmiyor.'],
        'pilot-12':['Чтобы закончить отчёт amaç ilişkisi Türkçede de eksiksiz veriliyor.','Önceden mevcut “raporu bitirmek için” karşılığı korundu; yeni bir çeviri düzeltmesi yapılmadı.','Somut anlam/anahtar sorunu saptanmadı.'],
        'pilot-13':['Написала ... короткое сообщение, geçmişte tamamlanmış yazma olayını karşılıyor.','Düzeltme yok.','Встреча Türkçe görüşme olarak aktarılmıştır; etkinlik türü açık değil.'],
        'pilot-14':['Успевать на автобус kalıplaşmış kullanımda otobüse yetişmeyi ve sakin trafik koşulunu anlatıyor.','Düzeltme yok.','Yetişme sonucu Türkçe doğal karşılığıdır.'],
        'pilot-15':['Дождаться автобуса 12 doğal genitif yönetimiyle otobüsün gelmesini bekleyip o ana erişmeyi bildirir; “yakalamak” anlamı içermez.','Türkçe “yakaladık” çıkarıldı; “otobüs gelene kadar bekledik” yapıldı.','Rusça tamamlanmış bekleme son noktayı içerir; Türkçe gelene kadar yapısı bu sınırlandırmayı yansıtır.'],
        'pilot-16':['Извините ve soru kalıbı nazik; Türkçe durağı sorma işlevini koruyor.','Geçerli ek nezaket oluşturabilen lütfen çeldiricisi hangisi ile değiştirildi.','Listelenmeyen doğal Türkçe karşılıklar için needs_review korunur.'],
        'pilot-17':['Волноваться endişelenmek anlamında, sakin yanıt verme ile çelişmeden kullanılıyor.','Перед собеседованием yerine На собеседовании; Türkçe görüşmesinde yapıldı. Yanıtların görüşmeden önce mi sırasında mı olduğu belirsizliği giderildi.','Somut anlam/zaman sorunu saptanmadı.'],
        'pilot-18':['Радоваться + dative тому, что yapısı doğru; Türkçe -mesine sevinmek doğal karşılık.','Düzeltme yok.','Посадили öznesiz/çoğul geçmiş edilgen-benzeri anlatımı Türkçede edilgenle verildi.'],
        'pilot-19':['Помог мне починить управление ve mastar yapısı doğal; велосипед üzerinde iyelik belirtilmiyor.','Türkçedeki “bisikletimi” varsayılan iyelik kaldırıldı.','İgor yardım eden, anlatıcı yardım alan; tamiri kimin ne ölçüde yaptığı belirtilmez ve çeviri bunu zorlamaz.'],
        'pilot-20':['В этот день ... до девяти вечера açık olma saatini ifade ediyor.','Düzeltme yok; “Müze o gün...” doğal alternatif eklendi.','Работает kelimesi çalışma saatleri bağlamında açıktır.'],
        'pilot-21':['Перенесли в спортивный зал doğal mekân değişikliği; Türkçede “salona alındı” daha uygun.','Türkçe “taşındı” yerine “alındı” kullanıldı.','Spor salonunun kapalı olduğu Rusça cümlede ayrıca belirtilmiyor.'],
        'pilot-22':['В объявлении сказано ve мастерской нужен, ilandaki iş ihtiyacını doğal ve açık aktarır.','Düzeltme yok; daha doğal Türkçe alternatif sıra kaydedildi.','Опыт iş tecrübesi olarak bağlamda anlaşılır.'],
        'pilot-23':['Назначено на четверг randevu/tarih belirlenmesini anlatıyor.','Türkçede “ayarlandı” yerine daha doğal “perşembe gününe planlandı” seçildi.','Türkçede “iş” sözcüğü Rusçada tek başına yok; собеседование bağlamı bunu iş görüşmesi olarak sabitliyor.'],
        'pilot-24':['Аптечка в машине ... рядом с запасным колесом konum cümlesi doğal.','Düzeltme yok.','Аптечка ilk yardım çantası olarak açık sözlük anlamında.'],
        'pilot-25':['Первого числа каждого месяца doğal tarih sırası; оплачивает habitual form ve direct-object счёт ile uyumlu.','Rusça “каждого первого числа” düzeltildi.','Ayın birinci günü anlamı korunur; cümle her ay tekrarı açıklar.']
    }[pilotId];
    return { result: pilotId === 'pilot-02' ? 'institution_translation_pending' : 'meaning_and_form_reviewed', correction: details[1], rationale: details[0], remaining_uncertainty: pilotId === 'pilot-02' ? details[2] : 'Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir.', study_recommendation: pilotId === 'pilot-02' ? 'hold' : 'recommend_study', independent_human_review: false };
}

function itemEditorialReview(id) {
    const review = {
        'pilot-trki-reading-01-q1': ['Çalışma süresinin bitiş olayı metindeki ikinci cümlede açık: kütüphanedeki tadilatın bitmesi.', 'Çıkarım gerektiren neden sorusu açık bitiş olayını soracak biçimde yazıldı; üç seçenek aynı süre yapısında.', 'Somut metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-01-q2': ['Ailelerin geliş zamanı metinde açıkça öğleden sonra olarak veriliyor.', 'Metnin vermediği ziyaretçi sayısı karşılaştırması kaldırıldı; ailelerin geliş zamanı soruldu.', 'Somut metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-02-q1': ['İlk cümlede kitapçı yardımcısı pozisyonu doğrudan yazılı.', 'Dina’nın ilana yanıt verdiği çıkarımı yerine ilanın hangi pozisyona ait olduğu soruldu.', 'Somut metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-02-q2': ['İşverenin deneyim ve çalışma takvimini sorması pasajda açıkça yer alır.', 'Önceki turdaki açık bilgi sorusu korundu; bu tur sözcük anlamı ölçümü iddiası kaldırıldı.', 'Somut metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-03-q1': ['Şiddetli yağmurla oyun yerinin değiştirilmesi metinde açık bir olay dizisi oluşturuyor.', 'Anahtar ve seçenekler korundu; neden açıklaması ve üç seçenek ayrı incelendi.', 'Metin doğal nedensellik okumasını destekliyor; oyun türü belirtilmiyor, soru bunu gerektirmiyor.'],
        'pilot-trki-reading-03-q2': ['Oyuncuların yeni saat duyurusunu beklediği üçüncü cümlede yazılı.', 'Чего sorusuna verilen üç yanıt da genitif biçime getirildi.', 'Somut hâl/metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-04-q1': ['Timur diploma kopyasını almasını hatırlatıyor; diğer iki eylem pasajda yok.', 'Kök ve anahtar korundu; sözlük anlamını ölçüyor iddiası kaldırıldı.', 'Somut metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-reading-04-q2': ['İlya’nın görüşmeden sonra yanıtı beklemesi gerektiği son cümlede açık.', 'Pasaja ему eklendi; bekleyecek kişinin İlya olduğu açıklaştırıldı.', 'Somut özne/metin/anahtar belirsizliği saptanmadı.'],
        'pilot-trki-grammar-01': ['Kurum konumu учиться в + предложный; diğer edatlar bu isim biçimiyle ve bu fiille doğru yuva oluşturmaz.', 'Kök, seçenekler ve tek anahtar korundu; yönetim kanıtı ve her seçenek gerekçesi eklendi.', 'Somut anahtar belirsizliği saptanmadı; kolej kurum çevirisi bu Rusça hâl sorusunda ölçülmez.'],
        'pilot-trki-grammar-02': ['Gramota cevabı №260462 cansız автобус için genitifi açıkça doğrular; diğer üç hâl burada kabul edilmez.', 'Anahtar korundu; genel genitif iddiası bu cansız isim bağlamıyla sınırlandı.', 'Somut anahtar belirsizliği saptanmadı; canlı nesnelerin yönetimi için genelleme yapılmaz.'],
        'pilot-trki-grammar-03': ['Радоваться успеху sözlükte datif yönetiminde yer alıyor; diğer üç hâl bu tamamlayıcı yuvasına uymaz.', 'Kök ve anahtar korundu; dört seçenek ayrı gerekçelendirildi.', 'Somut anahtar belirsizliği saptanmadı.'],
        'pilot-trki-grammar-04': ['Обычно ve каждый месяц düzenli şimdiki zaman bağlamını sabitliyor; Сергей ile оплачивает uyumlu.', 'Köke Обычно eklendi; geçmişte bir kez tamamlanmış ödeme okuması dışlandı.', 'Somut anahtar belirsizliği saptanmadı; soru görünüş çiftlerinin genel eşdeğerliğini onaylamaz.'],
        'pilot-trki-lexicon-01': ['Geçici noktanın tadilat sonunda kapanması временный süre anlamını doğrudan gerektirir.', 'Hukuki sözleşme türü yorumu kaldırıldı; süreyle çelişmeyen günlük sıklık çeldiricisi çıkarıldı; nokta ve iki zıt süre seçeneği kullanıldı.', 'Somut anahtar belirsizliği saptanmadı; hukuki sözleşme sınıflaması ölçülmez.'],
        'pilot-trki-lexicon-02': ['Halka açık işe alım duyurusu hem объявление hem pilotun iş ilanı anlamıyla eşleşir.', 'Yer tahmini sorusu, kamuya duyurulan işe alım mesajının adını soran köke dönüştürüldü.', 'Somut anahtar belirsizliği saptanmadı; заявление burada adayın başvurusudur ve ilan değildir.'],
        'pilot-trki-lexicon-03': ['Yaralanma için bandaj, yara bandı ve antiseptik içeren set ilk yardım kitidir.', 'Kök ve anahtar korundu; pasaport ve cüzdan seçenekleri ayrı gerekçelendirildi.', 'Somut anahtar belirsizliği saptanmadı; kitin resmî tıbbi içeriği veya yeterliliği değerlendirilmez.'],
        'pilot-trki-lexicon-04': ['İşverenin adayın pozisyona uygunluğunu değerlendirdiği görüşme собеседование iş bağlamıyla örtüşür.', 'Kök amaç bakımından netleştirildi; совещание ve лекция çeldiricilerinin anlam farkları kaydedildi.', 'Somut anahtar belirsizliği saptanmadı.']
    }[id];
    if (!review) throw new Error(`Missing item editorial decision: ${id}`);
    return { result: 'reviewed_single_key_supported', rationale: review[0], correction: review[1], remaining_uncertainty: review[2], study_recommendation: 'recommend_study', independent_human_review: false };
}

function optionReviews(id, options, answerIndex) {
    const reasons = {
        'pilot-trki-reading-01-q1':['Tadilatın sonu metindeki açık kapanış olayıdır.','Yaz sonu bilgisi verilmemiştir.','Bütün kitapların dönüşü süre sınırı değildir.'],
        'pilot-trki-reading-01-q2':['Ailelerin sabah geldiği söylenmez.','Aileler öğleden sonra gelmiştir.','Punktun açılışından önce geliş bilgisi yoktur.'],
        'pilot-trki-reading-02-q1':['İlan edilen pozisyon budur.','Kolejde öğretmen pozisyonu geçmez.','Otobüs şoförlüğü geçmez.'],
        'pilot-trki-reading-02-q2':['İşveren bu iki konuyu sordu.','Başka şehre yolculuk sorulmadı.','Kolej ders takvimi pasajda yok.'],
        'pilot-trki-reading-03-q1':['Yağmur oyun yerinin değiştirilmesinden önce başlar ve sebep olarak verilir.','Otobüsün geciktiği söylenmez.','Takım iptal istememiştir.'],
        'pilot-trki-reading-03-q2':['Otobüs beklediklerine dair ifade yoktur.','Oyuncular yeni saat duyurusunu bekler.','Antrenmanın bitişi konu edilmez.'],
        'pilot-trki-reading-04-q1':['Timur diploma kopyasını almasını hatırlatır.','Yolculuk ödeme bilgisi yoktur.','Ofiste kalma bilgisi yoktur.'],
        'pilot-trki-reading-04-q2':['Özgeçmiş yazması gerektiği söylenmez.','Pasaj açıkça yanıtı beklemesini söyler.','Koleje gitmesi gerektiği söylenmez.'],
        'pilot-trki-grammar-01':['В + предложный: в медицинском колледже doğru kurum yerleşimidir.','На медицинском колледже bu isimle doğru değildir; на употребление başka bağlamlarda mümkün olsa da burada değil.','Из yön/çıkış anlamı verir ve bu yükleme uymaz.','К yönelme/kişiye yaklaşma bildirir; lokatif cümleye uymaz.'],
        'pilot-trki-grammar-02':['Дождаться автобуса: родительный; inanimate автобус genitive.','Düz nesne gibi yalın/accusative biçim bu nötr normdaki fiil yönetimi değildir.','Dative bu fiilin tamamlayıcısı değil.','Instrumental bu yapı için gerekli değil.'],
        'pilot-trki-grammar-03':['Радоваться чему? Успеху: dative.','Yalın biçim yüklemin istediği hâl değil.','Instrumental bu yönetimde doğru değil.','Genitive bu yönetimde doğru değil.'],
        'pilot-trki-grammar-04':['Обычно и каждый месяц habitual third-person present singular gerektirir.','Past perfective, обычно ile genel alışkanlığı ifade etmez.','Infinitive, finite yüklem olarak Сергей ile kullanılamaz.','İsim hâli/edat formu fiil yuvasını doldurmaz.'],
        'pilot-trki-lexicon-01':['Noktanın tadilat sonunda kapanması ограниченный срок olan временный anlamını destekler.','Постоянный, açıkça belirtilen kapanışla çelişir.','Бессрочный, belirtilen bitiş olayıyla çelişir.'],
        'pilot-trki-lexicon-02':['Genel inceleme için yayımlanan işe alım mesajı объявление olarak adlandırılır.','Расписание zaman çizelgesidir, duyuru türü değildir.','Заявление kişinin kuruma sunduğu başvurudur; ilan edilen mesaj değildir.'],
        'pilot-trki-lexicon-03':['İlk yardım malzemeleri bulunan аптечка.','Паспорт kimlik belgesidir.','Кошелёк para/kart taşıma eşyasıdır.'],
        'pilot-trki-lexicon-04':['İş adayı ile işverenin pozisyon için yaptığı görüşme собеседование.','Совещание iş adayını değerlendirme görüşmesi değil, iş toplantısıdır.','Лекция ders anlatımıdır.']
    }[id];
    return options.map((option, index) => ({ option_id: option.option_id, disposition: index === answerIndex ? 'accepted' : 'not_accepted', rationale: reasons[index] }));
}

function targetSurface(pilotId) {
    return {
        'pilot-01':'временное','pilot-02':'учится','pilot-03':'учится','pilot-04':'научился',
        'pilot-05':'зарабатывает','pilot-06':'заработал','pilot-07':'ездит','pilot-08':'утром',
        'pilot-09':'Днём','pilot-10':'вечером','pilot-11':'оставались','pilot-12':'остаться',
        'pilot-13':'написала','pilot-14':'успевает','pilot-15':'дождались','pilot-16':'Извините',
        'pilot-17':'волнуется','pilot-18':'радуются','pilot-19':'друг','pilot-20':'день',
        'pilot-21':'дождь','pilot-22':'объявлении','pilot-23':'Собеседование','pilot-24':'аптечка',
        'pilot-25':'оплачивает'
    }[pilotId];
}

function pilotReference(role) {
    return pilotId => {
        const lexical = lexicalEntries.find(item => item.pilot_id === pilotId);
        return { lexical_unit_id: lexical.lexical_unit_id, sense_id: lexical.sense_id, pilot_id: pilotId, role, target_meaning_tr: lexical.target_meaning_tr, source_id: lexical.gramota_source_id, source_url: lexical.gramota_url };
    };
}

function buildUnlinkedTargetReview() {
    const registry = readJson('data/content-coverage/coverage-registry.v1.json');
    return {
        schema_version: 1, artifact_type: 'unlinked-content-target-classification', artifact_version: 'unlinked-target-review-v1',
        registry_sha256: sha256File('data/content-coverage/coverage-registry.v1.json'),
        classification_counts: { supported_without_dictionary_identity: registry.unlinked_content_targets.length, missing_identity_fields: 0, invalid_identity_or_sense_pair: 0 },
        classification_policy: 'No lexical identity is inferred from surface text. An absent LU/sense/canonical identity is distinguished from a partial or dangling identity.',
        records: registry.unlinked_content_targets.map(record => ({
            ...record,
            classification: 'supported_without_dictionary_identity',
            rationale_tr: 'Bağlaçlar modu, kaynaklı ifade/içerik kimliğiyle ayrı bir havuz sunabilir; sözlük LU/sense kimliği olmadığı için kelime kapsamına bağlanamaz. Mevcut mod içeriği değiştirilmedi.',
            identity_fields: { lexical_unit_id: null, sense_id: null, canonical_word_id: null },
            language_identity_assignment: 'none_surface_similarity_not_used',
            review_status: 'candidate_content_source_and_language_review_still_required'
        }))
    };
}

function collectEditorialItems() {
    const sentences = packages['sentence-candidates.v1.json'].candidates;
    const speaking = packages['speaking-candidates.v1.json'].candidates;
    const reading = packages['trki-reading-candidates.v1.json'].passages.flatMap(passage => passage.questions);
    const trkiTest = packages['trki-test-candidates.v1.json'];
    return [
        ...sentences.map(item => ({ id: item.candidate_id, mode: 'Cümle Kurma', pilot: item.pilot_id, review: item.editorial_review })),
        ...speaking.map(item => ({ id: item.candidate_id, mode: 'Speaking', pilot: item.pilot_id, review: item.editorial_review })),
        ...reading.map(item => ({ id: item.question_id, mode: 'Reading', pilot: 'Soru anlam ölçmez; pasaj bağlamı', review: item.editorial_review })),
        ...trkiTest.grammar_questions.concat(trkiTest.lexicon_questions).map(item => ({ id: item.question_id, mode: `TRKI ${item.section}`, pilot: item.pilot_id, review: item.editorial_review }))
    ];
}

function buildReviewReport() {
    return [
        buildOverviewSection(), buildSharedSentenceSection(), buildReadingSection(),
        buildTestSection(), buildDecisionSection(), buildSourceSection(),
        buildUnlinkedSection(), buildValidationSection()
    ].join('\n');
}

function buildOverviewSection() {
    return [
        '# Sözlük kapsamı içerik pilotu — ikinci eleştirel editoryal inceleme', '',
        '**Durum:** 66 mevcut aday incelendi. Bütün alıştırmalar `candidate`, `exercise_eligible:false`; hiçbir kayıt yayımlanmadı. İnceleme AI desteklidir, insan veya bağımsız dil uzmanı onayı değildir.', '',
        '| Hat | Kapsam |', '|---|---|',
        '| Cümle Kurma | 25 aday; 15 TR→RU, 10 RU→TR. 25 pilot anlam ayrı kimliklerle korunur. |',
        '| Speaking | Aynı 25 özgün Rusça cümlenin read-aloud adayları; Türkçe anlam ve hedef yüzey biçimi de ortak kaynağa bağlandı. |',
        '| TRKI Reading | 4 özgün mikro-metin / 8 soru; resmî sınav uzunluğu iddiası yok. |',
        '| TRKI Test | 4 Grammar / 4 Lexicon; her seçeneğin kabul veya ret gerekçesi JSON ve aşağıdaki tabloda. |', '',
        'Study önerisi editoryal bir sonraki adım kararıdır. Otomatik yayın yetkisi değildir. Runtime, Service Worker, mevcut yayın havuzları, kullanıcı verisi, puanlama, mastery ve Exam değişmedi.', '',
        '## İnceleme yöntemi ve ölçüm sınırları', '',
        '- 25 LU/sense çifti mevcut sözlükte doğrulandı; metin benzerliğinden yeni kimlik atanmadı. Görünüş çiftleri ve farklı sense kayıtları birleştirilmedi.',
        '- Cümle ve Türkçe karşılık; hedef anlam, kişi/zaman/görünüş, yönetim ve doğal söyleyiş bakımından ayrı okundu. Her listelenen sıra mevcut taşlardan gerçek SentenceCore ile kurulup değerlendirildi.',
        '- Alternatif listesi bütün olası doğal Rusça/Türkçe sıraları tüketmez. Listelenmeyen mümkün yanıtlar `unrecognized_answer_needs_review` olarak kalır; dilbilgisi hatası teşhisi üretilmez.',
        '- Speaking metin/transkript eşleşmesi telaffuz, akıcılık, dilbilgisi veya mastery başarısı değildir.',
        '- Reading sorularında hedef anlam kimlikleri boş, pasaj sözcükleri soru düzeyinde context olarak kayıtlıdır. Bir kelimenin pasajda bulunması, sorunun o kelimenin anlamını ölçtüğünü kanıtlamaz.',
        '- B1 etiketi editoryal seviye tahminidir; bu kısa, açık bilgi odaklı maddeler resmî B1/B2 sınav kalibrasyonu sayılmaz.', ''
    ].join('\n');
}

function buildSharedSentenceSection() {
    const rows = packages['sentence-candidates.v1.json'].candidates.map(item => `| ${item.candidate_id} / pilot-speaking:${item.candidate_id.slice(-2)} | ${item.pilot_id} / ${item.sense_id} | ${item.direction} | ${escapeTable(item.sentence_ru)} | ${escapeTable(item.sentence_tr)} | ${item.accepted_token_sequences.length} | [Kaynak](${item.sources.find(source => source.url)?.url}) |`);
    const alternatives = packages['sentence-candidates.v1.json'].candidates.map(item => `- **${item.candidate_id}:** ${item.accepted_token_sequences.map(sequence => sequence.join(' ')).join(' / ')}; liste dışı: needs_review.`);
    return [
        '## Ortak 25 cümle, anlam kimliği ve taşlar', '',
        '| Cümle / Speaking | Pilot / sense | Yön | Rusça | Türkçe | Kabul sırası | Dil kaynağı |', '|---|---|---|---|---|---:|---|', ...rows, '',
        'Pilot-05 daha kısa instrumental yapıya getirildi; önceki instrumental kullanım hata ilan edilmedi. Pilot-12’nin amaç ifadesi zaten mevcuttu ve korundu. Pilot-15 artık otobüsü “yakalamayı” iddia etmiyor; otobüs gelene kadar beklemeyi anlatıyor. Pilot-16’da mümkün bir ek nezaket olan lütfen, çeldiricilerden çıkarıldı. Pilot-17’de iki eylem görüşme sırasında birleştirildi. Pilot-19’daki kaynaksız bisiklet iyeliği kaldırıldı. Pilot-21 ve 23’te Türkçe doğallık, pilot-25’te Rusça tarih dizimi düzeltildi.', '',
        '### Listelenen kabul sıraları', '', ...alternatives, ''
    ].join('\n');
}

function buildReadingSection() {
    const passages = packages['trki-reading-candidates.v1.json'].passages;
    const passageBlocks = passages.flatMap(passage => [`### ${passage.id}`, '', passage.text, '', `Türkçe: ${passage.tr}`, '', `Pasajda bilinçli kullanılan pilotlar: ${passage.targets.join(', ')}; ek bağlam: ${passage.context.join(', ') || 'yok'}. Bu roller pasaj içerik seçimini anlatır; sorularda lexical ölçüm iddiası yok.`, '']);
    const rows = passages.flatMap(passage => passage.questions.map(question => `| ${question.question_id} | ${question.prompt} | ${question.options[question.answer_index].text} | ${question.text_evidence.sentence_indexes_one_based.join(', ')} | ${escapeTable(question.rationale_tr)} |`));
    return ['## Reading metin/soru incelemesi', '', ...passageBlocks, '| Soru | Kök | Kabul edilen yanıt | Kanıt: pasaj cümlesi | Gerekçe |', '|---|---|---|---:|---|', ...rows, '', ...buildOptionRows(passages.flatMap(passage => passage.questions)), ''].join('\n');
}

function buildTestSection() {
    const artifact = packages['trki-test-candidates.v1.json'];
    const questions = artifact.grammar_questions.concat(artifact.lexicon_questions);
    const rows = questions.map(question => `| ${question.question_id} | ${question.pilot_id} / ${question.sense_id} | ${question.prompt} | ${question.options.find(option => question.accepted_option_ids.includes(option.option_id)).text} | ${escapeTable(question.answer_rationale_tr)} | [Dil kaynağı](${question.language_sources.find(source => source.url)?.url}) |`);
    return ['## Grammar ve Lexicon incelemesi', '', '| Soru | Hedef anlam | Kök | Anahtar | Gerekçe | Kaynak |', '|---|---|---|---|---|---|', ...rows, '', ...buildOptionRows(questions), ''].join('\n');
}

function buildOptionRows(questions) {
    const rows = questions.flatMap(question => question.option_reviews.map(review => `| ${question.question_id} | ${question.options.find(option => option.option_id === review.option_id).text} | ${review.disposition === 'accepted' ? 'Kabul' : 'Kabul dışı'} | ${escapeTable(review.rationale)} |`));
    return ['| Soru | Seçenek | Karar | Seçeneğe özgü gerekçe |', '|---|---|---|---|', ...rows];
}

function buildDecisionSection() {
    const items = collectEditorialItems();
    const recommended = items.filter(item => item.review.study_recommendation === 'recommend_study');
    const held = items.filter(item => item.review.study_recommendation === 'hold');
    const rows = items.map(item => `| ${item.id} | ${item.mode} | ${escapeTable(item.review.rationale)} | ${escapeTable(item.review.correction)} | ${escapeTable(item.review.remaining_uncertainty)} | ${decisionLabel(item.review.study_recommendation)} |`);
    return [
        '## 66 maddelik karar tablosu', '',
        '| Kimlik | Hat | İnceleme sonucu / gerekçe | Yapılan düzeltme | Kalan somut belirsizlik | Study kararı |', '|---|---|---|---|---|---|', ...rows, '',
        `### Study’ye önerilen kesin aday listesi (${recommended.length})`, '',
        ...chunk(recommended.map(item => item.id), 4).map(group => `- ${group.map(id => '`' + id + '`').join(', ')}`), '',
        `### Bekleyenler (${held.length})`, '',
        ...held.map(item => `- **${item.id}:** ${item.review.remaining_uncertainty}`), '',
        'Somut bekleme konusu pilot-02’nin kurum çevirisidir. Öneri: Rusya’daki eğitim kurumu bağlamı için “meslek okulu” karşılığını seçmek veya колледж terimine kısa açıklama eklemek. Kaynak Rusça cümle ve öğrenim görme sense’i doğrudur; bu tur bağlam çevirisi kararı zorlanmadı.', '',
        '**Genel yayın kapısı:** İnsan/bağımsız uzman incelemesi ve ürün sahibinin son onayı ayrıca bekleniyor. Bu genel kapı, yukarıdaki somut iki bekleyen kayıtla aynı şey değildir. 66/66 kayıt candidate ve ineligible kalır; Study runtime havuzuna eklenen kayıt sayısı 0.', ''
    ].join('\n');
}

function buildSourceSection() {
    const rows = lexicalEntries.map(entry => `| ${entry.pilot_id} | ${entry.lexical_unit_id} / ${entry.sense_id} | [${entry.russian_surface}](${entry.gramota_url}) | ${escapeTable(entry.grammatical_review.evidence_summary)} |`);
    return [
        '## Maddeye özgü dil kanıtı ve kaynak sınırları', '',
        '| Pilot | Sözlük kimlikleri | Rusça dil kaynağı | Kaynakta kontrol edilen sınırlı iddia |', '|---|---|---|---|', ...rows, '',
        '- Tartışmalı iddialar için bağlantı bulunmasıyla yetinilmedi: Gramota içindeki словарь metni/yönetim örüntüsü okundu. Учиться maddesinde kurumda öğrenim, зарабатывать maddesinde araç hâli уроками, радоваться maddesinde başarıya sevinmenin datifi, оплатить maddesinde счёт nesnesi ve несовершенный оплачивать biçimi görüldü.',
        '- Дождаться için sözlükte beklenenin gelmesine kadar bekleme anlamı; Gramota №260462 yanıtında cansız autobus için genitif yönetimi kontrol edildi. Doğrudan soru sayfası bu araçta 403 döndürdü; yanıtın tam içeriği Gramota’nın kendi arama sayfasında görüldü. Bu erişim sınırı saklanır; canlı nesnelere otomatik genelleme yapılmaz.',
        '- Временный, объявление, собеседование ve аптечка kaynakları yalnız Rusça anlam ve yapı için kullanıldı. Türkçe çeviriler bu tur iki dil arasında AI editoryal karşılaştırmasıdır; bağımsız çift dilli sözlük veya insan onayı değildir.',
        '- Her kaynakta erişim tarihi 2026-10-14 ve yeniden kullanım sınırı `source-catalog.v1.json` içindedir. Ana sözlük şeması/POS alanı değiştirilmedi. canonical_word_id olmayan kayıtlarda null korunur.',
        '- [Gramota kullanım koşulları](https://gramota.ru/polzovatelskoe-soglashenie): açık yeniden dağıtım lisansı belirlenmedi; özgün alıştırma ve kısa paraphrase kanıt notları kullanıldı. Sözlük örnek cümleleri veya uzun sayfa metinleri kopyalanmadı.',
        '- [Puşkin TRKI](https://www.pushkin.institute/certificates/trki/) ve [MSU RKI](https://test.irlc.msu.ru/trki/) yalnız görev biçimi kaynaklarıdır; resmî soru, pasaj, seçenek veya anahtar kopyalanmadı.', ''
    ].join('\n');
}

function buildUnlinkedSection() {
    const unlinked = readJson(path.join(OUTPUT, 'unlinked-targets-review.v1.json'));
    const rows = unlinked.records.map(record => `| ${record.content_id} | ${record.target_content_id} | ${record.classification} |`);
    return ['## Önceki 41 kimliksiz hedef sınıflandırması', '', 'Bu tur değiştirilmedi: 41 sözlük kimliği olmayan, dedicated Bağlaçlar sözleşmesince desteklenen hedef; 0 eksik kısmi kimlik; 0 geçersiz LU/sense çifti. Yüzey metninden kimlik atanmadı.', '', '| Kayıt | Hedef içerik kimliği | Sınıf |', '|---|---|---|', ...rows, ''].join('\n');
}

function buildValidationSection() {
    return ['## Üretim ve doğrulama', '', '```sh', 'node scripts/build-vocabulary-content-pilot.mjs', 'node --test tests/content-coverage-pilot.test.js', 'npm test', 'git diff --check', '```', '', 'Testler kimlik/taş/anahtar/kapsam bütünlüğünü ve adayların runtime dışı tutulmasını kanıtlar. Dilsel inceleme sonucu test sayısından çıkarılmaz; bu iki kanıt ayrı raporlanır.', ''].join('\n');
}

function decisionLabel(value) {
    const label = { recommend_study: 'Study için öner', correction_required: 'Düzeltme gerekli', hold: 'Beklet' }[value];
    if (!label) throw new Error(`Unknown editorial decision: ${value}`);
    return label;
}

function escapeTable(value) { return String(value || '').replaceAll('|', '\\|').replaceAll('\n', ' '); }
function chunk(values, size) { const groups = []; for (let index = 0; index < values.length; index += size) groups.push(values.slice(index, index + size)); return groups; }

function tokenize(sentence) { return sentence.match(/[^\s]+/gu) || []; }
function readJson(relativePath) { return JSON.parse(fs.readFileSync(path.join(ROOT, relativePath), 'utf8')); }
function writeJson(filePath, artifact) { fs.writeFileSync(filePath, `${JSON.stringify(artifact, null, 2)}\n`, 'utf8'); }
function sha256File(relativePath) { return crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, relativePath))).digest('hex'); }
