# Cümle Kurma: 30 aday için içerik incelemesi

**İnceleme tarihi:** 2026-10-14  
**Kapsam:** `candidate-batch-01`; 18 `tr->ru`, 12 `ru->tr`. Dilsel/editoryal inceleme, ana dili konuşuru veya uzman onayı değildir. Kullanıcı 2026-10-14 tarihinde 01–09 ve 11–30 numaralı 29 adayı Cümle Kurma Study pratiğinde yayınlamak üzere onayladı. Üretim kopyaları `verified` ve `exercise_eligible: true`; kaynak taslakta 30 adayın tamamı `candidate` / `exercise_eligible: false` olarak kaldı. 10 numara beklemede. Onay Exam puanlamasını ve normal Quiz, Typed Recall, Production havuzlarını kapsamaz.

## Motor ve kimlik kapsamı

`js/sentence-core.js` cevabı yalnızca `accepted_token_sequences` içindeki bir dizinin token sırasıyla eşleştiğinde kabul eder. Rusça için harf büyüklüğü, kenar noktalaması ve `ё/е` normalizasyonu yapılır; motor kendi kendine kelime sırası veya eşanlamlı üretmez. Bu yüzden aşağıdaki bütün kabul edilen varyantlar ayrı ayrı listelendi. Listede olmayan ama dil bakımından mümkün bir cevap `unrecognized_answer_needs_review`/undetermined yolunda kalmalı; otomatik dilbilgisi hatası diye sunulmamalı. Kabul edilen varyantlarda gereken ek taşlar aday `target_tokens` havuzuna eklendi. Tekil taş kimlikleri motor tarafından oluşturulduğu için aynı sözcükten tekrarlanan taşlar ayrı seçilebilir.

Kimlik denetimi, geçerli yerel sözlük `data/vocabulary/lexical-units.v1.json` ile yapıldı. Aşağıdaki her `lu` ve `sense` kimliği aynı sözlük birimine bağlı, etkin ve egzersiz için uygun. Sözlük kökeni her kayıtta `vocab_reviewed_v1.txt` satır numarasıyla verildi; bu kaynak yalnızca mevcut sözlük eşleşmesini gösterir, yeni cümlelerin dış kaynaklardan alındığı anlamına gelmez. Örnekler özgün aday cümleleridir.

## Türkçeden Rusçaya (18)

### 01 — `candidate:lu-04e40af3c6d1:sense-1ace:01`

- **Hedef RU:** Это временное решение. — **TR:** Bu geçici bir çözüm.
- **Kabul edilen diziler:** `Это временное решение.`; `Это решение временное.` İkinci sıra vurgulu/yüklem sonu dizilişidir, önermeyi korur.
- **Dil ve taş incelemesi:** `решение` nötr olduğu için `временное` uyumu doğru. Önceki `трудный` taşı `решение` ile uyumsuzdu; `сложное` ile değiştirildi. `постоянное` ve `сложное` dilbilgisel, anlam bakımından ayrı çeldiricilerdir.
- **Kimlik/kaynak:** `lu:04e40af3c6d1a68f317b` / `sense:1aceba2a35bd84e5165e`, “Geçici”; sözlük `vocab_reviewed_v1.txt:2`.
- **Karar:** **Yayına önerilen.**

### 02 — `candidate:lu-1c33c7a37e1b:sense-f7af:02`

- **Hedef RU:** Мой брат учится в университете. — **TR:** Erkek kardeşim üniversitede okuyor.
- **Kabul edilen diziler:** `Мой брат учится в университете.`; `В университете учится мой брат.` İkinci sıra doğal yer/konu öne alımıdır.
- **Dil ve taş incelemesi:** Erkek kardeş bilgisi `мой брат` ile, tekil özne `учится` ile belirgin. `учить` geçişli “öğretmek/ezberlemek” fiilidir ve bu cümlede nesnesiz kalır; `школе` başka yer anlamı taşısa da `в` ile değişince dilbilgisel cümle kurabilir. `сестра` tek başına `мой` ile uyuşmaz. Bunlar yanıltıcı değil, anlam/uyum çeldiricileridir.
- **Kimlik/kaynak:** `lu:1c33c7a37e1bffd771f4` / `sense:f7afeaa5598fcd79fe79`, “Öğrenmek; okumak/eğitim görmek”; sözlük `vocab_reviewed_v1.txt:4,9`.
- **Karar:** **Yayına önerilen.**

### 03 — `candidate:lu-1c33c7a37e1b:sense-5f0c:03`

