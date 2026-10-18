# Sözlük kapsamı içerik pilotu — ikinci eleştirel editoryal inceleme

**Durum:** 66 mevcut aday incelendi. Bütün alıştırmalar `candidate`, `exercise_eligible:false`; hiçbir kayıt yayımlanmadı. İnceleme AI desteklidir, insan veya bağımsız dil uzmanı onayı değildir.

| Hat | Kapsam |
|---|---|
| Cümle Kurma | 25 aday; 15 TR→RU, 10 RU→TR. 25 pilot anlam ayrı kimliklerle korunur. |
| Speaking | Aynı 25 özgün Rusça cümlenin read-aloud adayları; Türkçe anlam ve hedef yüzey biçimi de ortak kaynağa bağlandı. |
| TRKI Reading | 4 özgün mikro-metin / 8 soru; resmî sınav uzunluğu iddiası yok. |
| TRKI Test | 4 Grammar / 4 Lexicon; her seçeneğin kabul veya ret gerekçesi JSON ve aşağıdaki tabloda. |

Study önerisi editoryal bir sonraki adım kararıdır. Otomatik yayın yetkisi değildir. Runtime, Service Worker, mevcut yayın havuzları, kullanıcı verisi, puanlama, mastery ve Exam değişmedi.

## İnceleme yöntemi ve ölçüm sınırları

- 25 LU/sense çifti mevcut sözlükte doğrulandı; metin benzerliğinden yeni kimlik atanmadı. Görünüş çiftleri ve farklı sense kayıtları birleştirilmedi.
- Cümle ve Türkçe karşılık; hedef anlam, kişi/zaman/görünüş, yönetim ve doğal söyleyiş bakımından ayrı okundu. Her listelenen sıra mevcut taşlardan gerçek SentenceCore ile kurulup değerlendirildi.
- Alternatif listesi bütün olası doğal Rusça/Türkçe sıraları tüketmez. Listelenmeyen mümkün yanıtlar `unrecognized_answer_needs_review` olarak kalır; dilbilgisi hatası teşhisi üretilmez.
- Speaking metin/transkript eşleşmesi telaffuz, akıcılık, dilbilgisi veya mastery başarısı değildir.
- Reading sorularında hedef anlam kimlikleri boş, pasaj sözcükleri soru düzeyinde context olarak kayıtlıdır. Bir kelimenin pasajda bulunması, sorunun o kelimenin anlamını ölçtüğünü kanıtlamaz.
- B1 etiketi editoryal seviye tahminidir; bu kısa, açık bilgi odaklı maddeler resmî B1/B2 sınav kalibrasyonu sayılmaz.

## Ortak 25 cümle, anlam kimliği ve taşlar

| Cümle / Speaking | Pilot / sense | Yön | Rusça | Türkçe | Kabul sırası | Dil kaynağı |
|---|---|---|---|---|---:|---|
| pilot-sentence:01 / pilot-speaking:01 | pilot-01 / sense:1aceba2a35bd84e5165e | tr->ru | Временное решение поможет нам работать до повторного открытия здания. | Geçici çözüm, binanın yeniden açılmasına kadar çalışmamıza yardımcı olacak. | 2 | [Kaynak](https://gramota.ru/meta/vremennyy) |
| pilot-sentence:02 / pilot-speaking:02 | pilot-02 / sense:f7afeaa5598fcd79fe79 | tr->ru | Моя сестра в этом году учится в городском колледже. | Kız kardeşim bu yıl şehirdeki bir kolejde okuyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:03 / pilot-speaking:03 | pilot-03 / sense:5f0c09c9aca0c9e9fda1 | tr->ru | Дениз сейчас учится водить машину. | Deniz şu sıralar araba kullanmayı öğreniyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:04 / pilot-speaking:04 | pilot-04 / sense:7418b5b8cd05117193dd | tr->ru | Илья летом научился печь хлеб. | İlya yazın ekmek pişirmeyi öğrendi. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%BD%D0%B0%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:05 / pilot-speaking:05 | pilot-05 / sense:3588257e6a859cbb2d34 | tr->ru | По выходным Тимур зарабатывает частными уроками. | Timur hafta sonları özel ders vererek para kazanıyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B7%D0%B0%D1%80%D0%B0%D0%B1%D0%B0%D1%82%D1%8B%D0%B2%D0%B0%D1%82%D1%8C) |
| pilot-sentence:06 / pilot-speaking:06 | pilot-06 / sense:834ab6f4d06d4afb963a | tr->ru | На летней стажировке Артём заработал первую зарплату. | Artem yaz stajında ilk maaşını kazandı. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B7%D0%B0%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%B0%D1%82%D1%8C) |
| pilot-sentence:07 / pilot-speaking:07 | pilot-07 / sense:0a9ebf35c1d446c549fc | tr->ru | По средам Лена ездит в архив на трамвае. | Lena çarşamba günleri arşive tramvayla gider. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B5%D0%B7%D0%B4%D0%B8%D1%82%D1%8C) |
| pilot-sentence:08 / pilot-speaking:08 | pilot-08 / sense:4cf1251482d007386a63 | tr->ru | Ранним утром рыбаки вернулись в порт. | Sabah erkenden balıkçılar limana döndü. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%82%D1%80%D0%BE) |
| pilot-sentence:09 / pilot-speaking:09 | pilot-09 / sense:f90dab71b8816643c11b | tr->ru | Днём мастерская закрыта, а заказ я заберу вечером. | Atölye gündüz kapalıdır, siparişimi akşam alacağım. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%BD%D1%91%D0%BC) |
| pilot-sentence:10 / pilot-speaking:10 | pilot-10 / sense:f4e85487aa5cffe04911 | tr->ru | После тренировки Вера вечером готовит дома ужин. | Antrenmandan sonra Vera akşam evde yemek yapar. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B2%D0%B5%D1%87%D0%B5%D1%80%D0%BE%D0%BC) |
| pilot-sentence:11 / pilot-speaking:11 | pilot-11 / sense:bdfc8599940634ac118d | tr->ru | Несмотря на поздний час, несколько гостей всё ещё оставались в кафе. | Geç saate rağmen birkaç konuk kafede kalmaya devam etti. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:12 / pilot-speaking:12 | pilot-12 / sense:ff7f5cb08958c3b218c4 | tr->ru | После встречи Денис решил остаться в офисе, чтобы закончить отчёт. | Toplantıdan sonra Denis raporu bitirmek için ofiste kalmaya karar verdi. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D1%81%D1%82%D0%B0%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:13 / pilot-speaking:13 | pilot-13 / sense:9ad3d46556986d623c6e | tr->ru | Перед встречей Дина написала организатору короткое сообщение. | Dina görüşmeden önce organizatöre kısa bir mesaj yazdı. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%BD%D0%B0%D0%BF%D0%B8%D1%81%D0%B0%D1%82%D1%8C) |
| pilot-sentence:14 / pilot-speaking:14 | pilot-14 / sense:81d063baa1f75f92e30c | tr->ru | Когда на дорогах спокойно, Лена успевает на автобус в семь. | Trafik sakinken Lena saat yedideki otobüse yetişiyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%81%D0%BF%D0%B5%D0%B2%D0%B0%D1%82%D1%8C) |
| pilot-sentence:15 / pilot-speaking:15 | pilot-15 / sense:7c847eebe396fd8fb8d3 | tr->ru | На остановке мы дождались автобуса номер двенадцать. | Durakta on iki numaralı otobüs gelene kadar bekledik. | 1 | [Kaynak](https://gramota.ru/poisk?mode=all&query=%D0%B4%D0%BE%D0%B6%D0%B4%D0%B0%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:16 / pilot-speaking:16 | pilot-16 / sense:80a51b34ff25193794d8 | ru->tr | Извините, не подскажете, где находится ближайшая остановка? | Affedersiniz, en yakın durağın nerede olduğunu söyler misiniz? | 1 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B8%D0%B7%D0%B2%D0%B8%D0%BD%D0%B8%D1%82%D0%B5) |
| pilot-sentence:17 / pilot-speaking:17 | pilot-17 / sense:546fb437f9e5da3ad4ce | ru->tr | На собеседовании Илья волнуется, но отвечает спокойно. | İş görüşmesinde İlya endişeleniyor ama sakin cevap veriyor. | 1 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B2%D0%BE%D0%BB%D0%BD%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-sentence:18 / pilot-speaking:18 | pilot-18 / sense:2487bdffa69d53acb292 | ru->tr | Соседи радуются тому, что во дворе посадили новые деревья. | Komşular avluya yeni ağaçlar dikilmesine seviniyor. | 1 | [Kaynak](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D1%80%D0%B0%D0%B4%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F&simple=0) |
| pilot-sentence:19 / pilot-speaking:19 | pilot-19 / sense:23a5f36c4b2bd02e61f9 | ru->tr | Мой друг Игорь помог мне починить велосипед перед поездкой. | Arkadaşım İgor yolculuktan önce bisikleti tamir etmeme yardım etti. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D1%80%D1%83%D0%B3) |
| pilot-sentence:20 / pilot-speaking:20 | pilot-20 / sense:5fb938ecbdb896e9423a | ru->tr | В этот день музей работает до девяти вечера. | O gün müze akşam dokuza kadar açık. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%B5%D0%BD%D1%8C) |
| pilot-sentence:21 / pilot-speaking:21 | pilot-21 / sense:44e9cb3a7c8adaf21e29 | ru->tr | После обеда начался дождь, и матч перенесли в спортивный зал. | Öğle yemeğinden sonra yağmur başladı ve maç spor salonuna alındı. | 1 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%BE%D0%B6%D0%B4%D1%8C) |
| pilot-sentence:22 / pilot-speaking:22 | pilot-22 / sense:3b3030ddfc6f1ce777d3 | ru->tr | В объявлении сказано, что мастерской нужен электрик с опытом. | İlanda atölyenin deneyimli bir elektrikçiye ihtiyacı olduğu yazıyor. | 2 | [Kaynak](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D0%BE%D0%B1%D1%8A%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5&simple=0) |
| pilot-sentence:23 / pilot-speaking:23 | pilot-23 / sense:4d254b044997b1216559 | ru->tr | Собеседование в книжном магазине назначено на четверг. | Kitapçıdaki iş görüşmesi perşembe gününe planlandı. | 1 | [Kaynak](https://gramota.ru/poisk?mode=all&query=%D1%81%D0%BE%D0%B1%D0%B5%D1%81%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5) |
| pilot-sentence:24 / pilot-speaking:24 | pilot-24 / sense:dec0c4595159d4221cb6 | ru->tr | В машине аптечка лежит рядом с запасным колесом. | Arabada ilk yardım çantası yedek lastiğin yanında duruyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%B0%D0%BF%D1%82%D0%B5%D1%87%D0%BA%D0%B0) |
| pilot-sentence:25 / pilot-speaking:25 | pilot-25 / sense:35fcdf0b39262e702e31 | ru->tr | Первого числа каждого месяца Павел оплачивает счёт за интернет через приложение. | Pavel her ayın birinde internet faturasını uygulamadan ödüyor. | 2 | [Kaynak](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D0%BF%D0%BB%D0%B0%D1%82%D0%B8%D1%82%D1%8C) |

