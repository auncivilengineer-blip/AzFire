/* Betonarme kesit çözümü: düzlem kesit düzlem kalır, eşdeğer dikdörtgen basınç bloğu m.sb × m.k1·c, çelik elastoplastik (Es = 2·10⁵ MPa).
   Blok ve εcu malzemeden gelir: TS 500 (0,85·fcd, k1, 0,003), ACI 318 (0,85·f'c, β1, 0,003).
   m.ec2 verilirse (EN 1992-1-1) parabol–dikdörtgen diyagram kullanılır: basınç bölgesi köşeye doğru daralan kesitlerde de geçerlidir (3.1.7(1)).
   k.phi verilirse iç kuvvetler her birim deformasyon durumunun kendi katsayısıyla azaltılır (ACI 318 Tablo 21.2.2).
   Kesit çokgeni, boşlukları ve çubuk koordinatları mm, gerilme MPa, sonuç kN ve kNm. Basınç artı işaretlidir. */
import { ES, alan } from './malzeme.js';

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
// Çokgenin d ≥ s tarafında kalan parçası (d: köşelerin eksen yönündeki izdüşümü): iki kat alan ve birinci momentler T'ye eklenir
function dilim(p, d, s, T) {
  let fx = 0, fy = 0, px = 0, py = 0, n = 0, A = 0, X = 0, Y = 0; const m = p.length;
  const ekle = (x, y) => { if (n++) { const k = px * y - x * py; A += k; X += (px + x) * k; Y += (py + y) * k; } else { fx = x; fy = y; } px = x; py = y; };
  for (let i = 0; i < m; i++) {
    const j = i + 1 < m ? i + 1 : 0, da = d[i] - s, db = d[j] - s, a = p[i], b = p[j];
    if (da >= 0) ekle(a[0], a[1]);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); ekle(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])); }
  }
  if (n < 3) return; const k = px * fy - fx * py; A += k; X += (px + fx) * k; Y += (py + fy) * k; const yon = (A < 0 ? -1 : 1) * T.kat; T.A += yon * A; T.X += yon * X; T.Y += yon * Y;
}

// Dolu çokgenden boşlukları düşer
function net(p, bosluk) {
  const g = p.length > 2 ? cokgen(p) : { A: 0, x: 0, y: 0 };
  if (!bosluk) return g;
  let A = g.A, X = g.A * g.x, Y = g.A * g.y;
  for (const b of bosluk) { if (b.length < 3) continue; const q = cokgen(b); A -= q.A; X -= q.A * q.x; Y -= q.A * q.y; }
  return A > 1e-9 ? { A, x: X / A, y: Y / A } : { A: 0, x: 0, y: 0 };
}

/* kesit: { poly, bosluk?: [çokgen], cubuk: [{ x, y, cap } | { x, y, As }], m (malzeme), xo?, yo? (moment merkezi), phi?: εs → φ } */
export function kesitHazirla(k) {
  const g = net(k.poly, k.bosluk), cub = k.cubuk.map(c => ({ x: c.x, y: c.y, As: c.As != null ? c.As : alan(c.cap) }));
  return { ...k, cubuk: cub, Ac: g.A, xo: k.xo != null ? k.xo : g.x, yo: k.yo != null ? k.yo : g.y, As: cub.reduce((t, c) => t + c.As, 0) };
}

/* Parabol–dikdörtgen gerilme hacmi, gerilme ekseninde 3 noktalı Gauss ile: [ağırlık, εc/εc2], εc/εc2 = 1 − √(1 − σ/fcd) */
const KATMAN = [0.5 - Math.sqrt(0.15), 0.5, 0.5 + Math.sqrt(0.15)].map((s, i) => [[5, 8, 5][i] / 18, 1 - Math.sqrt(1 - s)]);
/* Basınç kenarı (cosθ, sinθ) yönünde olan kesitin tarafsız eksen derinliğine göre iç kuvvetleri: c → { N, Mx, My, … }.
   İzdüşümler bir kez alınır; aynı doğrultuda çok sayıda c denendiği için hesap süresini bu belirler. */
