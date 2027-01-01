# Katkı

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
| `src/motor/tipler` | Her eleman türü bir dosya: alanlar, denetim, donatı |
| `src/cikti` | Rapor, Excel, DXF |
| `src/ui`, `src/sayfa` | Arayüz (Preact) ve 3B görünüş (three.js) |
| `test` | `node --test` ile çalışan testler |

Yeni eleman türü için `src/motor/tipler/bagkirisi.js` en kısa örnektir. Dosya `varsayilan`, `alanlar`, `uret`, `denetle` ve `etiket` verir; 3B görünüş, metraj, kesim planı, rapor ve DXF bunlardan çıkar. Yeni türü `src/motor/eleman.js` içindeki `TIP` listesine ekleyin.

## Kurallar

- Her denetim satırı dayandığı maddeyi yazar. Yürürlükte olmayan taslak metin dayanak alınmaz.
- Hesap değişikliği testle gelir. Testte programın kendi çıktısı değil, elle hesap, yayımlanmış örnek ya da bağımsız bir yöntem karşılaştırılır.
- Girilmeyen veri "uygun" sayılmaz; satır "veri eksik" der.
- Kapsam dışında kalan bir durum varsa program bunu söyler.
- Yayımlanmış bir kaynaktan yalnız sayıları alın ve kaynağı gösterin; metni ve çizimleri kopyalamayın.

Gönderdiğiniz katkı [MIT lisansı](LICENSE) ile paylaşılır.