Pilot-05 daha kısa instrumental yapıya getirildi; önceki instrumental kullanım hata ilan edilmedi. Pilot-12’nin amaç ifadesi zaten mevcuttu ve korundu. Pilot-15 artık otobüsü “yakalamayı” iddia etmiyor; otobüs gelene kadar beklemeyi anlatıyor. Pilot-16’da mümkün bir ek nezaket olan lütfen, çeldiricilerden çıkarıldı. Pilot-17’de iki eylem görüşme sırasında birleştirildi. Pilot-19’daki kaynaksız bisiklet iyeliği kaldırıldı. Pilot-21 ve 23’te Türkçe doğallık, pilot-25’te Rusça tarih dizimi düzeltildi.

### Listelenen kabul sıraları

- **pilot-sentence:01:** Временное решение поможет нам работать до повторного открытия здания. / До повторного открытия здания временное решение поможет нам работать.; liste dışı: needs_review.
- **pilot-sentence:02:** Моя сестра в этом году учится в городском колледже. / В этом году моя сестра учится в городском колледже.; liste dışı: needs_review.
- **pilot-sentence:03:** Дениз сейчас учится водить машину. / Сейчас Дениз учится водить машину.; liste dışı: needs_review.
- **pilot-sentence:04:** Илья летом научился печь хлеб. / Летом Илья научился печь хлеб.; liste dışı: needs_review.
- **pilot-sentence:05:** По выходным Тимур зарабатывает частными уроками. / Тимур по выходным зарабатывает частными уроками.; liste dışı: needs_review.
- **pilot-sentence:06:** На летней стажировке Артём заработал первую зарплату. / Артём на летней стажировке заработал первую зарплату.; liste dışı: needs_review.
- **pilot-sentence:07:** По средам Лена ездит в архив на трамвае. / На трамвае Лена по средам ездит в архив.; liste dışı: needs_review.
- **pilot-sentence:08:** Ранним утром рыбаки вернулись в порт. / Рыбаки ранним утром вернулись в порт.; liste dışı: needs_review.
- **pilot-sentence:09:** Днём мастерская закрыта, а заказ я заберу вечером. / Мастерская днём закрыта, а вечером я заберу заказ.; liste dışı: needs_review.
- **pilot-sentence:10:** После тренировки Вера вечером готовит дома ужин. / Вера после тренировки вечером готовит дома ужин.; liste dışı: needs_review.
- **pilot-sentence:11:** Несмотря на поздний час, несколько гостей всё ещё оставались в кафе. / Несколько гостей всё ещё оставались в кафе, несмотря на поздний час.; liste dışı: needs_review.
- **pilot-sentence:12:** После встречи Денис решил остаться в офисе, чтобы закончить отчёт. / Денис после встречи решил остаться в офисе, чтобы закончить отчёт.; liste dışı: needs_review.
- **pilot-sentence:13:** Перед встречей Дина написала организатору короткое сообщение. / Дина перед встречей написала организатору короткое сообщение.; liste dışı: needs_review.
- **pilot-sentence:14:** Когда на дорогах спокойно, Лена успевает на автобус в семь. / Лена успевает на автобус в семь, когда на дорогах спокойно.; liste dışı: needs_review.
- **pilot-sentence:15:** На остановке мы дождались автобуса номер двенадцать.; liste dışı: needs_review.
- **pilot-sentence:16:** Affedersiniz, en yakın durağın nerede olduğunu söyler misiniz?; liste dışı: needs_review.
- **pilot-sentence:17:** İş görüşmesinde İlya endişeleniyor ama sakin cevap veriyor.; liste dışı: needs_review.
- **pilot-sentence:18:** Komşular avluya yeni ağaçlar dikilmesine seviniyor.; liste dışı: needs_review.
- **pilot-sentence:19:** Arkadaşım İgor yolculuktan önce bisikleti tamir etmeme yardım etti. / Arkadaşım İgor bisikleti yolculuktan önce tamir etmeme yardım etti.; liste dışı: needs_review.
- **pilot-sentence:20:** O gün müze akşam dokuza kadar açık. / Müze o gün akşam dokuza kadar açık.; liste dışı: needs_review.
- **pilot-sentence:21:** Öğle yemeğinden sonra yağmur başladı ve maç spor salonuna alındı.; liste dışı: needs_review.
- **pilot-sentence:22:** İlanda atölyenin deneyimli bir elektrikçiye ihtiyacı olduğu yazıyor. / Atölyenin deneyimli bir elektrikçiye ihtiyacı olduğu ilanda yazıyor.; liste dışı: needs_review.
- **pilot-sentence:23:** Kitapçıdaki iş görüşmesi perşembe gününe planlandı.; liste dışı: needs_review.
- **pilot-sentence:24:** Arabada ilk yardım çantası yedek lastiğin yanında duruyor. / Yedek lastiğin yanında arabada ilk yardım çantası duruyor.; liste dışı: needs_review.
- **pilot-sentence:25:** Pavel her ayın birinde internet faturasını uygulamadan ödüyor. / Her ayın birinde Pavel internet faturasını uygulamadan ödüyor.; liste dışı: needs_review.

## Reading metin/soru incelemesi

### pilot-trki-reading-01

В этот день в районном центре открыли временный пункт выдачи книг. Он будет работать до конца ремонта в библиотеке. Утром посетителей было мало, но после обеда пришли родители с детьми. Сотрудники попросили возвращать книги в тот же пункт.