function yonlu(k, teta) {
  const nx = Math.cos(teta), ny = Math.sin(teta), { sb, fyd, k1, ecu, ec2 } = k.m, iz = p => p.map(q => nx * q[0] + ny * q[1]), dp = iz(k.poly), db = k.bosluk ? k.bosluk.map(iz) : [], ust = Math.max(...dp), alt = Math.min(...dp), C = k.cubuk, nc = C.length, dc = C.map(s => ust - (nx * s.x + ny * s.y)), kt = ec2 ? KATMAN : [[1]], T = { A: 0, X: 0, Y: 0, kat: 1 };
  return c => {
    // EN 1992-1-1 Şekil 6.1: kesitin tümü basınçtaysa birim kısalma εc2 noktasından geçer
    const ek = ec2 && c > ust - alt ? ec2 * c / (c - (1 - ec2 / ecu) * (ust - alt)) : ecu, a = k1 * c;
    let N = 0, Mx = 0, My = 0, en = -Infinity;
    for (const [w, e] of kt) {
      const s = ust - (ec2 ? c * (1 - e * ec2 / ek) : a); T.A = T.X = T.Y = 0; T.kat = 1; dilim(k.poly, dp, s, T); T.kat = -1; for (let i = 0; i < db.length; i++) dilim(k.bosluk[i], db[i], s, T);
      const A = T.A / 2; if (!(A > 1e-9)) continue; const F = w * sb; N += F * A; Mx += F * (T.X / 6 - A * k.xo); My += F * (T.Y / 6 - A * k.yo);
    }
    for (let i = 0; i < nc; i++) {
      const s = C[i], d = dc[i], eps = ek * (c - d) / c, sig = Math.max(-fyd, Math.min(fyd, eps * ES));
      const sc = ec2 ? (eps > 0 ? sb * (1 - Math.pow(1 - Math.min(1, eps / ec2), 2)) : 0) : d <= a && sig > 0 ? sb : 0, F = s.As * (sig - sc);
      N += F; Mx += F * (s.x - k.xo); My += F * (s.y - k.yo); if (-eps > en) en = -eps;
    }
    const f = k.phi ? k.phi(en) : 1;
    return { N: f * N / 1e3, Mx: f * Mx / 1e6, My: f * My / 1e6, epsS: en, c, phi: f };
  };
}
export const icKuvvet = (k, teta, c) => yonlu(k, teta)(c);

export const Npmax = k => (k.phi ? k.phi(-1) : 1) * (k.m.sb * (k.Ac - k.As) + k.As * (k.m.ec2 ? Math.min(k.m.fyd, k.m.ec2 * ES) : k.m.fyd)) / 1e3;
export const Npmin = k => -(k.phi ? k.phi(1) : 1) * k.As * k.m.fyd / 1e3;
// ACI 318-19 Tablo 21.2.2: φ, en dıştaki çekme çubuğunun birim uzamasına göre
export const phiAci = (m, spiral) => Object.assign(e => { const b = spiral ? 0.75 : 0.65; return e <= m.ety ? b : e >= m.ety + 0.003 ? 0.9 : b + (0.9 - b) * (e - m.ety) / 0.003; }, { iz: (spiral ? 's' : 'e') + m.ety });