- **Hedef RU:** Я хочу научиться водить машину. — **TR:** Araba sürmeyi öğrenmek istiyorum.
- **Kabul edilen diziler:** `Я хочу научиться водить машину.`; `Научиться водить машину я хочу.` İkinci biçim amaçlanan eylemi öne çıkaran, vurgulu ama kurulabilir Rusça diziliştir.
- **Dil ve taş incelemesi:** `хочу научиться + mastar` kalıbı doğaldır; hedef `научиться` doğru sözlük birimi. Önceki `Водить машину я хочу научиться` dizisi doğal değildi, düzeltildi. Çeldiriciler kişi/fiil anlamını değiştirir.
- **Kimlik/kaynak:** `lu:5051c1e35edc166676c4` / `sense:7418b5b8cd05117193dd`, “Bir şeyi yapmayı öğrenmek”; sözlük `vocab_reviewed_v1.txt:10`.
- **Karar:** **Yayına önerilen.** Alternatif dizi vurgulu; kullanıcı onayı öncesi taş deneyiminde bu vurgunun korunması gözden geçirilebilir.

### 04 — `candidate:lu-952fa4dd0f64:sense-d781:04`

- **Hedef RU:** Студент учит стихотворение наизусть. — **TR:** Erkek öğrenci şiiri ezberliyor.
- **Kabul edilen diziler:** `Студент учит стихотворение наизусть.`; `Студент наизусть учит стихотворение.` İkinci sıra daha belirgin odak taşır.
- **Dil ve taş incelemesi:** `учить что?` + `наизусть` ezberleme anlamında doğaldır. Öğrencinin erkek olduğu açık. `песню` gramerce yerleşebilir ama hedef nesneyi değiştirir; `учат` tekil özneyle uyuşmaz; `студентка` ise prompttaki cinsiyetle çelişir.
- **Kimlik/kaynak:** `lu:952fa4dd0f6496f1821a` / `sense:d781f79956e4df2bd625`, “Ezberlemek”; sözlük `vocab_reviewed_v1.txt:5,7`.
- **Karar:** **Yayına önerilen.**

### 05 — `candidate:lu-952fa4dd0f64:sense-978c:05`

- **Hedef RU:** Учительница учит детей русскому языку. — **TR:** Kadın öğretmen çocuklara Rusça öğretiyor.
- **Kabul edilen diziler:** `Учительница учит детей русскому языку.`
- **Dil ve taş incelemesi:** `учить кого? чему?` kalıbında `детей` belirtme, `русскому языку` yönelme hâlidir. Türkçe “çocuklara” ile Rusça hâl farklılığını doğru yansıtır. Kadın öğretmen bilgisi `учительница` ile belirgin. `детям` bu kalıpta yanlış hâl çeldiricisidir.
- **Kimlik/kaynak:** `lu:952fa4dd0f6496f1821a` / `sense:978c55bbc81a6b6e24c1`, “Birine öğretmek”; sözlük `vocab_reviewed_v1.txt:5,7`.
- **Karar:** **Yayına önerilen.**

### 06 — `candidate:lu-d2367f6eb773:sense-11ca:06`

- **Hedef RU:** Я выучил новые слова. — **TR:** Yeni kelimeleri ezberledim [konuşan erkek].
- **Kabul edilen diziler:** `Я выучил новые слова.`; `Новые слова я выучил.` İkinci dizi “yeni kelimeler” odağını öne alır.
- **Dil ve taş incelemesi:** Tamamlanmış öğrenme/ezberleme için `выучил` uygundur. Rusça geçmiş zaman `я` ile konuşanın cinsiyetini belirtir; Türkçe prompt erkek konuşanı açıkça veriyor. `выучила` yanlış cinsiyet, `старые` anlam çeldiricisidir.
- **Kimlik/kaynak:** `lu:d2367f6eb7735d692b4a` / `sense:11cabaad3f2eb393e0bd`, “Ezberlemek”; sözlük `vocab_reviewed_v1.txt:6`.
- **Karar:** **Yayına önerilen.**

### 07 — `candidate:lu-a9f3b513c00d:sense-d211:07`

- **Hedef RU:** Отец научил меня плавать. — **TR:** Babam bana yüzmeyi öğretti.
- **Kabul edilen diziler:** `Отец научил меня плавать.`; `Папа научил меня плавать.` `Папа` farklı, daha aile içi/konuşma dili kaydı taşıyan eşdeğer taş olarak eklendi.
- **Dil ve taş incelemesi:** `научить кого? чему?/что делать?` yapısı doğru; `отец` eril özne olduğu için `научил`. `папа` Rusçada eril anlamlıdır ve aynı eril fiille uyumludur. Bu alternatifin taş havuzunda bulunması sağlandı.
- **Kimlik/kaynak:** `lu:a9f3b513c00d87503457` / `sense:d2112139de6b93290746`, “Birine öğretmek”; sözlük `vocab_reviewed_v1.txt:8`.
- **Karar:** **Yayına önerilen.** İki hitap biçiminin kayıt farkı kısa notta gösterilmeli.

### 08 — `candidate:lu-5051c1e35edc:sense-7418:08`

