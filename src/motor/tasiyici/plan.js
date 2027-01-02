/* Plan düzenleme: aks, kat, poz ve eleman işlemleri. Her işlem yeni bir bina verisi döndürür, verilen nesneye dokunmaz */
import { n0 } from '../bicim.js';
import { onEk } from '../adlar.js';
import { GK, GRUP, harf, katAdi, yeniNo } from './veri.js';
import { cizgi, kolonKesit, dosemeBul } from './geometri.js';

export const TIP = ['kolon', 'perde', 'kiris', 'doseme'];
const ON = { kolon: 'S', perde: 'P', kiris: 'K', doseme: 'D' }, yuv = v => Math.round(v * 1000) / 1000, TOL = 0.02;
const kes = (e, a, u) => e.a <= u && a <= e.u, her = (B, f) => ({ ...B, ...Object.fromEntries(TIP.map(t => [t, f(B[t], t)])) });
export const katta = k => e => e.a <= k && k <= e.u;

/* Aksların yeni yerleri: aks üstündeki nokta aksla birlikte, iki aks arasındaki nokta oranını koruyarak taşınır */
export function aksTasi(B, d, yeni) {
  const es = B[d].map(a => a.u), f = v => { const v0 = n0(v), i = es.findIndex(u => Math.abs(u - v0) < 1e-3); if (i >= 0) return yeni[i]; if (!es.length) return v0; if (v0 < es[0]) return yuv(v0 + yeni[0] - es[0]); if (v0 > es.at(-1)) return yuv(v0 + yeni.at(-1) - es.at(-1)); const j = es.findIndex(u => u > v0) - 1; return yuv(yeni[j] + (v0 - es[j]) / (es[j + 1] - es[j]) * (yeni[j + 1] - yeni[j])); };
  return { ...her(B, (l, t) => l.map(e => t === 'kolon' ? { ...e, [d]: f(e[d]) } : { ...e, [d + 1]: f(e[d + 1]), [d + 2]: f(e[d + 2]) })), [d]: B[d].map((a, i) => ({ ...a, u: yeni[i] })) };
}
export const aksAralik = (B, d, i, v) => aksTasi(B, d, B[d].map((a, j) => j > i ? yuv(a.u + v - (B[d][i + 1].u - B[d][i].u)) : a.u));
export function aksEkle(B, d, i = B[d].length - 1, v) {
  const l = B[d], son = i >= l.length - 1, ara = son ? v || (l.length > 1 ? l.at(-1).u - l.at(-2).u : 5) : (l[i + 1].u - l[i].u) / 2, gor = new Set(l.map(a => a.ad)); let ad;
  if (son) { let n = l.length; do ad = d === 'x' ? String(n + 1) : harf(n); while (gor.has(ad) && ++n < 999); } else { ad = l[i].ad + "'"; while (gor.has(ad)) ad += "'"; }
  return { ...B, [d]: [...l.slice(0, i + 1), { ad, u: l.length ? yuv(l[i].u + ara) : 0 }, ...l.slice(i + 1)] };
}
export const aksSil = (B, d, i) => ({ ...B, [d]: B[d].filter((_, j) => j !== i) });

/* Katlar. Yeni kat seçilenin üstüne aynısından eklenir; seçilen katta bulunan elemanlar yeni kata da uzar */
const adla = l => l.map((k, i) => /^(Zemin|Ground|\d+\. kat|(Kat|Story) \d+)$/.test(k.ad) ? { ...k, ad: katAdi(i) } : k);
export function katEkle(B, k = B.kat.length - 1) {
  if (!B.kat.length) return { ...B, kat: [{ ad: katAdi(0), h: 3, gd: GK.z, gk: GK.c, gs: GK.c, cati: true }] };
  const q = B.kat[k], gor = new Set(B.kat.flatMap(x => [x.gd, x.gk])), y = { ...q }; let n = k + 1; while (gor.has(String(n))) n++; const no = String(n); let alt = q;
  if (q.cati) { alt = { ...q, cati: false, gk: q.gd || no, gs: B.kat[k - 1]?.gs ?? GK.n }; y.gd = no; } else { y.gd = no; y.gk = no; }
  return { ...her(B, l => l.map(e => e.a > k ? { ...e, a: e.a + 1, u: e.u + 1 } : e.u >= k ? { ...e, u: e.u + 1 } : e)), kat: adla([...B.kat.slice(0, k), alt, y, ...B.kat.slice(k + 1)]) };
}
export function katSil(B, k) {
  const kat = B.kat.filter((_, i) => i !== k); if (B.kat[k].cati && kat.length) kat[kat.length - 1] = { ...kat.at(-1), cati: true, gk: B.kat[k].gk, gs: B.kat[k].gs };
  return { ...her(B, l => l.map(e => ({ ...e, a: e.a > k ? e.a - 1 : e.a, u: e.u >= k ? e.u - 1 : e.u })).filter(e => e.u >= e.a)), kat: adla(kat) };
}

