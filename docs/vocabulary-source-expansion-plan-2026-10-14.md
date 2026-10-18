# Dört mod için sözlük kaynaklı içerik genişletme planı

**Durum:** Tasarım ve planlama belgesi; uygulama değişikliği değildir.
**Tarih:** 2026-10-14
**Kapsam:** Cümle Kurma, Bağlaçlar, TRKI Reading/Test ve Speaking.
**Karar:** Hibrit kaynak sicili ve mod bazlı özgün içerik üretimi.
**Git anlık görüntüsü:** `2d28a0b6c374d4b05094058073eaa26f47837e62`; çalışma ağacında önceden var olan çok sayıda kullanıcı değişikliği bu planın parçası değildir.

## Amaç ve kabul edilen kapsam

Hedef, `data/vocabulary` sözlüğündeki kelime ve anlamları dört çalışma modunun uygun içeriklerinde kullanmak; kaynak, lisans, sözlük kimliği, dil incelemesi ve yayın kararını her içerik için izlenebilir kılmaktır. Sözlükteki hiçbir kayıt sessizce kapsam dışı bırakılmaz. Her `lexical_unit_id`/`sense_id` için mod bazlı bir durum tutulur: kullanım adayı, inceleme bekliyor, yayınlandı veya o mod için gerekçeli olarak uygulanamaz. Sözcük türü ya da anlamı doğrulanmamış bir kayıt için zorla alıştırma üretilmez.

“Tüm kelimeler kullanılmalı” hedefi, her kelimeyi her soru biçimine zorlamak anlamına gelmez. Her anlam uygun olduğu modlarda kullanılmalı; uygun olmayan eşleşme gerekçesiyle görünür kalmalıdır. Her içerik sözlük kimliğine bağlanır; aynı kelime için yeni sözlük kaydı veya yapay mastery sinyali oluşturulmaz.

Bu belge dört mod dışındaki Quiz, Typed Recall ve Production havuzlarını genişletmez. Mevcut cevap sözleşmeleri, puanlama sınırları, attempt kayıtları, yedekleme kapsamı ve kullanıcı geçmişi korunur. Bu belge tek başına içerik yayınlama, kod değişikliği veya deploy yetkisi vermez.

## Mevcut başlangıç durumu

2026-10-14 tarihinde ana checkout’ta yapılan salt okunur sayım:

| Alan | Görülen durum | Planlama sonucu |
|---|---:|---|
| Sözlük birimleri | 2.136 | Bütün kayıtlar kapsam sicilinde izlenecek. |
| Sözlük anlamları | 2.293 | Kapsama ve içerik eşlemesi anlam düzeyinde yapılacak. |
| Birim durumu | 1.856 `reviewed`, 280 `needs_review` | İnceleme bekleyenler aday olarak izlenecek, otomatik yayınlanmayacak. |
| Anlam durumu | 2.011 `reviewed`, 282 `needs_review` | Aynı güvenlik kapısı anlam düzeyinde uygulanacak. |
| `part_of_speech` | Okunan JSON alanında 2.136 kaydın tamamında boş | Kaynak sözlükteki diğer alanlar incelenip tür bilgisi doğrulanmadan mod dağılımı yapılmayacak. |
| Cümle Kurma | 29 onaylı Study alıştırması; 17 TR→RU, 12 RU→TR | Mevcut motor ve yayın kimlikleri temel alınacak. |
| Bağlaçlar | 8 grup, 45 ifadeli taslak kapsamı; 7 yayınlanmış alıştırma | İfade türü ve sözlük kimliği ayrı doğrulanacak. |
| TRKI | 16 kayıt; 13 `verified`, 3 `candidate` | Yeni ve dil incelemesi tamamlanmamış içerik Exam puanlamasına girmeyecek. |
| Speaking | 300 `scored_read_aloud`, 1 `practice_read_aloud`, 1 prompted exercise; 3 serbest konuşma konusu | Kelime kapsamı mevcut görevlerin içerik hedeflerine bağlanacak; transcript eşleşmesi dil başarısı sayılmayacak. |

