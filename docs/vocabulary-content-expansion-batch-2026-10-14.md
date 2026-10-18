# Bağlaç ve sözlük içeriği genişletme — 50 anlamlık batch

**Durum:** Tasarım onaylandı; içerik üretimi başlamadı.
**Tarih:** 2026-10-14
**Kapsam:** Bağlaçlar, Cümle Kurma, Speaking, TRKI Reading ve TRKI Test.
**Yayın/deploy:** Bu tasarım tek başına yayın veya deploy yetkisi vermez.

## Anlama özeti

- Kişisel, tek kullanıcılı PWA’da günlük Rusça çalışmasını desteklemek için sabit çalışma havuzlarına daha çok, kaynağı izlenebilir örnek eklemek.
- Bağlaçlar havuzunu mevcut 45 ifade ve 7 alıştırmadan, her birinde üç soru bulunan sekiz grupta toplam 24 alıştırmaya büyütmek.
- Sözlükten 50 benzersiz, doğrulanmış ve uygun anlam seçmek; uygun olanları Cümle Kurma ve Speaking’de ayrı becerilerle kullanmak.
- TRKI’ye 10 Reading ve 20 Test adayı eklemek; Test dağılımını 10 Grammar ve 10 Lexicon olarak tutmak.
- Yeni TRKI adaylarını Study için puansız tasarlamak; Exam ve mastery kapsamını korumak.
- Bu aşamada yalnızca aday içerik ve inceleme paketi hazırlamak; yayın ve deploy’u ayrı karara bırakmak.

## Başlangıç durumu ve varsayımlar

İncelenen sicil 2.136 sözlük birimi ve 2.293 anlam içeriyor. Birimlerin 1.856’sı, anlamların 2.011’i `reviewed`; 280 birim ve 282 anlam inceleme bekliyor. Sözcük türü alanı tüm 2.136 birimde bilinmiyor. Bu nedenle `entry_type` sözcük türü olarak kullanılmayacak; ilk batch’te seçilen anlamların türü ve kullanım iddiaları kaynakla ayrı doğrulanacak.

Güncel canlı temel sayılar: Cümle Kurma 53, Speaking read-aloud 324, TRKI 32, Bağlaçlar 7. Planlanan hedefler yayın sonrası olası toplamları gösterir; üretim sırasında uygun bulunmayan anlamlar için sayılar düşebilir. 50 anlamın her modda zorla kullanılması beklenmiyor. Cümle ve Speaking’de aynı Rusça örnek kullanılabilir; kayıtlar ve cevap sözleşmeleri ayrı kalır. TRKI’de hedef anlam ve pasaj bağlamı kimlikleri birbirinden ayrılır.

## Kararlar ve gerekçeler

| Karar | Gerekçe |
|---|---|
| İlk sözlük batch’i 50 benzersiz anlamdır. | Kullanıcı ölçeği seçti; bu hedef sabit havuzları büyük ama gözden geçirilebilir adımlarla büyütür. |
| Yalnızca incelenmiş ve moda uygunluğu doğrulanmış anlamlar seçilir. | Durum veya yüzey benzerliği tek başına yayın kanıtı değildir. Uygun 50 anlam yoksa kapılar gevşetilmez. |
| Cümle Kurma ve Speaking’e en çok 50’şer eşlenmiş kayıt hazırlanır. | Yazılı üretim ile sesli okuma ayrı becerilerdir; aynı kaynak cümle kullanılabilse de STT eşleşmesi telaffuz/gramer/mastery puanı değildir. |
| TRKI için 10 Reading + 10 Grammar + 10 Lexicon adayı hazırlanır. | Onaylanan 10 Reading ve 20 Grammar/Lexicon hedefini dengeli böler. Yeni kayıtlar Exam ve mastery dışında kalır. |
| Bağlaçlar 24’e grup başına üç soruyla çıkarılır. | Mevcut 7 soru sebep (3), sonuç (1), taviz (1), amaç (1) ve koşul (1) gruplarında. Yeni hedef artışları: zıtlık +3, sebep +0, sonuç +2, taviz +2, amaç +2, koşul +2, ekleme/sıralama +3, örnekleme/özetleme +3. |
| Yeni içerik bu aşamada candidate ve `exercise_eligible:false` kalır. | İçerik incelemesi, Study/runtime yayını ve deploy birbirinden ayrı kararlardır. |
| Kaynak metinleri kopyalanmaz. | Gramota dil iddialarını desteklemek için; resmî TRKI kaynakları yalnızca görev biçimi ve beceri hedefleri için kullanılır. Sorular ve örnekler özgün yazılır. |

## İçerik ve inceleme tasarımı

Her sözlük hedefi geçerli `lexical_unit_id` ve `sense_id` ile bağlanır; mevcut kapsam sicilinde yeterince temsil edilmeyen anlamlara öncelik verilir. Cümle Kurma’da TR→RU ve RU→TR yönleri ayrı korunur; her kabul edilen taş sırası açıkça kaydedilir. Speaking kayıtları ayrı kimlik ve kaynak metaverisi taşır. Transcript eşleşmesi yalnızca hedef metinle metin benzerliği olarak raporlanır.

Bağlaç soruları Rusça boşluklu cümle ve 2–4 seçenek kullanır. Her kabul edilen seçenek için tamamlanmış cümle, bağlama özgü anlam ve kısa kullanım gerekçesi kaydedilir. Birden fazla ifade doğal ve doğruysa hepsi kabul edilir; tek cevaba zorlayan belirsiz bağlam yeniden yazılır veya beklemeye alınır.

TRKI pasajları özgün ve kısa Study materyali olur; resmî sınav uzunluğu veya kalibrasyonu iddia edilmez. Reading’de pasaj içindeki kelimeler yalnızca açıkça bağlam rolüyle eşlenir. Her Test seçeneğinin kabul/ret gerekçesi kaydedilir. Yeni TRKI adayları sıfır puan, `exam_eligible:false` ve mastery dışı olarak kalır.

Her içerik kaydında kaynak URL’si, erişim tarihi, kaynağın desteklediği iddia, özgünlük/provenance, cevap gerekçesi ve alternatif cevap kararı bulunur. İçerik doğrulaması insan uzman onayı gibi sunulmaz. Yayına girecek kayıtlar için ayrıca sahip incelemesi gerekir.

## Doğrulama ve kapsam dışı işler

İçerik doğrulayıcıları kimlik çiftlerini, benzersiz exercise ID’lerini, grup ve bölüm adetlerini, seçenek/anahtar bütünlüğünü, kabul edilen tamamlanmış cümleleri ve kaynak alanlarını denetler. Runtime/Study entegrasyonu, yeni puanlama veya mastery, backup şeması, Service Worker, commit, push ve deploy bu batch tasarımının kapsamı dışındadır. Yayın kararı verilirse o aşamada mevcut cache geçişi, çevrimdışı davranış ve Exam ayrımı ayrıca test edilir.

İş başlamadan önce `pwd -P`, Git kökü, HEAD, `git status --short` ve worktree’ler doğrulanır. Ana checkout’taki önceden var olan kullanıcı değişiklikleri, untracked adaylar ve `sentence-practice-phase1` worktree’si korunur.