- **Hedef RU:** Он научился быстро читать. — **TR:** Hızlı okumayı öğrendi [erkek].
- **Kabul edilen diziler:** `Он научился быстро читать.`; `Быстро читать он научился.` İkincisi “hızlı okumayı” öne alan vurgulu diziliştir.
- **Dil ve taş incelemesi:** `научиться + mastar` doğru; kişi/cinsiyet `он научился` ile net. `она/научилась` cinsiyet, `медленно` zıt anlam çeldiricisidir.
- **Kimlik/kaynak:** `lu:5051c1e35edc166676c4` / `sense:7418b5b8cd05117193dd`, “Bir şeyi yapmayı öğrenmek”; sözlük `vocab_reviewed_v1.txt:10`.
- **Karar:** **Yayına önerilen.** Vurgulu sıra anlamca aynı, fakat bağlamda özel odak yok.

### 09 — `candidate:lu-98b3cb267d55:sense-51bb:09`

- **Hedef RU:** Он получил водительские права. — **TR:** Erkek sürücü ehliyetini aldı.
- **Kabul edilen diziler:** `Он получил водительские права.`; `Водительские права он получил.` İkinci sıra ehliyeti konu/odak yapar.
- **Dil ve taş incelemesi:** `водительские права` doğal ve yerleşik addır; eril `получил` açık erkek özneyle uyumludur. `паспорт` başka belgeyi belirtir. Türkçe iyelik, Rusça cümlede ayrıca “kendi ehliyeti” zamiriyle kodlanmıyor; bu ifade “ehliyet almak” şeklinde anlaşılır.
- **Kimlik/kaynak:** `lu:98b3cb267d5577c7b2c4` / `sense:51bba9d8dc3a6f6cd336`, “Ehliyet”; sözlük `vocab_reviewed_v1.txt:11`.
- **Karar:** **Yayına önerilen.** Türkçe prompt “Sürücü belgesi aldı [erkek]” olarak sadeleştirilebilir; Rusça sonuç değişmez.

### 10 — `candidate:lu-c83ee13b317b:sense-83f6:10`

