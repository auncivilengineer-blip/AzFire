/* EN 1992-1-1 ve EN 1998-1 ortak bağıntılar, önerilen değerlerle. Gerilme MPa, boy mm; kuvvet kN. */
import { enAz, sart, bilgi } from '../bicim.js';
import { dikdortgen, kesitHazirla, mr } from '../kesit.js';

export const E2 = 'EN 1992-1-1 ', E8 = 'EN 1998-1 ';
export const dch = a => a.suneklik === 'yuksek' || !a.suneklik, dcm = a => a.suneklik === 'sinirli', dcl = a => a.suneklik === 'normal';
export const nu1 = m => 0.6 * (1 - m.fck / 250);                                   // 6.6N, 6.11.aN'de ν1 = ν
export const vmin = (m, d) => 0.035 * Math.pow(kd(d), 1.5) * Math.sqrt(m.fck);      // 6.3N
export const kd = d => Math.min(2, 1 + Math.sqrt(200 / d));
/* 6.2.2(1) donatısız kesme dayanımı. Asl mm², N kN (basınç +) */
export function vrdc(m, bw, d, { Asl = 0, N = 0, Ac = 1 } = {}) {
  const ro = Math.min(0.02, Asl / (bw * d)), s = Math.min(0.2 * m.fcd, N * 1e3 / Ac), t = 0.18 / m.gmc * kd(d) * Math.cbrt(100 * ro * m.fck);
  return Math.max(0, Math.max(t, vmin(m, d)) + 0.15 * s) * bw * d / 1e3;
}
/* 6.2.3(3) düşey etriyeli kesme dayanımı. cot verilmezse 1–2,5 arasında dayanımı en büyük yapan değer seçilir.
   N kN basınç +; αcw 6.11.aN–cN, tavan: αcw için üst sınır */
export function vrd(m, bw, z, Asw, s, { cot, N = 0, Ac = 1, verim = 1, tavan = Infinity } = {}) {
  const sc = Math.max(0, N * 1e3 / Ac) / m.fcd, ac = Math.min(tavan, sc <= 0.25 ? 1 + sc : sc <= 0.5 ? 1.25 : Math.max(0, 2.5 * (1 - sc))), R = ac * bw * z * nu1(m) * m.fcd / 1e3, q = verim * Asw / s * z * m.fywd / 1e3;
  const c = cot || (q > 0 ? Math.min(2.5, Math.max(1, Math.sqrt(Math.max(0, R / q - 1)))) : 2.5), max = R / (c + 1 / c);
  return { s: q * c, max, cot: c, V: Math.min(q * c, max), ust: R / 2 };
}
export const roWmin = m => 0.08 * Math.sqrt(m.fck) / m.fywk;                        // 9.5N
export const asMin = (m, b, d) => Math.max(0.26 * m.fctm / m.fyk, 0.0013) * b * d;   // 9.1N
/* 5.2.3.4(3): gerekli eğrilik sünekliği. carp: q0'ın çarpanı (MEd/MRd ya da 2/3) */
export function muFi(ayar, m, carp = 1) {
  const q = Math.max(1, (+ayar.q0 || (dch(ayar) ? 5.85 : 3.9)) * carp), T1 = +ayar.T1 || 0, TC = +ayar.TC || 0;
  const mu = T1 && TC && T1 < TC ? 1 + 2 * (q - 1) * TC / T1 : 2 * q - 1;
  return mu * (m.sinif === 'B' ? 1.5 : 1);
}
export const muYaz = (ayar, mu) => `μφ = ${mu}` + (+ayar.q0 ? '' : ' (q0 deprem sayfasından gelmedi, çerçeve değeri alındı)');
export function malzemeSat(L, m, ayar) {
  L.push(enAz(dcl(ayar) ? E2 + '3.1.2' : E8 + (dch(ayar) ? '5.5.1.1' : '5.4.1.1'), 'Beton sınıfı', m.fck, dch(ayar) ? 20 : dcm(ayar) ? 16 : 12, 'MPa'));
  if (dch(ayar)) L.push(sart(E8 + '5.5.1.1', 'Donatı çeliği', m.sinif === 'C', m.sinif === 'C' ? `${ayar.celik}, C sınıfı` : 'DCH kritik bölgelerinde C sınıfı çelik gerekir'));
  else if (dcm(ayar)) L.push(bilgi(E8 + '5.4.1.1', 'Donatı çeliği', `${m.sinif} sınıfı çelik${m.sinif === 'B' ? '; μφ 1,5 kat alınır' : ''}`));
}
/* Perdenin düzlem dışı ikinci mertebe denetimi (5.8.3, 5.8.8), iki yüzü donatılı 1 m genişlikte şerit. b, L, hs, dp mm; As toplam mm²/m; N kN/m.
   kenar: düşey kenarlardan kaçı dik perdeye bağlı; β Tablo 12.1'den. φef = 1,5 */
