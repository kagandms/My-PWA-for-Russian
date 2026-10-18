# Study pilot production yayını — 2026-10-14

**Ready:** [moyslovar.vercel.app](https://moyslovar.vercel.app), proje `ru-tr_kagan` / `prj_zJfiPKr4HGpOvCruqDu7DYdmftJb`.

- Deployment: `dpl_BCcc1fhNfKBmxetsAfBy1zvCEXbW`
- [Deployment adresi](https://ru-trkagan-jf17obgmm-kagans-projects-ce31d7ff.vercel.app)
- [Vercel inceleme](https://vercel.com/kagans-projects-ce31d7ff/ru-tr_kagan/BCcc1fhNfKBmxetsAfBy1zvCEXbW)
- Production alias bu Ready deployment'a bağlı; Vercel CLI inspect ile doğrulandı.
- HEAD `2d28a0b6c374d4b05094058073eaa26f47837e62`; mevcut ana checkout kirli haliyle deploy edildi. Commit/push yok. Başka projeye/worktree'ye yazılmadı.

## Yayın öncesi

`pwd -P`, Git kökü/HEAD/status/tüm worktree'ler, yerel `.vercel/project.json`, Vercel proje ve production alias bağlantısı doğrulandı. Manifestte tam 64 aday var. `publish-content-coverage-pilot.mjs --check`, `build-content-coverage.mjs --check` ve `git diff --check` geçti. Mevcut **477/477** test sonucu korundu; runtime/veri değişikliği olmadığı için tam paket tekrarlanmadı.

## Canlı doğrulama

| Kontrol | Sonuç |
|---|---|
| Service Worker | `rutr-v91` |
| Cümle Kurma | 53; 24 yeni pilot |
| Speaking read-aloud | 324; 24 yeni pilot |
| TRKI | 32; 16 yeni pilot |
| Özgün kaynak sürümü | `pilot-study-sources-v1` |
| Kaynak SHA-256 | `6cc7dcf8e7a1f46d4f433740434e2859ed34e0165a20f959941e5a25c4b60df7` |
| Bekleyen kayıtlar | `pilot-sentence:02`, `pilot-speaking:02` yayın dışında |
| Yeni TRKI | 16/16 `candidate`, `exercise_eligible:false`, `exam_eligible:false`, `practice_only` |
| Objective Exam | Önceki 5 kimlik; yeni pilot kimliği yok |

SW ve dört içerik/kaynak dosyası HTTP 200; canlı byte'ları yerel dosyalarla birebir eşleşiyor. Speaking repository özgün kaynağı indirip sürüm/hash doğrulamasını gerçekten geçti.

## İzole gerçek tarayıcı

Chrome/152.0.7977.54, gerçek production `index.html`; test harness'i kullanılmadı. Gerçek kullanıcı profiline veya depolamasına erişilmedi. Mikrofon düğmesine basılmadı, kayıt başlatılmadı.

1. Deploy öncesinde ayrı profilde gerçek canlı `rutr-v90` SW/cache yüklendi. Deploy sonrasında aynı profilde registration update ve reload ile `v91` geldi, `v90` cache silindi; izole localStorage sentinel'i korundu. Bu ilk kontrol Cümle Kurma ve Speaking'e kadar geçti. Ardından TRKI Reading'den Test'e geçerken uygulamanın devam eden oturumu koruyan onay ekranında test bekledi; uygulama hatası değildi.
2. Ek izole profilde tüm ekran kontrolü tamamlandı. [Cümle Kurma](evidence/pilot-study-production-2026-10-14/02-sentence-feedback.png) kartından `sentence:pilot-study:01` açıldı, gerçek taşlar seçildi, “Doğru!” geri bildirimi görüldü ve çıkış düğmesiyle ana menüye dönüldü.
3. [Speaking](evidence/pilot-study-production-2026-10-14/03-speaking-no-microphone.png): `speaking:read-aloud:pilot-study:01`, kuyruk 324, kaynak doğrulaması başarılı, durum idle; mikrofon açılmadı.
4. [Reading](evidence/pilot-study-production-2026-10-14/04-trki-reading.png) ve [Test](evidence/pilot-study-production-2026-10-14/04-trki-test.png) yeni soruları açıldı ve yanıtlandı. Reading→Test geçişinde mevcut oturumu bırakıp seçilen bölüme geç düğmesi kullanıldı. Attempt'ler `score:null`, `objective_scoreable:false`, `mastery_eligible:false`, `error_notebook_eligible:false`, `adaptive_eligible:false` olarak kaydedildi.
5. Ağ kapatılıp sayfa yeniden yüklendi; 53/32 içerik ve özgün kaynak doğrulamasıyla Speaking yeniden açıldı. [Offline ekran](evidence/pilot-study-production-2026-10-14/05-offline.png). Sayfada JavaScript hatası yok.

[Tarayıcı sonuçları](evidence/pilot-study-production-2026-10-14/results.json) ve [deployment/asset doğrulaması](evidence/pilot-study-production-2026-10-14/deployment.json).

## Koruma ve sınırlar

Yayın öncesi snapshot'taki **304 dosyanın tamamı** yayın sonrasında byte olarak aynı; mevcut kirli işler korundu. Diğer worktree'nin Git status'u aynı. Bu rapor ve yalnız yeni kanıt dosyaları doğrulama sonrasında yerel olarak eklendi; runtime değişmedi. Mevcut entegrasyon raporu ve aday kaynakları değiştirilmedi. Tam test paketi gereksiz tekrar edilmedi. Commit/push yok.

Fiziksel cihaz, kullanıcının kendi mevcut profili, gerçek STT/mikrofon ve telaffuz kontrol edilmedi. Dil uzmanı onayı veya yeni içerik dil incelemesi yapılmadı. Deployment URL'sinde Vercel deployment protection ayarı mevcut; istenen açık production alias üzerinden kontrol yapıldı.
