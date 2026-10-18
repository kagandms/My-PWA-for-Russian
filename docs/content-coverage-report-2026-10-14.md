# Sözlük içerik kapsamı — Aşama 0–1 ve sahip onaylı Study yayını

Sözlük artifact: data/vocabulary/lexical-units.v1.json (schema-1; vocabulary; import-128c08f1c905), SHA-256 6e5ea3130286e641eefc0464a20a197aab011255f752c82b1d228ddc92cf9a08.

## Şema ve envanter bulguları

- 2136 birim ve 2293 anlam kapsandı.
- Tüm lexical_unit_id ve sense_id değerleri tekil ve biçimsel olarak geçerli; her anlam kimliği kendi biriminin altında doğrulandı.
- Birim durumu: needs_review: 280, reviewed: 1856.
- Anlam durumu: needs_review: 282, reviewed: 2011.
- `part_of_speech` alanı birimlerde/anlamlarda yok: evet. Doğrulanmış türü olmayan kayıtlar unknown kaldı; `entry_type` kullanılmadı.
- Sözcük türü dağılımı (ayrı kayıt sınıfı): expression: 9, grammar_pattern: 2, lemma: 1856, phrase: 252, prefix_affix: 8, proverb: 5, sentence: 4.

## Mod bazında mevcut kimlik bağlantıları

| Mod | Hedef bağlantısı olan anlam | Bağlam bağlantısı olan anlam | Uygun hedef bağlantısı | Sahip onayı metadata’sı olan Study içeriği | Kimliksiz yüzey adayı | İncelenen uygunluk |
|---|---:|---:|---:|---:|---:|---:|
| sentence | 46 | 0 | 53 | 24 | 141 | 0 |
| conjunctions | 8 | 0 | 6 | 0 | 31 | 0 |
| trki | 8 | 9 | 0 | 16 | 79 | 0 |
| speaking | 311 | 0 | 327 | 24 | 464 | 0 |

Hedef ve bağlam yalnız açık kimlik/rol alanlarıyla bağlandı. Yüzey metni taraması ayrı tutuldu; bu eşleşmelerde `lexical_unit_id` ve `sense_id` atanmadı. Artifact uygunluğu yerel JSON durumudur, canlı yayın kanıtı değildir.

Sahip onaylı sütun yalnız açık `publication.owner_decision` metadata’sını sayar. Özellikle TRKI practice içeriği yayımlanmış olsa da exercise_eligible:false kalır; uygunluk ve yayın kararı birbirine çevrilmez. Eski sahip kararları bu yeni metadata yoksa bu sütundan türetilmez.

## Enrichment ve review artifact’leri

| Artifact | Kayıt | Geçerli kimlik bağlantısı | Durum notu |
|---|---:|---:|---|
| data/vocabulary/enrichment.v1b.json | 41 | 41 | curated enrichment; review status is preserved |
| data/vocabulary/enrichment-corpus.v1b.json | 116 | 116 | corpus candidates; not treated as verified usage |
| data/vocabulary/enrichment-corpus-quality.v1b3.json | 116 | 116 | quality candidates; not treated as language approval |
| docs/category-candidates-v1.review.json | 2011 | 2011 | proposed categories; not lexical verification |
| docs/category-candidates-v2.semantic-review.json | 2011 | 2011 | semantic proposals; not owner approval |
| docs/category-candidates-v3.adjudicated-review.json | 2011 | 2011 | provisional adjudication; review state is preserved |

Kimliksiz/bozuk content target kayıtları: 41.

## 25 anlamlık pilot önerisi

Bu liste alıştırma içeriği değildir. B1 önceliği, öneridir; CEFR dayanağı ve mod uygunluğu henüz doğrulanmadı. Her anlam sözlükte reviewed ve exercise-eligible olmalı. Bağlaçlar modu, kaynaktaki 45 ifade kapsamı dışında kalan bu pilot kelimelerle genişletilmez.