Bu sayılar çalışma ağacındaki geçerli anlık görüntüyü gösterir; deployed içerik sayısı olarak yorumlanmamalıdır. Envanter uygulama aşamasında kaynak hash’i ve artifact sürümüyle yeniden üretilmelidir.

## Ortak içerik ve kaynak sicili

Bir merkezi sicil, sözlük birimlerini çoğaltmadan içerik ve kanıt ilişkisini tutar. Sicilin en az şu alanları olmalıdır:

- Sözlük tarafı: `lexical_unit_id`, `sense_id`, canonical kimlik varsa `canonical_word_id`, kaynak sözlük satırı/kimliği, birim ve anlam doğrulama durumu, normalize edilmiş sözcük türü.
- Mod tarafı: Cümle Kurma, Bağlaçlar, TRKI ve Speaking için bağımsız kapsam durumu; hedef beceri; içerik kimliği/sürümü; yayın veya bekleme gerekçesi.
- Kaynak tarafı: kurum/yazar, doğrudan URL, erişim tarihi, kaynak türü, lisans metni/koşulları, yeniden dağıtım kararı, kaynak iddiası, bu kaynağın desteklediği içerik alanları ve gerekiyorsa atıf metni.
- İnceleme tarafı: dil inceleyeni/tarihi, hedef seviye, örnek cümle/pasajın özgün veya izinli kaynaktan geldiği, seçeneklerin cevap anahtarı, kabul edilen alternatifler, karar ve değişiklik nedeni.

Mevcut TRKI `source-catalog` gibi mod katalogları kaldırılmaz; ortak sicil bunları tek bir büyük dosyaya zorla taşımak yerine ortak kimlik ve provenance ilkelerini tarif eder. Uygulamada sicilin fiziksel parçalanması, mevcut repository/validator yapısı incelendikten sonra seçilmelidir. Statik kaynak içeriği kullanıcı yedeğine girmez; yeni attempt alanı gerekiyorsa mevcut allowlist ve şema doğrulamasına ayrıca eklenir.

## Kaynak politikası

Kaynaklar dört amaçtan biriyle kullanılmalıdır: (1) sözlük anlamı/yapı doğrulaması, (2) doğal kullanım ve sıklık kanıtı, (3) TRKI beceri ve format referansı, (4) açıkça izin verilmiş yeniden dağıtılabilir içerik. Bir kaynak bir amaç için kullanılabiliyor diye tam metninin PWA’da yayımlanabileceği varsayılmaz.