Türkçe: O gün ilçe merkezinde geçici bir kitap teslim noktası açıldı. Kütüphanedeki tadilat bitene kadar çalışacak. Sabah az ziyaretçi vardı; öğleden sonra çocuklu aileler geldi. Çalışanlar kitapların aynı noktaya iade edilmesini istedi.

Pasajda bilinçli kullanılan pilotlar: pilot-01, pilot-20; ek bağlam: yok. Bu roller pasaj içerik seçimini anlatır; sorularda lexical ölçüm iddiası yok.

### pilot-trki-reading-02

В городском чате появилось объявление о вакансии помощника в книжном магазине. Дина отправила резюме и получила приглашение на собеседование. На встрече работодатель спросил её об опыте работы и графике. После разговора он попросил прислать рекомендации.

Türkçe: Şehir sohbet grubunda kitapçı için yardımcı aranmasına dair bir ilan çıktı. Dina özgeçmişini gönderdi ve iş görüşmesine davet aldı. Görüşmede işveren ona iş deneyimini ve çalışma saatlerini sordu. Sonra referanslarını göndermesini istedi.

Pasajda bilinçli kullanılan pilotlar: pilot-22, pilot-23; ek bağlam: yok. Bu roller pasaj içerik seçimini anlatır; sorularda lexical ölçüm iddiası yok.

### pilot-trki-reading-03

В субботу утром школьная команда поехала на автобусе в соседний район. Когда начался сильный дождь, организаторы перенесли игру в спортивный зал. Игроки ждали объявления о новом времени, а тренер попросил родителей не уезжать до сообщения в чате.

Türkçe: Cumartesi sabahı okul takımı otobüsle komşu ilçeye gitti. Şiddetli yağmur başlayınca düzenleyiciler oyunu spor salonuna taşıdı. Oyuncular yeni saat duyurusunu bekledi; antrenör velilerden sohbet grubundaki mesaj gelene kadar ayrılmamalarını istedi.

Pasajda bilinçli kullanılan pilotlar: pilot-21; ek bağlam: yok. Bu roller pasaj içerik seçimini anlatır; sorularda lexical ölçüm iddiası yok.

### pilot-trki-reading-04

Перед собеседованием Илья волновался и несколько раз проверил документы. Его друг Тимур позвонил ему утром и напомнил взять копию диплома. После встречи Илья написал другу, что разговор прошёл спокойно и теперь ему нужно дождаться ответа.

Türkçe: İş görüşmesinden önce İlya endişelendi ve belgelerini birkaç kez kontrol etti. Arkadaşı Timur sabah onu arayıp diploma kopyasını almasını hatırlattı. Görüşmeden sonra İlya, konuşmanın sakin geçtiğini ve şimdi yanıtı beklemesi gerektiğini arkadaşına yazdı.

Pasajda bilinçli kullanılan pilotlar: pilot-17, pilot-19; ek bağlam: pilot-13, pilot-15. Bu roller pasaj içerik seçimini anlatır; sorularda lexical ölçüm iddiası yok.

| Soru | Kök | Kabul edilen yanıt | Kanıt: pasaj cümlesi | Gerekçe |
|---|---|---|---:|---|
| pilot-trki-reading-01-q1 | До какого события будет работать временный пункт выдачи книг? | До конца ремонта в библиотеке. | 2 | Çalışma süresinin bitiş olayı metindeki ikinci cümlede açık: kütüphanedeki tadilatın bitmesi. |
| pilot-trki-reading-01-q2 | Когда в пункт пришли родители с детьми? | После обеда. | 3 | Ailelerin geliş zamanı metinde açıkça öğleden sonra olarak veriliyor. |
| pilot-trki-reading-02-q1 | О какой вакансии было объявление? | Помощника в книжном магазине. | 1 | İlk cümlede kitapçı yardımcısı pozisyonu doğrudan yazılı. |
| pilot-trki-reading-02-q2 | О чём работодатель спросил Дину? | Об опыте работы и графике. | 3 | İşverenin deneyim ve çalışma takvimini sorması pasajda açıkça yer alır. |
| pilot-trki-reading-03-q1 | Почему игру перенесли в спортивный зал? | Начался сильный дождь. | 2 | Şiddetli yağmurla oyun yerinin değiştirilmesi metinde açık bir olay dizisi oluşturuyor. |
| pilot-trki-reading-03-q2 | Чего ждали игроки? | Объявления о новом времени. | 3 | Oyuncuların yeni saat duyurusunu beklediği üçüncü cümlede yazılı. |
| pilot-trki-reading-04-q1 | Что напомнил Илье Тимур? | Взять копию диплома. | 2 | Timur diploma kopyasını almasını hatırlatıyor; diğer iki eylem pasajda yok. |
| pilot-trki-reading-04-q2 | Что Илья должен сделать после разговора? | Дождаться ответа. | 3 | İlya’nın görüşmeden sonra yanıtı beklemesi gerektiği son cümlede açık. |

| Soru | Seçenek | Karar | Seçeneğe özgü gerekçe |
|---|---|---|---|
| pilot-trki-reading-01-q1 | До конца ремонта в библиотеке. | Kabul | Tadilatın sonu metindeki açık kapanış olayıdır. |
| pilot-trki-reading-01-q1 | До конца лета. | Kabul dışı | Yaz sonu bilgisi verilmemiştir. |
| pilot-trki-reading-01-q1 | До возвращения всех книг. | Kabul dışı | Bütün kitapların dönüşü süre sınırı değildir. |
| pilot-trki-reading-01-q2 | Утром. | Kabul dışı | Ailelerin sabah geldiği söylenmez. |
| pilot-trki-reading-01-q2 | После обеда. | Kabul | Aileler öğleden sonra gelmiştir. |
| pilot-trki-reading-01-q2 | До открытия. | Kabul dışı | Punktun açılışından önce geliş bilgisi yoktur. |
| pilot-trki-reading-02-q1 | Помощника в книжном магазине. | Kabul | İlan edilen pozisyon budur. |
| pilot-trki-reading-02-q1 | Преподавателя в колледже. | Kabul dışı | Kolejde öğretmen pozisyonu geçmez. |
| pilot-trki-reading-02-q1 | Водителя автобуса. | Kabul dışı | Otobüs şoförlüğü geçmez. |
| pilot-trki-reading-02-q2 | Об опыте работы и графике. | Kabul | İşveren bu iki konuyu sordu. |
| pilot-trki-reading-02-q2 | О её поездке в другой город. | Kabul dışı | Başka şehre yolculuk sorulmadı. |
| pilot-trki-reading-02-q2 | О расписании занятий в колледже. | Kabul dışı | Kolej ders takvimi pasajda yok. |
| pilot-trki-reading-03-q1 | Начался сильный дождь. | Kabul | Yağmur oyun yerinin değiştirilmesinden önce başlar ve sebep olarak verilir. |
| pilot-trki-reading-03-q1 | Автобус опоздал. | Kabul dışı | Otobüsün geciktiği söylenmez. |
| pilot-trki-reading-03-q1 | Команда попросила отменить игру. | Kabul dışı | Takım iptal istememiştir. |
| pilot-trki-reading-03-q2 | Нового автобуса. | Kabul dışı | Otobüs beklediklerine dair ifade yoktur. |
| pilot-trki-reading-03-q2 | Объявления о новом времени. | Kabul | Oyuncular yeni saat duyurusunu bekler. |
| pilot-trki-reading-03-q2 | Окончания тренировки. | Kabul dışı | Antrenmanın bitişi konu edilmez. |
| pilot-trki-reading-04-q1 | Взять копию диплома. | Kabul | Timur diploma kopyasını almasını hatırlatır. |
| pilot-trki-reading-04-q1 | Оплатить поездку. | Kabul dışı | Yolculuk ödeme bilgisi yoktur. |
| pilot-trki-reading-04-q1 | Остаться в офисе. | Kabul dışı | Ofiste kalma bilgisi yoktur. |
| pilot-trki-reading-04-q2 | Написать резюме. | Kabul dışı | Özgeçmiş yazması gerektiği söylenmez. |
| pilot-trki-reading-04-q2 | Дождаться ответа. | Kabul | Pasaj açıkça yanıtı beklemesini söyler. |
| pilot-trki-reading-04-q2 | Поехать в колледж. | Kabul dışı | Koleje gitmesi gerektiği söylenmez. |

