# AzFire

Betonarme elemanın ölçülerini, donatısını ve iç kuvvetlerini girersiniz. AzFire bunları TBDY 2018 ve TS 500'e göre madde madde denetler, donatıyı üç boyutlu kurar, metrajı, kesim planını, AutoCAD çizimini ve hesap raporunu çıkarır. Tarayıcıda çalışır; üyelik, sunucu ve kurulum istemez.

[![AzFire tanıtım videosu, 84 saniye](belgeler/tanitim.webp)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4)

[**Tarayıcıda aç**](https://auncivilengineer-blip.github.io/AzFire/) · [Programı indir (AzFire.html)](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) · [84 saniyelik videoyu izle](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire-tanitim.mp4) · [Kullanım kılavuzu](KULLANIM.md) · [English](#english)

> **AzFire taşıyıcı sistem çözümlemesi yapmaz.** İç kuvvetleri kendi çözüm programınızdan girersiniz. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.

## Hemen deneyin

1. [AzFire.html](https://github.com/auncivilengineer-blip/AzFire/releases/latest/download/AzFire.html) dosyasını indirip çift tıklayın. İnternet gerekmez.
2. **Örnek projeyi aç** deyin ya da **Dosya** altından altı katlı örnek binayı açın.
3. Bir kolonun etriye aralığını değiştirin; sağlanmayan maddeler hemen listelenir.

Projeniz yalnız kullandığınız tarayıcıda saklanır, hiçbir yere gönderilmez. İş sonunda **Dosya > Dosyaya kaydet** ile yedeğini alın.

## Ne yapar, ne yapmaz

| Yapar | Yapmaz |
|---|---|
| Tekil temel, radye, bağ kirişi, kolon, perde, L ve U kollu perde, kiriş, döşeme ve kolon–kiriş birleşimini denetler | Taşıyıcı sistemi üç boyutlu çözmez |
| Her satırda madde numarasını, sınırı ve hesabın yolunu gösterir | Merdiven, konsol, asmolen, istinat duvarı ve kazık hesabı yapmaz |
| Eşdeğer deprem yükünü, göreli kat ötelemesini, burulma (A1) ve yumuşak kat (B2) düzensizliğini hesaplar | A2, A3, B1 ve B3 düzensizliklerini denetlemez |
| Donatıyı üç boyutlu gösterir; metrajı ve büküm listesini çıkarır | Sehim hesabı ve burulma donatısı hesabı yapmaz |
| 12 metrelik çubukları en az fireyle böler, artıkları stoğa alır | T, I ve kutu perdeyi tek kesit olarak çözmez |
| DXF çizim, Excel metraj ve yazdırılabilir hesap raporu verir | DWG, DXF ve PDF okumaz; DXF'i yalnız yazar |

Tam liste: [Kapsam dışında kalanlar](KULLANIM.md#kapsam-dışında-kalanlar).

## Ekranlar

| | |
|---|---|
| ![Kolon denetimi, sağlanmayan beş madde](belgeler/denetim.webp) | ![U kesitli perdenin üç boyutlu donatısı](belgeler/perde.webp) |
| Etriye aralığı 20 cm yapılınca sağlanmayan maddeler | U kesitli çekirdek perdesinin donatısı |
| ![Kesim planı](belgeler/kesim.webp) | ![Kolonun AutoCAD çizimi](belgeler/dxf.webp) |
| Pozlar birlikte kesilince 15,52 ton yerine 13,80 ton sipariş | DXF çıktısı: boykesit, kesit, donatı çizelgesi |

## Hesaba ne kadar güvenilir?

- **Yayımlanmış 13 örnek** AzFire ile yeniden hesaplandı. 63 sonucun 55 tanesi kaynakla en çok %1,5 farkla aynı; kalanlarda yöntem farkı var ve nedeni satırında yazıyor. Karşılaştırmayı programın **Yönetmelik** sayfasında görebilirsiniz; her açılışta yeniden hesaplanır.
- **Altı katlı bir bina** (99 eleman) deprem yükünden kesim planına kadar girildi. Kaynak bir ODTÜ yüksek lisans tezi; farklar ve kabuller [kılavuzda](KULLANIM.md#doğrulama) yazılı.
- **67 otomatik test** her değişiklikte çalışır.

Bunlar programın hatasız olduğunu göstermez. Bağımsız bir kurum ya da meslek odası denetimi yapılmadı. Bir sonucu yanlış bulursanız [hesap hatası bildirin](https://github.com/auncivilengineer-blip/AzFire/issues/new/choose).

## Katkı

Kod bilmeniz gerekmez: kaynağı belli bir çözümlü örnek göndermek de programı iyileştirir. Başlangıç için [CONTRIBUTING.md](CONTRIBUTING.md).

Sırada olabilecek işler:

- T, I ve kutu perdenin tek kesit olarak çözümü
- A2, A3, B1 ve B3 düzensizlikleri
- Merdiven ve konsol elemanları
- Sehim hesabı
- Çözüm programlarından iç kuvvet tablosu alma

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

## English

AzFire checks reinforced concrete members against the Turkish seismic code (TBDY 2018) and TS 500. Enter the dimensions, reinforcement and internal forces; it reports every clause with its limit and calculation, builds the rebar in 3D, and produces the bar schedule, a cutting plan with the least waste, DXF drawings and a printable report. It runs in the browser from a single HTML file, offline, with no account.

It does **not** perform structural analysis: you bring the internal forces from your own analysis software. Results must be reviewed by the engineer of record. The interface is in Turkish. Contributions are welcome, including published worked examples.
