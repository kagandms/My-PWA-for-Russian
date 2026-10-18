# 64 adayın yerel Study entegrasyonu — 2026-10-14

Bu teslim, içerik sahibinin bu görevde verdiği **kişisel Study yayın kararıyla** yapıldı. AI editoryal inceleme, sahip kararı ve `independent_human_review:false` ayrı alanlardır. İnsan veya bağımsız dil uzmanı onayı iddiası yoktur. Commit, push veya deploy yapılmadı.

## Kapsam ve sayımlar

| Havuz | Önce | Eklenen | Sonra |
|---|---:|---:|---:|
| Cümle Kurma | 29 | 24 | 53 |
| TR→RU | 17 | 14 | 31 |
| RU→TR | 12 | 10 | 22 |
| Speaking read-aloud | 300 | 24 | 324 |
| TRKI Reading soru | 6 | 8 (4 yeni mikro-metin) | 14 |
| TRKI Grammar | 4 | 4 | 8 |
| TRKI Lexicon | 4 | 4 | 8 |
| TRKI Writing | 2 | 0 | 2 |
| Tüm TRKI soru | 16 | 16 | 32 |
| TRKI objective Exam uygun | 5 | 0 | 5 |

Speaking'in mevcut bir practice read-aloud ve bir prompted kaydı bu 324 sayısının dışındadır ve korundu. Bağlaç içeriği değişmedi. Pilotun 25 anlamından 24'ü yeni Cümle Kurma ve Speaking yayınında temsil ediliyor; 02 numaralı anlamın iki adayı bekliyor. TRKI bütün anlamları zorla kapsamaz; Reading'deki sözcükler açık context kimlikleridir.

## Manifest ve kaynak sözleşmesi

