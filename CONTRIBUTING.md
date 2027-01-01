# Katkı

*English: issues and pull requests in English are welcome. The source is in Turkish; English text lives in `dil/en`. Published worked examples for ACI 318-19 or Eurocode 2/8 help most.*

Hata bildirimi, elle çözülmüş örnek, düzeltme ve yeni eleman türü gibi her katkı işe yarar. Kod yazmanız gerekmez: yayımlanmış bir örnek çözümü kaynağıyla göndermek de katkıdır.

## Hesap hatası bildirirken

Madde numarasını, girdiğiniz değerleri, AzFire'ın bulduğunu ve sizce doğru olanı yazın. Elle hesap ya da kaynak ekleyin. Gönderdiğiniz dosyada müşteri adı gibi bilgiler varsa önce silin; sorun kayıtları herkese açıktır.

## Kurulum

Node.js 22 ya da üstü gerekir.

```sh
npm install
npm run dev     # geliştirme sunucusu
npm test        # hesap testleri
npm run build   # site/ ve AzFire.html
```

## Kod düzeni

| Klasör | İçinde |
|---|---|
| `src/motor` | Hesap. Tarayıcıya bağlı değildir, Node ile tek başına çalışır |
| `src/motor/tipler` | Her eleman türü bir dosya: alanlar, TBDY denetimi, donatı |
| `src/motor/aci`, `src/motor/ec` | Aynı elemanların ACI 318 / ASCE 7 ve Eurocode denetimleri |
| `src/motor/kural.js`, `belge.js` | Yönetmelik listesi, süneklik sınıfları, dayanak ve kapsam metinleri |
| `src/motor/kuvvet.js` | Kuvvet tablosunu okuma ve elemanlarla eşleştirme |
| `src/cikti` | Rapor, Excel, DXF |
| `src/ui`, `src/sayfa` | Arayüz (Preact) ve 3B görünüş (three.js) |
| `dil/en` | İngilizce sözlükler; anahtar, kaynaktaki Türkçe metnin kendisidir |
| `test` | `node --test` ile çalışan testler |

Yeni eleman türü için `src/motor/tipler/bagkirisi.js` en kısa örnektir. Dosya `varsayilan`, `alanlar`, `uret`, `denetle` ve `etiket` verir; 3B görünüş, metraj, kesim planı, rapor ve DXF bunlardan çıkar. Yeni türü `src/motor/eleman.js` içindeki `TIP` listesine ekleyin.

Arayüze ya da rapora yeni bir Türkçe metin eklerseniz `dil/en` altındaki sözlüklerden birine İngilizcesini de yazın; eksikse `npm test` metni ve satırını gösterir.

## Kurallar

- Her denetim satırı dayandığı maddeyi yazar; yönetmelikler birbirine karıştırılmaz. Yürürlükte olmayan taslak metin dayanak alınmaz.
- Hesap değişikliği testle gelir. Testte programın kendi çıktısı değil, elle hesap, yayımlanmış örnek ya da bağımsız bir yöntem karşılaştırılır.
- Girilmeyen veri "uygun" sayılmaz; satır "veri eksik" der.
- Kapsam dışında kalan bir durum varsa program bunu söyler.
- Yayımlanmış bir kaynaktan yalnız sayıları alın ve kaynağı gösterin; metni ve çizimleri kopyalamayın.

Gönderdiğiniz katkı [MIT lisansı](LICENSE) ile paylaşılır.
