/* Malzeme değerleri ve kenetlenme. Gerilme MPa, çap mm, boy cm. */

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
export const CELIK = { S420: { fyk: 420 }, B420C: { fyk: 420 }, B500C: { fyk: 500 } };
export const ES = 200000, ECU = 0.003, GAMMA_MS = 1.15;

export const yukari = (x, adim) => Math.ceil(x / adim - 1e-9) * adim;

export function malzeme(ayar) {
  const b = BETON[ayar.beton] || BETON.C30, c = CELIK[ayar.celik] || CELIK.B420C, gmc = +ayar.gammaC || 1.5;
  const fctk = 0.35 * Math.sqrt(b.fck);
  return {
    beton: ayar.beton, celik: ayar.celik, fck: b.fck, fcd: b.fck / gmc, fctk, fctd: fctk / gmc, Ec: b.Ec, k1: b.k1, gmc,
    fyk: c.fyk, fyd: c.fyk / GAMMA_MS, fywk: c.fyk, fywd: c.fyk / GAMMA_MS, ecu: ECU, Es: ES
  };
}

/* TS 500 9.1.2 temel kenetlenme boyu, cm.
   ustKonum: çubuk Konum I'de (kesitin üst yarısında ve altında 300 mm'den çok beton var) ise 1,4 ile büyütülür. */
export function kenet(cap, ayar, ustKonum) {
  const m = malzeme(ayar);
  let lb = Math.max(0.12 * m.fyd / m.fctd * cap, 20 * cap);
  if (cap > 32) lb *= 100 / (132 - cap);
  if (ustKonum) lb *= 1.4;
  return lb / 10;
}
/* TS 500 9.2.5 çekmede bindirme boyu ℓ0 = α1·ℓb, cm. Elle girilen değer varsa o geçerlidir. */
export function bindirme(cap, ayar, ustKonum) {
  const elle = ayar.bindirmeCap && +ayar.bindirmeCap[cap];
  if (elle > 0) return elle;
  return Math.max(30, yukari(kenet(cap, ayar, ustKonum) * (+ayar.alfa1 || 1.5), 5));
}