/* Pozlar. “S1-Z” biçimindeki ad, S1’in Z kat grubundaki kesitidir */
export const altPoz = (B, tip, ad) => { const g = new Set(B.kat.map(k => k[GRUP[tip]]).filter(Boolean)), i = ad.lastIndexOf('-'); return i > 0 && g.has(ad.slice(i + 1)) && B.poz.some(p => p.tip === tip && p.ad === ad.slice(0, i)) ? [ad.slice(0, i), ad.slice(i + 1)] : null; };
export const anaPozlar = (B, tip) => B.poz.filter(p => p.tip === tip && !altPoz(B, tip, p.ad));
export const pozSay = (B, tip, ad) => B[tip].filter(e => e.p === ad).length;
const ILK = { kolon: { b: 40, h: 40 }, perde: { b: 25, h: 0 }, kiris: { b: 25, h: 50 }, doseme: { b: 0, h: 15, g: 1.5, q: 2 } };
export function pozYeni(B, tip) { const on = onEk(ON[tip]), gor = new Set(B.poz.filter(p => p.tip === tip).map(p => p.ad)), son = anaPozlar(B, tip).at(-1); let n = 1; while (gor.has(on + n)) n++; return [{ ...B, poz: [...B.poz, { b: 0, h: 0, g: 0, q: 0, yon: 'iki', ...ILK[tip], ...son, tip, ad: on + n }] }, on + n]; }
export function pozGrup(B, tip, ad, g) { if (!g || B.poz.some(p => p.tip === tip && p.ad === `${ad}-${g}`)) return B; const i = B.poz.findLastIndex(p => p.tip === tip && (p.ad === ad || altPoz(B, tip, p.ad)?.[0] === ad)), a = B.poz.find(p => p.tip === tip && p.ad === ad); return { ...B, poz: [...B.poz.slice(0, i + 1), { ...a, ad: `${ad}-${g}` }, ...B.poz.slice(i + 1)] }; }
export const pozDegis = (B, tip, ad, o) => ({ ...B, poz: B.poz.map(p => p.tip === tip && p.ad === ad ? { ...p, ...o } : p) });
export function pozAdla(B, tip, ad, y) { y = y.trim(); if (!y || y === ad || B.poz.some(p => p.tip === tip && p.ad === y)) return null; const alt = new Map(B.poz.filter(p => p.tip === tip).map(p => [p.ad, altPoz(B, tip, p.ad)]).filter(q => q[1]?.[0] === ad).map(([a, q]) => [a, `${y}-${q[1]}`])); return { ...B, poz: B.poz.map(p => p.tip !== tip ? p : p.ad === ad ? { ...p, ad: y } : alt.has(p.ad) ? { ...p, ad: alt.get(p.ad) } : p), [tip]: B[tip].map(e => e.p === ad ? { ...e, p: y } : e) }; }
export const pozSil = (B, tip, ad) => ({ ...B, poz: B.poz.filter(p => p.tip !== tip || p.ad !== ad && altPoz(B, tip, p.ad)?.[0] !== ad) });

