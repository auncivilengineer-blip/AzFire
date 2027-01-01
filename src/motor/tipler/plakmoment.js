/* ACI ve Eurocode seçiliyken döşeme momentleri.
   Çift doğrultu: BS 8110-1 3.5.3.4 akma çizgisi katsayıları (mesnet/açıklık = 4/3, köşeleri tutulmuş plak).
   Tek doğrultu: ACI 318 6.5.2 katsayıları; Eurocode'da yaygın kullanılan 0,086 / 0,063 değerleri. */
import { n0 } from '../bicim.js';

/* kisa, uzun: [uç, uç] süreklilik; m = ℓuzun/ℓkısa. Katsayılar pd·ℓkısa² ile çarpılır. */
export function akmaCizgisi(m, uzunUc, kisaUc) {
  const nd = 4 - [...uzunUc, ...kisaUc].filter(Boolean).length, r = 4 / 3, by = (24 + 2 * nd + 1.5 * nd * nd) / 1000;
  const g = 2 / 9 * (3 - Math.sqrt(18) / m * uzunUc.reduce((t, s) => t + Math.sqrt(by * (s ? 1 + r : 1)), 0));
  const bx = g / Math.pow(kisaUc.reduce((t, s) => t + Math.sqrt(s ? 1 + r : 1), 0), 2);
  return { kisa: bx, uzun: by, r, nd };
}
export function momentKod(g, ayar, o, sur, k) {
  const aci = k === 'aci', h = n0(g.h), Lx = n0(g.Lx), Ly = n0(g.Ly), m = Math.max(Lx, Ly) / Math.min(Lx, Ly), G = 25 * h / 100 + n0(g.g), Q = n0(g.q), pd = aci ? Math.max(1.4 * G, 1.2 * G + 1.6 * Q) : 1.35 * G + 1.5 * Q;
  const S = { x: [sur(g.sol), sur(g.sag)], y: [sur(g.alt), sur(g.ust)] }, K = o.xKisa ? 'x' : 'y', U = o.xKisa ? 'y' : 'x', r = { m, pd, G, Q, kisa: K, uzun: U, tek: m > 2, kod: k, yuk: aci ? '1,2D + 1,6L' : '1,35G + 1,5Q' };
  const le = (o.ls + Math.min(h, n0(g.bk))) / 100, n = S[K].filter(Boolean).length; r.le = le;
  if (r.tek) {
    const L = aci ? o.ls / 100 : le, P = pd * L * L, a = aci ? [1 / 8, 1 / 14, 1 / 16][n] : [1 / 8, 0.086, 0.063][n], b = aci ? (n === 2 ? 1 / 11 : 1 / 9) : n === 2 ? 0.063 : 1 / 8, c = aci ? 1 / 24 : a / 4;
    r.L = L; r[K] = { ac: P * a, mes: S[K].map(s => P * (s ? b : c)), al: a, an: b, dis: c }; r[U] = null; r.sinir = ['basit mesnetli', 'kenar açıklık', 'iç açıklık'][n]; return r;
  }
  const A = akmaCizgisi(m, S[U], S[K]), P = pd * le * le, dis = aci ? 1 / 3 : 1 / 4; r.L = le; r.P = P;
  r[K] = { ac: A.kisa * P, mes: S[K].map(s => (s ? A.r : dis) * A.kisa * P), al: A.kisa, an: A.r * A.kisa, dis: dis * A.kisa };
  r[U] = { ac: A.uzun * P, mes: S[U].map(s => (s ? A.r : dis) * A.uzun * P), al: A.uzun, an: A.r * A.uzun, dis: dis * A.uzun };
  r.sinir = ['dört kenar sürekli', 'bir kenar süreksiz', 'iki kenar süreksiz', 'üç kenar süreksiz', 'dört kenar süreksiz'][A.nd]; return r;
}
