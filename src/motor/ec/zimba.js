/* Zımbalama: EN 1992-1-1 6.4 (A1:2014 ile). Boylar mm, N kN, momentler kNm; c1 kenar kolonda kenara dik boyut. */
import { kd, vmin } from './ortak.js';

// 6.4.3(3) Tablo 6.1
export const kTablo = o => o <= 0.5 ? 0.45 : o <= 1 ? 0.45 + 0.3 * (o - 0.5) : o <= 2 ? 0.6 + 0.1 * (o - 1) : o <= 3 ? 0.7 + 0.1 * (o - 2) : 0.8;
/* Kolon yüzünden a uzaktaki çevre: u, içindeki alan A, her iki moment yönü için W */
export function cevreEc(c1, c2, a, konum = 'ic') {
  const P = Math.PI, W = (p, q) => p * p / 2 + p * q + 2 * q * a + 4 * a * a + P * a * p; // 6.41, 2d yerine a
  if (konum === 'kenar') return { u: 2 * c1 + c2 + P * a, A: c1 * c2 + 2 * a * c1 + a * c2 + P * a * a / 2, W2: c2 * c2 / 4 + c1 * c2 + 2 * c1 * a + 2 * a * a + P * a * c2 / 2 }; // 6.45
  if (konum === 'kose') return { u: c1 + c2 + P * a / 2, A: c1 * c2 + a * (c1 + c2) + P * a * a / 4 };
  return { u: 2 * (c1 + c2) + 2 * P * a, A: c1 * c2 + 2 * a * (c1 + c2) + P * a * a, W1: W(c1, c2), W2: W(c2, c1) };
}
export function betaEc({ c1, c2, d, V, M1, M2, konum }, a) {
  const q = cevreEc(c1, c2, a, konum), e = (M, k, W) => V > 0 && M ? k * Math.abs(M) * 1e3 / V * q.u / W : 0;
  if (konum === 'kenar') return q.u / (c2 + 2 * Math.min(1.5 * d, 0.5 * c1) + Math.PI * a) + e(M2, kTablo(c1 / (2 * c2)), q.W2);   // 6.44
  if (konum === 'kose') return q.u / (Math.min(1.5 * d, 0.5 * c1) + Math.min(1.5 * d, 0.5 * c2) + Math.PI * a / 2);                // 6.46
  return 1 + e(M1, kTablo(c1 / c2), q.W1) + e(M2, kTablo(c2 / c1), q.W2);                                                          // 6.39
}
/* Temel ve radye: kolon yüzünden 2d'ye kadar en elverişsiz çevre (6.4.4(2)). tepki(a, q): çevre içindeki net zemin tepkisi, kN */
export function zimbaEc(m, { c1, c2, d, N, M1 = 0, M2 = 0, konum = 'ic', ro, tepki = () => 0, aMax = Infinity, bMin = 0 }) {
  const v0 = Math.max(0.18 / m.gmc * kd(d) * Math.cbrt(100 * Math.min(0.02, ro) * m.fck), vmin(m, d)); let en = null;
  for (let i = 0; i <= 15; i++) {
    const a = d * (0.5 + 0.1 * i); if (a > Math.min(2 * d, aMax) + 1e-6) break;
    const q = cevreEc(c1, c2, a, konum), V = N - Math.max(0, tepki(a, q)); if (V <= 0) break;
    const be = Math.max(bMin, betaEc({ c1, c2, d, V, M1, M2, konum }, a)), v = be * V * 1e3 / (q.u * d), r = v0 * 2 * d / a; if (!en || v / r > en.v / en.r) en = { a, u: q.u, V, be, v, r };
  }
  const u0 = konum === 'kenar' ? Math.min(c2 + 3 * d, c2 + 2 * c1) : konum === 'kose' ? Math.min(3 * d, c1 + c2) : 2 * (c1 + c2), a0 = en ? en.be : Math.max(1, bMin);
  return { en, u0, v0: a0 * N * 1e3 / (u0 * d), vMax: 0.4 * 0.6 * (1 - m.fck / 250) * m.fcd };
}
