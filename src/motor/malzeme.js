/* Malzeme değerleri ve kenetlenme. Gerilme MPa, çap mm, boy cm. */
import { kod } from './kural.js';

// TS 708 anma ağırlıkları, kg/m
export const BIRIM = { 6: 0.222, 8: 0.395, 10: 0.617, 12: 0.888, 14: 1.208, 16: 1.578, 18: 1.998, 20: 2.466, 22: 2.984, 24: 3.551, 25: 3.853, 26: 4.168, 28: 4.834, 30: 5.549, 32: 6.313, 36: 7.990, 40: 9.865 };
export const CAPLAR = Object.keys(BIRIM).map(Number);
export const birim = cap => BIRIM[cap] || 0.00616538 * cap * cap;
export const alan = cap => Math.PI * cap * cap / 4; // mm²

// TS 500 Çizelge 3.2 (Ec) ve 7.1 (k1)
export const BETON = {
  C20: { fck: 20, Ec: 28000, k1: 0.85 }, C25: { fck: 25, Ec: 30000, k1: 0.85 }, C30: { fck: 30, Ec: 32000, k1: 0.82 },
  C35: { fck: 35, Ec: 33000, k1: 0.79 }, C40: { fck: 40, Ec: 34000, k1: 0.76 }, C45: { fck: 45, Ec: 36000, k1: 0.73 }, C50: { fck: 50, Ec: 37000, k1: 0.70 }
};
// ACI 318M: f'c (MPa)
export const BETON_ACI = Object.fromEntries([21, 25, 28, 30, 35, 40, 42, 50].map(f => ['F' + f, { fck: f }]));
// EN 1992-1-1 Tablo 3.1
export const BETON_EC = Object.fromEntries([20, 25, 30, 35, 40, 45, 50].map(f => ['C' + f, { fck: f, ad: 'C' + f + '/' + ({ 20: 25, 25: 30, 30: 37, 35: 45, 40: 50, 45: 55, 50: 60 })[f] }]));
export const CELIK_ACI = { G420: { fyk: 420, ad: 'Grade 420 (60)' }, G550: { fyk: 550, ad: 'Grade 550 (80)' } };
export const CELIK_EC = { B500B: { fyk: 500, sinif: 'B' }, B500C: { fyk: 500, sinif: 'C' }, B450C: { fyk: 450, sinif: 'C' }, B400C: { fyk: 400, sinif: 'C' } };
export const betonlar = ayar => ({ tr: BETON, aci: BETON_ACI, ec: BETON_EC })[kod(ayar)];
export const celikler = ayar => ({ tr: CELIK, aci: CELIK_ACI, ec: CELIK_EC })[kod(ayar)];
export const betonAd = ayar => { const b = betonlar(ayar)[ayar.beton]; return kod(ayar) === 'aci' ? "f'c " + (b ? b.fck : 28) + ' MPa' : b && b.ad || ayar.beton; };
export const celikAd = ayar => { const c = celikler(ayar)[ayar.celik]; return c && c.ad || ayar.celik; };
export const malzAd = ayar => `${betonAd(ayar)}, ${celikAd(ayar)}`;
export const CELIK = { S420: { fyk: 420 }, B420C: { fyk: 420 }, B500C: { fyk: 500 } };
export const ES = 200000, ECU = 0.003, GAMMA_MS = 1.15;

export const yukari = (x, adim) => Math.ceil(x / adim - 1e-9) * adim;