| Kaynak | Planlanan kullanım | Yeniden dağıtım sınırı |
|---|---|---|
| [Rus Ulusal Derlemi: kullanım koşulları](https://ruscorpora.ru/page/terms) ve [API duyurusu](https://ruscorpora.ru/news/257) | Sıklık, biçim ve doğal bağlam araştırması; gerektiğinde kaynak bağlantısı | API erişim anahtarı gerektirir ve API verisi de standart koşullara tabidir. Koşullar kişisel ticari olmayan kullanımı atıf ve içeriği değiştirmeme şartına bağlıyor. PWA’ya pasaj/konkordans kopyalama veya kalıcı veri çıkarımı için izin varsayılmaz; koşullar yeniden kontrol edilir. |
| [Gramota.ru kullanım sözleşmesi](https://gramota.ru/polzovatelskoe-soglashenie) | Yazım, yönetim, noktalama ve kullanım iddialarını ifade bazında kontrol etme | Tam eser kopyalama ve otomatik içerik indirme yasakları var. Uygulama içeriği özgün yazılır; Gramota sayfasına kaynak bağlantısı tutulur. |
| [OpenCorpora FAQ](https://opencorpora.org/wiki/FAQ) | Lisanslı morfolojik veri/biçim bilgisi için aday kaynak | FAQ CC BY-SA 3.0, atıf ve aynı koşullarda yeniden dağıtım yükümlülüğünü belirtiyor. Veri veya türevlerinin uygulamaya alınması lisans etkisi incelendikten sonra; atıf ve lisans bildirimiyle yapılır. Lisans kapsamı belirsizse kaynak yalnızca araştırma referansı olarak kalır. |
| [Puşkin Enstitüsü TRKI sayfası](https://www.pushkin.institute/certificates/trki/) ve bağlı örnek sınavlar | Seviye, beceri ve görev biçimini tanıma; kullanıcıya resmi bağlantı sunma | Açık yeniden dağıtım izni görülmedi. Resmî pasaj, soru, seçenek veya cevap anahtarı kopyalanmaz. Bu kaynaklardan beceri hedefi çıkarılıp özgün içerik hazırlanır. |

İleri kaynak araştırmasında başka yetkili kurumların resmi sayfaları, açık lisanslı Rusça metin koleksiyonları ve izinli öğrenici kaynakları aday olabilir. Her biri URL, kurum, erişim tarihi, lisans ve kullanım kararıyla ayrı kayda alınmadan üretim kaynağı sayılmaz. Bu tablo hukuki görüş değil, ürünün güvenli içerik politikasını tarif eder; belirsiz izinli kullanım yayın dışı kalır.

## Modlara göre içerik hattı

### Cümle Kurma

Kelime/hedef anlam için Türkçe veya Rusça yönergeye uygun, özgün kısa cümle yazılır. Cümle, çeviri, hedef anlam, kişi/cinsiyet/sayı bilgisi, taş envanteri ve doğal Rusça sıra varyantları ayrı incelenir. `lexical_unit_id`/`sense_id` doğrulanır. Motor yalnızca açıkça kabul edilen token dizilerini değerlendirdiği için olası sıra varyantları tek tek kayda geçirilir. Listelenmemiş ama dilsel olarak mümkün cevap yanlış ilan edilmez; mevcut `needs_review`/belirsiz yol korunur. Başlangıçta 29 onaylı cümlenin kimlik ve cevap sözleşmesi değişmez.

### Bağlaçlar

45 ifadeli kapsam her ifade için bağlaç, geçiş ifadesi, ilgeçli yapı, ulaç/kalıp veya başka doğru tür olarak sınıflandırılır. Rusça yapı/hâl gereksinimi, Türkçe karşılık ve kullanım bağlamı ayrı alanlarda tutulur. Sözlük eşleşmesi yalnız mevcut kimlikler üzerinden kurulur; olmayan ifadeler için duplicate kelime kaydı açılmaz. Her cloze’da boşluk seçeneklerin gerçek yerinde olmalı; tamamlanmış cümleler seçenek başına kontrol edilir. Birden çok cevap doğal ve anlamca geçerliyse hepsi kabul edilir ya da soru yayınlanmaz. Mevcut 7 yayınlanmış alıştırma korunur; kalan adaylar topluca verified yapılmaz.

### TRKI Reading ve Test

Sözlük hedefleri pasajlara yapay biçimde doldurulmaz; anlamı doğal biçimde kullanan özgün B1/B2 mikro-metinleri veya Test maddeleri hazırlanır. Her madde kaynak formatı ile özgün içerik statüsünü ayırır; seviye, beceri, doğru cevap gerekçesi, alternatif cevaplar ve kaynaklar kaydedilir. Study/practice içeriği, açık Exam yayın kapısından ayrı tutulur. Resmî sınav materyali kopyalanmaz. Exam’e geçiş için resmi formatla uyum, bağımsız cevap incelemesi, tek/çok cevaplı olma kararı ve puanlama uygunluğu ayrıca kanıtlanır.

### Speaking

İncelenen kelime ve anlamlar mevcut read-aloud metinlerine, yönlendirilmiş konuşma alıştırmalarına veya serbest konuşma konularına doğal biçimde eklenir. Salt hedef kelimeyi her metne zorla eklemek yerine, konu ve sözcük hedeflerinin uyumu kaydedilir. Metin/konu özgünlüğü veya açık lisans ve kaynak bilgisi saklanır. SpeechRecognition/transcript eşleşmesi yalnız tanınan metin gözlemidir; telaffuz, aksan, akıcılık, dilbilgisi veya mastery sonucu değildir. Ham sesin saklanması/yüklenmesi bu planın kapsamı dışındadır.

## Aşamalar ve teslimatlar

### Aşama 0 — Güvenli başlangıç envanteri

Uygulama öncesi tam `pwd -P`, git kökü, HEAD, dirty status ve tüm worktree’ler doğrulanır. Kirli dosya listesi değişiklik sınırı olarak kaydedilir; hiçbir kullanıcı değişikliği temizlenmez, taşınmaz veya üzerine yazılmaz. `sentence-practice-phase1` worktree’sine yazılmaz. Kaynak sözlük şeması, `part_of_speech` değerinin niçin boş olduğunu (alan adı, kaynak biçimi veya eksik veri) belirlemek için salt okunur incelenir. Birim ve anlam kimliklerinin kaynak manifest/hash ilişkisi doğrulanır. Teslim: sayımlar, eksik alanlar, mevcut mod havuzları ve güvenli değişiklik allowlist’i.

### Aşama 1 — Kimlik ve kapsam matrisi

Her 2.293 anlamın dört mod için kapsam durumu oluşturulur. Bir anlam, modda hedef olarak kullanılabiliyorsa uygunluk gerekçesi ve sözlük kimliği ile işaretlenir. Cümle/konu içinde doğal biçimde kullanılabilir ama doğrudan hedef olamayan kayıtlar “bağlam kullanımı” olarak ayrılır. İlgisiz kalanlar veya `needs_review` kayıtları gerekçeli beklemede kalır. Sözcük türü/kimliği doğrulaması tahminle değil kaynak alanları ve mevcut sözlük review’larıyla yapılır. Teslim: bütün birim ve anlamları kapsayan, filtrelenebilir coverage tablosu; açıklamasız boşluk bulunmamalı.

### Aşama 2 — Kaynak sicili ve lisans kararı

Her kaynak önce metadata-only, dil kanıtı, format referansı veya içerik lisanslı sınıflarından birine girer. İndirilebilir veride sürüm, hash, lisans metni ve atıf korunur. RNC/Gramota/Puşkin materyali kopyalanmaz; OpenCorpora kaynaklı veri için ShareAlike etkisi ve uygulama paketinin lisans uyumu değerlendirilir. İzin kaydı belirsiz içerik `candidate`/yayın dışı kalır. Teslim: kaynak katalog kayıtları ve ifade/kelime başına bağlanmış kaynak gerekçeleri.

### Aşama 3 — 25–50 anlamlık pilot

Sözlük kimliği ve türü doğrulanmış, modlar arasında farklı becerileri örnekleyen küçük bir alt küme seçilir. Dört mod için uygun içerikler hazırlanır; ilgili olmayan mod eşleşmesi gerekçelendirilir. İçerik önce aday olarak kalır. Dil incelemesi, anlam eşleşmesi, soru cevabı, seçenek makullüğü, kabul edilen alternatifler, lisans ve attribution kontrolleri bitince paket sahibi yayın kararını verir. Pilot süresi ölçülür; kalan 2.293 anlam için takvim ve dalga boyu gerçek inceleme kapasitesiyle tahmin edilir. Teslim: mod başına incelenebilir örnek paket, validator ve editoryal karar raporu.

### Aşama 4 — Aşamalı sözlük kapsamı genişletme

Pilot kabul edilirse 25–50 anlamlık sürümlü partilerle ilerlenir. Öncelik kullanım sıklığı/öğrenme ihtiyacı ve mod uyumudur; ancak her sözlük anlamı matriste bir sonuca sahip olmalıdır. Her batch sonunda yayınlananlar, aday kalanlar, kimlik eşleşmeyenler, lisans bekleyenler, dilsel belirsizlikler ve uygun olmayan modlar ayrı raporlanır. Sahip kararı her batch için açık tutulur. Bir modun yeni içeriği diğer modların havuzlarına otomatik taşınmaz.

### Aşama 5 — Paketleme, offline ve kullanıcı doğrulaması

Doğrulanmış statik içerik sürümlü yerel asset olarak uygulama tarafından yüklenir. Yeni asset veya runtime değişikliği Service Worker’ın mevcut cache sürümleme/precaching düzenine eklenir; eski cache geçişi ve offline açılış test edilir. Her modun validator/runtime testleri, cevap alternatifleri ve kayıt sınırları çalıştırılır. Tarayıcı UAT izole profil/harness ile yapılır; gerçek kullanıcı localStorage’ı temizlenmez. Backup’a yalnız gerekiyorsa yeni attempt namespace’i mevcut güvenli şema/allowlist ile eklenir; static content ve kaynak kataloğu kullanıcı yedeğine konmaz. Yayına alma ve deploy ayrı açık görev ve doğrulama gerektirir.

## İçerik ve teknik kabul kapıları

Bir içerik aşağıdakilerin hepsi karşılanmadan yayınlanmaz:

1. Kaynak sözlük kaydı etkin, kimliği ve hedef anlamı doğrulanmış; kimlik uyuşmazlığı yok.
2. Kaynak iddiası maddeye özgü ve URL/kurum/tarih/kullanım rolüyle desteklenmiş; lisans kararı açık.
3. Rusça örnek doğal ve hedef seviyeye uygun; Türkçe anlam, açıklama, noktalama ve seçenekler tutarlı.
4. Puanlanan soru tek cevaplı veya bütün geçerli cevapları açıkça kabul ediyor; çözülmemiş belirsizlik yayın dışı.
5. İçerik doğru modun cevap sözleşmesini kullanıyor; speaking transcript’i dil başarısı, Production/target presence dilbilgisi onayı, TRKI practice-only Exam skoru olarak sunulmuyor.
6. İçerik schema/validator testinden geçiyor; adaylar üretim havuzuna karışmıyor; resmi metin/pasaj/cevap anahtarı izinsiz kopyalanmıyor.
7. Çevrimdışı kullanılacak her yeni asset cache testinde mevcut sürümle karşılaştırılıyor; çalışma kayıtları ve backup sınırları bozulmuyor.
8. İnsan dil incelemesi ve içerik sahibi yayın kararı kaydedilmiş. Yapısal test başarısı dilsel onay yerine geçmiyor.

## Test ve ölçüm planı

- **Kimlik/provenance:** Her yayınlanabilir hedefin sözlük `lexical_unit_id`/`sense_id` bağı mevcut; kaynak kimliği, tarih, lisans durumu ve kaynak rolü zorunlu.
- **Soru bütünlüğü:** Tamamlanmış cümle her kabul edilen seçenekle ayrı test edilir; mümkün alternatifler reddedilmez; belirsiz veya eksik anahtarlı sorular yayınlanamaz.
- **Kopya/lisans koruması:** Kaynak metin parçası ile aday metin benzerliği yalnız alarm üretir; izin kaydı olmadan otomatik yayın kapatılır. Test raporu kaynak sahipliğini/lisansı kendi başına belirlemiş gibi sunulmaz.
- **Mod izolasyonu:** Sentence, Conjunction, TRKI ve Speaking yeni içerikleri yalnız kendi repository/runtime havuzuna girer. TRKI practice-only içerik Exam seçimi/puanından hariç kalır.
- **Attempt/backup:** yön, egzersiz kimliği/sürümü, cevap, yardım ve zaman alanları korunur; yeni attempt eklenirse eski export/import ve rollback testleri sürer. Yeni mastery sistemi eklenmez.
- **Offline/runtime:** içerik dosyalarının sürüm/hash’i Service Worker cache manifestiyle eşleşir; yeni cache sonrası offline açılış ve eski cache geçişi kontrollü test edilir.
- **UAT:** izole browser profili ile dört modun başlangıç, yanıt, geri bildirim ve oturum sonu çalıştırılır; kullanıcı verisi değiştirilmez. Yerel test, canlı/deploy veya fiziksel cihaz kanıtı olarak raporlanmaz.
- **Kapsam raporu:** mod bazında `eligible`, yayınlandı, candidate, `needs_review`, kaynak/lisans bekleyen ve gerekçeli uygulanamaz anlam sayısı; ayrıca toplam eligible coverage yüzdesi. Mastery başarı oranı kaynak kapsama metriği olarak kullanılmaz.

## Karar kaydı

| Karar | Seçim | Gerekçe |
|---|---|---|
| Sözlük kapsamı | Kaynak sözlükteki bütün kelime ve anlamlar coverage matrisinde izlenir. | Kullanıcının açık kapsam talebi; eksik öğelerin görünür kalması. |
| Yayın yöntemi | Hibrit kaynak sicili + mod bazlı özgün içerik. | Kaynak kanıtını kullanırken telifli metni kopyalamadan ilerlemeyi sağlar. |
| Kimlik | Mevcut `lexical_unit_id`/`sense_id`/canonical kimlikleri kullan; duplicate kelime üretme. | Sözlük ve öğrenme geçmişi bütünlüğü. |
| Mod davranışı | Dört modun cevap/puanlama semantiği ayrıdır. | Bir hedef biçimin bulunması dilbilgisi, doğal kullanım veya mastery onayı değildir. |
| İçerik statüsü | Adaylar topluca `verified` olmaz; her item/batch incelenip onaylanır. | Belirsiz cevap ve kaynak risklerini saklamamak. |
| Kullanıcı verisi | Mevcut attempt, mastery, backup ve ham ses sınırları korunur. | Statik içerik büyümesi learner-history migrasyonuna dönüşmemeli. |
| Operasyon | Önce plan/pilot; deploy ayrı onaylı iş. | Üretim havuzu ve kullanıcı verisi güvenliğini koruma. |

## Açık kararlar ve bu planın sınırları

- `part_of_speech` alanının boşluğu kaynak sözlüğün alan eşlemesini inceleyerek çözülmelidir; şu an bu plan alanı tahmin etmez.
- “Her kelimeyi kullanma” hedefinin ölçümü, her anlamın hangi modlarda uygun olduğunu pilotta belirleyecek. Uygulanamaz kararları mod sahibi inceleyebilir.
- İnsan Rusça dil incelemesini kimin yapacağı ve büyük partiler için gereken kapasite pilot sonrası belirlenir. Mevcut AI/otomatik test incelemesi native-speaker onayı olarak adlandırılmaz.
- RNC, Gramota ve Puşkin Enstitüsü koşulları değişebilir. Her yayın dalgasında erişim/lisans kontrolü tekrarlanmalıdır.
- Kaynak metin kopyasına ilişkin açık izin bulunmazsa özgün içerik yazılır; izin alınması bu planın tamamlanma ön koşulu değildir.
- Plan hazırlanırken kod, veri havuzları, Service Worker, attempt/backup kayıtları, diğer worktree ve canlı yayın değiştirilmedi. Sonraki uygulama için önce ayrı kapsam ve mevcut Git/worktree durumu yeniden doğrulanmalıdır.

## Kaynaklar ve erişim tarihi

Tüm bağlantılar 2026-10-14 tarihinde incelendi; yayın öncesi güncellik ve koşullar yeniden doğrulanmalıdır.

- [Национальный корпус русского языка — kullanım koşulları](https://ruscorpora.ru/page/terms): arama/kanıt kullanımı ve yeniden dağıtım sınırları.
- [Национальный корпус русского языка — API duyurusu](https://ruscorpora.ru/news/257): API erişimi ve standart kullanım koşullarının API verisine de uygulanması.
- [Gramota.ru — kullanıcı sözleşmesi](https://gramota.ru/polzovatelskoe-soglashenie): sözlük/dil inceleme kaynağı ve metin çoğaltma sınırı.
- [OpenCorpora — FAQ/lisans](https://opencorpora.org/wiki/FAQ): CC BY-SA 3.0 şartları ve atıf.
- [А.С. Пушкин Devlet Rus Dili Enstitüsü — TRKI sistemi](https://www.pushkin.institute/certificates/trki/): seviyeler, beceri alt testleri ve tipik test bağlantıları.
