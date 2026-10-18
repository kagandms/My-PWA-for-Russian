# Production fiil biçimi tanıma — yerel inceleme ve düzeltme

Tarih: 2026-10-13. Checkout: `/Users/kagansmtdms/Downloads/Проекты/Ru-Tr-main`.
HEAD: `2d28a0b6c374d4b05094058073eaa26f47837e62`, branch: `main`.

## Neden ve öncesi/sonrası

ProductionCore hedefin yalnızca normalize edilmiş birebir token dizisini arıyordu.
İzole başlangıç çalıştırması `targetForm: читать`, `userAnswer: Я читаю книгу` için
`target_not_detected` döndürdü. Mastar isteyen Typed Recall ise sözlük cevaplarını
karşılaştırıyor: `читать` doğrudur, `читаю` kabul edilen cevap değildir.

Mevcut 2.136 lexical unit içinde `читать` bulunmuyor. Bu örnek yalnızca
`tests/fixtures/production-verb-forms.json` içindeki kaynak sözlükten çıkarılmış,
`lu:fixture:*` / `sense:fixture:*` kimlikli test verisiyle sınandı; gerçek sözlük,
identity map veya kullanıcı kayıtlarına yeni kelime eklenmedi. Fixture ile son
Production sonucu `completed`, `matched_surface: читаю`,
`match_type: verified_verb_form` olur. Kimlik ve veri verilmeden eski salt metin
API'si çekim tahmin etmez.

## Veri kaynağı, kapsam ve yeniden üretim

