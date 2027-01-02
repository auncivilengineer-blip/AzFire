# AzFire

**Türkçe** · [English](README.en.md)

Betonarme elemanın ölçülerini, donatısını ve iç kuvvetlerini girersiniz. AzFire bunları seçtiğiniz yönetmeliğe göre madde madde denetler, donatıyı üç boyutlu kurar, metrajı, kesim planını, AutoCAD çizimini ve hesap raporunu çıkarır. Tarayıcıda çalışır; üyelik, sunucu ve kurulum istemez.

| Yönetmelik seçeneği | Deprem bölümü |
|---|---|
| TBDY 2018 + TS 500 | Süneklik düzeyi yüksek ve sınırlı |
| ACI 318-19 + ASCE 7-16 | Special, Intermediate, Ordinary |
| Eurocode 2 + Eurocode 8 (birinci kuşak, önerilen değerler) | DCH, DCM, DCL |

Arayüz, rapor, Excel ve DXF Türkçe ya da İngilizce çıkar; dil yönetmelikten bağımsız seçilir.

[![AzFire tanıtım videosu, 3 dakika](belgeler/tanitim.webp)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4)

[**Tarayıcıda aç**](https://auncivilengineer-blip.github.io/AzFire/) · [Programı indir (AzFire.html)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) · [3 dakikalık videoyu izle](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4) · [Kullanım kılavuzu](KULLANIM.md)

> **AzFire binanın üç boyutlu çözümlemesini yapmaz.** Deprem ve rüzgâr kuvvetlerini kendi çözüm programınızdan girersiniz; yalnız düşey yük altındaki sürekli kirişleri program da çözer. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.

## Hemen deneyin

1. [auncivilengineer-blip.github.io/AzFire](https://auncivilengineer-blip.github.io/AzFire/) adresini açın. İnternetsiz çalışmak için [AzFire.html](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) dosyasını indirip çift tıklayın.
2. **Örnek projeyi aç** deyin ya da **Dosya** altından altı katlı örnek binayı açın.
3. Yönetmeliği **Ayarlar** sayfasından seçin.
4. Bir kolonun etriye aralığını değiştirin; sağlanmayan maddeler hemen listelenir.

Projeniz yalnız kullandığınız tarayıcıda saklanır, hiçbir yere gönderilmez. İş sonunda **Dosya > Dosyaya kaydet** ile yedeğini alın.

## Ne yapar, ne yapmaz

| Yapar | Yapmaz |
|---|---|
| Tekil temel, radye, bağ kirişi, kolon, perde, kollu perde (L, U, T, I ve kutu), kiriş, döşeme, kolon–kiriş birleşimi, merdiven, balkon, kısa konsol, asmolen döşeme, istinat duvarı ve kazıklı temeli denetler | Taşıyıcı sistemi üç boyutlu çözmez |
| Art arda gelen kirişleri sürekli kiriş olarak çözer: hareketli yükü en elverişsiz açıklıklara koyar, moment ve kesme zarfını çizer, sonucu kirişlere yazar | Kiriş hattında deprem yükünü, momentlerin yeniden dağıtımını ve mesnet oturmasını hesaplamaz |
| Kolon–kiriş birleşimi dışındaki elemanlarda denetimden geçen en hafif donatıyı önerir | Kesit ölçüsünü kendiliğinden değiştirmez; donatı yetmiyorsa hangi maddenin sağlanmadığını yazar |
| ETABS, SAP2000 ya da başka bir programın iç kuvvet tablosunu Excel'den veya kopyala-yapıştır ile alır | Mevcut binayı değerlendirmez, güçlendirme hesabı yapmaz |
| Sabit, hareketli, kar, rüzgâr ve deprem yüklerini seçtiğiniz yönetmeliğin katsayılarıyla birleştirir | Yüksek, yalıtımlı, önüretimli ve öngermeli binaları kapsamaz |
| Her satırda madde numarasını, sınırı ve hesabın yolunu gösterir | Zemin raporunun yerini tutmaz; zemin değerlerini siz girersiniz |
| İstinat duvarında su basıncını, toptan göçmeyi ve oturmayı hesaplar | Sıvılaşmayı, duvarsız şevi, tekil temel, radye ve kazıkta oturmayı hesaplamaz |
| Eşdeğer deprem yükünü ve göreli kat ötelemesini hesaplar; TBDY ve ASCE 7'de burulma ve yumuşak kat düzensizliğini denetler | Öteki düzensizlikleri, Eurocode'da da düzenlilik koşullarını denetlemez |
| Donatıyı üç boyutlu gösterir; metrajı ve büküm listesini çıkarır | Perdede burulmayı ve çapraz donatılı bağ kirişini hesaplamaz |
| Kiriş, döşeme, merdiven, balkon ve asmolende çatlama, sünme ve rötreyle sehimi, kirişte burulma donatısını hesaplar | Radye ve bağ kirişinde sehim hesaplamaz |
| Kiriş, döşeme, merdiven, balkon, asmolen ve istinat duvarında çatlak genişliğini hesaplar (TS 500 13.3, EN 1992-1-1 7.3.4) | Temel, radye, kazık başlığı, kolon ve perdede çatlak genişliği hesaplamaz; ACI genişliği sınırlamadığı için orada yalnız kestirim verir |
| 12 metrelik çubukları en az fireyle böler, artıkları stoğa alır | ABD birimleri ve inç çubuk kullanmaz; ACI seçiliyken de SI birimleri ve metrik çaplar geçerlidir |
| DXF çizim, Excel metraj ve yazdırılabilir hesap raporu verir | DWG, DXF ve PDF okumaz; DXF'i yalnız yazar |

Tam liste: [Kapsam dışında kalanlar](KULLANIM.md#kapsam-dışında-kalanlar).

## Ekranlar

| | |
|---|---|
| ![Kolon denetimi, sağlanmayan beş madde](belgeler/denetim.webp) | ![Donatı öner penceresi, kirişin bugünkü ve önerilen donatısı](belgeler/oner.webp) |
| Etriye aralığı 20 cm yapılınca sağlanmayan maddeler | Donatı öner: yetmeyen kiriş donatısı yerine denetimden geçen en hafifi |
| ![Kutu kesitli perdenin üç boyutlu donatısı](belgeler/perde.webp) | ![I kesitli perdenin üç boyutlu donatısı](belgeler/perde-i.webp) |
| Kutu kesitli çekirdek perdesinin donatısı | I kesitli perde, tek kesit olarak çözülür; burada bir madde sağlanmıyor |
| ![Kuvvet tablosu alma penceresi](belgeler/kuvvet.webp) | ![Kesim planı](belgeler/kesim.webp) |
| Çözüm programından alınan kuvvetler, yazılmadan önce | Pozlar birlikte kesilince 16,67 ton yerine 14,73 ton sipariş |
| ![Kiriş hattında moment ve kesme zarfı](belgeler/kiris-hatti.webp) | ![Kolonun AutoCAD çizimi](belgeler/dxf.webp) |
| Kiriş hattı: iki açıklığın moment ve kesme zarfı | DXF çıktısı: boykesit, kesit, donatı çizelgesi |

## Hesaba ne kadar güvenilir?

- **Yayımlanmış 83 çözümlü örnek** AzFire ile yeniden hesaplandı: TBDY ve TS 500 için 31, ACI 318 için 24, Eurocode için 28. 550 sonucun 482 tanesi kaynakla en çok %2 farkla aynı. Kalan 68 sonuçta fark var ve nedeni satırında yazıyor. Karşılaştırma programın **Yönetmelik** sayfasındadır; her açılışta yeniden hesaplanır.
- **ACI ve Eurocode** örnekleri en çok kesit dayanımını, kesmeyi, zımbalamayı, sargıyı, burulmayı, sehimi ve deprem yükünü sınar; düğüm, radye ve bağ kirişi için yayımlanmış örnek bulunmadı. Bu iki seçenek TBDY kadar uzun denenmedi; ilk projelerinizde sonuçları kendi programınızla karşılaştırın.
- **Yük birleşimleri** yönetmelik metnindeki katsayılarla kuruldu; yayımlanmış örnekle yalnız bir düşey yük birleşimi (ACI, 1,2D + 1,6L) karşılaştırılabildi.
- **Merdiven, balkon, kısa konsol ve asmolen** üç yönetmelikte de yayımlanmış örneklerle karşılaştırıldı. Ucunda korkuluk yükü olan balkonun donatısını veren örnek bulunamadı; orada yalnız moment ve kesme karşılaştırıldı.
- **Kiriş hattı** üç yönetmelikte altı yayımlanmış örnekle, **çatlak genişliği** beş örnekle karşılaştırıldı.
- **Önerilen donatı** ayrı bir formülden çıkmaz; her deneme aynı denetimden geçer. Bulunan, denenen çap ve aralıklar içindeki en hafif sonuçtur.
- **İstinat duvarı ve kazıklı temel** 18 yayımlanmış örnekle karşılaştırıldı; yedisi su basıncı, toptan göçme ve oturma içindir. TS 500 kazık başlığı, TBDY istinat duvarının donatısı, ACI 318-19 kazık başlığı, ASCE 7 ve EN 1998-5 ile depremli konsol duvar için yayımlanmış örnek bulunamadı.
- **T, I ve kutu perde:** taşıma gücü, bağımsız bir lif çözümüyle karşılaştırılır.
- **Altı katlı bir bina** (99 eleman) deprem yükünden kesim planına kadar girildi. Kaynak bir ODTÜ yüksek lisans tezi; farklar ve kabuller [kılavuzda](KULLANIM.md#doğrulama) yazılı.
- **242 otomatik test** her değişiklikte çalışır.

Bunlar programın hatasız olduğunu göstermez. Bağımsız bir kurum ya da meslek odası denetimi yapılmadı. Bir sonucu yanlış bulursanız [hesap hatası bildirin](https://github.com/auncivilengineer-blip/AzFire/issues/new/choose).

## Katkı

Kod bilmeniz gerekmez: kaynağı belli bir çözümlü örnek göndermek de programı iyileştirir. Başlangıç için [CONTRIBUTING.md](CONTRIBUTING.md).

Sırada olabilecek işler:

- ACI ve Eurocode için düğüm, radye ve bağ kirişi örnekleri
- Eurocode ülke ekleri
- A2, A3, B1 ve B3 düzensizlikleri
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