- **Mevcut RU:** Где техпаспорт на машину? — **Mevcut TR:** Arabanın ruhsatı nerede?
- **Kabul edilen dizi:** `Где техпаспорт на машину?`
- **Dil ve taş incelemesi:** Rusça soru doğal ve `на машину` yapısı konuşma dilinde anlaşılır. Sorun Rusça gramer değil: `техпаспорт` belge adı ve “ruhsat”ın resmi karşılığı ülke/yargı alanına göre değişebilir. Mevcut sözlük gloss’u tek başına bu eşdeğerliği doğrulamıyor; `права` da aynı belge değildir.
- **Kimlik/kaynak:** `lu:c83ee13b317b3718fb85` / `sense:83f6947164a23e2c051d`, mevcut gloss “Ruhsat”; sözlük `vocab_reviewed_v1.txt:12`. Bu kayıt bölgesel eşleştirmeyi ispatlamıyor. Gramota yazım kaydı yalnızca `техпаспорт` kelimesinin yazımını destekler: [Русский орфографический словарь](https://gramota.ru/storage/public/normdicts/orfograficheskij_slovar.pdf).
- **Karar:** **Beklemede.** Hedef ülke ve belgenin “araç tescil belgesi/teknik pasaport” ayrımı sahibince netleştirilmeden yayın önermiyorum.

### 11 — `candidate:lu-5fd1386c9bef:sense-442f:11`

- **Hedef RU:** Она сделала домашнее задание самостоятельно. — **TR:** Kız öğrenci ödevini kendi başına yaptı.
- **Kabul edilen diziler:** `Она сделала домашнее задание самостоятельно.`; `Она самостоятельно сделала домашнее задание.`
- **Dil ve taş incelemesi:** İlk taslaktaki yalın `задание` “görev/ödev” için genişti. `домашнее задание` eklenerek Türkçe “ödev” anlamı netleştirildi. `самостоятельно` “yardımsız/kendi başına” anlamındadır; eril biçimler prompttaki kız öğrenciyle çelişir. Sözlük kullanımında “домашнее задание” yerleşik eğitim terimidir; [Грамота.ру, kullanım örneği](https://gramota.ru/poisk?mode=spravka&query=%D0%B4%D0%BE%D0%BC%D0%B0%D1%88%D0%BD%D0%B5%D0%B5+%D0%B7%D0%B0%D0%B4%D0%B0%D0%BD%D0%B8%D0%B5).
- **Kimlik/kaynak:** `lu:5fd1386c9bef31f890e6` / `sense:442fe02cc2280713fd6c`, “Bağımsız olarak”; sözlük `vocab_reviewed_v1.txt:13`.
- **Karar:** **Yayına önerilen.** Hedef sözcük `самостоятельно` ile sözlük anlamı uyumlu.

### 12 — `candidate:lu-3f2d2d25f328:sense-756a:12`

- **Hedef RU:** Мы ждали полтора часа. — **TR:** Bir buçuk saat bekledik.
- **Kabul edilen diziler:** `Мы ждали полтора часа.`; `Полтора часа мы ждали.` İkinci sıra süreyi öne çıkarır.
- **Dil ve taş incelemesi:** `полтора часа` doğru sayı + родительный падеж biçimidir; `ждали` çoğul geçmişte cinsiyet ayrımı yapmaz. Kişi/cinsiyet belirsizliği yok.
- **Kimlik/kaynak:** `lu:3f2d2d25f328c7f17aea` / `sense:756a3cf3f020676e5e7c`, “Bir buçuk”; sözlük `vocab_reviewed_v1.txt:14`.
- **Karar:** **Yayına önerilen.**

### 13 — `candidate:lu-0768ad9d1941:sense-d1b8:13`

- **Hedef RU:** Это очень престижный университет. — **TR:** Bu çok prestijli bir üniversite.
- **Kabul edilen dizi:** `Это очень престижный университет.`
- **Dil ve taş incelemesi:** `университет` eril olduğu için `престижный` uyumu doğru; `это` özne gösterimi cinsiyet seçimini belirsiz bırakmıyor. `работа/престижная` başka, kendi içinde kurulabilir bir isim öbeğidir ama prompttaki “üniversite”yi değiştirir; `мало` sıfat konumuna uymaz.
- **Kimlik/kaynak:** `lu:0768ad9d1941daafdbcb` / `sense:d1b804e2f8ba7993f954`, “Prestijli”; sözlük `vocab_reviewed_v1.txt:17`.
- **Karar:** **Yayına önerilen.**

### 14 — `candidate:lu-36f613ba3ba4:sense-16ef:14`

- **Hedef RU:** В компании есть открытая вакансия. — **TR:** Şirkette açık bir pozisyon var.
- **Kabul edilen diziler:** `В компании есть открытая вакансия.`; `Открытая вакансия есть в компании.` İkinci sıra mevcut pozisyonu öne çıkarır.
- **Dil ve taş incelemesi:** Rusça cümle doğal. Türkçe “iş ilanı” vacancy ile tam aynı şey olmayabilir; prompt “açık pozisyon” olarak daraltıldı. `открытая вакансия` bu anlamı karşılar; `закрытая` zıt anlam, `был` zaman/uyum çeldiricisidir.
- **Kimlik/kaynak:** `lu:36f613ba3ba4636860e6` / `sense:16efa3d61289ed427097`, mevcut gloss “Boş yer”; sözlük `vocab_reviewed_v1.txt:19`.
- **Karar:** **Yayına önerilen.** Sözlük gloss’u geniş olduğu için kelime anlamı kararının son onayda görülmesi uygun olur.

### 15 — `candidate:lu-17c7e1c9a7d1:sense-3588:15`

- **Hedef RU:** Он хочет хорошо зарабатывать. — **TR:** İyi para kazanmak istiyor [erkek].
- **Kabul edilen diziler:** `Он хочет хорошо зарабатывать.`; `Хорошо зарабатывать он хочет.` İkinci sıra eylemi karşıtlık/odakla öne alır.
- **Dil ve taş incelemesi:** `хотеть + infinitive` ve `хорошо зарабатывать` doğaldır. Erkek kişi açık. `она` uyumsuz özne; `плохо/тратить` anlamı değiştirir.
- **Kimlik/kaynak:** `lu:17c7e1c9a7d177c55779` / `sense:3588257e6a859cbb2d34`, “Para kazanmak”; sözlük `vocab_reviewed_v1.txt:20`.
- **Karar:** **Yayına önerilen.** Vurgulu ikinci dizinin kabulü kayıtta not edilmeli.

### 16 — `candidate:lu-a48da6910369:sense-834a:16`

- **Hedef RU:** Летом он заработал достаточно денег. — **TR:** Yazın yeterince para kazandı [erkek].
- **Kabul edilen diziler:** `Летом он заработал достаточно денег.`; `Он заработал достаточно денег летом.` İkisi de aynı zaman aralığı ve sonucu verir.
- **Dil ve taş incelemesi:** `заработал` eril geçmiş zaman, `достаточно денег` doğal nicelik yapısıdır. `летом` cümle başı/sonu arasında taşınabilir. Zıt zaman ve miktar taşları tek anlamlı çeldiricidir.
- **Kimlik/kaynak:** `lu:a48da6910369d5aa5e83` / `sense:834ab6f4d06d4afb963a`, “Para kazanmak”; sözlük `vocab_reviewed_v1.txt:21`.
- **Karar:** **Yayına önerilen.**

### 17 — `candidate:lu-9d52803d74b3:sense-7d91:17`

- **Hedef RU:** Студенты обычно подрабатывают по вечерам. — **TR:** Öğrenciler genellikle akşamları ek iş yapıyor.
- **Kabul edilen diziler:** `Студенты обычно подрабатывают по вечерам.`; `По вечерам студенты обычно подрабатывают.`
- **Dil ve taş incelemesi:** `обычно` Türkçe “genellikle” ile `часто`dan daha yakın; bu nedenle önceki sıklık uyumsuzluğu düzeltildi. `подрабатывают` alışkanlık/tekrarlanan ek işi, `по вечерам` akşamları belirtir. Çeldiriciler kişi veya zaman anlamını değiştirir.
- **Kimlik/kaynak:** `lu:9d52803d74b3b569c6fc` / `sense:7d91471a1a1fde78a33f`, “Ek iş yapmak”; sözlük `vocab_reviewed_v1.txt:22`.
- **Karar:** **Yayına önerilen.**

### 18 — `candidate:lu-b9a4ca7b4470:sense-f496:18`

- **Hedef RU:** Она решила подработать на выходных. — **TR:** Hafta sonu ek iş yapmaya karar verdi [kadın].
- **Kabul edilen diziler:** `Она решила подработать на выходных.`; `Она решила подработать в выходные.`; `На выходных она решила подработать.`; `В выходные она решила подработать.`
- **Dil ve taş incelemesi:** `на выходных` konuşma dilinde yaygın, `в выходные` nötr ve doğaldır. Türkçe prompt belirli hafta sonu söylemediğinden her ikisi anlamı korur. Dört biçimin gereken taşları bankaya eklendi. Kadın özne `она решила` ile açık.
- **Kimlik/kaynak:** `lu:b9a4ca7b4470c36cb36f` / `sense:f496138149b04047fdbf`, “Ek iş yapmak/kısa süreli ek işte çalışmak”; sözlük `vocab_reviewed_v1.txt:23`.
- **Karar:** **Yayına önerilen.**

## Rusçadan Türkçeye (12)

### 19 — `candidate:lu-232bd0a9d195:sense-3b30:19`

- **Hedef RU:** Мы прочитали новое объявление о работе. — **TR:** Yeni iş ilanını okuduk.
- **Kabul edilen dizi:** `Yeni iş ilanını okuduk.`
- **Dil ve taş incelemesi:** `новое` sıfatı `объявление` ile nötr uyumlu; `о работе` “iş hakkında” bağlamını verir. `мы прочитали` çoğul geçmiş “okuduk”tur. Önceki alternatif `İş ilanını yeni okuduk` Rusça `новое` sıfatını Türkçe zaman belirtecine dönüştürdüğü için kaldırıldı.
- **Kimlik/kaynak:** `lu:232bd0a9d19520d23451` / `sense:3b3030ddfc6f1ce777d3`, “İş ilanı”; sözlük `vocab_reviewed_v1.txt:24`.
- **Karar:** **Yayına önerilen.**

### 20 — `candidate:lu-8608d9b227b1:sense-108b:20`

- **Hedef RU:** У нас очень дружный коллектив. — **TR:** Bizde çok uyumlu bir ekip var. / Ekibimiz çok uyumlu.
- **Kabul edilen diziler:** `Bizde çok uyumlu bir ekip var.`; `Ekibimiz çok uyumlu.` Her iki dizinin bütün taşları cevap havuzuna eklendi.
- **Dil ve taş incelemesi:** İlk taslaktaki `samimi` sözcüğü, `дружный`ın “birbirine bağlı/iyi anlaşan” niteliğini tam karşılamıyordu; `uyumlu` olarak düzeltildi. Gramota, `дружный коллектив` kullanımında `дружный`ı karşılıklı uyum/arkadaşlık anlamıyla açıklar: [Грамота.ру, danışma yanıtı](https://gramota.ru/poisk?mode=spravka&query=%D0%B4%D1%80%D1%83%D0%B6%D0%BD%D1%8B%D0%B9).
- **Kimlik/kaynak:** `lu:8608d9b227b19f22e754` / `sense:108be02417536b5b6d77`, “Topluluk”; sözlük `vocab_reviewed_v1.txt:26`.
- **Karar:** **Yayına önerilen.** Kullanılan dış kaynak yalnızca `дружный коллектив` anlam nüansını destekler; Türkçe eşdeğer editoryal çeviridir.

### 21 — `candidate:lu-c0c23b06e0a6:sense-c1f7:21`

- **Hedef RU:** Опытный консультант ответил на все вопросы. — **TR:** Deneyimli danışman tüm soruları yanıtladı.
- **Kabul edilen diziler:** `Deneyimli danışman tüm soruları yanıtladı.`; `Deneyimli danışman bütün soruları cevapladı.`; `Deneyimli danışman tüm soruları cevapladı.`; `Deneyimli danışman bütün soruları yanıtladı.`
- **Dil ve taş incelemesi:** `опытный` → deneyimli; `ответить на вопрос` → soruya yanıt vermek/cevaplamak. `tüm/bütün` ve `yanıtlamak/cevaplamak` değişimleri anlamı korur. Önceden kabul edilip taş havuzunda olmayan `bütün` ve `cevapladı` taşları eklendi. `acemi` ve `sordu` çeldiricileri yön/deneyim anlamını tersine çevirir.
- **Kimlik/kaynak:** `lu:c0c23b06e0a64cb25a15` / `sense:c1f714c1e70d6c7bde0c`, “Danışman”; sözlük `vocab_reviewed_v1.txt:27`.
- **Karar:** **Yayına önerilen.**

### 22 — `candidate:lu-6d8d9695d153:sense-cd60:22`

- **Hedef RU:** Каждый работник получил премию. — **TR:** Her çalışan ikramiye aldı.
- **Kabul edilen dizi:** `Her çalışan ikramiye aldı.`
- **Dil ve taş incelemesi:** Rusça cümle doğal ve tekil `каждый работник получил` uyumludur. `işçi` daha dar, fiziksel/işçilik meslek çağrışımı taşır; genel `работник` karşılığı olarak kabul listesinden çıkarıldı. `aldı` tekil özne ile doğaldır.
- **Kimlik/kaynak:** `lu:6d8d9695d15334303c69` / `sense:cd601101bba2c9676813`, “İşçi/çalışan”; sözlük `vocab_reviewed_v1.txt:28`.
- **Karar:** **Yayına önerilen.**

### 23 — `candidate:lu-0ee3b1ea6ee0:sense-ce9e:23`

- **Hedef RU:** Коллеги уважают его за честность. — **TR:** Meslektaşları dürüstlüğü için ona saygı duyuyor. / İş arkadaşları dürüstlüğünden ötürü ona saygı duyuyor.
- **Kabul edilen diziler:** `Meslektaşlar dürüstlüğü için ona saygı duyuyor.`; `İş arkadaşları dürüstlüğünden ötürü ona saygı duyuyor.` İlk biçim, Rusça kaynakta bulunmayan iyelik yorumunu kaldırır; ikinci cevap için gereken eksik taşlar eklendi.
- **Dil ve taş incelemesi:** `уважать кого? за что?` ve `его` nesnesi doğru aktarılmıştır. İlk taslaktaki `Meslektaşları` iyelik eki bağlama göre “onun/başkalarının meslektaşları” okunabilirdi; `Meslektaşlar` olarak düzeltilerek Rusça kaynaktaki iyeliksiz özne korundu. `его` saygı duyulan kişiyi belirtir.
- **Kimlik/kaynak:** `lu:0ee3b1ea6ee06bdee261` / `sense:ce9ef148741f7d422834`, “Saygı duymak”; sözlük `vocab_reviewed_v1.txt:36`.
- **Karar:** **Yayına önerilen.** Düzeltilmiş ilk cevap iyelik belirsizliğini kaldırır; ikinci varyantın `dürüstlüğünden` yapısı da `его` bağlamını korur.

### 24 — `candidate:lu-262016378602:sense-2c7f:24`

- **Hedef RU:** Это была долгая и утомительная поездка. — **TR:** Bu uzun ve yorucu bir yolculuktu.
- **Kabul edilen diziler:** `Bu uzun ve yorucu bir yolculuktu.`; `Uzun ve yorucu bir yolculuktu.` İkinci varyant Türkçede gösterme zamirini düşürür.
- **Dil ve taş incelemesi:** `поездка` dişil olduğu için `была/долгая/утомительная` uyumu doğrudur. İki çeldirici de nitelik veya süre anlamını tersine çevirir.
- **Kimlik/kaynak:** `lu:262016378602d4ef032e` / `sense:2c7f4965315212a941ac`, “Yorucu”; sözlük `vocab_reviewed_v1.txt:37`.
- **Karar:** **Yayına önerilen.**

### 25 — `candidate:lu-b3cf350bef92:sense-5ee1:25`

- **Hedef RU:** Главный бухгалтер проверяет годовой отчёт. — **TR:** Baş muhasebeci yıllık raporu kontrol ediyor. / Baş muhasebeci yıllık raporu inceliyor.
- **Kabul edilen diziler:** `Baş muhasebeci yıllık raporu kontrol ediyor.`; `Baş muhasebeci yıllık raporu inceliyor.` İkinci biçim daha çok gözden geçirme/inceleme vurgusu taşır; aynı bağlamda makul.
- **Dil ve taş incelemesi:** `главный бухгалтер` “baş muhasebeci”; `годовой отчёт` yıllık rapor; `проверяет` kontrol etme anlamındadır. İki Türkçe fiil bağlama uygun ve soru cümlesinin temel anlamını korur. Önceki alternatifteki `inceliyor` taşı eksikti, eklendi.
- **Kimlik/kaynak:** `lu:b3cf350bef928296dccb` / `sense:5ee160b6921bc3da81ba`, “Muhasebeci”; sözlük `vocab_reviewed_v1.txt:38`.
- **Karar:** **Yayına önerilen.** Sözlük hedefi isim olduğu için iki fiil alternatifi cümle çevirisinde, hedef kelime doğrulamasından ayrı tutulmalı.

### 26 — `candidate:lu-ea0d3f259798:sense-0a9e:26`

- **Hedef RU:** Он каждый день ездит на работу на метро. — **TR:** O her gün işe metroyla gidiyor. / Her gün işe metroyla gidiyor.
- **Kabul edilen diziler:** `O her gün işe metroyla gidiyor.`; `Her gün işe metroyla gidiyor.`
- **Dil ve taş incelemesi:** `ездить` tekrarlanan/alışılmış ulaşımı belirtir; `каждый день` günlük sıklığı, `на метро` aracı verir. Türkçe şahıs zamiri özne ekinden anlaşılabildiği için iki biçim de doğal. `otobüsle/yürüyor` ulaşım aracını değiştirir.
- **Kimlik/kaynak:** `lu:ea0d3f259798337e7c7b` / `sense:0a9ebf35c1d446c549fc`, “Araçla gidip gelmek/seyahat etmek”; sözlük `vocab_reviewed_v1.txt:39`.
- **Karar:** **Yayına önerilen.**

### 27 — `candidate:lu-63727ff95490:sense-c823:27`

- **Hedef RU:** Безопасный подземный переход находится около станции. — **TR:** Güvenli alt geçit istasyonun yakınında bulunuyor. / Güvenli alt geçit istasyonun yakınındadır.
- **Kabul edilen diziler:** `Güvenli alt geçit istasyonun yakınında bulunuyor.`; `Güvenli alt geçit istasyonun yakınındadır.`
- **Dil ve taş incelemesi:** İlk taslakta yalın `переход` yaya geçidi, alt geçit veya başka geçiş türü olarak okunabiliyordu. `подземный` eklenerek sözlük gloss’undaki “alt geçit” anlamı netleştirildi; `около станции` için “istasyonun yakınında” daha isabetlidir. Gramota örnekleri `подземный переход` ve `около перехода` kullanımlarını destekler: [Грамота.ру — переход araması](https://gramota.ru/poisk?mode=slovari&query=%D0%BF%D0%B5%D1%80%D0%B5%D1%85%D0%BE%D0%B4).
- **Kimlik/kaynak:** `lu:63727ff954905108beac` / `sense:c82332211db05c5fc9d5`, “Alt/üst geçit”; sözlük `vocab_reviewed_v1.txt:42`.
- **Karar:** **Yayına önerilen.**

### 28 — `candidate:lu-6ac70477989e:sense-65b7:28`

- **Hedef RU:** Команда продолжает реализировать этот важный план. — **TR:** Ekip bu önemli planı gerçekleştirmeye devam ediyor.
- **Kabul edilen dizi:** `Ekip bu önemli planı gerçekleştirmeye devam ediyor.`
- **Dil ve taş incelemesi:** `реализировать` sözlüklerde iki görünüşlü fiil olarak kayıtlıdır; dolayısıyla `продолжает реализировать` sırf görünüş eşleşmesi yüzünden yanlış sayılamaz. Bu dar dil iddiası Gramota metagirdisiyle desteklenir: [Грамота.ру — реализировать](https://gramota.ru/meta/realizirovat). Cümlenin örneği özgün yazımdır; kaynak cümlesi olarak sunulmaz. `продолжает + infinitive` devam yapısı doğaldır.
- **Kimlik/kaynak:** `lu:6ac70477989ea43680c8` / `sense:65b74939b68355460b68`, “Gerçekleştirmek”; sözlük `vocab_reviewed_v1.txt:44`.
- **Karar:** **Yayına önerilen.** Bu karar `реализировать` ve `реализовать` kimliklerini birleştirmez.

### 29 — `candidate:lu-028c83b043a5:sense-a725:29`

- **Hedef RU:** Мы успешно реализовали проект. — **TR:** Projeyi başarıyla gerçekleştirdik. / Projeyi başarıyla hayata geçirdik.
- **Kabul edilen diziler:** `Projeyi başarıyla gerçekleştirdik.`; `Projeyi başarıyla hayata geçirdik.` İkinci alternatif için eksik `hayata/geçirdik` taşları eklendi.
- **Dil ve taş incelemesi:** İlk taslaktaki `Мы смогли успешно...` “başarabildik” modal anlamını içerirken ikinci Türkçe varyant bunu taşımıyordu. Rusça prompt `Мы успешно реализовали проект` olarak düzeltilip iki Türkçe cevap aynı önermeye getirildi. Gramota, `реализовать` fiilinin hem совершенный hem несовершенный kullanımı olabildiğini açıkça belirtir: [Грамота.ру — реализовать](https://gramota.ru/meta/realizovat). Bu cümle özgündür.
- **Kimlik/kaynak:** `lu:028c83b043a5c9ae21b0` / `sense:a7255d2c8866cc7cfac5`, “Gerçekleştirmek”; sözlük `vocab_reviewed_v1.txt:45`.
- **Karar:** **Yayına önerilen.** `реализовать` ayrı sözlük kimliği olarak korunur.

### 30 — `candidate:lu-61f627793d2e:sense-3ae7:30`

- **Hedef RU:** Эта старая русская пословица учит терпению. — **TR:** Bu eski Rus atasözü sabırlı olmayı öğretir. / Bu eski Rus atasözü sabır öğretir.
- **Kabul edilen diziler:** `Bu eski Rus atasözü sabırlı olmayı öğretir.`; `Bu eski Rus atasözü sabır öğretir.` İkinci varyantın `sabır` taşı eklendi.
- **Dil ve taş incelemesi:** `учить чему?` yapısındaki `терпению` yönelme hâlidir. İki Türkçe biçim de aynı öğreti temasını aktarır; ilk çeviri daha açık, ikinci daha özlüdür. `yeni/öfke` açık anlam çeldiricileridir.
- **Kimlik/kaynak:** `lu:61f627793d2e5ec14362` / `sense:3ae77e00751546f0ff03`, “Atasözü”; sözlük `vocab_reviewed_v1.txt:46`.
- **Karar:** **Yayına önerilen.**

## Aday bazında öneri özeti

**Yayına önerilen (29):** 01–09, 11–23, 24–30. Bunlar bu incelemede dil ve cevap dizisi bakımından güçlü görülen taslaklardır; aşağıdaki kullanıcı onayıyla Study üretim kopyalarına aktarıldılar.

**Beklemede (1):** 10 — `техпаспорт` ile Türkçe “ruhsat”ın hangi ülkenin hangi resmi belgesini anlattığı karara bağlanmalı.

**Açık editoryal tercihler:** 03, 08, 09, 14, 15 ve 16’daki vurgulu Rusça sıra varyantları dilbilgisel ve anlamı koruyor, ancak kaynak Türkçe cümle bu vurguyu ayrıca işaretlemiyor. Geniş kabul kümesi korunması önerildi; daha dar bir alıştırma istenirse bunlar yayın öncesi tek tek çıkarılabilir. `target_tokens` içindeki ek öğeler, alternatif kabul dizilerinin gerçekten seçilebilir olması içindir; ek öğelerden yeni cevap üretilmiş sayılmaz.

## Kaynaklar ve köken

- **Uygulama sözlüğü:** `data/vocabulary/lexical-units.v1.json`; kimliklerin ham kökeni `vocab_reviewed_v1.txt` satırları (her adayda tek tek gösterildi). Özgün alıştırma cümleleri bu dosyadan kopyalanmamıştır.
- **Aday cümlelerinin provenansı:** `curated_candidate_batch_1` / `canonical_seed`; bu inceleme sırasında örnekler resmî sınav metni olarak kullanılmadı.
- **Gramota.ру:** candidate 10’da yazım; 11’de “домашнее задание” kullanım örneği; 20’de `дружный коллектив` anlam nüansı; 27’de `подземный переход` ve konum kullanımı; 28–29’da fiillerin görünüş statüsü için yukarıdaki ayrı bağlantılar. İnceleme/erişim tarihi 2026-10-14. Gramota kayıtları yalnızca bağlantılı iddiayı destekler; alıştırmanın tamamını onayladıkları ileri sürülmez.

## Kullanıcı onayından önceki yayın durumu

- İnceleme paketi hazırlanırken 30 adayın tamamı `candidate` ve `exercise_eligible:false` durumundaydı.
- Kullanıcı onayına kadar `data/sentences/sentence-exercises.v1.json` boş tutuldu; inceleme tek başına runtime yayını değildi.
- Yapısal/kimlik doğrulaması Rusça doğallığına ilişkin insan uzman onayı değildir.

## Yayın kararı — 2026-10-14

Kullanıcı onayıyla 01–09 ve 11–30 numaralı 29 aday, `sentence-exercises-v1` içerik sürümünde yalnızca Cümle Kurma Study pratiğine açıldı. Üretim kayıtları `verified` ve `exercise_eligible: true` olarak işaretlendi; her kayıtta kaynak aday kimliği, sözlük kimlikleri ve bu inceleme dosyasına referans korundu. Bu onay Exam puanlamasını veya normal Quiz, Typed Recall ve Production havuzlarını kapsamaz. Aday 10, ülke/belge türü eşleşmesi netleşene kadar taslakta beklemede kaldı. `independent_human_linguistic_review` değeri tüm yeni kayıtlarda `false` olarak korunmuştur.