- [Makineyle doğrulanabilir manifest](../data/content-coverage/pilot-study-publication.v1.json): tam 64 aday, kaynak dosya/sürüm/SHA-256, aday→runtime kimliği, iki hariç kayıt ve sahip kararı.
- [Özgün kaynak artifact'i](../data/study/pilot-sources.v1.json): `pilot-study-sources-v1`; 24 ortak cümle, 4 metin, 16 sorunun sürümlü özgün kaynağı. Resmî sınav metni değildir. Dil/kullanım kaynakları ve asıl adaylara bağlantılar korunur.
- Aday dosyaları ve ikinci inceleme belgesi değişmedi. Belgede eski “yayınlanmadı” bilgisi tarihsel aday teslimini anlatır; güncel yayın durumu bu manifestte tutulur.
- Cümle Kurma ve Speaking runtime kopyalarında `verified/eligible` yalnız mevcut sözleşmenin sahipçe onaylanmış Study içerik kapısını ifade eder; bağımsız uzman onayı değildir. AI inceleme bilgisi ayrıca korunur.
- Speaking özgün kayıtları gerçek dosyanın UTF-8 SHA-256 değeri, sürüm, belge ve cümle kimliğiyle doğrulanır. Legacy kaynak hash/line/index kapısı korunur. Özgün kayıtlarda sahte legacy satır veya cümle indeksi yoktur. Yeni 24 kayıt read-aloud kuyruğunda önce gösterilir; ardından önceki 300 kayıt eski sırasıyla kullanılabilir. Adaptive kuyruğa bu Study yayını eklenmez.
- Yeni 16 TRKI sorusu `candidate`, `exercise_eligible:false`, `exam_eligible:false`, `practice_only` kalır. Bu, Study'de erişilebilir olmalarına engel değildir. Attempt kayıtları `score:null`, `objective_scoreable:false`, `mastery_eligible:false`, `error_notebook_eligible:false`; incelenmiş yanıt ve gerekçe puansız geri bildirimde görünür. Resmî biçim kaynağı yalnız görev biçimi içindir. B1 editoryal tahmindir.
- Yayın kaynakları aday klasörünün dışında; attempt kimlikleri mevcut namespace'lerde. `candidate_id`, varsa `pilot_id`, içerik sürümü ve kaynak bağı korunur. Statik sicil/manifest kullanıcı yedeğine eklenmedi.
- [Kapsam sicili raporu](content-coverage-report-2026-10-14.md) ve JSON/CSV yenilendi. İçerik varlığı, sahip Study yayını ve uygunluk ayrı tutulur. İncelenmemiş mod uygunluğu unknown kalır.

## Bekleyen iki kayıt

`pilot-sentence:02` ve `pilot-speaking:02` yayın dışıdır. `колледж` ile Türkçe “kolej” kurumları örtüşmüyor; Rusya'daki mesleki eğitim kurumu açıklaması veya “meslek okulu” çevirisi için somut içerik kararı bekleniyor. Kaynak adaylar `candidate/exercise_eligible:false` durumunda korundu.

## Uygulama, cache ve kayıt kontrolleri

Mevcut motorlar kullanıldı. Cümle taşlarının kabul edilen alternatifleri gerçek motorla kurulup kabul edildi; listede bulunmayan muhtemel yanıtın belirsiz değerlendirme yolu korunur. Speaking transcript gözlemi telaffuz/dilbilgisi/mastery onayı değildir. Mikrofon ve kayıt semantiği değişmedi; raw ses kullanıcı kaydına yazılmıyor.

Service Worker **rutr-v90 → rutr-v91**. Yeni özgün kaynak dosyası precache ve mevcut network-first akışına eklendi. Aday klasörleri, test harness'i, sicil ve yayın manifesti precache dışında. Yeni mastery veya değerlendirme sistemi yok.

## Doğrulama kanıtı

- Tam `npm test`: **477/477 geçti**, 0 başarısız/atlanmış.
- `node scripts/publish-content-coverage-pilot.mjs --check`: 64 kayıt ve tüm runtime çıktıları tekrar üretilebilir.
- `node scripts/build-content-coverage.mjs --check`: sicil ve rapor güncel.
- `git diff --check`: temiz.
- Allowlist, hariç 02 kayıtları, kimlikler, çakışmalar, mevcut kayıtların değer/sıra korunması, kaynak byte hash/sürüm/hedef eşleşmesi ve bozuk kaynak reddi, tüm taş alternatifleri, TRKI Study/Exam ayrımı ve offline cache geçişi test edildi.

### Gerçek uygulama ekranı

[Tarayıcı sonuçları](evidence/pilot-study-publication-2026-10-14/browser-results.json), Chrome/152.0.7977.54, izole geçici profil, gerçek `index.html`; test harness'i değil. Gerçek kullanıcı localStorage'ına erişilmedi. Kart → alıştırma → cevap → geri bildirim → çıkış akışı DOM düğmelerine tıklanarak tamamlandı:

- İki Cümle Kurma yönünde yeni **24/24** kayıt; eski kayıtlar atlama düğmesiyle geçildi. [TR→RU geri bildirim](evidence/pilot-study-publication-2026-10-14/02-sentence-bus-feedback.png), [RU→TR geri bildirim](evidence/pilot-study-publication-2026-10-14/04-sentence-ru-tr-feedback.png), iki oturum özeti ve ana menü dönüşü doğrulandı.
- Speaking **24/24** yeni kayıt; ardından ilk legacy kayıt açıldı. [Transcript/kayıt geri bildirimi](evidence/pilot-study-publication-2026-10-14/06-speaking-controlled-transcript.png). Chrome test mikrofonu ve kontrollü SpeechRecognition sonucu kullanıldı; gerçek STT servisi, fiziksel mikrofon veya telaffuz UAT'si değildir.
- Reading **8/8**, Grammar/Lexicon **8/8** yeni soru Study'de açıldı, puansız attempt alanları okundu. [Reading](evidence/pilot-study-publication-2026-10-14/07-reading-practice-feedback.png), [Test](evidence/pilot-study-publication-2026-10-14/08-test-practice-feedback.png).
- B1 Test Exam gerçek ekranda eski iki uygun soruyla tamamlandı; yeni kayıt yok, [özet](evidence/pilot-study-publication-2026-10-14/09-exam-legacy-only-summary.png). Tüm seviyelerdeki 5 mevcut objective Exam kaydının ayrımı ayrıca testlerle korunuyor.
- Başlangıçta yalnız izole profilde eski `rutr-v90` cache'i oluşturuldu; yeni SW aktivasyonunda silindi. Gerçek önceki sürüm SW'si kurulu cihaz testi değildir. Ağ kapatılarak sayfa yeniden yüklendi: 53 cümle/32 TRKI ve Speaking 324 kayıt, özgün kaynak hash doğrulamasıyla açıldı. [Offline ekran](evidence/pilot-study-publication-2026-10-14/10-offline-speaking-original-source.png). İzole localStorage sentinel'i korundu, sayfada JS hatası yok.
- İlk denemede Python yerel sunucusu paralel asset isteklerini `ERR_CONNECTION_RESET` ile düşürdü. Node HTTP sunucusunda aynı uygulama/kodla yeniden kontrol geçti; bu nedenle uygulamada yükleme sırası değişikliği yapılmadı.

Bu kanıt dil uzmanı veya gerçek kullanıcı onayı değildir. Canlı site, fiziksel cihaz ve gerçek ses tanıma servisi bu görevde doğrulanmadı.

Tarayıcı kontrolünü bir yerel statik sunucu üzerinde tekrarlamak için:

```sh
node scripts/verify-pilot-study-browser.mjs --url http://127.0.0.1:4388/ --output /tmp/rutr-pilot-browser-evidence
```

Sunucu proje kökünü sunmalı; test yalnız localhost/127.0.0.1 kabul eder. Puppeteer ve Chrome çalışma ortamında bulunmalıdır; package/dependency değişikliği yapılmadı. Test yeni geçici profil açar.

## Değişen alanlar ve koruma

Runtime: `js/speaking-exercise-repository.js`, `js/speaking-mode.js`, `js/speaking-adaptive-provider.js`, `js/trki-mode.js`. İçerik: Cümle Kurma/Speaking/TRKI runtime artifact'leri ve TRKI kaynak kataloğu; yeni özgün kaynak ve yayın manifesti. Sicil: registry modülü, JSON/CSV/rapor. SW sürüm/asset listesi ve ilgili test beklentileri güncellendi. Üretici, yayın testleri ve izole tarayıcı kontrol betiği eklendi.

[Koruma kanıtı](evidence/pilot-study-publication-2026-10-14/preservation-results.json): başlangıçtaki 283 dosyanın SHA-256 snapshot'ı ile bu görevin değişiklikleri ayrıldı; adaylar, bağlaçlar, sözlük, index/app, storage, Production ve fiil verisi başlangıca göre değişmedi. Önceki 29/300/16/7 runtime/katalog kayıtları sırası ve tüm alanlarıyla korundu. Ana checkout başlangıçta kirliydi ve kirli kaldı; mevcut kullanıcı işleri temizlenmedi/stash/reset yapılmadı. Başka worktree'ye yazılmadı; `sentence-practice-phase1` status'u başlangıçla aynı.

HEAD: `2d28a0b6c374d4b05094058073eaa26f47837e62`, `main`. Son Git status kaydı [burada](evidence/pilot-study-publication-2026-10-14/git-status-final.txt). Commit/push/deploy yok.

## Kesin yayın kimlikleri (64)

| Aday kimliği | Runtime yayın kimliği | Mod |
|---|---|---|
| `pilot-sentence:01` | `sentence:pilot-study:01` | sentence |
| `pilot-sentence:03` | `sentence:pilot-study:03` | sentence |
| `pilot-sentence:04` | `sentence:pilot-study:04` | sentence |
| `pilot-sentence:05` | `sentence:pilot-study:05` | sentence |
| `pilot-sentence:06` | `sentence:pilot-study:06` | sentence |
| `pilot-sentence:07` | `sentence:pilot-study:07` | sentence |
| `pilot-sentence:08` | `sentence:pilot-study:08` | sentence |
| `pilot-sentence:09` | `sentence:pilot-study:09` | sentence |
| `pilot-sentence:10` | `sentence:pilot-study:10` | sentence |
| `pilot-sentence:11` | `sentence:pilot-study:11` | sentence |
| `pilot-sentence:12` | `sentence:pilot-study:12` | sentence |
| `pilot-sentence:13` | `sentence:pilot-study:13` | sentence |
| `pilot-sentence:14` | `sentence:pilot-study:14` | sentence |
| `pilot-sentence:15` | `sentence:pilot-study:15` | sentence |
| `pilot-sentence:16` | `sentence:pilot-study:16` | sentence |
| `pilot-sentence:17` | `sentence:pilot-study:17` | sentence |
| `pilot-sentence:18` | `sentence:pilot-study:18` | sentence |
| `pilot-sentence:19` | `sentence:pilot-study:19` | sentence |
| `pilot-sentence:20` | `sentence:pilot-study:20` | sentence |
| `pilot-sentence:21` | `sentence:pilot-study:21` | sentence |
| `pilot-sentence:22` | `sentence:pilot-study:22` | sentence |
| `pilot-sentence:23` | `sentence:pilot-study:23` | sentence |
| `pilot-sentence:24` | `sentence:pilot-study:24` | sentence |
| `pilot-sentence:25` | `sentence:pilot-study:25` | sentence |
| `pilot-speaking:01` | `speaking:read-aloud:pilot-study:01` | speaking |
| `pilot-speaking:03` | `speaking:read-aloud:pilot-study:03` | speaking |
| `pilot-speaking:04` | `speaking:read-aloud:pilot-study:04` | speaking |
| `pilot-speaking:05` | `speaking:read-aloud:pilot-study:05` | speaking |
| `pilot-speaking:06` | `speaking:read-aloud:pilot-study:06` | speaking |
| `pilot-speaking:07` | `speaking:read-aloud:pilot-study:07` | speaking |
| `pilot-speaking:08` | `speaking:read-aloud:pilot-study:08` | speaking |
| `pilot-speaking:09` | `speaking:read-aloud:pilot-study:09` | speaking |
| `pilot-speaking:10` | `speaking:read-aloud:pilot-study:10` | speaking |
| `pilot-speaking:11` | `speaking:read-aloud:pilot-study:11` | speaking |
| `pilot-speaking:12` | `speaking:read-aloud:pilot-study:12` | speaking |
| `pilot-speaking:13` | `speaking:read-aloud:pilot-study:13` | speaking |
| `pilot-speaking:14` | `speaking:read-aloud:pilot-study:14` | speaking |
| `pilot-speaking:15` | `speaking:read-aloud:pilot-study:15` | speaking |
| `pilot-speaking:16` | `speaking:read-aloud:pilot-study:16` | speaking |
| `pilot-speaking:17` | `speaking:read-aloud:pilot-study:17` | speaking |
| `pilot-speaking:18` | `speaking:read-aloud:pilot-study:18` | speaking |
| `pilot-speaking:19` | `speaking:read-aloud:pilot-study:19` | speaking |
| `pilot-speaking:20` | `speaking:read-aloud:pilot-study:20` | speaking |
| `pilot-speaking:21` | `speaking:read-aloud:pilot-study:21` | speaking |
| `pilot-speaking:22` | `speaking:read-aloud:pilot-study:22` | speaking |
| `pilot-speaking:23` | `speaking:read-aloud:pilot-study:23` | speaking |
| `pilot-speaking:24` | `speaking:read-aloud:pilot-study:24` | speaking |
| `pilot-speaking:25` | `speaking:read-aloud:pilot-study:25` | speaking |
| `pilot-trki-reading-01-q1` | `trki:b1:reading:pilot-study-01-q1` | reading |
| `pilot-trki-reading-01-q2` | `trki:b1:reading:pilot-study-01-q2` | reading |
| `pilot-trki-reading-02-q1` | `trki:b1:reading:pilot-study-02-q1` | reading |
| `pilot-trki-reading-02-q2` | `trki:b1:reading:pilot-study-02-q2` | reading |
| `pilot-trki-reading-03-q1` | `trki:b1:reading:pilot-study-03-q1` | reading |
| `pilot-trki-reading-03-q2` | `trki:b1:reading:pilot-study-03-q2` | reading |
| `pilot-trki-reading-04-q1` | `trki:b1:reading:pilot-study-04-q1` | reading |
| `pilot-trki-reading-04-q2` | `trki:b1:reading:pilot-study-04-q2` | reading |
| `pilot-trki-grammar-01` | `trki:b1:grammar:pilot-study-01` | grammar |
| `pilot-trki-grammar-02` | `trki:b1:grammar:pilot-study-02` | grammar |
| `pilot-trki-grammar-03` | `trki:b1:grammar:pilot-study-03` | grammar |
| `pilot-trki-grammar-04` | `trki:b1:grammar:pilot-study-04` | grammar |
| `pilot-trki-lexicon-01` | `trki:b1:lexicon:pilot-study-01` | lexicon |
| `pilot-trki-lexicon-02` | `trki:b1:lexicon:pilot-study-02` | lexicon |
| `pilot-trki-lexicon-03` | `trki:b1:lexicon:pilot-study-03` | lexicon |
| `pilot-trki-lexicon-04` | `trki:b1:lexicon:pilot-study-04` | lexicon |
