import { SEKIL } from '../cekirdek.js';
import { EN } from '../../dil.js';
import { malzeme, alan, kenet } from '../malzeme.js';
import { n0, tr } from '../bicim.js';

export const m2 = x => x; // okunurluk için
export { n0, tr };

// Seçenek kodu olarak da geçen tek sözcükler sözlükte çevrilmez; çubuk adı olarak buradan geçer
const TEK = { boyuna: 'longitudinal', etriye: 'tie', alt: 'bottom', yatay: 'horizontal', sol: 'left' };
export const ad1 = s => EN && TEK[s] || s;
// Bir takımdaki çubuk: ad, rol, çap, şekil, dıştan dışa ölçüler (cm), eksen çizgisi varyantları ve yerleri
export const takim = (rol, ad, cap, sekil, olcu, varyant, yer, ek = {}) =>
  ({ rol, ad: ad1(ad), cap: +cap, sekil, a: yuv(olcu[0]), b: SEKIL[sekil].olcu.length > 1 ? yuv(olcu[1]) : '', c: SEKIL[sekil].olcu.length > 2 ? yuv(olcu[2]) : '', ...(sekil === 'KIRIK' && { d: yuv(olcu[3]) }), varyant, yer, ...ek });
const yuv = x => Math.round(x * 10) / 10;
/* x–z düzleminde çokgen kesitli, y boyunca uzanan beton gövde. x, z, dx, dz çevreleyen kutudur; plan ve ölçü çizgileri onu kullanır. */
export function prizma(poly, y, dy, ek = {}) {
  const X = poly.map(p => p[0]), Z = poly.map(p => p[1]), x = Math.min(...X), z = Math.min(...Z);
  return { tip: 'prizma', poly, x, y, z, dx: Math.max(...X) - x, dy, dz: Math.max(...Z) - z, ...ek };
}
// Çokgenin alanı, cm²
export const cokgenAlan = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

// k ara çubuktan m tanesini eşit dağılımla seçer (0..k-1)
export function secAra(k, m) {
  m = Math.min(k, Math.max(0, Math.round(m)));
  return [...new Set(Array.from({ length: m }, (_, i) => Math.round((i + 1) * (k + 1) / (m + 1)) - 1))].map(i => Math.min(k - 1, Math.max(0, i)));
}
// Tutulan noktalar arasındaki en büyük mesafe
export const enBuyukAra = d => { const s = [...d].sort((a, b) => a - b); let m = 0; for (let i = 1; i < s.length; i++) m = Math.max(m, s[i] - s[i - 1]); return m; };

/* TS 500 8.1: Vcr = 0,65·fctd·bw·d·(1 + γ·Nd/Ac), Vc = 0,8·Vcr. b, d mm; N kN (basınç +); sonuç kN */
export function vcr(m, bw, d, N = 0, Ac = 1) {
  const g = N >= 0 ? 0.07 : -0.3, s = N * 1000 / Ac;
  return Math.max(0, 0.65 * m.fctd * bw * d * (1 + (N >= 0 ? g * s : g * -s)) / 1000);
}
export const vw = (m, Asw, s, d) => Asw / s * m.fywd * d / 1000; // Asw mm², s mm, d mm → kN

export { malzeme, alan, kenet };
export const cm = (x, n = 1) => tr(x, n) + ' cm';
export const mm = (x, n = 0) => tr(x, n) + ' mm';
export const kn = (x, n = 0) => tr(x, n) + ' kN';
export const knm = (x, n = 0) => tr(x, n) + ' kNm';
export const yuvUst = (x, a = 5) => Math.ceil(x / a - 1e-9) * a;
// Plak uçlarındaki gönye: bükülebilecek en kısa boyun (8φ) altına inmez, kesite sığar
export const ucGonye = (gon, cap, ic) => gon > 0 ? Math.min(Math.max(gon, Math.ceil(0.8 * cap)), ic) : 0;
