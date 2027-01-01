# AzFire

**Türkçe** · [English](README.en.md)

Betonarme elemanın ölçülerini, donatısını ve iç kuvvetlerini girersiniz. AzFire bunları seçtiğiniz yönetmeliğe göre madde madde denetler, donatıyı üç boyutlu kurar, metrajı, kesim planını, AutoCAD çizimini ve hesap raporunu çıkarır. Tarayıcıda çalışır; üyelik, sunucu ve kurulum istemez.

| Yönetmelik seçeneği | Deprem bölümü |
|---|---|
| TBDY 2018 + TS 500 | Süneklik düzeyi yüksek ve sınırlı |
| ACI 318-19 + ASCE 7-16 | Special, Intermediate, Ordinary |
| Eurocode 2 + Eurocode 8 (birinci kuşak, önerilen değerler) | DCH, DCM, DCL |

Arayüz, rapor, Excel ve DXF Türkçe ya da İngilizce çıkar; dil yönetmelikten bağımsız seçilir.

[![AzFire tanıtım videosu, 84 saniye](belgeler/tanitim.webp)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4)

[**Tarayıcıda aç**](https://auncivilengineer-blip.github.io/AzFire/) · [Programı indir (AzFire.html)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) · [84 saniyelik videoyu izle](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4) · [Kullanım kılavuzu](KULLANIM.md)

Video 2.1 sürümüyle çekildi; yönetmelik seçimi, İngilizce, kuvvet tablosu ve yeni perde kesitleri sonradan eklendi.

> **AzFire taşıyıcı sistem çözümlemesi yapmaz.** İç kuvvetleri kendi çözüm programınızdan girersiniz. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.

## Hemen deneyin

1. [auncivilengineer-blip.github.io/AzFire](https://auncivilengineer-blip.github.io/AzFire/) adresini açın. İnternetsiz çalışmak için [AzFire.html](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) dosyasını indirip çift tıklayın.
2. **Örnek projeyi aç** deyin ya da **Dosya** altından altı katlı örnek binayı açın.
3. Yönetmeliği **Ayarlar** sayfasından seçin.
4. Bir kolonun etriye aralığını değiştirin; sağlanmayan maddeler hemen listelenir.

Projeniz yalnız kullandığınız tarayıcıda saklanır, hiçbir yere gönderilmez. İş sonunda **Dosya > Dosyaya kaydet** ile yedeğini alın.

## Ne yapar, ne yapmaz

| Yapar | Yapmaz |
|---|---|
| Tekil temel, radye, bağ kirişi, kolon, perde, kollu perde (L, U, T, I ve kutu), kiriş, döşeme ve kolon–kiriş birleşimini denetler | Taşıyıcı sistemi üç boyutlu çözmez |
| ETABS, SAP2000 ya da başka bir programın iç kuvvet tablosunu Excel'den veya kopyala-yapıştır ile alır | Yük birleşimlerini kurmaz; birleşik kuvvetleri siz getirirsiniz |
| Her satırda madde numarasını, sınırı ve hesabın yolunu gösterir | Merdiven, konsol, asmolen, istinat duvarı ve kazık hesabı yapmaz |
| Eşdeğer deprem yükünü ve göreli kat ötelemesini hesaplar; TBDY ve ASCE 7'de burulma ve yumuşak kat düzensizliğini denetler | Öteki düzensizlikleri, Eurocode'da da düzenlilik koşullarını denetlemez |
| Donatıyı üç boyutlu gösterir; metrajı ve büküm listesini çıkarır | Sehim hesabı ve burulma donatısı hesabı yapmaz |
| 12 metrelik çubukları en az fireyle böler, artıkları stoğa alır | ABD birimleri ve inç çubuk kullanmaz; ACI seçiliyken de SI birimleri ve metrik çaplar geçerlidir |
| DXF çizim, Excel metraj ve yazdırılabilir hesap raporu verir | DWG, DXF ve PDF okumaz; DXF'i yalnız yazar |

Tam liste: [Kapsam dışında kalanlar](KULLANIM.md#kapsam-dışında-kalanlar).

## Ekranlar

| | |
|---|---|
| ![Kolon denetimi, sağlanmayan beş madde](belgeler/denetim.webp) | ![U kesitli perdenin üç boyutlu donatısı](belgeler/perde.webp) |
| Etriye aralığı 20 cm yapılınca sağlanmayan maddeler | U kesitli çekirdek perdesinin donatısı |
| ![I kesitli perdenin üç boyutlu donatısı](belgeler/perde-i.webp) | ![Kuvvet tablosu alma penceresi](belgeler/kuvvet.webp) |
| I kesitli perde, tek kesit olarak çözülür | Çözüm programından alınan kuvvetler, yazılmadan önce |
| ![Kesim planı](belgeler/kesim.webp) | ![Kolonun AutoCAD çizimi](belgeler/dxf.webp) |
| Pozlar birlikte kesilince 15,52 ton yerine 13,80 ton sipariş | DXF çıktısı: boykesit, kesit, donatı çizelgesi |

## Hesaba ne kadar güvenilir?

- **Yayımlanmış 26 çözümlü örnek** AzFire ile yeniden hesaplandı: TBDY ve TS 500 için 13, ACI 318 için 6, Eurocode için 7. 155 sonucun 133 tanesi kaynakla en çok %1,6 farkla aynı. Kalan 22 sonuçta fark var ve nedeni satırında yazıyor. Karşılaştırma programın **Yönetmelik** sayfasındadır; her açılışta yeniden hesaplanır.
- **ACI ve Eurocode** örnekleri en çok kesit dayanımını, kesmeyi, zımbalamayı, sargıyı ve deprem yükünü sınar; düğüm, radye ve bağ kirişi için yayımlanmış örnek bulunmadı. Bu iki seçenek TBDY kadar uzun denenmedi; ilk projelerinizde sonuçları kendi programınızla karşılaştırın.
- **T, I ve kutu perde:** taşıma gücü, bağımsız bir lif çözümüyle karşılaştırılır.
- **Altı katlı bir bina** (99 eleman) deprem yükünden kesim planına kadar girildi. Kaynak bir ODTÜ yüksek lisans tezi; farklar ve kabuller [kılavuzda](KULLANIM.md#doğrulama) yazılı.
- **116 otomatik test** her değişiklikte çalışır.

Bunlar programın hatasız olduğunu göstermez. Bağımsız bir kurum ya da meslek odası denetimi yapılmadı. Bir sonucu yanlış bulursanız [hesap hatası bildirin](https://github.com/auncivilengineer-blip/AzFire/issues/new/choose).

## Katkı

Kod bilmeniz gerekmez: kaynağı belli bir çözümlü örnek göndermek de programı iyileştirir. Başlangıç için [CONTRIBUTING.md](CONTRIBUTING.md).

Sırada olabilecek işler:

- ACI ve Eurocode için düğüm, radye ve bağ kirişi örnekleri
- Eurocode ülke ekleri
- A2, A3, B1 ve B3 düzensizlikleri
- Merdiven ve konsol elemanları
- Sehim hesabı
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
