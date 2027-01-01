/* Betonarme kesit çözümü, TS 500 varsayımlarıyla:
   düzlem kesit düzlem kalır, εcu = 0,003, eşdeğer basınç bloğu 0,85·fcd × k1·c, çelik elastoplastik (Es = 2·10⁵ MPa).
   Kesit çokgeni ve çubuk koordinatları mm, gerilme MPa, sonuç kN ve kNm. Basınç artı işaretlidir. */
import { ES, ECU, alan } from './malzeme.js';

export const dikdortgen = (b, h) => [[-b / 2, -h / 2], [b / 2, -h / 2], [b / 2, h / 2], [-b / 2, h / 2]];
export const daire = (D, n = 96) => {
  // Alanı gerçek daireye eşit çokgen
  const r = D / 2 * Math.sqrt(2 * Math.PI / n / Math.sin(2 * Math.PI / n));
  return Array.from({ length: n }, (_, i) => [r * Math.cos(2 * Math.PI * i / n), r * Math.sin(2 * Math.PI * i / n)]);
};

export function cokgen(p) {
  let A = 0, X = 0, Y = 0;
  for (let i = 0; i < p.length; i++) {
    const [x0, y0] = p[i], [x1, y1] = p[(i + 1) % p.length], k = x0 * y1 - x1 * y0;
    A += k; X += (x0 + x1) * k; Y += (y0 + y1) * k;
  }
  A /= 2;
  return A ? { A: Math.abs(A), x: X / (6 * A), y: Y / (6 * A) } : { A: 0, x: 0, y: 0 };
}
// Yarı düzlem ile kırpma: nx·x + ny·y ≥ s tarafı kalır
function kirp(p, nx, ny, s) {
  const r = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], da = nx * a[0] + ny * a[1] - s, db = nx * b[0] + ny * b[1] - s;
    if (da >= 0) r.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); r.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); }
  }
  return r;
}

/* kesit: { poly, cubuk: [{ x, y, cap } | { x, y, As }], m (malzeme), mx?, my? (moment merkezi) } */
export function kesitHazirla(k) {
  const g = cokgen(k.poly), cub = k.cubuk.map(c => ({ x: c.x, y: c.y, As: c.As != null ? c.As : alan(c.cap) }));
  return { ...k, cubuk: cub, Ac: g.A, xo: k.xo != null ? k.xo : g.x, yo: k.yo != null ? k.yo : g.y, As: cub.reduce((t, c) => t + c.As, 0) };
}

// Basınç kenarı (cosθ, sinθ) yönünde, tarafsız eksen derinliği c iken iç kuvvetler
export function icKuvvet(k, teta, c) {
  const nx = Math.cos(teta), ny = Math.sin(teta), { fcd, fyd, k1 } = k.m;
  let ust = -Infinity; for (const [x, y] of k.poly) ust = Math.max(ust, nx * x + ny * y);
  const a = k1 * c, blok = kirp(k.poly, nx, ny, ust - a), g = blok.length > 2 ? cokgen(blok) : { A: 0, x: 0, y: 0 };
  let N = 0.85 * fcd * g.A, Mx = N * (g.x - k.xo), My = N * (g.y - k.yo), en = -Infinity;
  for (const s of k.cubuk) {
    const d = ust - (nx * s.x + ny * s.y), eps = ECU * (c - d) / c, sig = Math.max(-fyd, Math.min(fyd, eps * ES));
    const F = s.As * (sig - (d <= a && sig > 0 ? 0.85 * fcd : 0));
    N += F; Mx += F * (s.x - k.xo); My += F * (s.y - k.yo); en = Math.max(en, -eps);
  }
  return { N: N / 1e3, Mx: Mx / 1e6, My: My / 1e6, epsS: en, c };
}

export const Npmax = k => (0.85 * k.m.fcd * (k.Ac - k.As) + k.As * k.m.fyd) / 1e3;
export const Npmin = k => -k.As * k.m.fyd / 1e3;

// Verilen N için tarafsız eksen (N, c ile tekdüze artar)
export function momentN(k, teta, N) {
  let a = 1e-3, b = 1;
  const boy = Math.max(...k.poly.map(p => Math.hypot(p[0], p[1]))) * 2;
  if (N >= Npmax(k) - 1e-6 || N <= Npmin(k) + 1e-6) return { N, Mx: 0, My: 0, c: N > 0 ? Infinity : 0, epsS: 0 };
  b = boy; while (icKuvvet(k, teta, b).N < N && b < boy * 1e4) b *= 2;
  for (let i = 0; i < 70; i++) { const c = (a + b) / 2; if (icKuvvet(k, teta, c).N < N) a = c; else b = c; }
  return icKuvvet(k, teta, (a + b) / 2);
}

// N sabitken iki eksenli moment dayanım çevresi
export function cevre(k, N, n = 72) {
  return Array.from({ length: n }, (_, i) => { const t = 2 * Math.PI * i / n, r = momentN(k, t, N); return { t, x: r.Mx, y: r.My }; });
}
// (Mx, My) isteminin dayanım çevresine oranı
export function ikiEksenliOran(k, N, Mx, My, cv) {
  if (N > Npmax(k) || N < Npmin(k)) return { oran: Infinity, Mr: 0 };
  const M = Math.hypot(Mx, My), p = cv || cevre(k, N);
  if (M < 1e-9) return { oran: 0, Mr: Infinity };
  const ux = Mx / M, uy = My / M; let en = Infinity;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], ex = b.x - a.x, ey = b.y - a.y, det = ux * -ey + uy * ex;
    if (Math.abs(det) < 1e-12) continue;
    const r = (a.x * -ey + a.y * ex) / det, s = (ux * a.y - uy * a.x) / det;
    if (r > 0 && s >= -1e-9 && s <= 1 + 1e-9) en = Math.min(en, r);
  }
  return { oran: M / en, Mr: en };
}

// Tek eksenli N–M eğrisi (θ sabit), basınçtan çekmeye
export function etkilesim(k, teta, n = 60) {
  const s = [{ N: Npmax(k), M: 0 }], h = Math.max(...k.poly.map(p => Math.hypot(p[0], p[1]))) * 2, ux = Math.cos(teta), uy = Math.sin(teta);
  for (let i = 0; i <= n; i++) {
    const c = h * Math.pow(10, 0.6 - 2.4 * i / n), r = icKuvvet(k, teta, c);
    s.push({ N: r.N, M: r.Mx * ux + r.My * uy });
  }
  s.push({ N: Npmin(k), M: 0 });
  return s;
}
// Dengeli duruma yakın en büyük moment (N aralığı içinde)
export function enBuyukMr(k, teta, Nmin, Nmax, n = 24) {
  let en = { Mr: -Infinity, N: Nmin };
  for (let i = 0; i <= n; i++) {
    const N = Nmin + (Nmax - Nmin) * i / n, r = momentN(k, teta, N), M = r.Mx * Math.cos(teta) + r.My * Math.sin(teta);
    if (M > en.Mr) en = { Mr: M, N };
  }
  return en;
}
export function mr(k, teta, N) { const r = momentN(k, teta, N); return { Mr: r.Mx * Math.cos(teta) + r.My * Math.sin(teta), c: r.c, epsS: r.epsS }; }
