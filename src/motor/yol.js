/* Donatı eksen çizgileri (cm). Büküm yarıçapları kesim boyu hesabındakiyle aynıdır,
   bu yüzden 3B'deki çubuğun boyu ile listedeki kesim boyu birbirini denetler. */
import { kancaDuz } from './kural.js';
const PI = Math.PI;
const ekle = (a, b, t) => [a[0] + b[0] * t, a[1] + b[1] * t, (a[2] || 0) + (b[2] || 0) * t];
const fark = (a, b) => [b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)];
const boyV = v => Math.hypot(v[0], v[1], v[2] || 0);
const birimV = v => { const l = boyV(v) || 1; return [v[0] / l, v[1] / l, (v[2] || 0) / l]; };

export const yolBoyu = p => { let t = 0; for (let i = 1; i < p.length; i++) t += boyV(fark(p[i - 1], p[i])); return t; };

// Köşeli çizgiyi R eksen yarıçapıyla yuvarlatır
export function yuvarlat(pts, R, n = 6) {
  const r = [pts[0].length === 3 ? pts[0] : [...pts[0], 0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], u = birimV(fark(p, pts[i - 1])), v = birimV(fark(p, pts[i + 1]));
    const cos = u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ac = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (ac > PI - 1e-4) { r.push([p[0], p[1], p[2] || 0]); continue; }
    const t = R / Math.tan(ac / 2), a = ekle(p, u, t), w = birimV([u[0] + v[0], u[1] + v[1], u[2] + v[2]]), m = ekle(p, w, R / Math.sin(ac / 2));
    const e1 = birimV(fark(m, a)), don = PI - ac, e2 = birimV([-u[0] - 0, -u[1], -u[2]]);
    for (let k = 0; k <= n; k++) { const f = don * k / n; r.push([m[0] + R * (e1[0] * Math.cos(f) + e2[0] * Math.sin(f)), m[1] + R * (e1[1] * Math.cos(f) + e2[1] * Math.sin(f)), m[2] + R * (e1[2] * Math.cos(f) + e2[2] * Math.sin(f))]); }
  }
  const s = pts[pts.length - 1]; r.push([s[0], s[1], s[2] || 0]);
  return r;
}
const yay = (cx, cy, R, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + R * Math.cos(t), cy + R * Math.sin(t)]; });

const egri = (cap, ic) => (ic * cap / 2 + cap / 2) / 10;           // eksen yarıçapı, cm
const duzUc = (cap, ayar) => kancaDuz(cap, ayar) / 10;             // cm
export const capCm = cap => cap / 10;

