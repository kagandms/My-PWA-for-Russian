# Batch 02 — aday teslimi ve doğrulama, 2026-10-16

**Yayınlanmadı.** Bu görev yalnız özgün aday içerik ve inceleme paketi hazırladı. Runtime, Service Worker, normal Quiz/Typed Recall/Production, attempt/mastery/puanlama ve backup değişmedi. Commit, push veya deploy yapılmadı.

## Teslim sayıları

| İçerik | Yeni aday |
|---|---:|
| Bağlaçlar | 17 |
| Cümle Kurma | 50 (30 TR→RU, 20 RU→TR) |
| Speaking read-aloud | 50 |
| TRKI Reading | 10 soru / 5 mikro-metin |
| TRKI Grammar | 10 |
| TRKI Lexicon | 10 |
| **Toplam alıştırma** | **147** |

50 benzersiz sözlük anlamı seçildi; sayı açığı **0**. Tamamının birim/anlam kimlikleri mevcut sözlükte reviewed/eligible; needs_review alınmadı. Sicilde dört modun hiçbirinde açık kimlikle hedef kullanımları yoktu. Bu, kelimenin tüm metinlerde hiç bulunmadığı anlamına gelmez. Tür incelemesi ayrı metadata'da 21 isim, 14 sıfat, 10 fiil ve 5 zarf olarak kaydedildi; kaynak sözlükte part_of_speech hâlâ unknown ve entry_type bunun yerine kullanılmadı. Mod uygunluğu yalnız yazılan örnek ve cevap sözleşmesiyle sınırlı AI editoryal karardır; global uygunluk veya dil uzmanı onayı değildir.

Mevcut Bağlaçlar: **45 ifade / 7 soru**. Aday artışları zıtlık +3, sebep +0, sonuç +2, taviz +2, amaç +2, koşul +2, ekleme/sıralama +3, örnekleme/özetleme +3. Ancak ayrı yayın kararından sonra toplam 24 ve grup başına 3 olabilir; mevcut havuz bu görevde 7 kaldı.

## Dosyalar ve inceleme kararları

- [147 alıştırma için madde bazlı inceleme](content-expansion-batch-02-review-2026-10-16.md): 50 anlamın RU/TR cümleleri, mevcut kimlikler, kaynak iddiası, yön/taş sıraları, bütün bağlaç seçeneklerinin gerekçeleri ve kabul edilen her tam cümle, 30 TRKI sorusunun seçenek incelemeleri.
- [Aday dosyaları](../data/content-coverage/expansion-batch-02-candidates/): authoring seeds, kaynak gözlemleri/kataloğu, anlam seçimi/incelemesi, Cümle Kurma, Speaking, Bağlaçlar ve TRKI JSON çıktıları.
- [Üretici](../scripts/build-content-expansion-batch-02.mjs) yalnız bu yeni aday dosyaları ve inceleme raporunu üretir. Eski pilot/aday klasörü düz JSON sözleşmesiyle korundu.

Tüm 147 kayıt **candidate / exercise_eligible:false**. İnceleme, somut cevap/anlam uyuşmazlığı saptanmayanları kişisel Study için sahip incelemesine önerir; bu yayın kararı değildir. AI incelemesi insan veya bağımsız uzman olarak etiketlenmedi. 68 kabul edilen taş dizisi açıkça listelendi; olası tüm doğal sıraların tüketildiği iddia edilmedi. Beş bağlaç sorusunda birden fazla seçenek kabul edildi. Bağlaç 15'te ilk taslağın а именно seçeneği açıklama/liste ve noktalama kapsamını değiştirdiği için çıkarıldı. Kedi ve yönetici içeren iki TR→RU maddesinde eril Rusça biçimler için görünür bağlam eklendi.

### Seçilmeyenler ve kalan sınırlar