// Verilen N için tarafsız eksen (N, c ile tekdüze artar)
export function momentN(k, teta, N) {
  let a = 1e-3, b = 1;
  const boy = Math.max(...k.poly.map(p => Math.hypot(p[0], p[1]))) * 2;
  if (N >= Npmax(k) - 1e-6 || N <= Npmin(k) + 1e-6) return { N, Mx: 0, My: 0, c: N > 0 ? Infinity : 0, epsS: 0 };
  const ic = yonlu(k, teta); b = boy; while (ic(b).N < N && b < boy * 1e4) b *= 2;
  // Önce ikiye bölme, kök iyice sıkışınca kirişlerle (Illinois); eksen derinliği 10⁻⁹·kesit boyuna kadar kesindir
  for (let i = 0; i < 12; i++) { const c = (a + b) / 2; if (ic(c).N < N) a = c; else b = c; }
  let fa = ic(a).N - N, fb = ic(b).N - N, y = 0;
  for (let i = 0; i < 60 && b - a > 1e-9 * boy; i++) {
    let c = i % 8 < 7 && fb > fa ? (a * fb - b * fa) / (fb - fa) : (a + b) / 2; if (!(c > a && c < b)) c = (a + b) / 2;
    const r = ic(c), f = r.N - N; if (Math.abs(f) < 1e-9 * (1 + Math.abs(N))) return r;
    if (f < 0) { a = c; fa = f; if (y === -1) fb /= 2; y = -1; } else { b = c; fb = f; if (y === 1) fa /= 2; y = 1; }
  }
  return ic((a + b) / 2);
}

/* Aynı kesitin aynı sorusu bir kez çözülür: etriye değişince kolonun, yükü değişmeyen perdenin dayanımı yeniden hesaplanmaz */
const AKIL = new Map(), IZ = new WeakMap();
function akil(k, soru, f) {
  if (k.phi && !k.phi.iz) return f();
  let iz = IZ.get(k); if (!iz) IZ.set(k, iz = JSON.stringify([k.poly, k.bosluk, k.cubuk, k.m.sb, k.m.fyd, k.m.k1, k.m.ecu, k.m.ec2, k.xo, k.yo, k.phi && k.phi.iz]));
  const a = soru + iz; let r = AKIL.get(a); if (!r) { if (AKIL.size > 1500) AKIL.clear(); AKIL.set(a, r = f()); } return r;
}
// N sabitken iki eksenli moment dayanım çevresi
export const cevre = (k, N, n = 72) => akil(k, 'c' + N + '/' + n, () => cevreBul(k, N, n));
function cevreBul(k, N, n) {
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

/* Yalnız çizimde gereken eğri, ilk istendiğinde hesaplanır */
export const tembel = (o, ad, f) => Object.defineProperty(o, ad, { configurable: true, enumerable: true, get() { const v = f(); Object.defineProperty(o, ad, { value: v, configurable: true, enumerable: true, writable: true }); return v; } });
// Tek eksenli N–M eğrisi (θ sabit), basınçtan çekmeye
export const etkilesim = (k, teta, n = 60) => akil(k, 'e' + teta + '/' + n, () => etkilesimBul(k, teta, n));
function etkilesimBul(k, teta, n) {
  const s = [{ N: Npmax(k), M: 0 }], h = Math.max(...k.poly.map(p => Math.hypot(p[0], p[1]))) * 2, ux = Math.cos(teta), uy = Math.sin(teta), ic = yonlu(k, teta);
  for (let i = 0; i <= n; i++) {
    const c = h * Math.pow(10, 0.6 - 2.4 * i / n), r = ic(c);
    s.push({ N: r.N, M: r.Mx * ux + r.My * uy });
  }
  s.push({ N: Npmin(k), M: 0 });
  return s;
}
// Dengeli duruma yakın en büyük moment (N aralığı içinde)
export const enBuyukMr = (k, teta, Nmin, Nmax, n = 24) => akil(k, 'm' + [teta, Nmin, Nmax, n], () => enBuyukBul(k, teta, Nmin, Nmax, n));
function enBuyukBul(k, teta, Nmin, Nmax, n) {
  let en = { Mr: -Infinity, N: Nmin };
  for (let i = 0; i <= n; i++) {
    const N = Nmin + (Nmax - Nmin) * i / n, r = momentN(k, teta, N), M = r.Mx * Math.cos(teta) + r.My * Math.sin(teta);
    if (M > en.Mr) en = { Mr: M, N };
  }
  return en;
}
export function mr(k, teta, N) { const r = momentN(k, teta, N); return { Mr: r.Mx * Math.cos(teta) + r.My * Math.sin(teta), c: r.c, epsS: r.epsS }; }
