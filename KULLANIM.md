# AzFire kullanım kılavuzu

AzFire betonarme elemanı ölçülerinden kurar. Aynı veriden TBDY 2018 ve TS 500 denetimini, üç boyutlu donatıyı, metrajı, kesim planını ve hesap raporunu çıkarır.

## Nasıl açılır

| Ne | Nerede | Ne zaman |
|---|---|---|
| Tek dosya | `AzFire.html`, çift tıklayın | İnternetsiz bilgisayar, USB bellek |
| Site | `site/` klasörü | Alan adınızda yayımlamak için |

`site/` klasörünün içindekileri herhangi bir statik barındırmaya olduğu gibi yükleyin. Sunucu programı ya da veri tabanı gerekmez. Adres `https` ise program ilk açılıştan sonra internetsiz de çalışır ve telefona uygulama gibi eklenebilir.

Proje yalnız kullanılan tarayıcıda saklanır, hiçbir yere gönderilmez. Tarayıcı verisi silinirse proje de gider; iş sonunda **Dosya > Dosyaya kaydet** ile `.azfire.json` dosyasını alın.

Denemek için **Dosya** altında iki hazır proje var: **Örnek proje** (on elemanlı küçük konut) ve **Örnek bina** (altı kat, radyeden çatıya 99 eleman).

## Çalışma sırası

1. **Ayarlar:** beton, çelik, süneklik düzeyi, çubuk boyu.
2. **Deprem:** AFAD haritasından aldığınız SS ve S1, zemin sınıfı, taşıyıcı sistem, kat ağırlıkları. X ve Y için ayrı periyot ve kat ötelemesi girilir, sayfanın üstünden yön seçilir. Deprem tasarım sınıfı elemanlara buradan geçer.
3. **Elemanlar:** ölçü, donatı ve iç kuvvetler. Her denetim satırına tıklayınca madde numarası ve hesabın yolu açılır.
4. **Donatı:** elemanlardan gelen pozlar. Merdiven, istinat duvarı gibi parçaları elle ya da Excel'den ekleyin.
5. **Kesim:** planı alın, föyü demirciye, etiketleri demetlere verin. Kesilince **Kesildi olarak işle** deyin; artıklar stoğa girer ve sonraki planda kullanılır.
6. **Rapor:** bölümleri seçip yazdırın ya da PDF kaydedin. Döşeme, radye ve temelin alt ve üst donatı planları da basılır.
7. **AutoCAD (DXF):** eleman sayfasındaki **DXF** düğmesi o elemanı, Rapor sayfasındaki **AutoCAD çizimleri** düğmesi bütün projeyi çizer.

## Eleman türleri

Tekil temel, radye, bağ kirişi, kolon (dikdörtgen ve daire), perde, kollu perde (L ve U kesit), kiriş, döşeme, kolon–kiriş birleşimi.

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
| Kollu perde | **Kesit: L ya da U** | Asansör ve merdiven çekirdeği tek parça çözülür. İç kuvvetler bütün kesit için ve kesitin ağırlık merkezine göre girilir |
| Deprem | **u₁ ve u₂** | Katın iki kenarındaki yerdeğiştirme. Burulma düzensizliği (A1) ve yumuşak kat (B2) buradan denetlenir; gerekiyorsa ek dışmerkezlik katsayısı Dbi verilir |

## AutoCAD çizimi (DXF)

DXF dosyasını AutoCAD ve DXF açan öteki CAD programları okur. Çizim gerçek ölçüdedir, 1 çizim birimi = 1 cm.

| Katman | İçinde |
|---|---|
| `BETON`, `BETON_KOMSU` | Elemanın kalıbı; mesnet, komşu kiriş ve döşeme |
| `DON_BOYUNA`, `DON_ILAVE`, `DON_GOVDE`, `DON_FILIZ`, `DON_MONTAJ` | Boyuna donatı, türüne göre |
| `DON_ETRIYE`, `DON_CIROZ`, `DON_YATAY` | Etriye, çiroz, perde yatay donatısı |
| `DON_KOMSU` | Komşu elemandan gelen çubuk, kesikli |
| `DON_PLAN_HEPSI` | Plandaki bütün çubuklar; kapatınca yalnız poz yazılı çubuklar kalır |
| `OLCU`, `YAZI`, `BASLIK`, `CIZELGE` | Ölçü çizgileri, yazılar, donatı çizelgesi |