- **Восхищаться** (sense:213ec5905cee3126830b): bulunan kaynak yanıtları isim восхищение veya farklı görünüşteki восхититься ağırlıklıydı. Bunlar bu fiilin doğrulaması sayılmadı; Находиться ayrı kaynakla seçildi. Başka anlamdan veya görünüş çiftinden otomatik kimlik/eşdeğerlik çıkarılmadı.
- **с целью**: adlaştırma/mastar tercihindeki kaynak kapsamı bu batch içinde tamamlanmadı; yeni amaç sorusu **в целях + genitif** ile kuruldu. 45 ifadenin tümü yeniden onaylanmış sayılmadı.
- **булочка / çörek**, **вслух / yüksek sesle** için bağlam ve ifade sınırı kaydedildi. İkincisi duyulabilir okumayı anlatır; bağırma, telaffuz veya ses şiddeti puanı değildir. Daha farklı Türkçe sunum istenirse taş envanteri yeniden incelenmeli.
- Tüm maddelerde sahip yayın kararı, bağımsız insan incelemesi ve seviye/çeldirici zorluğu kalibrasyonu henüz yok. Bunlar teknik test başarısıyla ikame edilmedi. B1 yalnız editoryal öneri; bazı uyum/temel anlam soruları B1 için kolay olabilir.

## Kaynak kararları

Gramota madde bazında tür, anlam, çekim/yönetim ve noktalama iddialarını destekler; her kaydın ilgili URL'si, erişim tarihi ve desteklediği iddia kaynak gözlemleri ve inceleme tablolarında ayrı. Türkçe hedefler proje sözlüğünden, özgün bağlam çevirileri AI editoryal çalışmadan gelir; bağımsız iki dilli doğrulama iddia edilmez. Kaynak cümleleri aktarılmadı; açık yeniden dağıtım izni varsayılmadı. Bazı doğrudan sayfa isteklerinde 403/429 alındı; web aracının döndürdüğü sözlük madde metni ile salt bağlantı bulunması ayrıldı.

