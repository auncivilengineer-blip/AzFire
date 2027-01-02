# AzFire kullanım kılavuzu

AzFire betonarme binayı planından üç boyutlu çözer, elemanı ölçülerinden kurar. Aynı veriden seçtiğiniz yönetmeliğin denetimini, üç boyutlu donatıyı, metrajı, kesim planını ve hesap raporunu çıkarır.

## Nasıl açılır

| Ne | Nerede | Ne zaman |
|---|---|---|
| Web adresi | [auncivilengineer-blip.github.io/AzFire](https://auncivilengineer-blip.github.io/AzFire/) | Kurulumsuz, her cihazda |
| Tek dosya | `AzFire.html`, çift tıklayın | İnternetsiz bilgisayar, USB bellek |
| Site | `site/` klasörü | Kendi alan adınızda yayımlamak için |

`site/` klasörünün içindekileri herhangi bir statik barındırmaya olduğu gibi yükleyin. Sunucu programı ya da veri tabanı gerekmez. Adres `https` ise program ilk açılıştan sonra internetsiz de çalışır ve telefona uygulama gibi eklenebilir.

Proje yalnız kullanılan tarayıcıda saklanır, hiçbir yere gönderilmez. Tarayıcı verisi silinirse proje de gider; iş sonunda **Dosya > Dosyaya kaydet** ile `.azfire.json` dosyasını alın.

Denemek için **Dosya** altında iki hazır proje var: **Örnek proje** (on elemanlı küçük konut) ve **Örnek bina** (altı kat; planı, üç boyutlu çözümü ve radyeden çatıya 99 elemanıyla).

## Yönetmelik seçimi

Yönetmelik giriş sayfasından ya da **Ayarlar** sayfasından seçilir ve projeyle birlikte saklanır.

| Seçenek | Kapsadığı sınıflar | Deprem girdisi |
|---|---|---|
| TBDY 2018 + TS 500 | Süneklik düzeyi yüksek, sınırlı | SS, S1, zemin ZA–ZE |
| ACI 318-19 + ASCE 7-16 | Special, Intermediate, Ordinary | SS, S1, zemin A–E, risk kategorisi |
| Eurocode 2 + Eurocode 8 | DCH, DCM, DCL | agR, zemin A–E, önem sınıfı |

- Yönetmelik değişince ölçüler ve iç kuvvetler kalır; malzeme sınıfları, katsayılar ve denetimler değişir. İşlem geri alınabilir.
- **Elemandaki kuvvetler yeniden çarpılmaz.** Birleşimleri kendiniz kurduysanız yönetmelik değişince yeniden girin; programa kurdurduysanız **Yalın yüklerden birleştir** penceresini açıp yeniden yazdırın.
- ACI seçiliyken de SI birimleri ve metrik çubuklar (Ø8–Ø32) kullanılır.
- Eurocode'da standardın önerdiği değerler geçerlidir. Ülke eki farklıysa γc ve αcc **Ayarlar**'dan değişir, ötekileri siz denetlersiniz.

### Dil

Sayfanın üstündeki **English / Türkçe** düğmesi dili değiştirir. Dil yönetmelikten bağımsızdır; rapor, Excel ve DXF seçili dilde çıkar. İngilizce sayfanın doğrudan adresi: [auncivilengineer-blip.github.io/AzFire/?lang=en](https://auncivilengineer-blip.github.io/AzFire/?lang=en)

## Çalışma sırası

1. **Ayarlar:** yönetmelik, beton, çelik, süneklik düzeyi, çubuk boyu.
2. **Deprem:** tehlike haritasından aldığınız değerler (TBDY ve ASCE 7'de SS ve S1, Eurocode'da agR), zemin sınıfı, taşıyıcı sistem, kat ağırlıkları. X ve Y için ayrı periyot ve kat ötelemesi girilir, sayfanın üstünden yön seçilir. Deprem sınıfı elemanlara buradan geçer.
3. **Bina:** planı çizin; program binayı [üç boyutlu çözüp](#bina-üç-boyutlu-çözüm) kuvvetleri elemanlara yazsın. Kuvvetler başka programdan gelecekse bu adımı atlayın.
4. **Elemanlar:** ölçü, donatı ve iç kuvvetler. Birleşik kuvvetleri elle yazabilir, tablodan alabilir ya da yalın yüklerden [birleştirebilirsiniz](#yük-birleşimleri). Her denetim satırına tıklayınca madde numarası ve hesabın yolu açılır.
5. **Donatı:** elemanlardan gelen pozlar. Bahçe duvarı, lento gibi parçaları elle ya da Excel'den ekleyin.
6. **Kesim:** planı alın, föyü demirciye, etiketleri demetlere verin. Kesilince **Kesildi olarak işle** deyin; artıklar stoğa girer ve sonraki planda kullanılır.
7. **Rapor:** bölümleri seçip yazdırın ya da PDF kaydedin. Binanın planı, çözümü ve denetimleri ayrı bölümdür. Döşeme, radye ve temelin alt ve üst donatı planları da basılır.
8. **AutoCAD (DXF):** eleman sayfasındaki **DXF** düğmesi o elemanı, Rapor sayfasındaki **AutoCAD çizimleri** düğmesi bütün projeyi çizer.

## Bina: üç boyutlu çözüm

![Örnek binanın moment diyagramı](belgeler/bina-moment.webp)

1. **Bina** sayfasında açıklıkları, kat sayısını ve kesitleri yazıp **Binayı kur** deyin. Çalışan bir örnek için **Örnek binayı aç**.
2. **Plan** bölümünde elemana tıklayıp değiştirin ya da yeni kolon, perde, kiriş ve döşeme çizin. Kollu perdenin her kolunu ayrı çizin; değen kollar tek perde olarak çözülür.
3. **Katlar ve kesitler** bölümünde kat yüksekliklerini, pozların ölçülerini, duvar ve döşeme yüklerini, çatı yükünü, rüzgârı ve hesap yöntemini girin. Deprem bölgesi, zemin sınıfı ve taşıyıcı sistem **Deprem** sayfasından gelir.
4. **Sonuçlar** bölümünde periyotları, taban kesmesini, kat ötelemelerini ve bina denetimlerini görün. Her değişiklikte bina yeniden çözülür.
5. **3B görünüm** şekil değiştirmeyi, mod şekillerini ve moment, kesme, normal kuvvet diyagramlarını çizer. Elemana tıklayınca bütün yük durumlarındaki kuvvetleri görünür.
6. **Elemanlara yaz** bölümünde elemanları seçip yazdırın. Kolon, perde, kollu perde, kiriş, döşeme, birleşim ve tekil temel, en elverişsiz birleşimleriyle **Elemanlar** sayfasına gider. Aynı yerde donatıları topluca önerebilirsiniz.

Plan değişirse kuvvetleri yeniden yazın. Var olan elemanın donatısı kalır, ölçüsü ve kuvvetleri yenilenir.

| Konu | Nasıl hesaplanır |
|---|---|
| Model | Kolon ve kiriş eksenden eksene çubuk, perde kabuk elemandır; uç kuvvetleri mesnet yüzünde okunur. Döşeme kendi düzleminde rijit diyaframdır |
| Birleşim bölgesi | **Rijit birleşim payı** kolon-kiriş kesişiminin ne kadarının rijit sayılacağını belirler. Başlangıç değeri 0, yani esnek; 0,5 girince kesişimin yarısı rijit olur, periyot kısalır |
| Döşeme yükü | 45° kuralıyla kirişlere ve perdelere dağıtılır; tek doğrultuda çalışan döşemede yalnız iki kenara |
| Deprem | Eşdeğer deprem yükü ya da mod birleştirme (CQC), iki yönde; ±%5 ek dışmerkezlik |
| Çatlamış kesit | Etkin rijitlik çarpanları TBDY Tablo 4.2, ACI 318 6.6.3.1.1 ve EN 1998-1 4.3.1'den gelir, değiştirilebilir |
| Rüzgâr | TS 498 basıncı ya da sizin gireceğiniz değer |
| Bina denetimleri | TBDY: kat ötelemesi, ikinci mertebe, A1, A2, A3, B1, B2, B3, perde payı. ASCE 7: öteleme, P-Δ, burulma, yumuşak kat, girintili köşe, diyafram boşluğu, süreksiz kolon. Eurocode 8: öteleme, P-Δ, planda düzenlilik |

Bilinmesi gerekenler:

- **Döşemenin eğilme rijitliği modele girmez.** Periyot, döşemeyi kabuk elemanla modelleyen programdan büyük çıkabilir; örnek binada fark %11 ve %15. **Kirişlerde tablayı rijitliğe kat** seçeneği farkı azaltır.
- **Kirişin öz ağırlığı tam yüksekliğiyle alınır,** döşemenin içinde kalan parçası iki kez sayılır. Bina ve deprem kuvveti birkaç yüzde büyük çıkar.
- **Rijit çevre perdeli bodrumu plana katmayın;** binayı bodrum tavanından başlatın. Bodrumla birlikte çözülene göre periyot biraz kısa, deprem kuvveti biraz büyük çıkabilir.
- **Perdeye dik giren kiriş** momentini perdeye kendi kesiti kadar bir alandan aktarır; sonuç ağ sıklığına bağlı değildir.
- **Bütün bina tek beton sınıfıyla çözülür.** Guseli kiriş çizilemez; eşdeğer yüksekliğini girin.
- **Hareketli yük bütün açıklıklara birden konur.** Dama yüklemesi gerekiyorsa kirişi **Kiriş hattı** sayfasında çözün.
- **Bağ kirişli perdelerde** iki perdenin eksenel kuvvet çifti (N·c) perde payında ayrıca sayılmaz.
- **Hazır bina yalnız başlangıçtır.** 40×40 cm kolonlu hazır çerçeve, ACI ve Eurocode'da kat ötelemesi sınırını aşar; kesiti büyütün ya da perde ekleyin.

## Kiriş hattı

Art arda gelen kirişleri sürekli kiriş olarak çözer. Binayı kurmadan düşey yük altındaki momentleri ve kesmeleri bulmak için kullanılır; hareketli yükü en elverişsiz açıklıklara da koyar.

1. **Hat ekle** deyin. Projede yan yana kirişler varsa program hattı önerir; açıklık, kesit ve tabla kirişten gelir.
2. Her açıklığın katsayısız sabit (g) ve hareketli (q) yükünü yazın. Kirişin öz ağırlığını program ekler. Tekil yük, kısmi yayılı yük ve döşemeden gelen üçgen ya da trapez yük **Ek yükler**'den girilir.
3. Mesnetleri seçin: kolona bağlı, dönebilir (duvar, kiriş), dönmez ya da boşta. Kolonların uzak uçları dönmez kabul edilir.
4. **Kuvvetleri yaz** deyin. Tasarım momentleri, kesme, sehim ve çatlak için gereken katsayısız momentler kirişlere geçer.

| Yönetmelik | Hareketli yükün yerleşimi | Mesnet momenti |
|---|---|---|
| TS 500 | Her kesit için en elverişsiz açıklıklar | V·a/3 kadar azaltılır (6.3.9) |
| ACI 318-19 | Bir atlayarak ve yan yana iki açıklık | Kolon yüzünde alınır |
| Eurocode 2 | Bir atlayarak ve yan yana iki açıklık | Kolon yüzünde; ankastre uç momentinin %65'inden az alınmaz |

- Hesap yalnız düşey yük içindir. Kirişin yalın yüklerinde deprem satırı yoksa eldeki değer deprem birleşiminden gelmiş olabilir; program büyük olanı korur. Deprem momentlerini **Yalın yüklerden birleştir** penceresine yazarsanız hattın G ve Q değerleriyle birleştirilir.
- Doğrusal elastik çözüm, brüt kesit ve oturmayan mesnet kabul edilir; momentler yeniden dağıtılmaz.

## Donatı önerisi

Eleman sayfasındaki **Donatı öner** düğmesi, ölçüleri ve kuvvetleri değiştirmeden denetimden geçen en hafif donatıyı arar. Kolon–kiriş birleşimi dışındaki bütün elemanlarda çalışır.

- Kullanılacak çapları ve aralık adımını siz seçersiniz (örneğin yalnız Ø12, Ø16 ve Ø20, aralıklar 5 cm'nin katı).
- Değişecek alanlar eski ve yeni değeriyle listelenir. **Uygula** demeden hiçbir şey değişmez; sonra da geri alınabilir.
- Donatı tek başına yetmiyorsa sağlanamayan maddeler yazılır; kesiti ya da beton sınıfını büyütmeniz gerekir.
- Öneri tek elemana bakar. Üstteki katla ya da komşu açıklıkla aynı çubuğu sürdürecekseniz çapları ona göre sınırlayın.

## Kuvvet tablosu alma

Binayı başka bir programda çözüyorsanız **Elemanlar** sayfasındaki **Kuvvet tablosu al** düğmesi, ETABS, SAP2000 ya da başka bir programın çubuk kuvvetleri (Element Forces) veya mesnet tepkileri tablosunu okur.

1. Tabloyu kopyalayıp yapıştırın ya da `.xlsx` / `.csv` dosyasını seçin. Başka biçimdeki veriler için **Excel şablonu indir** düğmesi boş bir tablo verir.
2. Sütunları, birimleri, basınç işaretini ve ondalık ayırıcıyı denetleyin. Program bunları başlıklardan tahmin eder; her biri değiştirilebilir.
3. Alınacak birleşimleri işaretleyin. Deprem etkisi olanlar adından tanınır (Ex, EQ, Deprem gibi); yanlışsa kutusunu değiştirin.
4. Elemanların karşısındaki adı denetleyin. Aynı adlılar kendiliğinden eşleşir. Bir elemana birden çok kaynak seçebilirsiniz; aynı donatıyı taşıyacak kolonlar böyle birlikte denetlenir.
5. Çözüm programındaki yerel eksen elemanın öteki yönüne bakıyorsa **Yön** sütunundan değiştirin.
6. **… elemana yaz** deyin. Seçilen elemanların eski kuvvetlerinin yerine geçer; geri alınabilir.

Kolon, perde ve temelde her birleşim ayrı satır olur. Kirişte sol mesnet, sağ mesnet ve açıklık zarfı alınır. Bir elemana en çok 600 satır yazılır; daha fazlası çıkıyorsa birleşim sayısını azaltın.

## Yük birleşimleri

**Bina** sayfasından yazılan kuvvetler birleştirilmiş gelir. Başka bir çözüm programından katsayısız sonuçları (yalnız sabit yük, yalnız hareketli yük, yalnız deprem) getirirseniz birleşimleri yine AzFire kurar.

- **Bütün elemanlar için:** **Kuvvet tablosu al** penceresinde **Yalın yükler**'i seçin ve her yükün türünü verin (sabit, hareketli, kar, rüzgâr, deprem x ve y). Program türü addan tahmin eder; yanlışsa değiştirin.
- **Tek eleman için:** eleman sayfasındaki **Yalın yüklerden birleştir** düğmesi küçük bir tablo açar; her yük bir satırdır.

Kullanılacak birleşimler katsayıları ve madde numarasıyla listelenir; istemediğinizin işaretini kaldırın.

| Yönetmelik | Katsayıların kaynağı | Deprem |
|---|---|---|
| TBDY 2018 + TS 500 | TS 500 6.2.6 | TBDY Denk. 4.11 ve 4.12: bir yönün tamamı ile ötekinin %30'u; düşey deprem 0,2·SDS·G |
| ACI 318-19 + ASCE 7-16 | ACI 5.3.1, ASCE 7 2.3.6 | Ev = 0,2·SDS·D, ρ **Deprem** sayfasından; iki yön için %100 + %30 |
| Eurocode | EN 1990 6.10 ve Çizelge A1.1 | EN 1990 6.12b, ψ2 hareketli yük sınıfından; EN 1998-1 4.3.3.5.1 |

- Deprem ve rüzgâr iki işaretle alınır. Spektrum sonucunda işaret kaybolur; o yükün **İşaretsiz** kutusu işaretliyse kuvvetlerin bütün işaret eşleri denenir.
- Hareketli yük azaltması, toprak ve sıcaklık yükleri ile yük yerleşimi (dama yüklemesi) eklenmez. Bunları çözüm programında kurup hazır birleşim olarak getirin.

## Sehim

Kiriş ve döşemede önce açıklık/yükseklik koşuluna bakılır. Koşul sağlanmıyorsa ya da eleman sehimden zarar görecek bölme duvarı taşıyorsa hesap gerekir: **Sehim** bölümüne katsayısız sabit ve hareketli yükü girin.

- Çatlamış ve çatlamamış kesitin ortası alınır; sünme ve rötre eklenir (TS 500 13.2, ACI 24.2, EN 1992-1-1 7.4.3).
- Açıklık ve mesnet momentlerini çözüm programından girebilirsiniz. Boş bırakırsanız yayılı yükten yaklaşık bulunur ve satırda bu yazar.
- Döşemede plak çözümü kullanılır; kenarların süreklilik durumu elemandan alınır.

## Çatlak genişliği

Kiriş, döşeme, merdiven, balkon, asmolen ve istinat duvarında çatlak genişliği katsayısız yüklerle hesaplanır. Sınırı **Ortam** alanı belirler.

| Ortam | TS 500 | Eurocode 2 |
|---|---|---|
| Yapı içi, normal | 0,4 mm | 0,4 mm |
| Yapı içi nemli ya da yapı dışı | 0,3 mm | 0,3 mm |
| Yapı dışı, nemli | 0,2 mm | 0,3 mm |
| Zararlı (agresif) ortam | 0,1 mm | 0,3 mm |

- TS 500'de nervürlü donatı aralığı 20 cm'yi aşmıyor ve ortam zararlı değilse ayrıca denetim istenmez (13.3.1). Genişlik sınırı aşsa da satır "uygunsuz" yazmaz, nedenini gösterir.
- Eurocode'da hesap yarı kalıcı yükle ve sünmeyle yapılır (7.3.4).
- ACI 318 genişliği değil çubuk aralığını sınırlar. Orada yazılan genişlik Frosch bağıntısıyla bulunan bir kestirimdir.
- Kirişte katsayısız yük girilmemişse TS 500'de σs = 0,7·fyd alınır (13.3.2); Eurocode'da yükleri girmeniz istenir.

## Burulma

Kirişte **Td** girilince burulma, kesmeyle birlikte denetlenir; gereken etriye ve boyuna donatı ayrı satırlarda yazar.

- **Denge burulması:** yükün taşınması buna bağlıysa (örneğin konsol döşeme taşıyan kiriş) Td'nin tamamı karşılanır.
- **Uygunluk burulması:** çerçevenin kenar kirişinde olduğu gibi, çatlayınca azalan burulma. TS 500 ve ACI'de Td, çatlama momentine indirilir. Eurocode'da taşıma gücü hesabı istenmez, en az donatı ve aralık koşulları aranır.
- Burulmanın boyuna donatısı için kirişe gövde donatısı ekleyin; köşe çubuklarında eğilmeden artan alan da sayılır.

## Eleman türleri

Tekil temel, radye, bağ kirişi, kolon (dikdörtgen ve daire), perde, kollu perde (L, U, T, I ve kutu kesit), kiriş, döşeme, kolon–kiriş birleşimi, merdiven, balkon, kısa konsol, asmolen döşeme, istinat duvarı, kazıklı temel.

### Merdiven, balkon, kısa konsol ve asmolen

Merdiven, balkon ve asmolende iç kuvvet girilmez: kaplama ve hareketli yükü yazarsınız, program öz ağırlığı ekleyip momenti ve kesmeyi kendisi bulur. Kısa konsolda yük katsayılı girilir.

| Eleman | Nasıl hesaplanır | Dikkat |
|---|---|---|
| Merdiven | Düz kol ve sahanlıklar tek açıklıklı, iki ucu basit mesnetli plaktır. Kırıklarda çubukların kenetlenmesi ayrıca denetlenir | Dönel ve konsol basamaklı merdiven kapsam dışıdır. Merdivenin bina depremine etkisi **Bina** sayfasında da hesaba katılmaz |
| Balkon | Konsol plak. Uçtaki korkuluk ve parapet yükü ile korkuluğa gelen yatay yük de momente girer | İçeride aynı kotta döşeme yoksa **Moment nereye aktarılıyor** alanında kirişi seçin; kirişi bu burulmayla denetleyin |
| Kısa konsol | TS 500 8.4 ve ACI 318 16.5'te kesme sürtünmesi, Eurocode'da çubuk modeli | Yatay çekme boşsa TS 500 ve ACI'de yönetmeliğin en az değerini program alır (TS 500'de 0,2·Vd). Eurocode'da program uyarır, değeri siz girersiniz |
| Asmolen | Bir diş, tablalı kesit olarak çözülür. Sürekli açıklıkta yönetmeliğin moment katsayıları kullanılır | Tek açıklık girilir; komşu açıklıklar çok farklıysa katsayılar geçerli değildir |

### İstinat duvarı ve kazıklı temel

Zemin bilgisini zemin raporundan siz girersiniz. Yeni elemanda gelen değerler yalnız örnektir.

| Eleman | Nasıl hesaplanır | Dikkat |
|---|---|---|
| İstinat duvarı | Konsol duvar, 1 metrelik şerit olarak çözülür. Toprak itkisini, ek yükü ve depremli itkiyi program bulur; devrilme, kayma, taşıma gücü, gövde ve ampatman donatısı denetlenir. Devrilme, kayma ya da taşıma gücü tutmuyorsa yeterli olacak arka ampatman boyu yazılır | Arkada su birikebilecekse, zemin altında kil ya da birden çok tabaka varsa aşağıdaki üç hesabın bilgilerini de girin |
| Kazıklı temel | Kolon yükleri rijit başlıkla kazıklara dağıtılır. Tek kazığın ve grubun zemin dayanımı, başlığın eğilmesi, kesmesi ve zımbalaması, kazık gövdesi denetlenir. Boy yetmiyorsa gereken kazık boyu yazılır | Oturan zemin tabakasında sürtünmeyi eksi girin. Üçgen dizilişli üç kazık girilemez |

İstinat duvarında üç hesap daha yapılır. Sonuçlar denetim listesinde, çizim **Zemin** görünüşünde, raporda ve DXF'tedir.

| Hesap | Ne yapılır | Siz ne girersiniz |
|---|---|---|
| Su basıncı | Arkadaki ve öndeki suyun itkisi, tabandaki kaldırma ve depremde suyun etkisi bütün denetimlere girer. Aynı duvar suyun çekildiği durumda da çözülür | **Arkada drenaj var** anahtarını kapatın; arkadaki en yüksek, öndeki en düşük su düzeyini ve dolgunun doygun birim ağırlığını yazın |
| Toptan göçme | Duvarı, dolguyu ve zemini birlikte kesen en elverişsiz daire Bishop yöntemiyle aranır; statik ve depremli güvenlik verilir. Kilde cu yazılırsa kısa süreli durum ayrıca çözülür | Temel zemininin φ′, c′ ve birim ağırlığı; varsa tabakalar, yeraltı suyu ve öndeki şev |
| Oturma | Temel basıncı ve arkadaki yeni dolgunun ağırlığı altında ön ve arka ucun oturması, buradan duvarın dönmesi bulunur | Sıkışma modülü Es ya da kilde Cc/(1+e₀); biliniyorsa sağlam tabakanın derinliği |

- Sınırlar: TBDY 16.13.11 toptan göçmede en az 1,10 ister. Eurocode 7'de dayanımlar bölündükten sonra 1,00 aranır (DA2'de 1,35 · 1,1). IBC sayı vermez; program uygulamadaki 1,5 ve depremde 1,1 değerlerini alır. TBDY ve ACI seçiliyken statik sınırı **İstenen toptan göçme güvenliği** alanından büyütebilirsiniz.
- Oturma sınırı 50 mm gelir (EN 1997-1 Ek H, ayrık temelli yapı). Öteki yönetmelikler sayı vermez; değeri siz değiştirirsiniz.
- Yalnız dairesel yüzey aranır. Eğimli ince zayıf tabaka, kaya çatlağı, zemine basınçlı gelen su, sızma kuvveti ve oturmanın zamanla gelişimi hesaplanmaz.
- Önceki sürümle kaydedilmiş duvarda Es boş gelir ve oturma için "Veri eksik" yazar.

### Bütün bina girerken

| Nerede | Alan | Ne yapar |
|---|---|---|
| Kolon, perde | **Kat konumu** | "Temel üstü, filizli" temel filizini ekler ve kenetlenmesini denetler. "Son kat" çubukları çatıda kancayla bitirir |
| Perde | **Perdenin taban kesiti** | Üst katlarda aynı perdenin en alt parçasını seçin; tasarım kesmesi tabandaki dayanım oranıyla büyütülür |
| Kiriş | **Sol / Sağ mesnet: Başka kirişe oturuyor** | O uçta kolon değil kiriş mesnedi kuralları ve kenetlenmesi uygulanır |
| Kiriş | **Sürekli çubuğun sola / sağa uzanması** | Ek yerini kısa açıklıktan komşu açıklığa taşır |
| Radye | **Bölgesel ilave donatı** | Perde ve çekirdek altına hasır arasına ek çubuk koyar. Aynı yüz ve yöndeki bölgeler çakışırsa uyarır |
| Radye | **En büyük kesme kuvveti** | Donatısız kesme dayanımı denetlenir |
| Kolon, perde | **Alttaki kolon / Alttaki perde** | Çubuk sayısı, çapı, yeri ve bindirme boyu alt katla karşılaştırılır; kesit değişiyorsa büküm eğimi denetlenir |
| Kollu perde | **Kesit: L, U, T, I ya da kutu** | Asansör ve merdiven çekirdeği tek parça çözülür. İç kuvvetler bütün kesit için ve kesitin ağırlık merkezine göre girilir |
| Deprem | **u₁ ve u₂** | Katın iki kenarındaki yerdeğiştirme. **Bina** sayfasında çözülen binada kendiliğinden dolar. TBDY'de A1 ve B2, ASCE 7'de burulma ve yumuşak kat buradan denetlenir; gerekiyorsa ek dışmerkezlik katsayısı (Dbi ya da Ax) verilir |

## AutoCAD çizimi (DXF)

DXF dosyasını AutoCAD ve DXF açan öteki CAD programları okur. Çizim gerçek ölçüdedir, 1 çizim birimi = 1 cm.

| Katman | İçinde |
|---|---|
| `BETON`, `BETON_KOMSU` | Elemanın kalıbı; mesnet, komşu kiriş ve döşeme |
| `DON_BOYUNA`, `DON_ILAVE`, `DON_GOVDE`, `DON_FILIZ`, `DON_MONTAJ` | Boyuna donatı, türüne göre |
| `DON_ETRIYE`, `DON_CIROZ`, `DON_YATAY` | Etriye, çiroz, perde yatay donatısı |
| `DON_KOMSU` | Komşu elemandan gelen çubuk, kesikli |
| `DON_PLAN_HEPSI` | Plandaki bütün çubuklar; kapatınca yalnız poz yazılı çubuklar kalır |
| `ZEMIN`, `SU`, `KAYMA` | İstinat duvarında zemin tabakaları, su düzeyi, toptan göçmenin en elverişsiz daireleri |
| `OLCU`, `YAZI`, `BASLIK`, `CIZELGE` | Ölçü çizgileri, yazılar, donatı çizelgesi |

İngilizcede katman adları da İngilizcedir (`CONCRETE`, `REBAR_LONG`, `REBAR_TIE` gibi). Ölçüler çizgi ve yazı olarak konur, AutoCAD ölçü nesnesi değildir. DXF okunmaz, yalnız yazılır.

## Hesabın dayanağı

- **TBDY 2018**, Resmî Gazete 18.03.2018, 30364 mükerrer: Bölüm 2–4, 7 ve 16'nın ilgili maddeleri. [Metin](https://www.resmigazete.gov.tr/eskiler/2018/03/20180318M1-2-1.pdf)
- **TS 500**, Şubat 2000. [Madde 3.4 değişikliği](https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2015N29240P8), Resmî Gazete 18.01.2015, 29240.
- **AFAD Türkiye Deprem Tehlike Haritası:** [tdth.afad.gov.tr](https://tdth.afad.gov.tr). Değerleri siz girersiniz.
- **ACI 318-19** (SI karşılıklarıyla) ve **ASCE/SEI 7-16**, Ek 1 ile.
- **EN 1992-1-1:2004 + A1:2014** ve **EN 1998-1:2004 + A1:2013**, önerilen değerlerle. İkinci kuşak Eurocode'lar kapsam dışındadır.
- TBDY uygulama esaslarına ilişkin tebliğ taslağı Resmî Gazete'de yayımlanmadığı için **kullanılmadı**. [İMO duyurusu](https://www.imo.org.tr/TR,215032/sosyal-mecralarda-yer-alan-yeni-tbdy-tebligi-hakkinda-duyuru.html)

Projenizde hangi maddelerin uygulandığı programın **Yönetmelik** sayfasında, eleman adlarıyla listelenir.

## Kabuller

Aşağıdaki madde numaraları TBDY ve TS 500 içindir. ACI ve Eurocode'da aynı işin maddesi ve katsayısı denetim satırında yazar.

| Konu | Kabul |
|---|---|
| Ölçüler | Dıştan dışa, cm |
| İç kuvvetler | Eksenel basınç artı, çekme eksi; kN ve kNm |
| Metraj | Detay boyu × adet. Fire eklenmez, ek bindirmesi ayrı gösterilir |
| Kenetlenme | ℓb = 0,12 · fyd / fctd · φ, en az 20φ (TS 500 9.1.2) |
| Kolon boyuna donatı eki | Serbest yüksekliğin orta üçte birinde, en az ℓb (TBDY 7.3.3.1) |
| Zımbalama | Dışmerkezlik e = 0,4 · M / N (TS 500 8.3.1). Radyede ayrıca momentin tamamıyla kayma gerilmesi denetlenir (TBDY 7.11.8) |
| Tekil temelde moment ve kesme | Taban basıncı, kolon yüzünden taşan parçada gerçek dağılımıyla toplanır; temel ve dolgu ağırlığı düşülür |
| Girilmemiş yük | Yükü, momenti ya da qt değeri girilmeyen eleman "uygun" sayılmaz; "Veri eksik, denetim tamamlanmadı" yazar |
| Büküm iç çapı | Boyunada 6φ, etriyede 5φ. Ayarlar'dan değişir |
| "Daha az çubukla olmaz" | Plan, matematiksel alt sınıra eşit; daha az çubukla kesilemeyeceği kanıtlı |

## Doğrulama

Program, internette yayımlanmış 87 örnekle karşılaştırıldı. Karşılaştırma **Yönetmelik** sayfasındaki **Doğrulama** bölümünde her açılışta yeniden hesaplanır; satırlar kaynak değerini, AzFire değerini ve farkı gösterir. Yöntem farkı olan satırlarda nedeni yazar.

| Yönetmelik | Örnek | Sonuç | Kaynakla aynı | En büyük fark | Nedeni yazılı fark |
|---|---|---|---|---|---|
| TBDY 2018, TS 500 | 32 | 195 | 168 | %2,0 | 27 |
| ACI 318-19 | 25 | 227 | 183 | %1,9 | 44 |
| Eurocode 2, 7 ve 8 | 30 | 228 | 171 | %1,9 | 57 |

ACI ve Eurocode örneklerinin çoğu kesit dayanımı, kesme, zımbalama, sargı, burulma, sehim ve deprem yükü içindir; kesitler kaynaktaki donatıyla doğrudan hesap motoruna verildi. Düğüm, radye ve bağ kirişi için yayımlanmış örnek bulunmadı; bunlar programın fonksiyonlarını kullanmayan ayrı bir kesit çözümü ve elle yazılmış formüllerle sınanır (`test/aci.test.js`, `test/eurocode.test.js`). Yük birleşimlerinin katsayıları yönetmelik metninden alındı; yayımlanmış örnekle yalnız bir düşey yük birleşimi (ACI, 1,2D + 1,6L) karşılaştırılabildi. Kaynağı belli bir çözümlü örnek göndermek isterseniz [CONTRIBUTING.md](CONTRIBUTING.md) yolu anlatır.

| Örnek | Kaynak |
|---|---|
| Bütün bina: 6 kat, çekirdek perdeli çerçeve | [ODTÜ yüksek lisans tezi, İ. Asgarov](https://open.metu.edu.tr/bitstream/handle/11511/101202/THESIS%20PRINT%20v4.pdf) |
| Eurocode 8: üç boyutlu çözüm, mod birleştirme ve eleman kuvvetleri, 6 katlı perdeli bina | Avrupa Komisyonu JRC raporu EUR 25204 |
| ASCE 7: eleman kuvvetleri, 12 katlı perdeli çerçeve | [FEMA 451, 6. bölüm](https://nehrpsearch.nist.gov/static/files/FEMA/PB2008108226.pdf) |
| Eşdeğer deprem yükü, birleşim kesmesi, tekil temel | Prota tasarım kılavuzları |
| Kolon, iki kiriş, perde, döşeme zımbalaması, radye | ideCAD yardım sayfaları |
| Eşdeğer deprem yükü, tekil temel | yapidan.com |
| Tekil temel | insapedia.com |
| ACI 318: iki kolon, C ve I kesitli perde, kare temel | StructurePoint tasarım örnekleri: [tek eksenli kolon](https://structurepoint.org/publication/pdf/Interaction-Diagram-Tied-Reinforced-Concrete-Column-Design-Strength-ACI-318-19.pdf), [iki eksenli kolon](https://structurepoint.org/publication/pdf/Biaxial-Bending-Interaction-Diagrams-for-Square-Reinforced-Concrete-Column-Design-ACI-318-19.pdf), [C perde](https://structurepoint.org/publication/pdf/Biaxial-Bending-Interaction-Diagrams-for-C-Shaped-Concrete-Core-Wall-Design-ACI-318-19.pdf), [I perde](https://structurepoint.org/publication/pdf/DE-Special-Structural-Shear-Wall-Compressive-Stress-ACI-318-19-spColumn-v1010.pdf), [temel](https://structurepoint.org/publication/pdf/Reinforced-Concrete-Square-Spread-Footing-Analysis-Design-ACI318-14.pdf) |
| TS 500: kiriş burulması | [K. Darılmaz, Betonarme](https://web.itu.edu.tr/~darilmazk/file/BetonarmeKitapOrnekSayfalar.pdf) |
| TS 500: kiriş sehimi | [A. Topçu, Betonarme II](https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/Betonarme2/Sunular/Betonarme_2_10.pdf), Prota sehim kılavuzu |
| ACI 318: burulma | [StructurePoint](https://structurepoint.org/publication/pdf/DE-Equilibrium-Torsion-ACI-14-spBeam-v1000.pdf) |
| ACI 318: kiriş sehimi | [T. B. Quimby, UAA](https://www.bgstructuralengineering.com/UAA_CE433/Lecture16/2026_ImmDeflInRCBeams.pdf), Mustansiriyah Üniversitesi |
| Eurocode 2: burulma | [ACI 445.1R-12, Örnek 1](https://www.concrete.org/Portals/0/Files/PDF/4451R12ed.pdf) |
| Eurocode 2: kiriş sehimi | [FPP Engineering](https://knowledge.fppengineering.com/deflection-of-rc-beam-using-calculation-method-worked-example/) |
| ACI 318: bağlı perde | [CED Engineering](https://www.cedengineering.com/userfiles/S03-031%20-%20Design%20of%20RC%20Ductile%20Coupled%20Shear%20Wall%20System%20According%20to%20ACI%20318-19%20and%20ASCE-SEI%207-22%20Codes%20-%20US.pdf) |
| Eurocode 8: deprem yükü, kiriş, kolon, perde, temel | [Avrupa Komisyonu JRC raporu EUR 25204](https://law.resource.org/pub/eu/eurocode/guidance/EC8_Seismic_Design_of_Buildings-Worked_examples.pdf) |
| Eurocode 2: döşeme, kiriş, zımbalama, sehim | [Avrupa Komisyonu JRC raporu EUR 26566](https://law.resource.org/pub/eu/eurocode/guidance/1110_WS_EC2.pdf) |
| TS 500: iki kısa konsol | [C. Dündar ve ark., Çukurova Üniversitesi](https://abs.cu.edu.tr/Dokumanlar/2015/IMZ303/241760414_ornek_problemlerle_betonarme.pdf) |
| TS 500: merdiven | [K. Darılmaz, İTÜ](https://web.itu.edu.tr/~darilmazk/file/BetonarmeKitapOrnekSayfalar.pdf), [B. Doran ders notu](https://silo.tips/download/1-perdeli-sistemler-statik-ve-betonarme-kesit-hesaplar) |
| TS 500: balkon, asmolen | [M. Hüsem, KTÜ](https://muyendisler.wordpress.com/wp-content/uploads/2018/11/betonarmeii-dc3b6c59femeler.pdf); [A. Topçu](https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/Betonarme2/Sunular/Betonarme_2_7.pdf) |
| ACI 318: kısa konsol, dişli döşeme | [VCmaster](http://www.vcmaster.com/documents/Templates-PDF-Files/VCmaster_US_Catalog.pdf), [Maplesoft](https://www.maplesoft.com/products/MapleFlow/civil-engineering-software/PDFs/Concrete/CorbelDesign.flow.pdf) |
| ACI 318: merdiven, dolgu bloklu döşeme; konsol döşeme | [Filistin Politeknik Üniversitesi](https://scholar.ppu.edu/bitstreams/c3221f93-2be1-4b88-9bb3-d64fa1a59acc/download); [Tekla Tedds](https://help.trimble.com/doc/tekla-tedds/2026/ver_verification_example_rc_one_way_slab_design_aci) |
| Eurocode 2: iki kısa konsol | [Avrupa Beton Platformu](https://www.theconcreteinitiative.eu/images/ECP_Documents/Eurocode2_WorkedExamples.pdf) |
| Eurocode 2: merdiven, dişli döşeme | [The Concrete Centre](https://www.concretecentre.com/TCC/media/TCCMediaLibrary/Events/Online%20course/CCIP_Worked_Examples_EC2.pdf), JRC raporu EUR 26566 |
| Eurocode 2: konsol döşeme | [eurocodedesign](http://eurocodedesign.blogspot.com/2011/03/cantilever-slab-design.html); uçtaki yükte yalnız iç kuvvetler, [CalcTree](https://www.calctree.com/resources/cantilever-beam-formulas) |
| TS 500: sürekli kiriş | [A. Topçu, Betonarme I](https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/Betonarme1/Sunular/Betonarme_1_5.pdf); C. Dündar ve ark., iki örnek |
| ACI 318: sürekli kiriş | StructurePoint: [altı açıklık, yük düzenleri](https://structurepoint.org/publication/pdf/DE-Arrangement-of-Live-Load-Patterns-for-Moment-Envelope-ACI-318-14-spBeam-v1000.pdf), [üç açıklık, kolon yüzü](https://structurepoint.org/publication/pdf/DE-Moment-Redistribution-ACI-14-spBeam-v1000.pdf) |
| Eurocode: sürekli kiriş | [Structural Basics](https://www.structuralbasics.com/3-span-continuous-beam/) |
| TS 500: çatlak genişliği | A. Topçu, Betonarme II, Örnek 6 |
| ACI 318: çubuk aralığı, çatlak kestirimi | [PE-Calc](https://pe-calc.com/educational/how-to-design-a-reinforced-concrete-beam.html), [Concrete Pour Checker](https://concretepourchecker.com/guides/3370-crack-width-analysis-aci-standards-guide) |
| Eurocode 2: çatlak genişliği | Avrupa Beton Platformu, Örnek 7.3; [Structural Basics](https://www.structuralbasics.com/reinforced-concrete-beam/); [ec2-crack-width](https://github.com/mohamedragab4554/ec2-crack-width/blob/main/docs/worked_example.md) |
| TBDY: istinat duvarı, kazık taşıma gücü | [İMO Ankara Şubesi, Bölüm 16 örnekleri](https://www.imo.org.tr/Eklenti/8164,16-examples-imo-ankarapdf.pdf) |
| TS 500: tekil temelde momentli zımbalama | [İTÜ, Betonarme II uygulaması](https://web.itu.edu.tr/mdaskiran/wp-content/uploads/2014/11/BAII_Uyg_Tekil-_Temel.doc) |
| ACI 318: iki istinat duvarı | StructurePoint; [Yeni Zelanda MBIE, Modül 6](https://www.building.govt.nz/assets/Uploads/building-code-compliance/b-stability/b1-structure/geotechnical-guidelines/module6.pdf) |
| ACI 318: iki kazık başlığı | StructurePoint (ACI 318-14); [R. R. Setiadi](https://ryanrakhmats.wordpress.com/wp-content/uploads/2021/07/simplified-pile-caps-design-with-strut-and-tie.pdf) |
| Eurocode 7: istinat duvarı, çakma kazık | [Avrupa Komisyonu JRC raporu EUR 26227](https://publications.jrc.ec.europa.eu/repository/bitstream/JRC85029/lbna26227enn.pdf) |
| TBDY: istinat duvarında su ve deprem | [Sta4-CAD raporu](https://www.sta4.net/pict/yazici/istinat.pdf) |
| IBC: istinat duvarında üç su düzeyi; şerit yük altında gerilme | [Rischio](https://rischio.io/blog/water-table-in-geotechnical-design/); [FHWA-NHI-06-088, Örnek 2-2](https://rischio.io/docs/examples/fhwa-nhi-06-088-2-2/) |
| Eurocode 7: istinat duvarında su ve kaldırma | [CADS örnek raporu](https://cads.co.uk/wp-content/uploads/2018/11/Reinforced-concrete-cantilever-retaining-wall-report-Calculations.pdf) |
| Toptan göçme: ACADS 1(a), 1(c), 1(d); Arai ve Tagyo | [GeoStudio doğrulama kılavuzu](https://files.seequent.com/PDFs/Geostudio-Slope%20Stability%20Verification%20Manual-Oct2022.pdf) |
| Oturma: kil tabakası | [P.Eng. Technical Exam Guide](https://pengtechnicalexam.ca/guides/effective-stress-and-consolidation) |
| Eurocode 2: istinat duvarı donatısı | [LEMARG Engineering](https://mycivillinks.com/wp-content/uploads/2022/10/Structural-Design-of-Cantilever-Retaining-Wall-to-Eurocode-1.pdf) |
| Eurocode 2: iki ve dört kazıklı başlık | [The Concrete Centre](https://www.concretecentre.com/TCC/media/TCCMediaLibrary/PDF%20attachments/Lecture-4-Analysis-cg-12-Oct-2017.pdf), Avrupa Beton Platformu |

İstinat duvarı ve kazıkta yayımlanmış örneği bulunamayan yerler: TS 500 ve ACI 318-19 kazık başlığı, TBDY istinat duvarının donatısı, ASCE 7 ve EN 1998-5 ile depremli konsol duvar. Toptan göçme ve oturma örnekleri duvarsız şev ve tabaka içindir; duvarla birlikte çözülmüş örnek bulunamadı. Bunlar bağımsız denge hesaplarıyla sınanır (`test/zemin.test.js`, `test/zemin-su.test.js`).

ACI ve Eurocode'da bilinmesi gereken farklar:

- **Temelde tek yönlü kesme (ACI):** kaynak 318-14 kullanıyor ve φVc = 308 kip buluyor; 318-19 ile aynı temelin dayanımı 173 kip. Eski baskıyla boyutlanmış temeli yeniden denetleyin.
- **Kesme üst sınırı (Eurocode):** rapor ν1 = 0,6 alıyor; AzFire 0,6·(1 − fck/250) ile C25'te %10 daha düşük buluyor.
- **Zımbalama (Eurocode, temel):** rapor tek çevreye bakıyor; AzFire en elverişsiz çevreyi arıyor ve kullanım oranını %13 daha yüksek buluyor.
- **Perde momenti (Eurocode):** AzFire, rapordan %3–5 daha düşük buluyor.
- **Kolon C1 (Eurocode):** küçük eksenel kuvvette raporun 340,8 kNm değeri, yazdığı donatıyla elde edilemiyor; AzFire 270 kNm buluyor.
- **Kolon B2 (Eurocode 2 raporu):** donatı tasarım abağından okunduğu için karşılaştırmaya alınmadı.

Bu çalışma programda bir eksik de buldu: ACI'de Grade 550 etriye ve perde yatay donatısının dayanımı, özel deprem sistemlerinde ve sargıda da 420 MPa ile sınırlanıyordu; sonuç güvenli taraftaydı ama gereksiz donatı istiyordu. 3.1.0 sürümünde Tablo 20.2.2.4(a)'ya göre düzeltildi. 3.5.0'da çatlak örnekleri ikinci bir kusuru gösterdi: Eurocode seçiliyken çok donatılı kesitlerin çatlamış ataleti gereksiz yere brüt kesitle sınırlanıyor, sehim olduğundan büyük çıkıyordu; düzeltildi.

### Üç boyutlu çözüm

Çözüm iki yoldan denetlendi: yayımlanmış üç binanın ETABS sonuçlarıyla ve AzFire'ın kodunu hiç kullanmayan, ayrıca yazılmış bir hesap programıyla.

**Bina ölçeğinde**

| Büyüklük | AzFire | Kaynak | Fark |
|---|---|---|---|
| **TBDY, ODTÜ tezi (6 kat):** ağırlık | 17.236 kN | 17.062 kN | %1,0 |
| Periyot, X / Y | 0,917 / 0,628 s | 0,829 / 0,547 s | %11 / %15 |
| Taban kesmesi, X / Y | 1301 / 1813 kN | 1358 / 2059 kN | −%4 / −%12 |
| **Eurocode 8, JRC raporu (6 kat):** kütle | 2371 t | 2362 t | %0,4 |
| İlk üç periyot | 0,928 / 0,670 / 0,516 s | 0,92 / 0,68 / 0,51 s | %1 / −%2 / %1 |
| Taban kesmesi, X / Y | 2669 / 3452 kN | 2693 / 3452 kN | −%1 / %0 |
| Tepe yerdeğiştirmesi, X / Y | 39,5 / 29,3 mm | 39 / 30 mm | %1 / −%2 |
| Tepede dışmerkezlik, Y | 1,18 m | 0,93 m | %27 |
| **ASCE 7, FEMA 451 (12 kat):** ilk periyotlar, K-G / D-B / burulma | 1,76 / 1,38 / 1,26 s | 1,77 / 1,40 / 1,27 s | en çok −%2 |
| Çatı ötelemesi, K-G / D-B | 93 / 111 mm | 92 / 111 mm | %1 / %0 |

**Eleman kuvvetleri**

| Bina | Eleman | Fark |
|---|---|---|
| JRC | C7 ve C8 kolonlarının kesmesi, 2–6. kat | −%3 … %4 |
| JRC | C7–C8 kirişinin kesmesi ve uç momenti, 3–6. kat | −%2 … %1,5 |
| JRC | N1 çekirdek perdesinin kesmesi ve momenti, bütün katlar | −%4 … −%7 |
| JRC | W3 perdesinin kesmesi ve momenti, 2–6. kat | −%1 … %3 |
| JRC | Perdeye dik giren kiriş ve perdenin zayıf yönü | −%2 … −%3,5 |
| JRC | Zemin kat: kolon ve kiriş / W3 perdesinin momenti / kesmesi | %5–8 / %7 / **%20** |
| FEMA | 5. kat kirişlerinin deprem momenti | −%5 … %0 |
| FEMA | Çerçevelerin kat kesmesindeki payı, 3–9. kat | −%7 … %8 |
| FEMA | Zemin katta 1. aks çerçevesinin payı / 2. aksın devrilmedeki payı | **−%33 / −%23** |
| FEMA | 4. katta iki kolonun eksenel kuvveti | **−%13 ve −%28** |
| FEMA | Zemin katta perdenin kesmesi / momenti | **%13 / %32** |

- **ODTÜ binası:** tezde döşemeler kabuk elemandır ve çerçeveyi sıkılaştırır. Periyot uzun çıktığı için taban kesmesi kaynaktan küçüktür; bu fark **güvenli tarafta değildir**. **Kirişlerde tablayı rijitliğe kat** açılınca taban kesmesi 1329 / 1884 kN, rijit birleşim payı da 0,5 yapılınca 1380 / 1948 kN olur; fark %2 ve −%5'e iner.
- **JRC binası:** raporda U perde tek çubuktur. AzFire kabuk elemanla çözer, kesme merkezi gövdenin dışına kayar; dışmerkezlik farkı buradan gelir. Zemin kattaki farklar bodrumun modelinden gelir: kaynakta rijit kirişle bağlı çubuklar, burada rijit perdeler vardır.
- **FEMA binası:** kaynak perde kalınlığını bir yerde 16, başka yerde 12 inç veriyor; guseli kirişlerin modele hangi derinlikle girdiğini yazmıyor. Büyük farklar perde payına ve bu iki belirsizliğe bağlıdır. Değerler kaynağa uydurulmadı.

**Ayrı yazılmış hesapla**

İki proje baştan sona, AzFire'ın hiçbir fonksiyonunu kullanmayan bir Python programıyla yeniden hesaplandı: 4 katlı çerçeve ve 6 katlı perdeli bina. Çerçeve ayrıca ACI 318 ve Eurocode ile çözüldü.

| Konu | En büyük fark |
|---|---|
| Ağırlık, periyot, taban kesmesi, kat kuvveti, ek dışmerkezlik | %0,01 |
| Kolon ve kiriş kuvvetleri | %0,01 |
| Perde kuvvetleri | %0,04 |
| Kat ötelemesi, ikinci mertebe, yumuşak kat | %0,3 |
| Yük birleşimleri ve tasarım kuvvetleri (TBDY, ACI, Eurocode) | %0,3, yuvarlamadan |
| Kolon ve kirişlerin moment ve kesme dayanımı | %0,3 |
| Perdelerin moment / kesme dayanımı | %0,6 / %1,7; çubuk yerleşimi ve sayısı ayrı alındı |

Seçilen değerler `test/uctan-uca.test.js` dosyasında tutulur ve her değişiklikte yeniden sınanır. Konsol, ankastre kiriş, portal çerçeve, perde ve rijit diyafram kapalı çözümlerle, her bina da denge koşuluyla sınanır (`test/cozum.test.js`, `test/tasiyici.test.js`).

Bu çalışma çözümde dört eksik buldu, dördü de düzeltildi: perdeye dik giren kirişin uç momenti %37 küçük çıkıyordu, perdeye eğik giren kirişin momentinin bir bölümü kayboluyordu, biten perdenin üstüne oturan kolonun alt ucu mafsallı sayılıyordu, rijit birleşim payı girilemiyordu.

İlk projelerinizde periyotları, taban kesmesini ve birkaç elemanın kuvvetini kendi çözüm programınızla karşılaştırın. Çekirdek perdeli ve bodrumlu binada perdeyle çerçevenin payına, zemin kat perdesine ve kenar kolonların eksenel kuvvetine ayrıca bakın.

### Bütün bina denemesi

Tezdeki bina yüklerinden kesim planına kadar AzFire ile yeniden kuruldu. **Dosya > Örnek bina** ile açılır.

| Büyüklük | AzFire | Kaynak |
|---|---|---|
| Taban kesmesi, X / Y (aynı periyot ve ağırlıkla) | 1358 / 2059 kN | 1358 / 2059 kN |
| Devrilme momenti, X / Y (R = 5) | 25.130 / 38.086 kNm | 25.116 / 38.051 kNm |
| Kiriş donatısı, net | 5,24 t | 5,61 t |
| Kolon boyuna donatısı, net | 4,79 t | 4,09 t |
| Perde düşey donatısı, net | 4,41 t | 2,30 t |
| Perde yatay donatısı, net | 2,48 t | 0,95 t |

Perdenin düşey donatısındaki fark yöntemden gelir: tez C biçimli çekirdeği tek kesit olarak çözer. Örnek binada çekirdeğin kolları ayrı dikdörtgen perde olarak girilidir; bu deneme, kollu perde türü programa eklenmeden önce yapıldı. Yatay donatıdaki farkın nedeni ayrıca incelenmedi. Kolonda iç kolonlar, güçlü kolon koşulu için kaynaktan kalın seçildi.

Kaynakta temel yoktur. Radyenin ölçüsü, zemin değerleri (ks = 30.000 kN/m³, qt = 300 kPa) ve iç kuvvetleri bu deneme için kabul edildi. Örnek projedeki elemanların iç kuvvetleri, üç boyutlu çözüm programa eklenmeden önce ayrıca yapılan çözümlemeden girildi. **Bina > Elemanlara yaz** derseniz yerlerine AzFire'ın kendi çözümü geçer.

## Kapsam dışında kalanlar

- Üç boyutlu çözümde kirişsiz döşemeli ve eğik elemanlı binalar, rijit diyafram sayılamayan döşemeler, dama yüklemesi, yapım aşamaları, zemin-yapı etkileşimi, doğrusal olmayan hesap, düşey deprem için ayrı hesap ve rijit bodrumlu binada iki aşamalı hesap (TBDY 4.7.5).
- Kiriş hattında deprem ve rüzgâr, momentlerin yeniden dağıtımı, mesnet oturması.
- Yük birleşimlerinde hareketli yük azaltması, toprak ve sıcaklık yükleri. Dama yüklemesi yalnız **Kiriş hattı** sayfasında yapılır.
- Düzensizliklerin bir bölümü. ASCE 7'de kütle, düşey geometri ve zayıf kat; Eurocode 8'de düşeyde düzenliliğin ayrıntıları denetlenmez. Plan çizilmemişse TBDY'de A2, A3, B1 ve B3 de denetlenmez.
- Perdede burulma momenti ve çapraz donatılı bağ kirişi.
- Eurocode ülke ekleri; ACI'de 18.12 (diyafram), 18.14 (deprem çerçevesine katılmayan elemanlar) ve 18.10.8 (düşey perde parçaları).
- ABD birimleri ve inç çubuklar.
- Yüksek binalar, yalıtımlı binalar, önüretimli ve öngermeli sistemler.
- Duvarsız şev, sıvılaşma, tekil temel, radye ve kazıklı temelde oturma, kazıkta zeminin eğmesi (kinematik etkileşim).
- İstinat duvarında gövdenin eğilmesinden gelen tepe ötelenmesi; Eurocode 7'de tasarım yaklaşımı DA3.
- Dönel ve konsol basamaklı merdiven, iki doğrultuda dişli (kaset) döşeme.
- Temel, radye, kazık başlığı, bağ kirişi, kolon ve perdede çatlak genişliği; radye ve bağ kirişinde sehim.
- Mevcut binaların değerlendirilmesi ve güçlendirme.
- DWG, DXF ve PDF okuma.

Seçtiğiniz yönetmeliğin tam listesi programın **Yönetmelik** sayfasındadır.

AzFire proje müellifinin denetiminin yerine geçmez. Sonuçları denetlemek ve imzalamak müellifin işidir.

## Kaynaktan derleme

```powershell
npm install
```

```powershell
npm run build
```

`npm run build` hem `site/` klasörünü hem `AzFire.html` dosyasını yeniler. `npm test` hesap testlerini çalıştırır.