/* m.sb: eşdeğer basınç bloğu gerilmesi (MPa), m.k1: blok derinliği / tarafsız eksen derinliği */
function malzemeAci(ayar) {
  // ozelMalzeme yalnız yayımlanmış örneklerde (psi'den çevrilmiş dayanımlar) kullanılır; arayüzde yoktur
  const { fck, fyk: fy } = ayar.ozelMalzeme || { fck: (BETON_ACI[ayar.beton] || BETON_ACI.F28).fck, fyk: (CELIK_ACI[ayar.celik] || CELIK_ACI.G420).fyk }, k = Math.sqrt(fck);
  // 22.2.2.4, 19.2.2.1, 20.2.2. fcd ve fyd burada karakteristik (nominal) değerdir; dayanım katsayısı φ ayrıca uygulanır
  // Tablo 20.2.2.4(a): fyt sınırı sargıda 550 (özel sistemde 690), kesmede 420; özel çerçevede 550, özel perdede 690 MPa. fywk sargıda, fywd kesmede kullanılır
  return { kod: 'aci', beton: ayar.beton, celik: ayar.celik, fck, fcd: fck, kfc: k, fctk: 0.62 * k, fctd: 0.62 * k, Ec: 4700 * k, k1: Math.min(0.85, Math.max(0.65, 0.85 - 0.05 * (fck - 28) / 7)), sb: 0.85 * fck, gmc: 1, fyk: fy, fyd: fy, fywk: fy, fywd: !ayar.suneklik || ayar.suneklik === 'yuksek' ? fy : Math.min(fy, 420), ety: fy / ES, ecu: 0.003, Es: ES };
}
function malzemeEc(ayar) {
  const fck = (BETON_EC[ayar.beton] || BETON_EC.C30).fck, c = ayar.ozelMalzeme || CELIK_EC[ayar.celik] || CELIK_EC.B500C, gmc = +ayar.gammaC || 1.5, acc = +ayar.alfacc || 1;
  const fctm = 0.3 * Math.pow(fck, 2 / 3), fcd = acc * fck / gmc; // Tablo 3.1, 3.1.6, 3.1.7(3)
  return { kod: 'ec', beton: ayar.beton, celik: ayar.celik, sinif: c.sinif, fck, fcd, fctm, fctk: 0.7 * fctm, fctd: 0.7 * fctm / gmc, Ec: 22000 * Math.pow((fck + 8) / 10, 0.3), k1: 0.8, sb: fcd, gmc, fyk: c.fyk, fyd: c.fyk / GAMMA_MS, fywk: c.fyk, fywd: c.fyk / GAMMA_MS, ecu: 0.0035, ec2: 0.002, Es: ES };
}
export function malzeme(ayar) {
  const kk = kod(ayar);
  if (kk === 'aci') return malzemeAci(ayar);
  if (kk === 'ec') return malzemeEc(ayar);
  const b = BETON[ayar.beton] || BETON.C30, c = CELIK[ayar.celik] || CELIK.B420C, gmc = +ayar.gammaC || 1.5;
  const fctk = 0.35 * Math.sqrt(b.fck);
  return {
    kod: 'tr', sb: 0.85 * (b.fck / gmc),
    beton: ayar.beton, celik: ayar.celik, fck: b.fck, fcd: b.fck / gmc, fctk, fctd: fctk / gmc, Ec: b.Ec, k1: b.k1, gmc,
    fyk: c.fyk, fyd: c.fyk / GAMMA_MS, fywk: c.fyk, fywd: c.fyk / GAMMA_MS, ecu: ECU, Es: ES
  };
}

/* TS 500 9.1.2 temel kenetlenme boyu, cm.
   ustKonum: çubuk Konum I'de ise 1,4 ile büyütülür (9.1.1: kesitin üst yarısında ve serbest üst yüzden 300 mm'den yakında). */
export function kenet(cap, ayar, ustKonum) {
  const m = malzeme(ayar);
  if (m.kod === 'aci') {
    // ACI 318-19 25.4.2.3, ilk satır: etriyeli, net aralık ve örtü ≥ db. ψt = 1,3 (üst çubuk), ψg = 1,15 (Gr 550), ≥ 300 mm
    return Math.max(300, m.fyk * (ustKonum ? 1.3 : 1) * (m.fyk > 500 ? 1.15 : 1) / ((cap < 20 ? 2.1 : 1.7) * m.kfc) * cap) / 10;
  }
  if (m.kod === 'ec') {
    // EN 1992-1-1 8.4.2 ve 8.4.3: fbd = 2,25·η1·η2·fctd, lb,rqd = φ/4·fyd/fbd; lb,min = max(0,3·lb,rqd; 10φ; 100 mm)
    const fbd = 2.25 * (ustKonum ? 0.7 : 1) * (cap > 32 ? (132 - cap) / 100 : 1) * m.fctd, lb = cap / 4 * m.fyd / fbd;
    return Math.max(lb, 10 * cap, 100) / 10;
  }
  let lb = Math.max(0.12 * m.fyd / m.fctd * cap, 20 * cap);
  if (cap > 32) lb *= 100 / (132 - cap);
  if (ustKonum) lb *= 1.4;
  return lb / 10;
}
/* TS 500 9.2.5 çekmede bindirme boyu ℓ0 = α1·ℓb, cm. Elle girilen değer varsa o geçerlidir. */
export function bindirme(cap, ayar, ustKonum) {
  const elle = ayar.bindirmeCap && +ayar.bindirmeCap[cap];
  if (elle > 0) return elle;
  const kk = kod(ayar);
  // ACI 25.5.2.1 B sınıfı ek: 1,3·ℓd ≥ 300 mm
  if (kk === 'aci') return Math.max(30, yukari(1.3 * kenet(cap, ayar, ustKonum), 5));
  // EN 1992-1-1 8.7.3: l0 = α6·lb,rqd ≥ max(0,3·α6·lb,rqd; 15φ; 200 mm)
  if (kk === 'ec') return Math.max(20, yukari(Math.max(kenet(cap, ayar, ustKonum) * Math.min(1.5, Math.max(1, +ayar.alfa1 || 1.5)), 1.5 * cap), 5));
  return Math.max(30, yukari(kenet(cap, ayar, ustKonum) * (+ayar.alfa1 || 1.5), 5));
}