/* Elemanlar */
export const elBul = (B, no) => { for (const t of TIP) { const e = B[t].find(e => e.no === no); if (e) return { tip: t, e }; } return null; };
export const elDegis = (B, nolar, f) => { const s = new Set(nolar); return her(B, (l, t) => l.some(e => s.has(e.no)) ? l.map(e => s.has(e.no) ? { ...e, ...(typeof f === 'function' ? f(e, t) : f) } : e) : l); };
export const elSil = (B, nolar) => { const s = new Set(nolar); return her(B, l => l.filter(e => !s.has(e.no))); };
export function kolonKoy(B, p, x, y, a, u, don = false) {
  const v = B.kolon.find(e => Math.hypot(e.x - x, e.y - y) < 0.05 && kes(e, a, u)); if (v) return elDegis(B, [v.no], { p, don });
  return { ...B, kolon: [...B.kolon, { no: yeniNo(B), p, x: yuv(x), y: yuv(y), don, kx: 0, ky: 0, a, u }] };
}
/* Kiriş, üstünden geçtiği kolon ve perdelerde açıklıklara ayrılır; perdenin içinde kalan parça atılır */
export function kirisBol(B, x1, y1, x2, y2, a, u) {
  const r = cizgi({ x1, y1, x2, y2 }); if (!(r.L > 0.1)) return []; const t = [0, r.L], ic = [], poz = new Map(B.poz.map(p => [p.tip + p.ad, p]));
  for (const c of B.kolon) { if (!kes(c, a, u)) continue; const k = kolonKesit(c, poz.get('kolon' + c.p) || { b: 30, h: 30 }), q = r.iz(k.x, k.y), g = r.iz(n0(c.x), n0(c.y)); if (Math.abs(q.n) <= (Math.abs(r.s) * k.bx + Math.abs(r.c) * k.by) / 2 + TOL && g.t > 0.1 && g.t < r.L - 0.1) t.push(g.t); }
  for (const w of B.perde) { if (!kes(w, a, u)) continue; const v = cizgi(w), d = r.c * v.s - r.s * v.c; if (Math.abs(d) < 0.02) { const p = r.iz(w.x1, w.y1), q = r.iz(w.x2, w.y2), m = [Math.min(p.t, q.t), Math.max(p.t, q.t)]; if (Math.abs(p.n) < 0.15 && m[1] > 0.05 && m[0] < r.L - 0.05) { ic.push(m); for (const x of m) if (x > 0.1 && x < r.L - 0.1) t.push(x); } } else { const s = ((w.x1 - x1) * v.s - (w.y1 - y1) * v.c) / d, z = ((w.x1 - x1) * r.s - (w.y1 - y1) * r.c) / d; if (s > 0.1 && s < r.L - 0.1 && z > -TOL && z < v.L + TOL) t.push(s); } }
  const l = [...new Set(t.map(yuv))].sort((p, q) => p - q).filter((v, i, d) => !i || v - d[i - 1] > 0.05), son = []; for (let i = 1; i < l.length; i++) { const o = (l[i] + l[i - 1]) / 2; if (!ic.some(m => o > m[0] && o < m[1])) { const p = r.nk(l[i - 1]), q = r.nk(l[i]); son.push([p[0], p[1], q[0], q[1]].map(yuv)); } } return son;
}
const ayni = (e, q) => [[q[0], q[1], q[2], q[3]], [q[2], q[3], q[0], q[1]]].some(p => Math.hypot(e.x1 - p[0], e.y1 - p[1]) < 0.05 && Math.hypot(e.x2 - p[2], e.y2 - p[3]) < 0.05);
export function cizgiKoy(B, tip, p, x1, y1, x2, y2, a, u) {
  if (Math.hypot(x2 - x1, y2 - y1) < 0.1) return B; if (x2 < x1 - 1e-6 || Math.abs(x2 - x1) < 1e-6 && y2 < y1) [x1, y1, x2, y2] = [x2, y2, x1, y1]; let Y = B, no = yeniNo(B);
  for (const q of tip === 'kiris' ? kirisBol(B, x1, y1, x2, y2, a, u) : [[x1, y1, x2, y2].map(yuv)]) { const v = Y[tip].find(e => kes(e, a, u) && ayni(e, q)); Y = v ? elDegis(Y, [v.no], { p }) : { ...Y, [tip]: [...Y[tip], { no: no++, p, x1: q[0], y1: q[1], x2: q[2], y2: q[3], m1: false, m2: false, a, u }] }; }
  // Perdenin bütünüyle içinde kalan kirişler kalkar
  if (tip === 'perde') { const w = cizgi({ x1, y1, x2, y2 }); Y = { ...Y, kiris: Y.kiris.filter(e => !(e.a >= a && e.u <= u && [[e.x1, e.y1], [e.x2, e.y2]].every(n => { const q = w.iz(...n); return Math.abs(q.n) < 0.15 && q.t > -0.05 && q.t < w.L + 0.05; }))) }; } return Y;
}
const icinde = (s, x, y) => x > Math.min(s.x1, s.x2) && x < Math.max(s.x1, s.x2) && y > Math.min(s.y1, s.y2) && y < Math.max(s.y1, s.y2);
export function dosemeKoy(B, k, p, x, y, a, u) { const v = B.doseme.find(e => kes(e, a, u) && icinde(e, x, y)); if (v) return elDegis(B, [v.no], { p }); const g = dosemeBul(B, k).alan.find(s => icinde(s, x, y)); return g ? { ...B, doseme: [...B.doseme, { no: yeniNo(B), p, ...g, m1: false, m2: false, a, u }] } : null; }
/* Kiriş ve perdelerle çevrili bütün boş gözlere döşeme. Dönen: [bina, eklenen sayısı] */
export function dosemeDoldur(B, k, p, a, u) { let no = yeniNo(B); const l = dosemeBul(B, k).alan.filter(s => !B.doseme.some(e => kes(e, a, u) && icinde(e, (s.x1 + s.x2) / 2, (s.y1 + s.y2) / 2))).map(s => ({ no: no++, p, ...s, m1: false, m2: false, a, u })); return [l.length ? { ...B, doseme: [...B.doseme, ...l] } : B, l.length]; }

