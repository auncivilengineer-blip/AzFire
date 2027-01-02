/* Yönetmeliğe göre değişen metinler: dayanak belgeler, kapsam dışı kalanlar, sayfa ve çıktı başlıkları */
import { kod } from './kural.js';

const ORTAK_DIS = ['yüksek binalar, yalıtımlı binalar, önüretimli ve öngermeli sistemler', 'duvarsız şev, temel, radye ve kazıkta oturma, sıvılaşma; kazıklarda zeminin eğmesi (kinematik etkileşim)', 'dönel ve konsol basamaklı merdiven, iki doğrultuda dişli (kaset) döşeme', 'yük birleşimlerinde hareketli yük azaltması, toprak ve sıcaklık yükleri', 'temel, radye, kazık başlığı, bağ kirişi, kolon ve perdede çatlak genişliği', 'mevcut binaların değerlendirilmesi ve güçlendirme'];
/* Üç boyutlu çözümün kapsamı dışında kalanlar: rapor, Bina ve Yönetmelik sayfaları */
const SINIR = ['kirişsiz döşemeli ve eğik elemanlı binalar', 'rijit diyafram sayılamayan döşemeler', 'hareketli yükün elverişsiz dağılımı (dama yüklemesi) ve yapım aşamaları', 'zemin-yapı etkileşimi, doğrusal olmayan hesap'];
export const BINA_SINIR = { tr: ['rijit bodrumlu binada iki aşamalı hesap (TBDY 4.7.5)', ...SINIR, 'düşey deprem için ayrı hesap (TBDY 4.4.3.1)'], aci: [...SINIR, 'düşey deprem için ayrı hesap (ASCE 7 11.9)'], ec: [...SINIR, 'düşey deprem için ayrı hesap (EN 1998-1 4.3.3.5.2)'] };
const COZUM = k => `üç boyutlu bina çözümünde ${BINA_SINIR[k].join(', ')}`;
const BELGE = {
  tr: {
    dayanak: [
      ['TBDY 2018', 'Türkiye Bina Deprem Yönetmeliği', 'Resmî Gazete 18.03.2018, 30364 mükerrer. 1 Ocak 2019’dan beri yürürlükte.', 'Bölüm 2–4, 7 ve 16’nın ilgili maddeleri uygulanır.', 'https://www.resmigazete.gov.tr/eskiler/2018/03/20180318M1-2-1.pdf', 'Metni aç'],
      ['TS 500', 'Betonarme yapıların tasarım ve yapım kuralları', 'Şubat 2000. Madde 3.4 değişikliği 18.01.2015 tarihli 29240 sayılı Resmî Gazete’de.', 'Kesit hesabı, kesme, zımbalama, kenetlenme, donatı yerleşimi.', 'https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2015N29240P8', 'Değişikliği aç'],
      ['AFAD', 'Türkiye Deprem Tehlike Haritası', 'SS ve S1 değerlerinin resmî kaynağı.', 'Değerleri siz girersiniz, program haritaya bağlanmaz.', 'https://tdth.afad.gov.tr', 'Haritayı aç'],
      ['ÇŞB', 'Birim fiyat pozları 15.160.1003 ve 15.160.1004', 'Ø8–Ø12 ve Ø14–Ø28 nervürlü çelik.', 'Metrajdaki ağırlık gruplaması buna göredir; fiyatı siz girersiniz.', '', '']
    ],
    dis: [COZUM('tr'), 'bina planı çizilmemişse A2, A3, B1 ve B3 türü düzensizlikler', 'perdede burulma momenti', ...ORTAK_DIS],
    on: ['TBDY ', 'TS 500 '], sekme: [['tbdy', 'TBDY', 'TBDY'], ['ts', 'TS 500', 'TS']],
    giris: 'Yürürlükteki metinler esas alındı. Taslak hâlindeki uygulama esasları Resmî Gazete’de yayımlanmadığı için kullanılmadı.',
    rapor: 'Türkiye Bina Deprem Yönetmeliği (TBDY 2018, Resmî Gazete 18.03.2018, 30364 mükerrer) ve TS 500 (Şubat 2000).',
    deprem: 'Tasarım spektrumu, sınıflar, eşdeğer deprem yükü ve göreli ötelemeler, TBDY 2018 Bölüm 2–4.', excelDeprem: 'Tasarım spektrumu ve eşdeğer deprem yükü (TBDY 2018)', uyum: 'TBDY Tablo 4.1',
    depB: 'Deprem yükü AFAD değerlerinden kurulur', depP: 'SS, S1 ve zemin sınıfını girin. Tasarım spektrumu, deprem tasarım sınıfı, eşdeğer deprem yükü ve göreli kat ötelemesi TBDY Bölüm 2–4’e göre hesaplanır; sınıf bütün elemanlara geçer.',
    kenet: 'TS 500 9.1.2', boyuna: 'TS 500 9.1.3: en az 6φ', etriye: 'TBDY 7.2.8: en az 5φ', alfa1: 'α1 = 1 + 0,5r; hepsi eklenirse 1,5', sem: { Md: 'Md', Mr: 'Mr', Ve: 'Ve', Vr: 'Vr', Nd: 'Nd', Nr: 'Nr', Vp: 'Vpd', Vpr: 'Vpr', qo: 'qo', qt: 'qt', gV: 'τpd', gR: 'fctd' }, kahr: { bin: 'TBDY 7.3.3.1', sar: 'TBDY 7.3.4.1', dos: 'TS 500 11.4', kir: 'TBDY 7.4.4' }
  },
  aci: {
    dayanak: [
      ['ACI 318-19', 'Betonarme yapılar için yapı yönetmeliği koşulları', 'Metrik sürümü ACI 318M-19. Formüllerin SI karşılıkları kullanılır.', 'Kesit hesabı, kesme, zımbalama, kenetlenme ve Bölüm 18’deki deprem kuralları.', 'https://www.concrete.org', 'ACI sayfası'],
      ['ASCE/SEI 7-16', 'Yapılar için en küçük tasarım yükleri', 'Ek 1 ile birlikte; zemin katsayıları Tablo 11.4-1 ve 11.4-2’den.', 'Bölüm 11 ve 12: tasarım spektrumu, SDC, eşdeğer yatay kuvvet, öteleme.', 'https://ascehazardtool.org', 'Tehlike aracını aç'],
      ['IBC 2018', 'Uluslararası Yapı Yönetmeliği', 'ASCE 7-16 ile birlikte kullanılan baskı.', 'İstinat duvarında güvenlik katsayıları (1807.2), kazıkta taşıma gücü ve yerleşim (1810).', 'https://codes.iccsafe.org/content/IBC2018P6', 'Metni aç'],
      ['ASTM A615, A706', 'Nervürlü donatı çelikleri', 'Grade 420, 500 ve 550 tanımlı.', 'Metrik çubuk çapları (Ø8–Ø32) kullanılır; inç çaplar yoktur.', '', '']
    ],
    dis: [COZUM('aci'), 'kütle, düşey geometri ve zayıf kat düzensizlikleri (ASCE 7 Tablo 12.3-2)', 'perdede burulma momenti, düzlem dışı moment, çapraz donatılı bağ kirişleri ve düşey perde parçaları (18.10.8)', 'kat ölçeğinde ikinci mertebe (6.6.4.6): kolon büyütmesi tek kolonla yapılır', 'deprem çerçevesine katılmayan elemanların kuralları (18.14), döşeme diyaframı (18.12)', 'temelin kaldırma kuvveti için üst donatısı ve kolon uçlarındaki Ω0’lı aktarma (18.13.2.4, 18.13.2.5), süreksiz perde altındaki kolonlar (18.7.5.6), düğüm ve çapraz donatılı kirişte azaltılmış φ’nin diğer elemanlara etkisi (21.2.4.3)', 'ön germe, hafif beton, inç çubuklar ve ABD birimleri', ...ORTAK_DIS],
    on: ['ACI 318 ', 'ASCE 7 ', 'IBC '], sekme: [['aci', 'ACI 318', 'ACI'], ['asce', 'ASCE 7', 'ASCE'], ['ibc', 'IBC', 'IBC']],
    giris: 'ACI 318-19 ve ASCE 7-16 esas alındı. Yerel yönetmeliğinizin (IBC, SBC ve benzeri) değiştirdiği maddeleri siz denetleyin.',
    rapor: 'ACI 318-19 (SI karşılıklarıyla) ve ASCE/SEI 7-16; istinat duvarı ve kazıkta IBC 2018.',
    deprem: 'Tasarım spektrumu, deprem tasarım kategorisi, eşdeğer yatay kuvvet ve kat ötelemeleri, ASCE 7-16 Bölüm 11 ve 12.', excelDeprem: 'Tasarım spektrumu ve eşdeğer yatay kuvvet (ASCE 7-16)', uyum: 'ASCE 7 Tablo 12.2-1',
    depB: 'Deprem yükü SS ve S1’den kurulur', depP: 'SS, S1, zemin sınıfı ve risk kategorisini girin. Tasarım spektrumu, SDC, Cs, kat kuvvetleri ve öteleme ASCE 7-16 Bölüm 11 ve 12’ye göre hesaplanır; SDC ve SDS bütün elemanlara geçer.',
    kenet: 'ACI 318 25.4.2', boyuna: 'ACI 318 25.3.1: Ø25’e kadar 6db', etriye: 'ACI 318 25.3.2: Ø16’ya kadar 4db', alfa1: 'B sınıfı ek 1,3; A sınıfı 1,0 (25.5.2)', sem: { Md: 'Mu', Mr: 'φMn', Ve: 'Vu', Vr: 'φVn', Nd: 'Pu', Nr: 'φPn', Vp: 'Vu', Vpr: 'φVc', qo: 'q', qt: 'φqn', gV: 'vu', gR: 'φvc' }, kahr: { bin: 'ACI 318 18.7.4.4', sar: 'ACI 318 18.7.5.3', dos: 'ACI 318 8.7.2', kir: 'ACI 318 18.6.4.4' }
  },
  ec: {
    dayanak: [
      ['EN 1992-1-1', 'Eurocode 2: beton yapıların tasarımı', 'EN 1992-1-1:2004 + A1:2014, birinci kuşak.', 'Kesit hesabı, kesme, zımbalama, kenetlenme, donatı yerleşimi.', 'https://eurocodes.jrc.ec.europa.eu', 'Eurocode sayfası'],
      ['EN 1998-1', 'Eurocode 8: depreme dayanıklı tasarım', 'EN 1998-1:2004 + A1:2013, birinci kuşak.', 'Bölüm 3, 4 ve 5: spektrum, davranış katsayısı, yatay kuvvet yöntemi, DCL, DCM ve DCH kuralları.', 'https://www.efehr.org', 'Avrupa tehlike haritası'],
      ['EN 1997-1, EN 1998-5', 'Eurocode 7 ve 8: zemin ve temeller', 'EN 1997-1:2004 + A1:2013 ve EN 1998-5:2004.', 'İstinat duvarında ve kazıkta taşıma gücü, kayma, devrilme ve depremli toprak itkisi; DA1 ve DA2.', 'https://eurocodes.jrc.ec.europa.eu', 'Eurocode sayfası'],
      ['Ülke ekleri', 'Ulusal olarak belirlenen değerler', 'Programda standardın önerdiği değerler kullanılır.', 'Ülkenizin eki başka değer veriyorsa sonucu siz düzeltin; γc ve αcc Ayarlardan değişir.', '', '']
    ],
    dis: [COZUM('ec'), 'ülke eklerindeki değerler (önerilen değerler kullanılır)', 'düşeyde düzenlilik koşullarının ayrıntılı denetimi (EN 1998-1 4.2.3.3)', 'ikinci kuşak Eurocode (EN 1992-1-1:2023, EN 1998-1-1:2024)', 'perdede burulma momenti, çapraz donatılı bağ kirişleri, büyük hafif donatılı perdeler', 'yangın dayanımı', 'kiriş ekseninin kolon eksenine kaçıklığı (EN 1998-1 5.4.1.2.1), perdede düzlem içi ve düzlem dışı eğilmenin birlikte etkisi', 'kenar ve köşe kolonda zımbalama momentinin yönü (EN 1992-1-1 6.4.3(4)); β bütün moment için hesaplanır', ...ORTAK_DIS],
    on: ['EN 1992-1-1 ', 'EN 1997-1 ', 'EN 1998-1 ', 'EN 1998-5 '], sekme: [['ec2', 'EN 1992', 'EN 1992'], ['ec7', 'EN 1997', 'EN 1997'], ['ec8', 'EN 1998', 'EN 1998']],
    giris: 'Birinci kuşak Eurocode’lar ve önerilen değerler esas alındı. Ülke ekindeki farkları siz uygulayın.',
    rapor: 'EN 1992-1-1:2004 + A1:2014 ve EN 1998-1:2004 + A1:2013, önerilen değerlerle; istinat duvarı ve kazıkta EN 1997-1 ve EN 1998-5.',
    deprem: 'Tasarım spektrumu, davranış katsayısı, yatay kuvvet yöntemi ve kat ötelemeleri, EN 1998-1 Bölüm 3–5.', excelDeprem: 'Tasarım spektrumu ve yatay kuvvet yöntemi (EN 1998-1)', uyum: 'EN 1998-1 5.2.1',
    depB: 'Deprem yükü ag ve zemin sınıfından kurulur', depP: 'agR, zemin sınıfı, önem sınıfı ve taşıyıcı sistemi girin. Tasarım spektrumu, davranış katsayısı, taban kesmesi ve öteleme EN 1998-1’e göre hesaplanır; q ve T1 elemanların eğrilik sünekliğine geçer.',
    kenet: 'EN 1992-1-1 8.4', boyuna: 'Tablo 8.1N: Ø16’ya kadar 4φ, üstünde 7φ', etriye: 'Tablo 8.1N: en az 4φ', alfa1: 'α6: eklenen oran %50’yi geçerse 1,5 (8.7.3)', sem: { Md: 'MEd', Mr: 'MRd', Ve: 'VEd', Vr: 'VRd', Nd: 'NEd', Nr: 'NRd', Vp: 'VEd', Vpr: 'VRd,c', qo: 'q', qt: 'Rd/A′', gV: 'vEd', gR: 'vRd,c' }, kahr: { bin: 'EN 1998-1 5.4.3.2.2', sar: 'EN 1998-1 5.4.3.2.2', dos: 'EN 1992-1-1 9.3.1', kir: 'EN 1998-1 5.4.3.1.2' }
  }
};
export const belge = ayar => BELGE[kod(ayar)];
/* Denetimlerde geçen maddelerin kısa dökümü: "ACI 318 18.7, 25.4" */
export function maddeler(liste, ayar) {
  const m = [...new Set(liste.map(x => x.madde.replace(/[a-z]$/, '')))];
  return belge(ayar).on.map(o => { const s = [...new Set(m.filter(x => x.startsWith(o)).map(x => x.slice(o.length).split('.').slice(0, 2).join('.')))]; return s.length ? o + s.join(', ') : ''; }).filter(Boolean);
}
