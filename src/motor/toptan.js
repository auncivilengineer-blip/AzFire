/* Konsol istinat duvarının toptan göçmesi: duvarı, arka dolguyu ve temel zeminini birlikte kesen daire (kayma.js).
     TBDY 2018 16.13.5, 16.13.11; EN 1997-1 2.4.7.3.4, 11.5.1; EN 1998-5 3.1(3), 4.1.3.3; IBC 1807.2.1
   Uzunluk m, kuvvet kN. Temel zemini tabakaları temel tabanından aşağı; sonuncusu aşağı doğru sürer. */
import { GW, tanB } from './zemin.js';
import { enKritik } from './kayma.js';
import { kod } from './kural.js';
const n = v => { const x = +v; return isFinite(x) ? x : 0; }, D = Math.PI / 180, { max, min, tan } = Math;

/* Temelin altındaki tabakalar: tablo açıksa tablodan, değilse tek tabaka */
export function tabakalar(g) {
  const t = g.kt ? (g.kat || []).filter(k => n(k.t) > 0) : [], oku = (k, ad) => ({ ad, t: n(k.t), g: n(k.g), fi: n(k.fi), c: n(k.c), cu: n(k.cu), Es: n(k.Es), cr: n(k.cr) });
  return g.kt ? t.map((k, i) => oku(k, k.ad || `Tabaka ${i + 1}`)) : [oku({ g: g.gb, fi: g.fb, c: g.cb, cu: g.cuz, Es: g.Es }, 'Temel zemini')];
}

/* Öndeki zeminin yüzü: duvarın önünde zf düzeyinde, şev varsa temelin ucundan başlayarak iner */
const onYuz = (w, X0) => { const zf = w.ona ? w.Df : 0; if (!(w.bo > 0)) return [[X0, zf], [0, zf]]; const e = tan(w.bo * D), b = min(w.bh > 0 ? w.bh / e : Infinity, -X0), l = [[-b, zf - b * e], [0, zf]]; return b < -X0 - 1e-9 ? [[X0, zf - b * e], ...l] : l; };
/* Yatay yeraltı suyu düzeyi; önde zemin yüzünü aşmaz (su şevden dışarı akar) */
const yasYuz = (w, on, T, X1) => yuz({ ...w, dk: 0 }, on, T, X1);
/* Kotu T olan tabaka yüzü: önde zemin yüzünü aşmaz, dişin altına iner */
function yuz(w, on, T, X1) {
  const l = []; on.forEach(([x, z], i) => { if (i) { const [p, q] = on[i - 1]; if ((q - T) * (z - T) < 0) l.push([p + (x - p) * (T - q) / (z - q), T]); } l.push([x, min(z, T)]); });
  if (w.dk > 0) { const t = min(T, -w.dk); l.push([w.dx, T], [w.dx, t], [w.dx + w.dg, t], [w.dx + w.dg, T]); } return [...l, [X1, T]];
}
/* Duvarın ön ve arka yüzünün z kotundaki yeri */
const yuzX = (w, z) => { const e = max(0, w.ta - w.tu) * max(0, z - w.h) / w.Hs; return w.yuz === 'arka' ? [w.on, w.on + w.ta - e] : [w.on + e, w.on + w.ta]; };
export function beton(w, a) { const H = w.h + w.Hs, [o1, r1] = yuzX(w, H); return [[0, w.h], [w.on, w.h], [o1, H], [r1, H], [w.on + w.ta, w.h], [a.B, w.h]]; }

/* kayma.js kesiti. i: { gf: tanφ′ ve c′ katsayısı, gcu: cu katsayısı, q: ek yük, dr: drenajsız } */
export function kesit(w, a, L, { gf = 1, gcu = 1, q = w.q, dr = false } = {}) {
  const H = a.H, H0 = w.h + w.Hs, X0 = -(w.bo > 0 ? max(4 * H, w.bh > 0 ? w.bh / tan(w.bo * D) + H : 0) : 3 * H) - 1, X1 = a.B + 3.5 * H + 1, on = onYuz(w, X0), zf = on.at(-1)[1], ho = w.su ? w.su.ho : 0, xt = yuzX(w, H0)[1];
  const zm = k => { const cu = k.cu > 0 && (dr || !(k.fi > 0 || k.c > 0)); return { g: k.g, fi: cu ? 0 : tanB(k.fi, gf), c: cu ? k.cu / gcu : k.c / gf }; }, top = [0]; for (const k of L) top.push(top.at(-1) - k.t);
  const kat = [
    ...(w.su && ho > on[0][1] ? [{ ad: 'su', tur: 'su', g: GW, ust: [[X0, ho], [ho > w.h ? yuzX(w, ho)[0] : 0, ho]] }] : []),
    ...(zf > 0 ? [{ ad: 'ön', g: w.gb, fi: tanB(L[0].fi, gf), c: 0, ust: [...on, ...(zf > w.h ? [[yuzX(w, zf)[0], zf]] : [])] }] : []),
    { ad: 'arka', g: w.gz, gd: w.su ? w.su.gd : w.gz, fi: tanB(w.fi, gf), c: 0, ust: [[xt, H0], [X1, H0 + (X1 - xt) * tan(w.beta * D)]] },
    { ad: 'beton', tur: 'beton', g: w.gc, ust: beton(w, a) }, ...L.map((k, i) => ({ ad: k.ad, ...zm(k), ust: yuz(w, on, top[i], X1) }))
  ];
  const y = w.yas, su = w.su ? [[X0, ho], [0, ho], [a.B, w.su.ha], [X1, w.su.ha]] : y != null ? yasYuz(w, on, -y, X1) : null, ic = [[0, 0], [a.B, 0], ...(w.dk > 0 ? [[w.dx, -w.dk], [w.dx + w.dg, -w.dk]] : [])];
  return { kat, ...(su && { su }), ...(w.su && { doy: [[X0, ho], [0, ho], [0, w.su.ha], [X1, w.su.ha]] }), q: q > 0 ? [[xt, X1, q]] : [], ic, dip: -max(2 * H, 1.5 * a.B, L.slice(0, -1).reduce((t, k) => t + k.t, 0) + H / 2), a: [X0 + 1, -0.01 * H], b: [a.B + 0.01 * H, X1 - 1], zf, on, H };
}