| Pilot | Rusça | Türkçe anlam | Önerilen modlar | Gerekçe | Bekleyen inceleme |
|---|---|---|---|---|---|
| pilot-01 | Временный | Geçici | sentence, trki, speaking | Geçici çözüm gibi günlük karar bağlamlarında kullanılabilir; mevcut Cümle Kurma içeriğinde aynı anlam kimliğine bağlı örnek bulunuyor. | CEFR dayanağı; part_of_speech unknown; moda uygunluk; özgün örnek ve doğal Rusça |
| pilot-02 | Учиться | Öğrenmek; okumak/eğitim görmek | sentence, trki, speaking | Eğitim görme anlamı günlük B1 anlatımına uygun ve mevcut Speaking hedeflerinde açık sözlük kimliğiyle kullanılmış. | CEFR dayanağı; part_of_speech unknown; moda uygunluk; özgün örnek ve doğal Rusça |
| pilot-03 | Учиться | Bir şeyi yapmayı öğrenmek | sentence, speaking | Aynı sözlük biriminin farklı, ayrı kimlikli anlamıdır; diğer Учиться anlamıyla birleştirilmeden öğrenme hedefini kapsar. | anlam ayrımının örnekte görünür olması; CEFR dayanağı; part_of_speech unknown; moda uygunluk |
| pilot-04 | Научиться | Bir şeyi yapmayı öğrenmek | sentence, speaking | Bir şeyi yapmayı öğrenme anlamı, beceri edinme temalı doğal bir cümle ve kısa konuşma için kullanılabilir. | CEFR dayanağı; part_of_speech unknown; örnek bağlamı; başka fiille otomatik eşdeğerlik kurmama |
| pilot-05 | Зарабатывать | Para kazanmak | sentence, trki, speaking | Para kazanma anlamı iş ve bütçe bağlamlarında gündelik dil üretimine elverişli. | CEFR dayanağı; part_of_speech unknown; aspect ilişkisinin bağımsız incelenmesi; örnek bağlamı |
| pilot-06 | Заработать | Para kazanmak | sentence, speaking | İş/gelir hedefini ifade eden sözlük anlamı günlük konuşma ve kısa metinlerde kullanılabilir. | CEFR dayanağı; part_of_speech unknown; aspect ilişkisinin bağımsız incelenmesi; örnek bağlamı |
| pilot-07 | Ездить | Araçla gidip gelmek; seyahat etmek | sentence, trki, speaking | Araçla gidip gelme/seyahat anlamı günlük ulaşım rutini için doğrudan kullanılabilir. | CEFR dayanağı; part_of_speech unknown; hareket bağlamı ve doğal yönetim; moda uygunluk |
| pilot-08 | Утро | Sabah | sentence, trki, speaking | Sabah anlamı günlük rutin ve zaman sıralaması metinlerinde kullanılabilir. | CEFR dayanağı; part_of_speech unknown; zaman ifadesi yapısı; moda uygunluk |
| pilot-09 | днём | Gündüz | sentence, speaking | Gündüz anlamı, sabah/akşam ifadeleriyle farklı zaman bağlamlarını karşılaştırmaya yarar. | CEFR dayanağı; part_of_speech unknown; ё/е normalizasyonu ve biçim; moda uygunluk |
| pilot-10 | вечером | Akşam | sentence, speaking | Akşam anlamı günlük rutin anlatımında kullanılabilir ve pilotta farklı zaman biçimlerini sınar. | CEFR dayanağı; part_of_speech unknown; yüzey biçiminin sözlük biçimi olarak niteliği; moda uygunluk |
| pilot-11 | Оставаться | Kalmak | sentence, speaking | Kalmak anlamı, bir yerde kalma veya planda kalma gibi günlük bağlamlarda incelenebilir. | CEFR dayanağı; part_of_speech unknown; Остаться ile anlam/görünüş farkı; örnek bağlamı |
| pilot-12 | Остаться | Kalmak | sentence, speaking | Kalmak anlamının ayrı sözlük kimliğidir; plan değişikliği anlatan kısa cümlelere adaydır. | CEFR dayanağı; part_of_speech unknown; Оставаться ile anlam/görünüş farkı; örnek bağlamı |
| pilot-13 | Написать | yazmak | sentence, trki, speaking | Yazmak anlamı mesaj, başvuru veya kısa not bağlamlarında kullanılabilir. | CEFR dayanağı; part_of_speech unknown; yönetim/bağlam; moda uygunluk |
| pilot-14 | Успевать | Yetişmek | sentence, trki, speaking | Yetişmek anlamı randevu, ders ve ulaşım gibi B1 günlük durumlara bağlanabilir. | CEFR dayanağı; part_of_speech unknown; bağlam ve yönetim; moda uygunluk |
| pilot-15 | Дождаться | Olana kadar beklemek | sentence, speaking | Bir şey olana kadar bekleme anlamı randevu ve ulaşım senaryolarında kullanılabilir. | CEFR dayanağı; part_of_speech unknown; yönetim ve doğal örnek; moda uygunluk |
| pilot-16 | Извините | Affedersiniz | sentence, speaking | Affedersiniz anlamı gündelik iletişimde işlevseldir; sözlü rol ve bağlam alıştırmalarına uygundur. | CEFR dayanağı; part_of_speech unknown; hitap/bağlam kullanımı; moda uygunluk |
| pilot-17 | Волноваться | endişelenmek | sentence, trki, speaking | Endişelenmek anlamı günlük planlar ve sağlık durumunu anlatan konuşmalarda kullanılabilir. | CEFR dayanağı; part_of_speech unknown; yönetim ve doğal bağlam; moda uygunluk |
| pilot-18 | Радоваться | Sevinmek | sentence, speaking | Sevinmek anlamı kişisel deneyim ve kısa görüş anlatımı için kullanılabilir. | CEFR dayanağı; part_of_speech unknown; yönetim ve doğal bağlam; moda uygunluk |
| pilot-19 | Друг | arkadaş | sentence, trki, speaking | Arkadaş anlamı günlük tanışma, plan ve sosyal çevre anlatımında yüksek kullanım değerine sahiptir. | CEFR dayanağı; part_of_speech unknown; cinsiyet/sayı belirsizliğini örnekte yönetme; moda uygunluk |
| pilot-20 | День | gün | sentence, trki, speaking | Gün anlamı tarih, program ve rutin anlatımına bağlanabilir. | CEFR dayanağı; part_of_speech unknown; sayı ve hâl biçimleri; moda uygunluk |
| pilot-21 | Дождь | Yağmur | sentence, trki, speaking | Yağmur anlamı gündelik hava durumu ve plan değişikliği bağlamlarına uygundur. | CEFR dayanağı; part_of_speech unknown; doğal hava durumu kalıpları; moda uygunluk |
| pilot-22 | Объявление | İş ilanı | sentence, trki, speaking | Sözlükteki iş ilanı anlamı iş arama ve duyuru okuma bağlamında kullanılabilir; genel объявление anlamına genişletilmemeli. | sözlük anlamının kapsamı; CEFR dayanağı; part_of_speech unknown; iş ilanı bağlamı |
| pilot-23 | Собеседование | mülakat | sentence, trki, speaking | Mülakat, öğrenim veya iş başvurusu senaryolarında günlük iletişim hedefidir. | CEFR dayanağı; part_of_speech unknown; hangi mülakat türü olduğunun bağlamda açıklığı; moda uygunluk |
| pilot-24 | Аптечка | İlk yardım kiti | sentence, trki, speaking | İlk yardım kiti ev, seyahat ve sağlık bağlamlarında somut bir gündelik nesnedir. | CEFR dayanağı; part_of_speech unknown; sağlık bağlamında doğal kullanım; moda uygunluk |
| pilot-25 | Оплачивать | Ödemek | sentence, trki, speaking | Ödeme yapmak anlamı alışveriş, fatura ve hizmet bağlamlarında gündelik kullanım sağlar. | CEFR dayanağı; part_of_speech unknown; yönetim ve ödeme bağlamı; moda uygunluk |

## Bekleyen incelemeler ve sınırlar

- 280 birim ve 282 anlam needs_review durumunda; uygun/verified sayılmadı.
- `part_of_speech` kaynağı bulunmadığı için sözcük türü dağılımı unknown. `entry_type` yalnız kaydın lemma/phrase/expression gibi yapısını korur.
- TRKI maddelerinde açık sözlük hedef kimliği bulunmadığında pasaj yüzeyleri eşleşme adayı olarak raporlanır, anlam kimliği bağlanmaz.
- Cümle Kurma ve Speaking hedef alanları açık kimlik bağlantısı sağlar; Bağlaçlar kaydında yalnız açık sözlük kimliği bulunan ifadeler bağlanır.
- `mod_suitability` tüm anlamlar için unknown kaldı. Pilot mod listeleri öneridir ve yayın kararı değildir.
- Bu kapsam statik analiz ve rapor üretimidir; runtime, Service Worker, kullanıcı deposu ve backup allowlist’i değiştirilmedi.

## Tekrar üretim

```sh
node scripts/build-content-coverage.mjs --write
node scripts/build-content-coverage.mjs --check
```

JSON/CSV statik analiz çıktısıdır; Service Worker precache ve kullanıcı yedeği kapsamına eklenmemelidir.