/* Kapalı etriye: dıştan dışa A×B, merkezde, xy düzleminde. Kanca (-x, +y) köşesinde. */
export function etriyeYolu(A, B, cap, ayar) {
  const f = cap / 10, R = egri(cap, ayar.icCapEtriye || 5), d = duzUc(cap, ayar), x = A / 2 - f / 2, y = B / 2 - f / 2, k = Math.SQRT1_2;
  const p = [];
  const ust = yay(-x + R, y - R, R, 1.25 * PI, 0.5 * PI, 9);
  p.push([ust[0][0] + d * k, ust[0][1] - d * k], ...ust);
  p.push(...yay(x - R, y - R, R, PI / 2, 0, 6), ...yay(x - R, -y + R, R, 0, -PI / 2, 6), ...yay(-x + R, -y + R, R, -PI / 2, -PI, 6));
  const son = yay(-x + R, y - R, R, PI, 0.25 * PI, 9);
  p.push(...son, [son[9][0] + d * k, son[9][1] - d * k]);
  // Uçlar birbirine girmesin diye eksen boyunca bir çap kadar kayar
  return p.map((q, i) => [q[0], q[1], f * 1.05 * i / (p.length - 1)]);
}
/* Çiroz: x ekseni boyunca, dıştan dışa A; kancalar -y tarafına döner. */
export function cirozYolu(A, cap, ayar) {
  const f = cap / 10, R = egri(cap, ayar.icCapEtriye || 5), d = duzUc(cap, ayar), x = A / 2 - f / 2 - R, k = Math.SQRT1_2;
  const sol = yay(-x, -R, R, 1.25 * PI, 0.5 * PI, 9), sag = yay(x, -R, R, 0.5 * PI, -0.25 * PI, 9);
  return [[sol[0][0] + d * k, sol[0][1] - d * k], ...sol, ...sag, [sag[9][0] - d * k, sag[9][1] - d * k]].map(q => [q[0], q[1], 0]);
}
/* Çember etriye: dış çap D, uçlar 135° içeri kıvrılır. */
export function cemberYolu(D, cap, ayar) {
  const f = cap / 10, r = D / 2 - f / 2, R = egri(cap, ayar.icCapEtriye || 5), d = duzUc(cap, ayar), c = PI * 0.5;
  const g = yay(0, 0, r, c, c - 2 * PI, 48);
  const cx = (r - R) * Math.cos(c), cy = (r - R) * Math.sin(c), k = Math.SQRT1_2;
  const bas = yay(cx, cy, R, c + 0.75 * PI, c, 9), son = yay(cx, cy, R, c, c - 0.75 * PI, 9);
  const p = [[bas[0][0] + d * k, bas[0][1] - d * k], ...bas, ...g.slice(1), ...son.slice(1), [son[9][0] - d * k, son[9][1] - d * k]];
  return p.map((q, i) => [q[0], q[1], f * 1.05 * i / (p.length - 1)]);
}
/* Düz, L ve U çubuklar: ölçüler dıştan dışa. u: ana doğrultu, v: gönye doğrultusu (birim vektörler), p0: ana kolun başındaki dış köşe. */
/* Kalınlığa sığan gönye kolu; bükümün kendisinden kısa kalıyorsa çubuk düz biter */
export const kolSig = (kol, cap, ayar) => kol >= ((+ayar.icCapBoyuna || 6) / 2 + 1) * cap / 10 ? kol : 0;
export function gonyeliYol(p0, u, v, a, solKol, sagKol, cap, ayar) {
  const f = cap / 20, R = egri(cap, ayar.icCapBoyuna || 6), s = solKol > 0, e = sagKol > 0;
  const A = ekle(p0, u, s ? f : 0), B = ekle(p0, u, a - (e ? f : 0)), kay = q => ekle(q, v, f);
  const p = [];
  if (s) p.push(ekle(ekle(p0, u, f), v, solKol));
  p.push(kay(A), kay(B));
  if (e) p.push(ekle(ekle(p0, u, a - f), v, sagKol));
  return yuvarlat(p, R);
}
export const tasi = (p, t) => p.map(q => [q[0] + t[0], q[1] + t[1], (q[2] || 0) + (t[2] || 0)]);
export const cevir = (p, f) => p.map(q => f(q[0], q[1], q[2] || 0));
// z ekseni çevresinde döndürme
export const donZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(q => [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2] || 0]); };

/* z0–z1 arasını en çok s aralıkla eşit böler, uçlar dahil */
export function dagit(z0, z1, s) {
  if (z1 - z0 < 1e-6) return [z0];
  const n = Math.max(1, Math.ceil((z1 - z0) / s - 1e-9));
  return Array.from({ length: n + 1 }, (_, i) => z0 + (z1 - z0) * i / n);
}
/* Kesit düzlemine dik giden çubuk boykesitte nokta görünür */
const yayilma = (p, i) => Math.max(...p.map(n => n[i])) - Math.min(...p.map(n => n[i]));
/* Planda hangi takımlar görünür: düşey gövdenin çubukları (yuz) temel planına girmez */
export const altTakim = t => /^(alt|bottom) [xy]/.test(t.ad);
export const planTakim = (u, kat) => u.takimlar.filter(t => t.yer.length && !t.yuz && (kat === 'alt') === altTakim(t));
export const dikKesen = (p, q) => { if (yayilma(p, 1) < 3 * Math.max(yayilma(p, 0), yayilma(p, 2), 1)) return null; const m = p[p.length >> 1]; return [m[0] + q[0], m[2] + q[2]]; };
// Ardışık bölgeler: ortak sınır bir kez sayılır
export function bolgeDagit(bol) {
  const r = []; bol.forEach((b, i) => { if (b.son - b.bas < 1e-6) return; const d = dagit(b.bas, b.son, b.s); r.push(...(r.length ? d.slice(1) : d)); });
  return r;
}