const bellek = new Map();
/* hal: [{ w, a, ad }] su durumları; dep: { kh } duvarın deprem katsayısı. Sonuç: statik ve depremli en elverişsiz daireler { F, lim, ad, … } */
export function toptan(g, ayar, hal, dep, psi = 1) {
  const L = tabakalar(g), kk = kod(ayar), T = kk === 'tr', C = kk === 'aci', D2 = g.yak === 'da2', FS = n(g.FSg);
  if (!L.length || L.some(k => !(k.fi > 0 || k.c > 0 || k.cu > 0) || !(k.g > 0))) return { eks: 1 };
  const an = JSON.stringify([hal.map(h => h.w), L, kk, g.yak, FS, n(ayar.SDS), n(ayar.agS), dep.kh, psi]); if (bellek.has(an)) return bellek.get(an);
  const sta = T ? { ad: '', lim: FS || 1.1, gQ: 1 } : C ? { ad: '', lim: FS || 1.5, gQ: 1 } : D2 ? { ad: 'DA2', lim: 1.35 * 1.1, gQ: 1.5 / 1.35 } : { ad: 'DA1-2', lim: 1, gQ: 1.3, gf: 1.25, gcu: 1.4 };
  const kh = T ? 0.2 * n(ayar.SDS) : C ? dep.kh : 0.5 * n(ayar.agS), sis = kh > 0 ? { lim: T || C ? 1.1 : 1, gQ: psi, ...(kk === 'ec' && { gf: 1.25, gcu: 1.4 }) } : null, cu = L.some(k => k.cu > 0 && (k.fi > 0 || k.c > 0)), S = [], E = [];
  for (const { w, a, ad } of hal) {
    const bas = {}, et = (o, dr) => [o, cu ? dr ? 'kısa süreli, cu ile' : 'uzun süreli, φ′ ve c′ ile' : '', ad].filter(Boolean).join(', ');
    for (const dr of cu ? [false, true] : [false]) { const r = enKritik(kesit(w, a, L, { ...sta, q: w.q * sta.gQ, dr })); bas[dr] = r ? r.bas : []; if (r) S.push({ ...r, lim: sta.lim, ad: et(sta.ad, dr), w, a }); }
    // Depremde cu'su verilen tabakalar drenajsız çalışır (TBDY 16.13.5). Yerel en küçükler çoğaldığı için çok başlangıçtan aranır; ikinci yönde arama ilkinin sonuçlarından başlar
    let on = null; if (sis) for (const kv of C ? [0] : [kh / 2, -kh / 2]) { const r = enKritik(kesit(w, a, L, { ...sis, q: w.q * sis.gQ, dr: cu }), { kh, kv, nbas: 8, ...(on ? { na: 6, nb: 8, ns: 5, bas: on } : { bas: bas[cu] }) }); if (r) { on = r.bas; E.push({ ...r, lim: sis.lim, ad: et(kv ? `kv ${kv > 0 ? 'yukarı' : 'aşağı'}` : '', cu), w, a, kh, kv }); } }
  }
  const en = l => l.reduce((p, x) => !p || x.F / x.lim < p.F / p.lim ? x : p, null), yalin = x => x && { F: x.F, lim: x.lim, ad: x.ad, xo: x.xo, zo: x.zo, R: x.R, xa: x.xa, xb: x.xb, kh: x.kh, kv: x.kv, w: x.w, a: x.a }, s = { sta: yalin(en(S)), dep: yalin(en(E)), kh };
  if (bellek.size > 60) bellek.delete(bellek.keys().next().value); bellek.set(an, s); return s;
}
