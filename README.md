# AzFire

**Türkçe** · [English](README.en.md)

Betonarme binanın planını çizersiniz; AzFire binayı düşey yük, deprem ve rüzgâr altında üç boyutlu çözer, kuvvetleri elemanlara yazar. Her elemanı seçtiğiniz yönetmeliğe göre madde madde denetler, donatıyı önerir ve üç boyutlu kurar; metrajı, kesim planını, AutoCAD çizimini ve hesap raporunu çıkarır. Tarayıcıda çalışır; üyelik, sunucu ve kurulum istemez.

| Yönetmelik seçeneği | Deprem bölümü |
|---|---|
| TBDY 2018 + TS 500 | Süneklik düzeyi yüksek ve sınırlı |
| ACI 318-19 + ASCE 7-16 | Special, Intermediate, Ordinary |
| Eurocode 2 + Eurocode 8 (birinci kuşak, önerilen değerler) | DCH, DCM, DCL |

Arayüz, rapor, Excel ve DXF Türkçe ya da İngilizce çıkar; dil yönetmelikten bağımsız seçilir.

[![AzFire tanıtım videosu, 3 dakika 41 saniye](belgeler/tanitim.webp)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4)

[**Tarayıcıda aç**](https://auncivilengineer-blip.github.io/AzFire/) · [Programı indir (AzFire.html)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) · [Tanıtım videosunu izle (3.41)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4) · [Kullanım kılavuzu](KULLANIM.md)

> **Üç boyutlu çözüm yenidir.** İlk projelerinizde periyotları, taban kesmesini ve eleman kuvvetlerini kendi çözüm programınızla karşılaştırın. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.

## Hemen deneyin

1. [auncivilengineer-blip.github.io/AzFire](https://auncivilengineer-blip.github.io/AzFire/) adresini açın. İnternetsiz çalışmak için [AzFire.html](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) dosyasını indirip çift tıklayın.
2. **Örnek projeyi aç** deyin ya da **Dosya** altından altı katlı örnek binayı açın.
3. Yönetmeliği **Ayarlar** sayfasından seçin.
4. **Bina** sayfasında açıklıkları ve kat sayısını yazıp **Binayı kur** deyin; bina çözülür, sonra kuvvetleri elemanlara yazdırın.
5. Bir kolonun etriye aralığını değiştirin; sağlanmayan maddeler hemen listelenir.

Projeniz yalnız kullandığınız tarayıcıda saklanır, hiçbir yere gönderilmez. İş sonunda **Dosya > Dosyaya kaydet** ile yedeğini alın.

## Ne yapar, ne yapmaz

| Yapar | Yapmaz |
|---|---|
| Plandan kurulan binayı üç boyutlu çözer: döşeme yükünü dağıtır, periyotları, mod şekillerini, iki yönde deprem ve rüzgâr kuvvetlerini, kat ötelemesini ve düzensizlikleri bulur, kuvvetleri elemanlara yazar | Döşemeyi kendi düzleminde rijit sayar; zemin yaylarını, yapım aşamalarını ve binada dama yüklemesini hesaplamaz |
| Tekil temel, radye, bağ kirişi, kolon, perde, kollu perde (L, U, T, I ve kutu), kiriş, döşeme, kolon–kiriş birleşimi, merdiven, balkon, kısa konsol, asmolen döşeme, istinat duvarı ve kazıklı temeli denetler | Kirişsiz döşemeli ve eğik elemanlı binayı çözmez; doğrusal olmayan hesap yapmaz |
| Art arda gelen kirişleri sürekli kiriş olarak çözer: hareketli yükü en elverişsiz açıklıklara koyar, moment ve kesme zarfını çizer, sonucu kirişlere yazar | Kiriş hattında deprem yükünü, momentlerin yeniden dağıtımını ve mesnet oturmasını hesaplamaz |
| Kolon–kiriş birleşimi dışındaki elemanlarda denetimden geçen en hafif donatıyı önerir | Kesit ölçüsünü kendiliğinden değiştirmez; donatı yetmiyorsa hangi maddenin sağlanmadığını yazar |
| ETABS, SAP2000 ya da başka bir programın iç kuvvet tablosunu Excel'den veya kopyala-yapıştır ile alır | Mevcut binayı değerlendirmez, güçlendirme hesabı yapmaz |
| Sabit, hareketli, kar, rüzgâr ve deprem yüklerini seçtiğiniz yönetmeliğin katsayılarıyla birleştirir | Yüksek, yalıtımlı, önüretimli ve öngermeli binaları kapsamaz |
| Her satırda madde numarasını, sınırı ve hesabın yolunu gösterir | Zemin raporunun yerini tutmaz; zemin değerlerini siz girersiniz |
| İstinat duvarında su basıncını, toptan göçmeyi ve oturmayı hesaplar | Sıvılaşmayı, duvarsız şevi, tekil temel, radye ve kazıkta oturmayı hesaplamaz |
| Depremi eşdeğer yükle ya da mod birleştirmeyle hesaplar; TBDY'nin A1–A3 ve B1–B3 düzensizliklerini, ASCE 7 ile Eurocode'un plan düzensizliklerini denetler | ASCE 7'de kütle, düşey geometri ve zayıf katı, Eurocode'da düşeyde düzenliliğin ayrıntılarını denetlemez |
| Donatıyı üç boyutlu gösterir; metrajı ve büküm listesini çıkarır | Perdede burulmayı ve çapraz donatılı bağ kirişini hesaplamaz |
| Kiriş, döşeme, merdiven, balkon ve asmolende çatlama, sünme ve rötreyle sehimi, kirişte burulma donatısını hesaplar | Radye ve bağ kirişinde sehim hesaplamaz |
| Kiriş, döşeme, merdiven, balkon, asmolen ve istinat duvarında çatlak genişliğini hesaplar (TS 500 13.3, EN 1992-1-1 7.3.4) | Temel, radye, kazık başlığı, kolon ve perdede çatlak genişliği hesaplamaz; ACI genişliği sınırlamadığı için orada yalnız kestirim verir |
| 12 metrelik çubukları en az fireyle böler, artıkları stoğa alır | ABD birimleri ve inç çubuk kullanmaz; ACI seçiliyken de SI birimleri ve metrik çaplar geçerlidir |
| DXF çizim, Excel metraj ve yazdırılabilir hesap raporu verir | DWG, DXF ve PDF okumaz; DXF'i yalnız yazar |

Tam liste: [Kapsam dışında kalanlar](KULLANIM.md#kapsam-dışında-kalanlar).

## Ekranlar

| | |
|---|---|
| ![Örnek binanın kat planı](belgeler/bina-plan.webp) | ![Örnek binanın üç boyutlu moment diyagramı](belgeler/bina-moment.webp) |
| Bina: kolon, perde, kiriş ve döşemeler plana çizilir | Üç boyutlu çözüm: düşey yük altında moment |
| ![Kolon denetimi, sağlanmayan beş madde](belgeler/denetim.webp) | ![Donatı öner penceresi, kirişin bugünkü ve önerilen donatısı](belgeler/oner.webp) |
| Etriye aralığı 20 cm yapılınca sağlanmayan maddeler | Donatı öner: yetmeyen kiriş donatısı yerine denetimden geçen en hafifi |
| ![Kutu kesitli perdenin üç boyutlu donatısı](belgeler/perde.webp) | ![I kesitli perdenin üç boyutlu donatısı](belgeler/perde-i.webp) |
| Kutu kesitli çekirdek perdesinin donatısı | I kesitli perde, tek kesit olarak çözülür; burada bir madde sağlanmıyor |
| ![Kuvvet tablosu alma penceresi](belgeler/kuvvet.webp) | ![Kesim planı](belgeler/kesim.webp) |
| Çözüm programından alınan kuvvetler, yazılmadan önce | Pozlar birlikte kesilince 16,67 ton yerine 14,73 ton sipariş |
| ![Kiriş hattında moment ve kesme zarfı](belgeler/kiris-hatti.webp) | ![Kolonun AutoCAD çizimi](belgeler/dxf.webp) |
| Kiriş hattı: iki açıklığın moment ve kesme zarfı | DXF çıktısı: boykesit, kesit, donatı çizelgesi |

## Hesaba ne kadar güvenilir?

- **Yayımlanmış 87 çözümlü örnek** AzFire ile yeniden hesaplandı: TBDY ve TS 500 için 32, ACI 318 için 25, Eurocode için 30. 650 sonucun 522 tanesi kaynakla en çok %2 farkla aynı. Kalan 128 sonuçta fark var ve nedeni satırında yazıyor. Karşılaştırma programın **Yönetmelik** sayfasındadır; her açılışta yeniden hesaplanır.
- **Üç boyutlu çözüm** üç binada ETABS sonuçlarıyla karşılaştırıldı. Eurocode 8 örneğinde periyotlar ve taban kesmeleri en çok %2 farklı; kolon, kiriş ve perde kuvvetlerinin çoğunda fark %5’in altında, zemin kattaki bir perdenin kesmesinde %20. ABD’deki 12 katlı binada ilk periyotlar en çok %2, kiriş momentleri en çok %5 farklı; zemin kat perdesinin momenti %32 büyük, bir kolonun eksenel kuvveti %28 küçük. ODTÜ tezindeki binada periyotlar %11 ve %15 uzun, taban kesmeleri %4 ve %12 küçük çıkıyor; tez döşemeleri kabuk elemanla modelliyor, AzFire bu rijitliği katmıyor. [Ayrıntılar](KULLANIM.md#üç-boyutlu-çözüm).
- **İki proje baştan sona ayrı bir programla** yeniden hesaplandı. AzFire’ın kodunu kullanmayan bu hesapla kuvvetler en çok %0,04, kolon ve kiriş dayanımları en çok %0,3 farklı.
- **ACI ve Eurocode** örnekleri en çok kesit dayanımını, kesmeyi, zımbalamayı, sargıyı, burulmayı, sehimi ve deprem yükünü sınar; düğüm, radye ve bağ kirişi için yayımlanmış örnek bulunmadı. Bu iki seçenek TBDY kadar uzun denenmedi; ilk projelerinizde sonuçları kendi programınızla karşılaştırın.
- **Yük birleşimleri** yönetmelik metnindeki katsayılarla kuruldu; yayımlanmış örnekle yalnız bir düşey yük birleşimi (ACI, 1,2D + 1,6L) karşılaştırılabildi.
- **Merdiven, balkon, kısa konsol ve asmolen** üç yönetmelikte de yayımlanmış örneklerle karşılaştırıldı. Ucunda korkuluk yükü olan balkonun donatısını veren örnek bulunamadı; orada yalnız moment ve kesme karşılaştırıldı.
- **Kiriş hattı** üç yönetmelikte altı yayımlanmış örnekle, **çatlak genişliği** beş örnekle karşılaştırıldı.
- **Önerilen donatı** ayrı bir formülden çıkmaz; her deneme aynı denetimden geçer. Bulunan, denenen çap ve aralıklar içindeki en hafif sonuçtur.
- **İstinat duvarı ve kazıklı temel** 18 yayımlanmış örnekle karşılaştırıldı; yedisi su basıncı, toptan göçme ve oturma içindir. TS 500 kazık başlığı, TBDY istinat duvarının donatısı, ACI 318-19 kazık başlığı, ASCE 7 ve EN 1998-5 ile depremli konsol duvar için yayımlanmış örnek bulunamadı.
- **T, I ve kutu perde:** taşıma gücü, bağımsız bir lif çözümüyle karşılaştırılır.
- **Altı katlı bir bina** (99 eleman) deprem yükünden kesim planına kadar girildi. Kaynak bir ODTÜ yüksek lisans tezi; farklar ve kabuller [kılavuzda](KULLANIM.md#doğrulama) yazılı.
- **302 otomatik test** her değişiklikte çalışır.

Bunlar programın hatasız olduğunu göstermez. Bağımsız bir kurum ya da meslek odası denetimi yapılmadı. Bir sonucu yanlış bulursanız [hesap hatası bildirin](https://github.com/auncivilengineer-blip/AzFire/issues/new/choose).

## Katkı

Kod bilmeniz gerekmez: kaynağı belli bir çözümlü örnek göndermek de programı iyileştirir. Başlangıç için [CONTRIBUTING.md](CONTRIBUTING.md).

Sırada olabilecek işler:

- ACI ve Eurocode için düğüm, radye ve bağ kirişi örnekleri
- Eurocode ülke ekleri
- Üç boyutlu çözüm için eleman kuvvetlerini veren başka bina örnekleri, özellikle TBDY ile
- Döşemenin eğilme rijitliği, kirişsiz döşeme ve rijit bodrumlu binada iki aşamalı hesap
- Üçüncü bir dil: çeviriler `dil/en` altındaki sözlüklerdedir

## Kaynaktan derleme

Node.js 22 ya da üstü gerekir.

```sh
npm install
npm run dev     # geliştirme sunucusu
npm test        # hesap testleri
npm run build   # site/ klasörü ve AzFire.html
```

`site/` klasörü herhangi bir statik barındırmaya olduğu gibi yüklenir.

## Lisans

[MIT](LICENSE). Kullanılan kitaplıklar: [UCUNCU_TARAF.md](UCUNCU_TARAF.md).
