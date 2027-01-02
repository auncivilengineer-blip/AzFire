/* Kat verisi: yükseklik, ağırlık, kesme ve çözümden okunan yerdeğiştirmelerden göreli ötelemeler. ACI ve Eurocode deprem hesapları kullanır. */
import { n0 } from './bicim.js';
export const bosMu = v => v === '' || v == null;

export function katKur(d) {
  const kat = (d.katlar || []).filter(k => n0(k.h) > 0); let H = 0;
  return kat.map((k, i) => { H += n0(k.h); return { ad: k.ad, d: k.d, d2: k.d2, eb: k.eb, i, H, w: n0(k.w), h: n0(k.h) }; });
}
/* Fi = V·wi·Hi^k/Σ; kat kesmesi ve üstteki ağırlık */
export function kuvvetDagit(kt, Vt, k = 1) {
  const top = kt.reduce((t, x) => t + x.w * x.H ** k, 0) || 1; let V = 0, Wu = 0;
  for (const x of kt) x.F = Vt * x.w * x.H ** k / top;
  for (let i = kt.length - 1; i >= 0; i--) { V += kt[i].F; Wu += kt[i].w; kt[i].V = V; kt[i].Wu = Wu; }
  return kt.reduce((t, x) => t + x.F * x.H, 0);
}
/* d: kat yerdeğiştirmesi (mm) bir kenarda, d2 karşı kenarda. Döner: { var_, eb: en büyük Δmax/Δort katı, yk: en büyük komşu kat öteleme oranı; en üstteki iki kat sayılmaz (ASCE 7 12.3.2.2) } */
export function otele(kt) {
  const dVar = kt.length > 0 && kt.every(k => !bosMu(k.d)), d2Var = dVar && kt.every(k => !bosMu(k.d2)); if (!dVar) return { var_: false };
  let a = 0, b = 0, yk = null; for (const k of kt) { const p = Math.abs(n0(k.d) - a), q = d2Var ? Math.abs(n0(k.d2) - b) : p; a = n0(k.d); b = n0(k.d2); k.delta = Math.max(p, q); k.ort = (p + q) / 2; if (d2Var) k.eta = !bosMu(k.eb) ? n0(k.eb) : k.ort > 0 ? k.delta / k.ort : 1; }
  for (let i = 0; i < kt.length - 2; i++) { const u = kt[i + 1].ort / kt[i + 1].h; if (u > 0) { const v = kt[i].ort / kt[i].h / u; if (!yk || v > yk.v) yk = { v, k: kt[i], j: kt[i + 1] }; } }
  return { var_: true, eb: d2Var ? kt.reduce((x, k) => k.eta > x.eta ? k : x) : null, yk };
}