- [OpenCorpora indirilebilir sözlük](https://opencorpora.org/?page=downloads),
  [XML biçim açıklaması](https://opencorpora.org/?page=export).
- Sabit dağıtım: [pymorphy3-dicts-ru 2.4.417150.4580142](https://pypi.org/project/pymorphy3-dicts-ru/).
  OpenCorpora format `0.92`, revision `417150`, derlenme zamanı
  `2022-01-08T22:09:24.565962`. Bu tarihî bir sözlük snapshot'ıdır; en yeni sözlük
  veya öğretmen tarafından incelenmiş cümle doğruluğu iddiası değildir.
- Extractor: `pymorphy3==2.0.6`, sadece `DictionaryAnalyzer`, olasılık tahmini kapalı.
  Bilinmeyen sözcük tahmini, prefix/suffix türetmesi, kök benzerliği ve ilişki
  grafiği gezinmesi çalıştırılmaz. `INFN` normal formu hedefle eşleşir; aynı
  sözlük lexeme'sinin `VERB` biçimleri alınır. Participles/gerunds alınmaz.
  `Erro, Dist, Slng, Arch, Infr, Vulg` etiketli biçimler dışarıda tutulur.
- CC BY-SA 3.0 atfı/lisans bağlantısı, paket/extractor sürümü, dictionary SHA-256,
  source revision, yerel base source SHA-256/import batch ve paradigm kimlikleri
  artefakta saklanır. Bağımlılık yalnızca veri üretimi içindir; PWA Python veya
  pymorphy yüklemez, değerlendirmede ağ/AI kullanmaz.
- 602 tek sözcüklü mastar hedefi, 7.341 farklı kayıtlı çekim yüzeyi; 677 uygun
  Production sense egzersizi bu veriyi kullanır. Her kayıt kendi mevcut
  `lexical_unit_id` ve o unit'in tam `sense_ids` listesiyle bağlıdır.
- Desteklenmeyen 4 tek sözcüklü fiil adayı: `Реализировать`, `Ебануть`,
  `Лидерствовать`, `Вредничать` (artefakttaki özgün yazımları esas alınır).
  Bunlarda mastarın birebir varlığı mevcut şekilde tanınır; çekimli yanıt için
  `needs_review` üretilir, çekim yanlışlığı iddia edilmez.
- Fiil okuyuşu mümkün olan 104 ek hedef coverage dosyasında ayrıca listelenir.
  Bunlar çok sözcüklü kalıplar, cümleler, sabit çekimli yüzeyler veya homograf
  okumalar içerir; liste onların anlam bakımından fiil olduğunu doğrulamaz.
  Örneğin `Терпеть не могу`, `Наводить порядок`, `Затопило` otomatik biçim
  genişletmesine alınmaz. İsimler ve diğer hedefler birebir token davranışını korur.
- Tam desteklenen/desteklenmeyen kimlik ve hedef listesi:
  [production-verb-coverage.v1.json](production-verb-coverage.v1.json).

Doğrudan OpenCorpora XML indirmesi bu çalışmada HTTP 522 verdi; registry'deki
sabit dağıtım kullanıldı. Üretici aynı girdilerle iki kez çalıştırıldı; veri,
coverage ve fixture SHA-256'ları aynı kaldı.

```sh
python3 -m venv /tmp/rutr-production-forms-venv
/tmp/rutr-production-forms-venv/bin/pip install pymorphy3==2.0.6 pymorphy3-dicts-ru==2.4.417150.4580142 dawg2-python==0.9.0
/tmp/rutr-production-forms-venv/bin/python scripts/build-production-verb-forms.py
```

## Runtime ve kayıt sözleşmesi

Repository kaynağı/sürümü, base hash/batch, lexical/sense kimliklerini ve kayıt
şeklini kontrol eder. Bozuk veya bulunamayan morphology artefaktı yalnızca bu
özelliği kapatır; temel sözlük/Recall çalışmaya devam eder ve diagnostics bunu
`production_verb_status: unavailable` olarak bildirir. Bu durumda çekim
başarısızlığı metni nötr otomatik tanıyamama gözlemidir.

Production önce mevcut canonical token eşleşmesini korur; ardından yalnızca
aynı hedef kimliği ve sense'e bağlı doğrulanmış tam biçim token'ını kabul eder.
Üç cümle ayrı ayrı değerlendirilir. Bir cümledeki eşleşme diğer cümleyi geçirmez.
Boş, eksik ve normalize edilince aynı olan cümleler için önceki sınırlar korunur.

Geri bildirim `Hedef fiilin doğrulanmış biçimi bulundu` der. Bu sonuç zaman, kişi,
görünüş, anlam/sense'in cümlede doğru kullanımı, doğal Rusça veya tüm cümlenin
syntax doğruluğu için onay değildir. `Я читают книга` da sadece biçim varlığı
olarak tanınabilir. Benzer köklü sözcükler, görünüş çiftleri, prefixed fiiller ve
dönüşlü/dönüşsüz karşılıklar otomatik eşdeğer sayılmaz.

`ru_tr_skill_progress_v1` ve eski result kategorileri değişmez. Opsiyonel
`target_observations` alanı her cümlenin result, matched_surface, match_type,
form_data_version ve form_source_revision bilgisini taşır. Surface küçük harfe
çevrilir, ё korunur; eşleştirme sırasında ё/е normalizasyonu kullanılır.
Eski kayıtlarda bu alanın bulunması gerekmez. Expected answers hâlâ canonical
hedef içerir. İpucu/revealed character, summary, Production observation counters,
Recall/Recognition izolasyonu ve mastery sınırları korunur; Production
`completed` bir correctness/mastery_success değildir. Adaptive Production da
kimliğe bağlı veriyi plan üzerinden geçirir; Recall cevapları genişletilmez.

Typed Recall'da başlangıç yönergesi yalnızca `Rusça cevabın` diyordu; mastar mı
cümle mi beklendiğini açıkça söylemiyordu. Ek yönerge sözlük biçimini, fiillerde
mastarı, kalıplarda sözlük kalıbını ister. Evaluator değişmedi: belirli bir biçim
isteyen bir soruda yalnızca o sorunun accepted_answers sözleşmesi geçerlidir.

## Bu görevde değişen dosyalar

Başlangıçtaki dirty diff'ten ayrı görev kapsamı:

- Runtime: `js/production-core.js`, `js/production-mode.js`,
  `js/vocabulary-repository.js`, `js/learning-progress.js`,
  `js/adaptive-planner.js`, `js/adaptive-mode.js`, `index.html`, `sw.js`.
- Veri/üretim: `data/vocabulary/production-verb-forms.v1.json`,
  `scripts/build-production-verb-forms.py`,
  `tests/fixtures/production-verb-forms.json`,
  `docs/production-verb-coverage.v1.json`, bu rapor.
- Testler: `tests/production-core.test.js`, `tests/production-runtime.test.js`,
  `tests/vocabulary-repository.test.js`, `tests/learning-progress.test.js`,
  `tests/typed-recall-core.test.js`, `tests/adaptive-planner.test.js`,
  `tests/vocabulary-runtime-cache.test.js`, `tests/speaking-service-worker.test.js`,
  `tests/trki-runtime.test.js`, `tests/trki-listening-runtime.test.js`.
  Son üç dosyada aktif cache sürümü beklentisi güncellendi.

## Kontroller ve kanıt

- Başlangıç: `npm test` 360/360. Son: 376/376, başarısız/skipped yok.
- Mastar; present/past/imperative ve düzensiz biçimler; ё/е; dönüşlü ayrımı;
  görünüş/prefix/substring yakın sözcükleri; farklı unit/sense; kaynak/veri
  bozulması; eksik veri; üç ayrı cümle, ipucu, eski hedefler ve eski kayıtlar
  test edildi. Artefakttaki 7.341 biçimin tamamı kendi hedefiyle sınandı.
- Service Worker `rutr-v79` → `rutr-v80`: yeni veri pre-cache ve network-first
  listesine eklendi. Test eski cache'i temizler, offline runtime/veri gövdelerini
  disk SHA-256'larıyla karşılaştırır ve localStorage'ın korunmasını doğrular.
- Codex yerel tarayıcı, `http://127.0.0.1:8765`: ilk stale worker yüklemesinden
  sonra yeni worker aktive edildi ve reload ile güncel runtime doğrulandı.
  `Беспокоиться` için `беспокоюсь / беспокоилась / беспокоимся` üç ayrı cümlede
  tanındı; 5/5 özeti 2 ipucuyla kullanım, 3 boş yanıt gösterdi. İsim hedefi
  `Сова` ve sonraki soruda ipucu sıfırlaması da doğrulandı.
- Yerel HTTP sunucusu durduruldu, sayfa cache'den yeniden açıldı; yeni 5 soruluk
  oturumda `Мокнуть` için `мокну / мокнет / мокнем` yine üç ayrı cümlede tanındı.
  5/5 özeti 1 ipucuyla kullanım, 4 boş yanıt gösterdi. Bu test yerel sunucunun
  erişilemezliğidir; cihazın tüm internet bağlantısını kesme/telefon UAT testi değildir.
- `git diff --check` temiz. Git HEAD/main/worktree listesi korundu; commit,
  push, deploy, reset, stash yapılmadı. `sentence-practice-phase1` worktree'sine
  erişilmedi veya işlem yapılmadı.
- Görev öncesi dosya hash'leriyle karşılaştırma: `js/storage.js`,
  `tests/storage-backup.test.js`, `js/speaking-core.js`, `js/speaking-mode.js`,
  `data/speaking/read-aloud-exercises.v1.json`, `js/app.js`, `css/style.css`
  aynıdır. Paylaşılan Production/index/SW/cache-test dosyalarında önceki akışlar
  regresyon testleriyle korunur. Önceki diğer untracked dokümanlar değiştirilmedi.

Yerel tarayıcı screenshot kanıtları:
`/Users/kagansmtdms/.codex/visualizations/2026/10/13/01a136bf-5f9b-74d0-a191-040aea6c1872/production-conjugated-verb-offline.png`
ve aynı klasörde `production-offline-summary.png`. Yeniden başlatma sonrasında
`Мужествовать → мужествую / мужествовал / мужествуем` de sunucu kapalıyken
tanındı; görünür geri bildirim kanıtı `production-verb-feedback.png` dosyasıdır.

## Kalan sınırlar

Snapshot dışındaki yeni fiiller, dört eksik aday, participles/gerunds ve çekimli
kalıplar desteklenmez. Dictionary attestation cümlenin doğru zaman/kişi/görünüş
veya anlam seçimini ispatlamaz; homografi ve ё/е ayrımı bağlamdan çözümlenmez.
Veri güncellenirken snapshot, base identity ve doğrulama testleri birlikte
sürümlemelidir. Canlı deploy, telefon/fiziksel cihaz ve gerçek kullanıcı UAT
bu çalışmanın kapsamına alınmadı.