[Puşkin Enstitüsü resmî TRKI sayfası](https://www.pushkin.institute/certificates/trki/) beş alt test ve günlük/sosyokültürel beceri hedeflerine kaynak. Açık yeniden dağıtım izni saptanmadığından resmî pasaj/soru/şık/cevap anahtarı kopyalanmadı. Güncel B1 PDF bağlantısı araçta alınamadı; ayrıntılı resmî çoktan seçmeli format veya resmî sınav uzunluğu eşdeğerliği iddia edilmedi. Kısa metinler ve tüm sorular bu paket için özgün yazıldı. Kaynak araştırmasının erişim tarihi 2026-10-14; paket tamamlama ve koruma denetimi 2026-10-16.

## Kontroller

- **npm test: 490/490 geçti**, 0 başarısız, 0 atlanan. Yeni test dosyasındaki **13 kontrol** de bu pakette geçti.
- İlk tam koşu 488/489 idi: yeni alt klasör eski pilotun düz JSON dizini varsayımıyla çakıştı. Yalnız yeni paket ayrı aday konumuna taşındı; eski test veya kullanıcı dosyası değiştirilmedi. Son koşu tamamen geçti.
- 50 anlamın kimlik ve eligibility sınırları; hatalı kimlik ve needs_review negatif kontrolleri; benzersiz 147 aday kimliği; iki yön; 68 taş sırasının mevcut motorla kurulması; liste dışı yanıtın `unrecognized_answer_needs_review / undetermined` sonucu kontrol edildi.
- Bağlaç seçenek/anahtarları, kabul edilen tam cümlelerin boşluğa gerçek yerleştirmeyle eşleşmesi, özgün örnek ve kaynak metadata alanları kontrol edildi. Bu kontroller Rusça doğallığını ispatlamaz.
- 30 TRKI adayı mevcut validator/repository ile izole bellekte Study'ye alındı, tüm Exam kuyruklarından dışlandı. Önceki 5 objective Exam kimliği korundu. Gerçek controller ve attempt/profile sözleşmeleriyle doğru/yanlış seçimin ikisi de puansız practice üretti: **score:null**, objective/mastery/Error Notebook/adaptive false. Çift gönderim tek kayıt olarak kaldı; puanlı practice mutasyonu reddedildi.
- Mevcut 64 maddelik yayın manifesti kontrolü ve kapsam sicili `--check` başarılı; mevcut yayın dosyaları ve sicil yenilenmedi.
- `git diff --check` temiz. Yeni dosyalar ayrıca whitespace kontrolünden geçirildi.

```sh
node scripts/build-content-expansion-batch-02.mjs --check
node --test tests/content-expansion-batch-02.test.js
npm test
git diff --check
```

[Makineyle okunabilir doğrulama](evidence/content-expansion-batch-02/validation-results.json) · [Test özeti](evidence/content-expansion-batch-02/test-results.txt) · [Git/worktree başlangıç kaydı](evidence/content-expansion-batch-02/preflight.json) · [Son Git status](evidence/content-expansion-batch-02/git-status-final.txt).

## Koruma

Ana kök `/Users/kagansmtdms/Downloads/Проекты/Ru-Tr-main`; HEAD `2d28a0b6c374d4b05094058073eaa26f47837e62`, main. Tamamlama turu öncesi snapshot'taki **315 mevcut dosyanın tamamı byte olarak korundu**. Ana checkout başlangıçtaki kirli işleriyle duruyor; bu görev yalnız yeni aday/üretici/test/rapor/kanıt dosyaları ekledi. `sentence-practice-phase1` HEAD/status aynı; oraya yazılmadı. Runtime sayıları 53 / 324 / 32 / 7, SW rutr-v91 olarak kaldı. Kullanıcı depolamasına erişilmedi; testler yalnız yeni bellek Map'i kullandı. Reset/stash/silme/formatlama, commit, push, yayın entegrasyonu veya deploy yok.

## 50 anlamın aday mod eşleşmeleri

Cümle ve Speaking her anlamı kapsar. TRKI'nin aşağıdaki kimlikleri yalnız ilgili hedef veya context rolünü belirtir; metinde geçme sözcük anlamı/mastery ölçümü sayılmaz. Diğer anlamlar TRKI'ye zorlanmadı.

| Batch / anlam | Cümle | Speaking | TRKI hedef | TRKI bağlam |
|---|---|---|---|---|
| expansion02-01 — Дача / Yazlık | expansion02-sentence:01 | expansion02-speaking:01 | expansion02-trki-lexicon:01 | expansion02-trki-reading:05-q1; expansion02-trki-reading:05-q2 |
| expansion02-02 — Мокрый / Islak | expansion02-sentence:02 | expansion02-speaking:02 | expansion02-trki-lexicon:07 | yok |
| expansion02-03 — Смелый / Cesur | expansion02-sentence:03 | expansion02-speaking:03 | bu batch için değerlendirilmedi | yok |
| expansion02-04 — Весёлый / Neşeli | expansion02-sentence:04 | expansion02-speaking:04 | bu batch için değerlendirilmedi | yok |
| expansion02-05 — Грустный / Üzgün | expansion02-sentence:05 | expansion02-speaking:05 | bu batch için değerlendirilmedi | yok |
| expansion02-06 — Толстый / Kalın | expansion02-sentence:06 | expansion02-speaking:06 | expansion02-trki-grammar:08 | yok |
| expansion02-07 — Бледный / Soluk | expansion02-sentence:07 | expansion02-speaking:07 | bu batch için değerlendirilmedi | yok |
| expansion02-08 — Сытый / Tok | expansion02-sentence:08 | expansion02-speaking:08 | expansion02-trki-lexicon:08 | yok |
| expansion02-09 — Кислый / Ekşi | expansion02-sentence:09 | expansion02-speaking:09 | expansion02-trki-grammar:09 | yok |
| expansion02-10 — Тонкий / İnce | expansion02-sentence:10 | expansion02-speaking:10 | expansion02-trki-grammar:10 | yok |
| expansion02-11 — Широкий / Geniş | expansion02-sentence:11 | expansion02-speaking:11 | bu batch için değerlendirilmedi | yok |
| expansion02-12 — Узкий / Dar | expansion02-sentence:12 | expansion02-speaking:12 | bu batch için değerlendirilmedi | yok |
| expansion02-13 — Вежливый / Kibar | expansion02-sentence:13 | expansion02-speaking:13 | expansion02-trki-lexicon:09 | yok |
| expansion02-14 — Солнечный / Güneşli | expansion02-sentence:14 | expansion02-speaking:14 | bu batch için değerlendirilmedi | yok |
| expansion02-15 — Дождливый / Yağmurlu | expansion02-sentence:15 | expansion02-speaking:15 | bu batch için değerlendirilmedi | expansion02-trki-reading:05-q1; expansion02-trki-reading:05-q2 |
| expansion02-16 — Встреча / Buluşma | expansion02-sentence:16 | expansion02-speaking:16 | bu batch için değerlendirilmedi | expansion02-trki-reading:02-q1; expansion02-trki-reading:02-q2 |
| expansion02-17 — Черновик / Taslak | expansion02-sentence:17 | expansion02-speaking:17 | expansion02-trki-lexicon:02 | expansion02-trki-reading:02-q1; expansion02-trki-reading:02-q2 |
| expansion02-18 — Чистовик / Temize çekilmiş son nüsha | expansion02-sentence:18 | expansion02-speaking:18 | expansion02-trki-lexicon:03 | yok |
| expansion02-19 — Аудитория / Sınıf | expansion02-sentence:19 | expansion02-speaking:19 | expansion02-trki-grammar:07 | expansion02-trki-reading:01-q1; expansion02-trki-reading:01-q2 |
| expansion02-20 — Афиша / Afiş | expansion02-sentence:20 | expansion02-speaking:20 | expansion02-trki-lexicon:04 | expansion02-trki-reading:02-q1; expansion02-trki-reading:02-q2 |
| expansion02-21 — Банка / Kavanoz | expansion02-sentence:21 | expansion02-speaking:21 | expansion02-trki-grammar:06 | yok |
| expansion02-22 — Бланк / Form | expansion02-sentence:22 | expansion02-speaking:22 | expansion02-trki-lexicon:05 | yok |
| expansion02-23 — Булочка / Çörek | expansion02-sentence:23 | expansion02-speaking:23 | bu batch için değerlendirilmedi | yok |
| expansion02-24 — Воздух / Hava | expansion02-sentence:24 | expansion02-speaking:24 | bu batch için değerlendirilmedi | expansion02-trki-reading:05-q1; expansion02-trki-reading:05-q2 |
| expansion02-25 — Вокзал / Tren İstasyonu | expansion02-sentence:25 | expansion02-speaking:25 | expansion02-trki-lexicon:06 | expansion02-trki-reading:03-q1; expansion02-trki-reading:03-q2 |
| expansion02-26 — Свет / Işık | expansion02-sentence:26 | expansion02-speaking:26 | bu batch için değerlendirilmedi | yok |
| expansion02-27 — Темнота / Karanlık | expansion02-sentence:27 | expansion02-speaking:27 | bu batch için değerlendirilmedi | yok |
| expansion02-28 — Разрешение / İzin | expansion02-sentence:28 | expansion02-speaking:28 | bu batch için değerlendirilmedi | expansion02-trki-reading:05-q1; expansion02-trki-reading:05-q2 |
| expansion02-29 — Покупка / Alış | expansion02-sentence:29 | expansion02-speaking:29 | bu batch için değerlendirilmedi | expansion02-trki-reading:03-q1; expansion02-trki-reading:03-q2; expansion02-trki-reading:04-q1; expansion02-trki-reading:04-q2 |
| expansion02-30 — Продажа / Satış | expansion02-sentence:30 | expansion02-speaking:30 | bu batch için değerlendirilmedi | expansion02-trki-reading:03-q1; expansion02-trki-reading:03-q2 |
| expansion02-31 — Чистота / Temizlik | expansion02-sentence:31 | expansion02-speaking:31 | bu batch için değerlendirilmedi | expansion02-trki-reading:04-q1; expansion02-trki-reading:04-q2 |
| expansion02-32 — Грязь / Kir | expansion02-sentence:32 | expansion02-speaking:32 | bu batch için değerlendirilmedi | expansion02-trki-reading:04-q1; expansion02-trki-reading:04-q2 |
| expansion02-33 — Польза / Yarar | expansion02-sentence:33 | expansion02-speaking:33 | bu batch için değerlendirilmedi | yok |
| expansion02-34 — Вред / Zarar | expansion02-sentence:34 | expansion02-speaking:34 | bu batch için değerlendirilmedi | yok |
| expansion02-35 — Согласие / Onay | expansion02-sentence:35 | expansion02-speaking:35 | expansion02-trki-lexicon:10 | expansion02-trki-reading:04-q1; expansion02-trki-reading:04-q2 |
| expansion02-36 — Ловить / Tutmak, yakalamak | expansion02-sentence:36 | expansion02-speaking:36 | expansion02-trki-grammar:05 | yok |
| expansion02-37 — Кашлять / Öksürmek | expansion02-sentence:37 | expansion02-speaking:37 | bu batch için değerlendirilmedi | yok |
| expansion02-38 — Сердиться / Kızmak | expansion02-sentence:38 | expansion02-speaking:38 | expansion02-trki-grammar:03 | yok |
| expansion02-39 — Сомневаться / Şüphe duymak | expansion02-sentence:39 | expansion02-speaking:39 | expansion02-trki-grammar:02 | yok |
| expansion02-40 — Принадлежать / ait olmak | expansion02-sentence:40 | expansion02-speaking:40 | expansion02-trki-grammar:01 | expansion02-trki-reading:05-q1; expansion02-trki-reading:05-q2 |
| expansion02-41 — Сообщать / Bildirmek | expansion02-sentence:41 | expansion02-speaking:41 | bu batch için değerlendirilmedi | yok |
| expansion02-42 — Находиться / Bulunmak | expansion02-sentence:42 | expansion02-speaking:42 | bu batch için değerlendirilmedi | yok |
| expansion02-43 — Хвалить / Övmek | expansion02-sentence:43 | expansion02-speaking:43 | bu batch için değerlendirilmedi | yok |
| expansion02-44 — Мириться / Barışmak | expansion02-sentence:44 | expansion02-speaking:44 | bu batch için değerlendirilmedi | yok |
| expansion02-45 — Соблюдать / Kurala uymak | expansion02-sentence:45 | expansion02-speaking:45 | expansion02-trki-grammar:04 | yok |
| expansion02-46 — Вслух / Yüksek sesle | expansion02-sentence:46 | expansion02-speaking:46 | bu batch için değerlendirilmedi | yok |
| expansion02-47 — Вовремя / Zamanında | expansion02-sentence:47 | expansion02-speaking:47 | bu batch için değerlendirilmedi | yok |
| expansion02-48 — Впервые / İlk kez | expansion02-sentence:48 | expansion02-speaking:48 | bu batch için değerlendirilmedi | yok |
| expansion02-49 — Нечаянно / Yanlışlıkla | expansion02-sentence:49 | expansion02-speaking:49 | bu batch için değerlendirilmedi | yok |
| expansion02-50 — Сзади / Arkada | expansion02-sentence:50 | expansion02-speaking:50 | bu batch için değerlendirilmedi | yok |
