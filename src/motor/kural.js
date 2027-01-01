/* Yönetmelik seçimi ve yönetmeliğe göre değişen kurallar.
   'tr'  TBDY 2018 + TS 500 (+ TS 498, TS 708)
   'aci' ACI 318-19 (SI) + ASCE/SEI 7-16
   'ec'  EN 1992-1-1:2004+A1:2014 + EN 1998-1:2004 (birinci kuşak, önerilen değerler)
   Uzunluklar aksi yazılmadıkça mm. */
export const YONETMELIK = {
  tr: { ad: 'TBDY 2018 + TS 500', ince: 'TBDY 2018', kisa: 'TBDY 2018 · TS 500', ulke: 'Türkiye' },
  aci: { ad: 'ACI 318-19 + ASCE 7-16', ince: 'ACI 318-19', kisa: 'ACI 318-19 · ASCE 7-16', ulke: 'ABD ve ACI ülkeleri' },
  ec: { ad: 'Eurocode 2 + Eurocode 8', ince: 'Eurocode 2 ve 8', kisa: 'EN 1992-1-1 · EN 1998-1', ulke: 'Avrupa' }
};
export const kod = ayar => YONETMELIK[ayar && ayar.yonetmelik] ? ayar.yonetmelik : 'tr';

// Süneklik düzeyleri: 'normal' yalnız ACI ve Eurocode'da var (depreme göre ayrıntı istenmeyen sistem)
export const SUNEKLIK = {
  tr: [['yuksek', 'Yüksek'], ['sinirli', 'Sınırlı']],
  aci: [['yuksek', 'Özel (Special)'], ['sinirli', 'Orta (Intermediate)'], ['normal', 'Sıradan (Ordinary)']],
  ec: [['yuksek', 'DCH'], ['sinirli', 'DCM'], ['normal', 'DCL']]
};
export const sunekAd = ayar => (SUNEKLIK[kod(ayar)].find(s => s[0] === ayar.suneklik) || SUNEKLIK[kod(ayar)][0])[1];

// Etriye ve çiroz kancasının düz ucu
//  TBDY 7.2.8: 6φ, 80 mm · ACI 318 25.3.2: 6db, 75 mm · EN 1998-1 5.6.1(2)P: 10dbw (DCL: EN 1992-1-1 8.5: 5φ, 50 mm)
export function kancaDuz(cap, ayar) {
  const k = kod(ayar);
  return k === 'aci' ? Math.max(6 * cap, 75) : k === 'ec' ? (ayar.suneklik === 'normal' ? Math.max(5 * cap, 50) : 10 * cap) : Math.max(6 * cap, 80);
}
// Kolonun uçlarındaki sarılma bölgesi
export function kolonSarilma(ayar, b, h, ln) {
  const k = kod(ayar), B = Math.max(b, h), s = ayar.suneklik;
  if (k === 'aci') return s === 'normal' ? B : Math.max(B, ln / 6, 450);                       // 18.7.5.1, 18.4.3.3
  if (k === 'ec') return s === 'normal' ? B : s === 'yuksek' ? Math.max(1.5 * B, ln / 6, 600) : Math.max(B, ln / 6, 450); // 5.5.3.2.2(4), 5.4.3.2.2(4)
  return Math.max(1.5 * B, ln / 6, 500);                                                      // TBDY 7.3.4.1
}
// Kirişin uçlarındaki sarılma bölgesi
export function kirisSarilma(ayar, h) {
  return kod(ayar) === 'ec' ? (ayar.suneklik === 'yuksek' ? 1.5 * h : h) : 2 * h;              // EN 1998-1 5.5.3.1.3(6), 5.4.3.1.2(6); ACI 18.6.4.1; TBDY 7.4.4
}
// Yeni projede önerilen süneklik
export const ILK_SUNEKLIK = { tr: 'yuksek', aci: 'yuksek', ec: 'sinirli' };
// Yönetmelik değişince birlikte değişen varsayılanlar
export const KOD_AYAR = {
  tr: { beton: 'C30', celik: 'B420C', gammaC: 1.5, alfa1: 1.5, icCapBoyuna: 6, icCapEtriye: 5, para: 'TL' },
  aci: { beton: 'F28', celik: 'G420', gammaC: 1, alfa1: 1.3, icCapBoyuna: 6, icCapEtriye: 4, para: 'USD' },  // 25.3.1, 25.3.2
  ec: { beton: 'C30', celik: 'B500C', gammaC: 1.5, alfa1: 1.5, icCapBoyuna: 7, icCapEtriye: 4, para: 'EUR' } // Tablo 8.1N
};