export function duzlemDisi(m, { b, L, hs, As, dp, N, kenar = 0 }) {
  const be = kenar > 1 ? (L >= hs ? 1 / (1 + (hs / L) ** 2) : L / (2 * hs)) : kenar ? 1 / (1 + (hs / (3 * L)) ** 2) : 1, l0 = be * hs, fef = 1.5, lam = l0 * Math.sqrt(12) / b;
  const n = N * 1e3 / (1e3 * b * m.fcd), om = As * m.fyd / (1e3 * b * m.fcd), lim = n > 0 ? 20 / (1 + 0.2 * fef) * Math.sqrt(1 + 2 * om) * 0.7 / Math.sqrt(n) : Infinity;
  const Kr = Math.min(1, Math.max(0, (1 + om - n) / (0.6 + om))), Kf = Math.max(1, 1 + (0.35 + m.fck / 200 - lam / 150) * fef), e2 = Kr * Kf * (m.fyd / m.Es) / (0.45 * (b - dp)) * l0 * l0 / 10, ei = l0 / 400;
  const k = kesitHazirla({ poly: dikdortgen(1e3, b), cubuk: [1, -1].map(s => ({ x: 0, y: s * (b / 2 - dp), As: As / 2 })), m });
  return { be, l0, lam, lim, n, e2, ei, M: N * Math.max(ei + e2, b / 30, 20) / 1e3, Mr: mr(k, Math.PI / 2, N).Mr };
}
/* 7.4.2 açıklık/faydalı yükseklik sınırı (7.16a, b; donatı basınçta yok). K: 1 basit, 1,3 kenar açıklık, 1,5 iç açıklık; kul = MEd/MRd */
export function sinirLd(m, K, ro, kul = 1) {
  const r = Math.max(1e-4, ro), r0 = Math.sqrt(m.fck) * 1e-3, f = Math.sqrt(m.fck), t = Math.min(1, Math.max(0.01, kul));
  return K * (11 + 1.5 * f * r0 / r + (r <= r0 ? 3.2 * f * Math.pow(r0 / r - 1, 1.5) : 0)) * Math.min(1.5, 500 / (m.fyk * t));
}
// 4.4.1: cnom = max(φ; cmin,dur = 15 (XC1, S4); 10) + Δcdev 10 mm
export const cnom = (cap, dur = 15) => Math.max(cap, dur, 10) + 10;
export const netAra = (cap, ayar) => Math.max(cap, (+ayar.agrega || 22) + 5, 20);     // 8.2(2)
/* 5.4.3.2.2(8): sargı etkinliği. bi: tutulan çubuk aralıkları (mm), b0, h0 etriye ekseninden çekirdek, s aralık */
export const sargiAlfa = (bi, b0, h0, s) => Math.max(0, 1 - bi.reduce((t, x) => t + x * x, 0) / (6 * b0 * h0)) * Math.max(0, 1 - s / (2 * b0)) * Math.max(0, 1 - s / (2 * h0));