Ölçüler çizgi ve yazı olarak konur, AutoCAD ölçü nesnesi değildir. DXF okunmaz, yalnız yazılır.

## Hesabın dayanağı

- **TBDY 2018**, Resmî Gazete 18.03.2018, 30364 mükerrer: Bölüm 2–4, 7 ve 16'nın ilgili maddeleri. [Metin](https://www.resmigazete.gov.tr/eskiler/2018/03/20180318M1-2-1.pdf)
- **TS 500**, Şubat 2000. [Madde 3.4 değişikliği](https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2015N29240P8), Resmî Gazete 18.01.2015, 29240.
- **AFAD Türkiye Deprem Tehlike Haritası:** [tdth.afad.gov.tr](https://tdth.afad.gov.tr). Değerleri siz girersiniz.
- TBDY uygulama esaslarına ilişkin tebliğ taslağı Resmî Gazete'de yayımlanmadığı için **kullanılmadı**. [İMO duyurusu](https://www.imo.org.tr/TR,215032/sosyal-mecralarda-yer-alan-yeni-tbdy-tebligi-hakkinda-duyuru.html)

Projenizde hangi maddelerin uygulandığı programın **Yönetmelik** sayfasında, eleman adlarıyla listelenir.

## Kabuller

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

Program, internette yayımlanmış 13 örnekle karşılaştırıldı. Karşılaştırma **Yönetmelik** sayfasındaki **Doğrulama** bölümünde her açılışta yeniden hesaplanır; satırlar kaynak değerini, AzFire değerini ve farkı gösterir. Yöntem farkı olan satırlarda nedeni yazar.

| Örnek | Kaynak |
|---|---|
| Bütün bina: 6 kat, çekirdek perdeli çerçeve | [ODTÜ yüksek lisans tezi, İ. Asgarov](https://open.metu.edu.tr/bitstream/handle/11511/101202/THESIS%20PRINT%20v4.pdf) |
| Eşdeğer deprem yükü, birleşim kesmesi, tekil temel | Prota tasarım kılavuzları |
| Kolon, iki kiriş, perde, döşeme zımbalaması, radye | ideCAD yardım sayfaları |
| Eşdeğer deprem yükü, tekil temel | yapidan.com |
| Tekil temel | insapedia.com |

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

Kaynakta temel yoktur. Radyenin ölçüsü, zemin değerleri (ks = 30.000 kN/m³, qt = 300 kPa) ve iç kuvvetleri bu deneme için kabul edildi. Elemanların iç kuvvetleri de AzFire'dan değil, deneme için ayrıca yapılan çözümlemeden girildi.

## Kapsam dışında kalanlar

- Taşıyıcı sistemin üç boyutlu çözümlemesi. İç kuvvetleri kendi çözüm programınızdan girersiniz.
- A2, A3, B1 ve B3 türü düzensizlikler. Burulma (A1) ve yumuşak kat (B2) denetlenir.
- T, I ve kutu kesitli perdenin tek kesit olarak çözümü; perdede burulma momenti.
- Yüksek binalar, yalıtımlı binalar, önüretimli ve öngermeli sistemler.
- Kazıklı temel, şev, istinat duvarı ve sıvılaşma hesabı.
- Merdiven, konsol, kısa konsol, asmolen döşeme; burulma donatısı ve sehim hesabı.
- Mevcut binaların değerlendirilmesi ve güçlendirme.
- DWG, DXF ve PDF okuma.

AzFire proje müellifinin denetiminin yerine geçmez. Sonuçları denetlemek ve imzalamak müellifin işidir.

## Kaynaktan derleme

```powershell
npm install
```

```powershell
npm run build
```

`npm run build` hem `site/` klasörünü hem `AzFire.html` dosyasını yeniler. `npm test` hesap testlerini çalıştırır.