/* İşaretçinin tutunduğu nokta: aks kesişimi, kolon ya da eleman ucu, aks üstü, 5 cm’lik ağ. tol: m */
export function tutun(B, k, x, y, tol) {
  const yk = (l, v) => l.reduce((e, a) => !e || Math.abs(a.u - v) < Math.abs(e.u - v) ? a : e, null), ax = yk(B.x, x), ay = yk(B.y, y), dx = ax && Math.abs(ax.u - x) < tol, dy = ay && Math.abs(ay.u - y) < tol; if (dx && dy) return { x: ax.u, y: ay.u, tur: 'aks', ad: ay.ad + '-' + ax.ad };
  let en = null; const bak = (a, b) => { const d = Math.hypot(a - x, b - y); if (d < tol && (!en || d < en.d)) en = { d, x: a, y: b }; }; for (const e of B.kolon) if (katta(k)(e)) bak(n0(e.x), n0(e.y)); for (const t of ['perde', 'kiris']) for (const e of B[t]) if (katta(k)(e)) { bak(e.x1, e.y1); bak(e.x2, e.y2); } if (en) return { x: en.x, y: en.y, tur: 'uc', ad: '' };
  const r = v => Math.round(v * 20) / 20; return { x: dx ? ax.u : r(x), y: dy ? ay.u : r(y), tur: dx || dy ? 'ustu' : 'ag', ad: dx ? ax.ad : dy ? ay.ad : '' };
}
/* Noktadaki eleman: kolon, perde, kiriş, döşeme sırasıyla */
export function noktadaki(B, k, x, y, tol) {
  const poz = new Map(B.poz.map(p => [p.tip + p.ad, p])), ic = katta(k); for (const c of B.kolon) if (ic(c)) { const q = kolonKesit(c, poz.get('kolon' + c.p) || { b: 30, h: 30 }); if (Math.abs(x - q.x) < q.bx / 2 + tol / 2 && Math.abs(y - q.y) < q.by / 2 + tol / 2) return { tip: 'kolon', e: c }; }
  for (const t of ['perde', 'kiris']) { let en = null; for (const e of B[t]) if (ic(e)) { const q = cizgi(e).iz(x, y), L = Math.hypot(e.x2 - e.x1, e.y2 - e.y1), y2 = n0(poz.get(t + e.p)?.b) / 200; if (q.t > -tol / 2 && q.t < L + tol / 2 && Math.abs(q.n) < Math.max(y2, tol) && (!en || Math.abs(q.n) < en.n)) en = { n: Math.abs(q.n), e }; } if (en) return { tip: t, e: en.e }; }
  const s = B.doseme.find(e => ic(e) && icinde(e, x, y)); return s ? { tip: 'doseme', e: s } : null;
}