## Grammar ve Lexicon incelemesi

| Soru | Hedef anlam | Kök | Anahtar | Gerekçe | Kaynak |
|---|---|---|---|---|---|
| pilot-trki-grammar-01 | pilot-02 / sense:f7afeaa5598fcd79fe79 | Лейла учится ___ медицинском колледже. | в | Kurum konumu учиться в + предложный; diğer edatlar bu isim biçimiyle ve bu fiille doğru yuva oluşturmaz. | [Dil kaynağı](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-trki-grammar-02 | pilot-15 / sense:7c847eebe396fd8fb8d3 | Мы долго ждали и наконец дождались ___. | автобуса | Gramota cevabı №260462 cansız автобус için genitifi açıkça doğrular; diğer üç hâl burada kabul edilmez. | [Dil kaynağı](https://gramota.ru/poisk?mode=all&query=%D0%B4%D0%BE%D0%B6%D0%B4%D0%B0%D1%82%D1%8C%D1%81%D1%8F) |
| pilot-trki-grammar-03 | pilot-18 / sense:2487bdffa69d53acb292 | Родители радуются ___ дочери. | успеху | Радоваться успеху sözlükte datif yönetiminde yer alıyor; diğer üç hâl bu tamamlayıcı yuvasına uymaz. | [Dil kaynağı](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D1%80%D0%B0%D0%B4%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F&simple=0) |
| pilot-trki-grammar-04 | pilot-25 / sense:35fcdf0b39262e702e31 | Обычно Сергей каждый месяц ___ счёт за интернет через приложение. | оплачивает | Обычно ve каждый месяц düzenli şimdiki zaman bağlamını sabitliyor; Сергей ile оплачивает uyumlu. | [Dil kaynağı](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D0%BF%D0%BB%D0%B0%D1%82%D0%B8%D1%82%D1%8C) |
| pilot-trki-lexicon-01 | pilot-01 / sense:1aceba2a35bd84e5165e | Пункт выдачи будет работать только до конца ремонта, а затем закроется. Какой это пункт? | временный | Geçici noktanın tadilat sonunda kapanması временный süre anlamını doğrudan gerektirir. | [Dil kaynağı](https://gramota.ru/meta/vremennyy) |
| pilot-trki-lexicon-02 | pilot-22 / sense:3b3030ddfc6f1ce777d3 | Как называется размещённое для всеобщего ознакомления сообщение о наборе сотрудника? | Объявление. | Halka açık işe alım duyurusu hem объявление hem pilotun iş ilanı anlamıyla eşleşir. | [Dil kaynağı](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D0%BE%D0%B1%D1%8A%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5&simple=0) |
| pilot-trki-lexicon-03 | pilot-24 / sense:dec0c4595159d4221cb6 | В коробке лежат бинт, пластыри и антисептик на случай небольшой травмы. Что это? | Аптечка. | Yaralanma için bandaj, yara bandı ve antiseptik içeren set ilk yardım kitidir. | [Dil kaynağı](https://gramota.ru/poisk?mode=slovari&query=%D0%B0%D0%BF%D1%82%D0%B5%D1%87%D0%BA%D0%B0) |
| pilot-trki-lexicon-04 | pilot-23 / sense:4d254b044997b1216559 | Как называется специальная беседа работодателя с кандидатом для оценки его соответствия должности? | Собеседование. | İşverenin adayın pozisyona uygunluğunu değerlendirdiği görüşme собеседование iş bağlamıyla örtüşür. | [Dil kaynağı](https://gramota.ru/poisk?mode=all&query=%D1%81%D0%BE%D0%B1%D0%B5%D1%81%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5) |

| Soru | Seçenek | Karar | Seçeneğe özgü gerekçe |
|---|---|---|---|
| pilot-trki-grammar-01 | в | Kabul | В + предложный: в медицинском колледже doğru kurum yerleşimidir. |
| pilot-trki-grammar-01 | на | Kabul dışı | На медицинском колледже bu isimle doğru değildir; на употребление başka bağlamlarda mümkün olsa da burada değil. |
| pilot-trki-grammar-01 | из | Kabul dışı | Из yön/çıkış anlamı verir ve bu yükleme uymaz. |
| pilot-trki-grammar-01 | к | Kabul dışı | К yönelme/kişiye yaklaşma bildirir; lokatif cümleye uymaz. |
| pilot-trki-grammar-02 | автобуса | Kabul | Дождаться автобуса: родительный; inanimate автобус genitive. |
| pilot-trki-grammar-02 | автобус | Kabul dışı | Düz nesne gibi yalın/accusative biçim bu nötr normdaki fiil yönetimi değildir. |
| pilot-trki-grammar-02 | автобусу | Kabul dışı | Dative bu fiilin tamamlayıcısı değil. |
| pilot-trki-grammar-02 | автобусом | Kabul dışı | Instrumental bu yapı için gerekli değil. |
| pilot-trki-grammar-03 | успеху | Kabul | Радоваться чему? Успеху: dative. |
| pilot-trki-grammar-03 | успех | Kabul dışı | Yalın biçim yüklemin istediği hâl değil. |
| pilot-trki-grammar-03 | успехом | Kabul dışı | Instrumental bu yönetimde doğru değil. |
| pilot-trki-grammar-03 | успеха | Kabul dışı | Genitive bu yönetimde doğru değil. |
| pilot-trki-grammar-04 | оплачивает | Kabul | Обычно и каждый месяц habitual third-person present singular gerektirir. |
| pilot-trki-grammar-04 | оплатил | Kabul dışı | Past perfective, обычно ile genel alışkanlığı ifade etmez. |
| pilot-trki-grammar-04 | оплачивать | Kabul dışı | Infinitive, finite yüklem olarak Сергей ile kullanılamaz. |
| pilot-trki-grammar-04 | оплате | Kabul dışı | İsim hâli/edat formu fiil yuvasını doldurmaz. |
| pilot-trki-lexicon-01 | временный | Kabul | Noktanın tadilat sonunda kapanması ограниченный срок olan временный anlamını destekler. |
| pilot-trki-lexicon-01 | постоянный | Kabul dışı | Постоянный, açıkça belirtilen kapanışla çelişir. |
| pilot-trki-lexicon-01 | бессрочный | Kabul dışı | Бессрочный, belirtilen bitiş olayıyla çelişir. |
| pilot-trki-lexicon-02 | Объявление. | Kabul | Genel inceleme için yayımlanan işe alım mesajı объявление olarak adlandırılır. |
| pilot-trki-lexicon-02 | Расписание. | Kabul dışı | Расписание zaman çizelgesidir, duyuru türü değildir. |
| pilot-trki-lexicon-02 | Заявление. | Kabul dışı | Заявление kişinin kuruma sunduğu başvurudur; ilan edilen mesaj değildir. |
| pilot-trki-lexicon-03 | Аптечка. | Kabul | İlk yardım malzemeleri bulunan аптечка. |
| pilot-trki-lexicon-03 | Паспорт. | Kabul dışı | Паспорт kimlik belgesidir. |
| pilot-trki-lexicon-03 | Кошелёк. | Kabul dışı | Кошелёк para/kart taşıma eşyasıdır. |
| pilot-trki-lexicon-04 | Собеседование. | Kabul | İş adayı ile işverenin pozisyon için yaptığı görüşme собеседование. |
| pilot-trki-lexicon-04 | Совещание. | Kabul dışı | Совещание iş adayını değerlendirme görüşmesi değil, iş toplantısıdır. |
| pilot-trki-lexicon-04 | Лекция. | Kabul dışı | Лекция ders anlatımıdır. |

## 66 maddelik karar tablosu

| Kimlik | Hat | İnceleme sonucu / gerekçe | Yapılan düzeltme | Kalan somut belirsizlik | Study kararı |
|---|---|---|---|---|---|
| pilot-sentence:01 | Cümle Kurma | Sense, временное решение “geçici çözüm” olarak kullanılıyor; çeviri yeniden açılana kadar çalışma sonucunu koruyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:02 | Cümle Kurma | Учиться + в + предложный, eğitim kurumunda öğrenim anlamında; Türkçe “okuyor” bağlamı karşılıyor. | Düzeltme yok. | Колледж ile Türkçedeki kolej kurumları tam örtüşmüyor. Bu bağlamı Rusya’daki mesleki eğitim kurumu olarak mı açıklayacağımız, yoksa daha genel meslek okulu karşılığı mı kullanacağımız karara bağlanmalı. | Beklet |
| pilot-sentence:03 | Cümle Kurma | Учиться водить машину beceri edinme anlamında ve mastar tamamlayıcılı doğal kullanım. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:04 | Cümle Kurma | Научился + mastar, yazın edinilmiş sonucu ifade ediyor; Türkçe geçmiş zamanla eşleşiyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:05 | Cümle Kurma | Kaynak зарабатывать уроками araç hâlini destekler. Düzenli para kazanma anlamı korunuyor. | Gereksiz деньги kaldırıldı; частными уроками yönetimi korundu. Önceki yapı dilbilgisi hatası sayılmadı. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:06 | Cümle Kurma | Заработал первую зарплату sonuç odaklı, staj sırasında gerçekleşmiş bir kazanımı anlatıyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:07 | Cümle Kurma | Ездить на трамвае ve по средам alışkanlık için doğal; yön в архив. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:08 | Cümle Kurma | Ранним утром balıkçıların limana dönme zamanını doğal biçimde belirtiyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:09 | Cümle Kurma | Днём ... закрыта, а ... заберу karşıt zamanlı iki bilgiyi doğal birleştiriyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:10 | Cümle Kurma | После тренировки ... готовит дома ужин doğal zaman dizimi; Türkçe alışkanlık geniş zamanını kullanıyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:11 | Cümle Kurma | Несмотря на поздний час ve всё ещё оставались süreklilik anlamını koruyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:12 | Cümle Kurma | Чтобы закончить отчёт amaç ilişkisi Türkçede de eksiksiz veriliyor. | Önceden mevcut “raporu bitirmek için” karşılığı korundu; yeni bir çeviri düzeltmesi yapılmadı. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:13 | Cümle Kurma | Написала ... короткое сообщение, geçmişte tamamlanmış yazma olayını karşılıyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:14 | Cümle Kurma | Успевать на автобус kalıplaşmış kullanımda otobüse yetişmeyi ve sakin trafik koşulunu anlatıyor. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:15 | Cümle Kurma | Дождаться автобуса 12 doğal genitif yönetimiyle otobüsün gelmesini bekleyip o ana erişmeyi bildirir; “yakalamak” anlamı içermez. | Türkçe “yakaladık” çıkarıldı; “otobüs gelene kadar bekledik” yapıldı. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:16 | Cümle Kurma | Извините ve soru kalıbı nazik; Türkçe durağı sorma işlevini koruyor. | Geçerli ek nezaket oluşturabilen lütfen çeldiricisi hangisi ile değiştirildi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:17 | Cümle Kurma | Волноваться endişelenmek anlamında, sakin yanıt verme ile çelişmeden kullanılıyor. | Перед собеседованием yerine На собеседовании; Türkçe görüşmesinde yapıldı. Yanıtların görüşmeden önce mi sırasında mı olduğu belirsizliği giderildi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:18 | Cümle Kurma | Радоваться + dative тому, что yapısı doğru; Türkçe -mesine sevinmek doğal karşılık. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:19 | Cümle Kurma | Помог мне починить управление ve mastar yapısı doğal; велосипед üzerinde iyelik belirtilmiyor. | Türkçedeki “bisikletimi” varsayılan iyelik kaldırıldı. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:20 | Cümle Kurma | В этот день ... до девяти вечера açık olma saatini ifade ediyor. | Düzeltme yok; “Müze o gün...” doğal alternatif eklendi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:21 | Cümle Kurma | Перенесли в спортивный зал doğal mekân değişikliği; Türkçede “salona alındı” daha uygun. | Türkçe “taşındı” yerine “alındı” kullanıldı. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:22 | Cümle Kurma | В объявлении сказано ve мастерской нужен, ilandaki iş ihtiyacını doğal ve açık aktarır. | Düzeltme yok; daha doğal Türkçe alternatif sıra kaydedildi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:23 | Cümle Kurma | Назначено на четверг randevu/tarih belirlenmesini anlatıyor. | Türkçede “ayarlandı” yerine daha doğal “perşembe gününe planlandı” seçildi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:24 | Cümle Kurma | Аптечка в машине ... рядом с запасным колесом konum cümlesi doğal. | Düzeltme yok. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-sentence:25 | Cümle Kurma | Первого числа каждого месяца doğal tarih sırası; оплачивает habitual form ve direct-object счёт ile uyumlu. | Rusça “каждого первого числа” düzeltildi. | Somut engelleyici belirsizlik saptanmadı; liste dışı doğal sıralar needs_review gerektirir. | Study için öner |
| pilot-speaking:01 | Speaking | Sense, временное решение “geçici çözüm” olarak kullanılıyor; çeviri yeniden açılana kadar çalışma sonucunu koruyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:02 | Speaking | Учиться + в + предложный, eğitim kurumunda öğrenim anlamında; Türkçe “okuyor” bağlamı karşılıyor. | Düzeltme yok. | Колледж ile Türkçedeki kolej kurumları tam örtüşmüyor. Bu bağlamı Rusya’daki mesleki eğitim kurumu olarak mı açıklayacağımız, yoksa daha genel meslek okulu karşılığı mı kullanacağımız karara bağlanmalı. | Beklet |
| pilot-speaking:03 | Speaking | Учиться водить машину beceri edinme anlamında ve mastar tamamlayıcılı doğal kullanım. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:04 | Speaking | Научился + mastar, yazın edinilmiş sonucu ifade ediyor; Türkçe geçmiş zamanla eşleşiyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:05 | Speaking | Kaynak зарабатывать уроками araç hâlini destekler. Düzenli para kazanma anlamı korunuyor. | Gereksiz деньги kaldırıldı; частными уроками yönetimi korundu. Önceki yapı dilbilgisi hatası sayılmadı. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:06 | Speaking | Заработал первую зарплату sonuç odaklı, staj sırasında gerçekleşmiş bir kazanımı anlatıyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:07 | Speaking | Ездить на трамвае ve по средам alışkanlık için doğal; yön в архив. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:08 | Speaking | Ранним утром balıkçıların limana dönme zamanını doğal biçimde belirtiyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:09 | Speaking | Днём ... закрыта, а ... заберу karşıt zamanlı iki bilgiyi doğal birleştiriyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:10 | Speaking | После тренировки ... готовит дома ужин doğal zaman dizimi; Türkçe alışkanlık geniş zamanını kullanıyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:11 | Speaking | Несмотря на поздний час ve всё ещё оставались süreklilik anlamını koruyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:12 | Speaking | Чтобы закончить отчёт amaç ilişkisi Türkçede de eksiksiz veriliyor. | Önceden mevcut “raporu bitirmek için” karşılığı korundu; yeni bir çeviri düzeltmesi yapılmadı. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:13 | Speaking | Написала ... короткое сообщение, geçmişte tamamlanmış yazma olayını karşılıyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:14 | Speaking | Успевать на автобус kalıplaşmış kullanımda otobüse yetişmeyi ve sakin trafik koşulunu anlatıyor. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:15 | Speaking | Дождаться автобуса 12 doğal genitif yönetimiyle otobüsün gelmesini bekleyip o ana erişmeyi bildirir; “yakalamak” anlamı içermez. | Türkçe “yakaladık” çıkarıldı; “otobüs gelene kadar bekledik” yapıldı. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:16 | Speaking | Извините ve soru kalıbı nazik; Türkçe durağı sorma işlevini koruyor. | Geçerli ek nezaket oluşturabilen lütfen çeldiricisi hangisi ile değiştirildi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:17 | Speaking | Волноваться endişelenmek anlamında, sakin yanıt verme ile çelişmeden kullanılıyor. | Перед собеседованием yerine На собеседовании; Türkçe görüşmesinde yapıldı. Yanıtların görüşmeden önce mi sırasında mı olduğu belirsizliği giderildi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:18 | Speaking | Радоваться + dative тому, что yapısı doğru; Türkçe -mesine sevinmek doğal karşılık. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:19 | Speaking | Помог мне починить управление ve mastar yapısı doğal; велосипед üzerinde iyelik belirtilmiyor. | Türkçedeki “bisikletimi” varsayılan iyelik kaldırıldı. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:20 | Speaking | В этот день ... до девяти вечера açık olma saatini ifade ediyor. | Düzeltme yok; “Müze o gün...” doğal alternatif eklendi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:21 | Speaking | Перенесли в спортивный зал doğal mekân değişikliği; Türkçede “salona alındı” daha uygun. | Türkçe “taşındı” yerine “alındı” kullanıldı. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:22 | Speaking | В объявлении сказано ve мастерской нужен, ilandaki iş ihtiyacını doğal ve açık aktarır. | Düzeltme yok; daha doğal Türkçe alternatif sıra kaydedildi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:23 | Speaking | Назначено на четверг randevu/tarih belirlenmesini anlatıyor. | Türkçede “ayarlandı” yerine daha doğal “perşembe gününe planlandı” seçildi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:24 | Speaking | Аптечка в машине ... рядом с запасным колесом konum cümlesi doğal. | Düzeltme yok. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-speaking:25 | Speaking | Первого числа каждого месяца doğal tarih sırası; оплачивает habitual form ve direct-object счёт ile uyumlu. | Rusça “каждого первого числа” düzeltildi. | Somut metin/hedef biçim uyuşmazlığı saptanmadı. | Study için öner |
| pilot-trki-reading-01-q1 | Reading | Çalışma süresinin bitiş olayı metindeki ikinci cümlede açık: kütüphanedeki tadilatın bitmesi. | Çıkarım gerektiren neden sorusu açık bitiş olayını soracak biçimde yazıldı; üç seçenek aynı süre yapısında. | Somut metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-01-q2 | Reading | Ailelerin geliş zamanı metinde açıkça öğleden sonra olarak veriliyor. | Metnin vermediği ziyaretçi sayısı karşılaştırması kaldırıldı; ailelerin geliş zamanı soruldu. | Somut metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-02-q1 | Reading | İlk cümlede kitapçı yardımcısı pozisyonu doğrudan yazılı. | Dina’nın ilana yanıt verdiği çıkarımı yerine ilanın hangi pozisyona ait olduğu soruldu. | Somut metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-02-q2 | Reading | İşverenin deneyim ve çalışma takvimini sorması pasajda açıkça yer alır. | Önceki turdaki açık bilgi sorusu korundu; bu tur sözcük anlamı ölçümü iddiası kaldırıldı. | Somut metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-03-q1 | Reading | Şiddetli yağmurla oyun yerinin değiştirilmesi metinde açık bir olay dizisi oluşturuyor. | Anahtar ve seçenekler korundu; neden açıklaması ve üç seçenek ayrı incelendi. | Metin doğal nedensellik okumasını destekliyor; oyun türü belirtilmiyor, soru bunu gerektirmiyor. | Study için öner |
| pilot-trki-reading-03-q2 | Reading | Oyuncuların yeni saat duyurusunu beklediği üçüncü cümlede yazılı. | Чего sorusuna verilen üç yanıt da genitif biçime getirildi. | Somut hâl/metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-04-q1 | Reading | Timur diploma kopyasını almasını hatırlatıyor; diğer iki eylem pasajda yok. | Kök ve anahtar korundu; sözlük anlamını ölçüyor iddiası kaldırıldı. | Somut metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-reading-04-q2 | Reading | İlya’nın görüşmeden sonra yanıtı beklemesi gerektiği son cümlede açık. | Pasaja ему eklendi; bekleyecek kişinin İlya olduğu açıklaştırıldı. | Somut özne/metin/anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-grammar-01 | TRKI grammar | Kurum konumu учиться в + предложный; diğer edatlar bu isim biçimiyle ve bu fiille doğru yuva oluşturmaz. | Kök, seçenekler ve tek anahtar korundu; yönetim kanıtı ve her seçenek gerekçesi eklendi. | Somut anahtar belirsizliği saptanmadı; kolej kurum çevirisi bu Rusça hâl sorusunda ölçülmez. | Study için öner |
| pilot-trki-grammar-02 | TRKI grammar | Gramota cevabı №260462 cansız автобус için genitifi açıkça doğrular; diğer üç hâl burada kabul edilmez. | Anahtar korundu; genel genitif iddiası bu cansız isim bağlamıyla sınırlandı. | Somut anahtar belirsizliği saptanmadı; canlı nesnelerin yönetimi için genelleme yapılmaz. | Study için öner |
| pilot-trki-grammar-03 | TRKI grammar | Радоваться успеху sözlükte datif yönetiminde yer alıyor; diğer üç hâl bu tamamlayıcı yuvasına uymaz. | Kök ve anahtar korundu; dört seçenek ayrı gerekçelendirildi. | Somut anahtar belirsizliği saptanmadı. | Study için öner |
| pilot-trki-grammar-04 | TRKI grammar | Обычно ve каждый месяц düzenli şimdiki zaman bağlamını sabitliyor; Сергей ile оплачивает uyumlu. | Köke Обычно eklendi; geçmişte bir kez tamamlanmış ödeme okuması dışlandı. | Somut anahtar belirsizliği saptanmadı; soru görünüş çiftlerinin genel eşdeğerliğini onaylamaz. | Study için öner |
| pilot-trki-lexicon-01 | TRKI lexicon | Geçici noktanın tadilat sonunda kapanması временный süre anlamını doğrudan gerektirir. | Hukuki sözleşme türü yorumu kaldırıldı; süreyle çelişmeyen günlük sıklık çeldiricisi çıkarıldı; nokta ve iki zıt süre seçeneği kullanıldı. | Somut anahtar belirsizliği saptanmadı; hukuki sözleşme sınıflaması ölçülmez. | Study için öner |
| pilot-trki-lexicon-02 | TRKI lexicon | Halka açık işe alım duyurusu hem объявление hem pilotun iş ilanı anlamıyla eşleşir. | Yer tahmini sorusu, kamuya duyurulan işe alım mesajının adını soran köke dönüştürüldü. | Somut anahtar belirsizliği saptanmadı; заявление burada adayın başvurusudur ve ilan değildir. | Study için öner |
| pilot-trki-lexicon-03 | TRKI lexicon | Yaralanma için bandaj, yara bandı ve antiseptik içeren set ilk yardım kitidir. | Kök ve anahtar korundu; pasaport ve cüzdan seçenekleri ayrı gerekçelendirildi. | Somut anahtar belirsizliği saptanmadı; kitin resmî tıbbi içeriği veya yeterliliği değerlendirilmez. | Study için öner |
| pilot-trki-lexicon-04 | TRKI lexicon | İşverenin adayın pozisyona uygunluğunu değerlendirdiği görüşme собеседование iş bağlamıyla örtüşür. | Kök amaç bakımından netleştirildi; совещание ve лекция çeldiricilerinin anlam farkları kaydedildi. | Somut anahtar belirsizliği saptanmadı. | Study için öner |

### Study’ye önerilen kesin aday listesi (64)

- `pilot-sentence:01`, `pilot-sentence:03`, `pilot-sentence:04`, `pilot-sentence:05`
- `pilot-sentence:06`, `pilot-sentence:07`, `pilot-sentence:08`, `pilot-sentence:09`
- `pilot-sentence:10`, `pilot-sentence:11`, `pilot-sentence:12`, `pilot-sentence:13`
- `pilot-sentence:14`, `pilot-sentence:15`, `pilot-sentence:16`, `pilot-sentence:17`
- `pilot-sentence:18`, `pilot-sentence:19`, `pilot-sentence:20`, `pilot-sentence:21`
- `pilot-sentence:22`, `pilot-sentence:23`, `pilot-sentence:24`, `pilot-sentence:25`
- `pilot-speaking:01`, `pilot-speaking:03`, `pilot-speaking:04`, `pilot-speaking:05`
- `pilot-speaking:06`, `pilot-speaking:07`, `pilot-speaking:08`, `pilot-speaking:09`
- `pilot-speaking:10`, `pilot-speaking:11`, `pilot-speaking:12`, `pilot-speaking:13`
- `pilot-speaking:14`, `pilot-speaking:15`, `pilot-speaking:16`, `pilot-speaking:17`
- `pilot-speaking:18`, `pilot-speaking:19`, `pilot-speaking:20`, `pilot-speaking:21`
- `pilot-speaking:22`, `pilot-speaking:23`, `pilot-speaking:24`, `pilot-speaking:25`
- `pilot-trki-reading-01-q1`, `pilot-trki-reading-01-q2`, `pilot-trki-reading-02-q1`, `pilot-trki-reading-02-q2`
- `pilot-trki-reading-03-q1`, `pilot-trki-reading-03-q2`, `pilot-trki-reading-04-q1`, `pilot-trki-reading-04-q2`
- `pilot-trki-grammar-01`, `pilot-trki-grammar-02`, `pilot-trki-grammar-03`, `pilot-trki-grammar-04`
- `pilot-trki-lexicon-01`, `pilot-trki-lexicon-02`, `pilot-trki-lexicon-03`, `pilot-trki-lexicon-04`

### Bekleyenler (2)

- **pilot-sentence:02:** Колледж ile Türkçedeki kolej kurumları tam örtüşmüyor. Bu bağlamı Rusya’daki mesleki eğitim kurumu olarak mı açıklayacağımız, yoksa daha genel meslek okulu karşılığı mı kullanacağımız karara bağlanmalı.
- **pilot-speaking:02:** Колледж ile Türkçedeki kolej kurumları tam örtüşmüyor. Bu bağlamı Rusya’daki mesleki eğitim kurumu olarak mı açıklayacağımız, yoksa daha genel meslek okulu karşılığı mı kullanacağımız karara bağlanmalı.

Somut bekleme konusu pilot-02’nin kurum çevirisidir. Öneri: Rusya’daki eğitim kurumu bağlamı için “meslek okulu” karşılığını seçmek veya колледж terimine kısa açıklama eklemek. Kaynak Rusça cümle ve öğrenim görme sense’i doğrudur; bu tur bağlam çevirisi kararı zorlanmadı.

**Genel yayın kapısı:** İnsan/bağımsız uzman incelemesi ve ürün sahibinin son onayı ayrıca bekleniyor. Bu genel kapı, yukarıdaki somut iki bekleyen kayıtla aynı şey değildir. 66/66 kayıt candidate ve ineligible kalır; Study runtime havuzuna eklenen kayıt sayısı 0.

## Maddeye özgü dil kanıtı ve kaynak sınırları

| Pilot | Sözlük kimlikleri | Rusça dil kaynağı | Kaynakta kontrol edilen sınırlı iddia |
|---|---|---|---|
| pilot-01 | lu:04e40af3c6d1a68f317b / sense:1aceba2a35bd84e5165e | [Временный](https://gramota.ru/meta/vremennyy) | Entry defines temporary-duration sense and lists inflection. |
| pilot-02 | lu:1c33c7a37e1bffd771f4 / sense:f7afeaa5598fcd79fe79 | [Учиться](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) | Entry distinguishes acquiring skills from attending/studying at an institution. |
| pilot-03 | lu:1c33c7a37e1bffd771f4 / sense:5f0c09c9aca0c9e9fda1 | [Учиться](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) | Entry supports the skill-acquisition meaning; do not merge this sense with institutional attendance. |
| pilot-04 | lu:5051c1e35edc166676c4 / sense:7418b5b8cd05117193dd | [Научиться](https://gramota.ru/poisk?mode=slovari&query=%D0%BD%D0%B0%D1%83%D1%87%D0%B8%D1%82%D1%8C%D1%81%D1%8F) | Cited dictionary gives perfective and skill-acquisition meaning. |
| pilot-05 | lu:17c7e1c9a7d177c55779 / sense:3588257e6a859cbb2d34 | [Зарабатывать](https://gramota.ru/poisk?mode=slovari&query=%D0%B7%D0%B0%D1%80%D0%B0%D0%B1%D0%B0%D1%82%D1%8B%D0%B2%D0%B0%D1%82%D1%8C) | Большой толковый словарь русского языка, зарабатывать, meaning 2: earning pay from work; instrumental lesson-based earnings is explicitly illustrated. |
| pilot-06 | lu:a48da6910369d5aa5e83 / sense:834ab6f4d06d4afb963a | [Заработать](https://gramota.ru/poisk?mode=slovari&query=%D0%B7%D0%B0%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%B0%D1%82%D1%8C) | Gramota marks заработать perfective and describes receiving money for work; the new sentence places the earning during the internship. |
| pilot-07 | lu:ea0d3f259798337e7c7b / sense:0a9ebf35c1d446c549fc | [Ездить](https://gramota.ru/poisk?mode=slovari&query=%D0%B5%D0%B7%D0%B4%D0%B8%D1%82%D1%8C) | Cited dictionary labels repeated or non-single movement and travel. |
| pilot-08 | lu:c13649ebc357d7e8764b / sense:4cf1251482d007386a63 | [Утро](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%82%D1%80%D0%BE) | Cited dictionary labels утро as a neuter noun and gives the morning-time meaning. |
| pilot-09 | lu:fba2e3431597f02051a8 / sense:f90dab71b8816643c11b | [днём](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%BD%D1%91%D0%BC) | Cited entry labels днём as an adverb and describes daytime use. |
| pilot-10 | lu:18aa713bc7fbd04d1c13 / sense:f4e85487aa5cffe04911 | [вечером](https://gramota.ru/poisk?mode=slovari&query=%D0%B2%D0%B5%D1%87%D0%B5%D1%80%D0%BE%D0%BC) | Cited Gramota entry for вечер lists вечером as adverbial use. |
| pilot-11 | lu:94ad6bca5694d8c17f39 / sense:bdfc8599940634ac118d | [Оставаться](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D1%81%D1%82%D0%B0%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F) | Cited entry marks imperfective and gives remain-in-place usage. |
| pilot-12 | lu:ff42b8338bde59a252ed / sense:ff7f5cb08958c3b218c4 | [Остаться](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D1%81%D1%82%D0%B0%D1%82%D1%8C%D1%81%D1%8F) | Cited entry marks perfective and gives stay/remain meaning. |
| pilot-13 | lu:4a3aee5465364fd600ab / sense:9ad3d46556986d623c6e | [Написать](https://gramota.ru/poisk?mode=slovari&query=%D0%BD%D0%B0%D0%BF%D0%B8%D1%81%D0%B0%D1%82%D1%8C) | Cited entry marks perfective transitive and exposes its paradigm. |
| pilot-14 | lu:95fbe46cefda4cf31034 / sense:81d063baa1f75f92e30c | [Успевать](https://gramota.ru/poisk?mode=slovari&query=%D1%83%D1%81%D0%BF%D0%B5%D0%B2%D0%B0%D1%82%D1%8C) | Cited entry distinguishes arrive in time for/on an event and provides usage patterns. |
| pilot-15 | lu:4240e4c87d47c3899f27 / sense:7c847eebe396fd8fb8d3 | [Дождаться](https://gramota.ru/poisk?mode=all&query=%D0%B4%D0%BE%D0%B6%D0%B4%D0%B0%D1%82%D1%8C%D1%81%D1%8F) | The sentence means wait until bus 12 arrives; Turkish no longer claims they caught it. The linked Gramota usage reference explicitly includes дождаться автобуса. |
| pilot-16 | lu:2621b4db7654a1ae9479 / sense:80a51b34ff25193794d8 | [Извините](https://gramota.ru/poisk?mode=slovari&query=%D0%B8%D0%B7%D0%B2%D0%B8%D0%BD%D0%B8%D1%82%D0%B5) | Gramota shows both the plural/formal imperative and softening a question as an etiquette formula. |
| pilot-17 | lu:c66df4fcc2eb3d3b92c9 / sense:546fb437f9e5da3ad4ce | [Волноваться](https://gramota.ru/poisk?mode=slovari&query=%D0%B2%D0%BE%D0%BB%D0%BD%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F) | Cited entry shows перед exam/event and из-за reason patterns. |
| pilot-18 | lu:cd347581c3bbe2db308d / sense:2487bdffa69d53acb292 | [Радоваться](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D1%80%D0%B0%D0%B4%D0%BE%D0%B2%D0%B0%D1%82%D1%8C%D1%81%D1%8F&simple=0) | The linked Gramota dictionary entry gives dative complements including успеху and also permits a что-clause. |
| pilot-19 | lu:8bd649a5ac2532e8e446 / sense:23a5f36c4b2bd02e61f9 | [Друг](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D1%80%D1%83%D0%B3) | Cited dictionary entry distinguishes friend meaning and gives inflection. |
| pilot-20 | lu:c5e62148536be2377474 / sense:5fb938ecbdb896e9423a | [День](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%B5%D0%BD%D1%8C) | Cited entry lists день inflection and temporal constructions. |
| pilot-21 | lu:96b37d402a0d633dee86 / sense:44e9cb3a7c8adaf21e29 | [Дождь](https://gramota.ru/poisk?mode=slovari&query=%D0%B4%D0%BE%D0%B6%D0%B4%D1%8C) | Cited dictionary identifies rain meaning and inflection. |
| pilot-22 | lu:232bd0a9d19520d23451 / sense:3b3030ddfc6f1ce777d3 | [Объявление](https://gramota.ru/poisk?dicts%5B0%5D=48&mode=slovari&query=%D0%BE%D0%B1%D1%8A%D1%8F%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5&simple=0) | The linked Gramota entry defines an announcement as information made public; о вакансии supplies the specific topic in this original context. |
| pilot-23 | lu:1aca27470fb9ecb98af8 / sense:4d254b044997b1216559 | [Собеседование](https://gramota.ru/poisk?mode=all&query=%D1%81%D0%BE%D0%B1%D0%B5%D1%81%D0%B5%D0%B4%D0%BE%D0%B2%D0%B0%D0%BD%D0%B8%D0%B5) | Cited Gramota search supports interview/discussion sense; job-interview restriction is established by local context. |
| pilot-24 | lu:8a413397bf5cf9117801 / sense:dec0c4595159d4221cb6 | [Аптечка](https://gramota.ru/poisk?mode=slovari&query=%D0%B0%D0%BF%D1%82%D0%B5%D1%87%D0%BA%D0%B0) | The linked Gramota entry gives аптечка as a feminine noun and defines the first-aid/medicine kit sense. |
| pilot-25 | lu:e8163642063eb813c5b9 / sense:35fcdf0b39262e702e31 | [Оплачивать](https://gramota.ru/poisk?mode=slovari&query=%D0%BE%D0%BF%D0%BB%D0%B0%D1%82%D0%B8%D1%82%D1%8C) | Большой универсальный словарь, оплатить, meaning 1.1: payment of an invoice; present imperfective forms and habitual use are shown. |

- Tartışmalı iddialar için bağlantı bulunmasıyla yetinilmedi: Gramota içindeki словарь metni/yönetim örüntüsü okundu. Учиться maddesinde kurumda öğrenim, зарабатывать maddesinde araç hâli уроками, радоваться maddesinde başarıya sevinmenin datifi, оплатить maddesinde счёт nesnesi ve несовершенный оплачивать biçimi görüldü.
- Дождаться için sözlükte beklenenin gelmesine kadar bekleme anlamı; Gramota №260462 yanıtında cansız autobus için genitif yönetimi kontrol edildi. Doğrudan soru sayfası bu araçta 403 döndürdü; yanıtın tam içeriği Gramota’nın kendi arama sayfasında görüldü. Bu erişim sınırı saklanır; canlı nesnelere otomatik genelleme yapılmaz.
- Временный, объявление, собеседование ve аптечка kaynakları yalnız Rusça anlam ve yapı için kullanıldı. Türkçe çeviriler bu tur iki dil arasında AI editoryal karşılaştırmasıdır; bağımsız çift dilli sözlük veya insan onayı değildir.
- Her kaynakta erişim tarihi 2026-10-14 ve yeniden kullanım sınırı `source-catalog.v1.json` içindedir. Ana sözlük şeması/POS alanı değiştirilmedi. canonical_word_id olmayan kayıtlarda null korunur.
- [Gramota kullanım koşulları](https://gramota.ru/polzovatelskoe-soglashenie): açık yeniden dağıtım lisansı belirlenmedi; özgün alıştırma ve kısa paraphrase kanıt notları kullanıldı. Sözlük örnek cümleleri veya uzun sayfa metinleri kopyalanmadı.
- [Puşkin TRKI](https://www.pushkin.institute/certificates/trki/) ve [MSU RKI](https://test.irlc.msu.ru/trki/) yalnız görev biçimi kaynaklarıdır; resmî soru, pasaj, seçenek veya anahtar kopyalanmadı.

## Önceki 41 kimliksiz hedef sınıflandırması

Bu tur değiştirilmedi: 41 sözlük kimliği olmayan, dedicated Bağlaçlar sözleşmesince desteklenen hedef; 0 eksik kısmi kimlik; 0 geçersiz LU/sense çifti. Yüzey metninden kimlik atanmadı.

| Kayıt | Hedef içerik kimliği | Sınıf |
|---|---|---|
| conj-ex:ru-cloze-cause-002 | conj:cause:05 | supported_without_dictionary_identity |
| conj-ex:ru-cloze-cause-003 | conj:cause:04 | supported_without_dictionary_identity |
| conj-ex:ru-cloze-condition-001 | conj:condition:03 | supported_without_dictionary_identity |
| conj-ex:ru-cloze-purpose-001 | conj:purpose:02 | supported_without_dictionary_identity |
| conj:addition-order:02 | conj:addition-order:02 | supported_without_dictionary_identity |
| conj:addition-order:03 | conj:addition-order:03 | supported_without_dictionary_identity |
| conj:addition-order:04 | conj:addition-order:04 | supported_without_dictionary_identity |
| conj:addition-order:05 | conj:addition-order:05 | supported_without_dictionary_identity |
| conj:cause:01 | conj:cause:01 | supported_without_dictionary_identity |
| conj:cause:03 | conj:cause:03 | supported_without_dictionary_identity |
| conj:cause:04 | conj:cause:04 | supported_without_dictionary_identity |
| conj:cause:05 | conj:cause:05 | supported_without_dictionary_identity |
| conj:concession:02 | conj:concession:02 | supported_without_dictionary_identity |
| conj:concession:03 | conj:concession:03 | supported_without_dictionary_identity |
| conj:concession:04 | conj:concession:04 | supported_without_dictionary_identity |
| conj:concession:05 | conj:concession:05 | supported_without_dictionary_identity |
| conj:condition:01 | conj:condition:01 | supported_without_dictionary_identity |
| conj:condition:02 | conj:condition:02 | supported_without_dictionary_identity |
| conj:condition:03 | conj:condition:03 | supported_without_dictionary_identity |
| conj:condition:04 | conj:condition:04 | supported_without_dictionary_identity |
| conj:condition:05 | conj:condition:05 | supported_without_dictionary_identity |
| conj:condition:06 | conj:condition:06 | supported_without_dictionary_identity |
| conj:condition:07 | conj:condition:07 | supported_without_dictionary_identity |
| conj:contrast:01 | conj:contrast:01 | supported_without_dictionary_identity |
| conj:contrast:02 | conj:contrast:02 | supported_without_dictionary_identity |
| conj:contrast:03 | conj:contrast:03 | supported_without_dictionary_identity |
| conj:contrast:04 | conj:contrast:04 | supported_without_dictionary_identity |
| conj:contrast:05 | conj:contrast:05 | supported_without_dictionary_identity |
| conj:contrast:06 | conj:contrast:06 | supported_without_dictionary_identity |
| conj:example-summary:02 | conj:example-summary:02 | supported_without_dictionary_identity |
| conj:example-summary:03 | conj:example-summary:03 | supported_without_dictionary_identity |
| conj:example-summary:05 | conj:example-summary:05 | supported_without_dictionary_identity |
| conj:example-summary:06 | conj:example-summary:06 | supported_without_dictionary_identity |
| conj:purpose:01 | conj:purpose:01 | supported_without_dictionary_identity |
| conj:purpose:02 | conj:purpose:02 | supported_without_dictionary_identity |
| conj:purpose:03 | conj:purpose:03 | supported_without_dictionary_identity |
| conj:purpose:04 | conj:purpose:04 | supported_without_dictionary_identity |
| conj:purpose:05 | conj:purpose:05 | supported_without_dictionary_identity |
| conj:result:03 | conj:result:03 | supported_without_dictionary_identity |
| conj:result:04 | conj:result:04 | supported_without_dictionary_identity |
| conj:result:05 | conj:result:05 | supported_without_dictionary_identity |

## Üretim ve doğrulama

```sh
node scripts/build-vocabulary-content-pilot.mjs
node --test tests/content-coverage-pilot.test.js
npm test
git diff --check
```

Testler kimlik/taş/anahtar/kapsam bütünlüğünü ve adayların runtime dışı tutulmasını kanıtlar. Dilsel inceleme sonucu test sayısından çıkarılmaz; bu iki kanıt ayrı raporlanır.
