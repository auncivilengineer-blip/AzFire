/* Düz ve kollu perdenin ortak anlatımı. ACI 318 ve Eurocode perde denetimleri iki türü de bu biçimde okur.
   Boylar cm; kesit ve gerilme hesabı mm, MPa; kuvvet kN, moment kNm. */
import { alan, n0 } from './ortak.js';
import { cokgen, mr, momentN, cevre, tembel, ikiEksenliOran, Npmax, Npmin, etkilesim } from '../kesit.js';
import { uyari, tr, adli } from '../bicim.js';
import * as duz from './perde.js';
import * as kollu from './kperde.js';

const EKS = { x: [1, 0], y: [0, 1] }, ACI = { x: [0, Math.PI], y: [Math.PI / 2, -Math.PI / 2] };

/* parca: { ad, ek, y, L, b, uc, kar, gov, gx, blg }. blg: sarılan bölge { tip, a, b, boy, A, B, kon (kol yerleri), bag (tutulan çubuk yerleri), As, ro, ad } */
export function duvar(g, ayar, u) {
  const o = u.ozet, cok = !!o.K, pp = n0(g.pp), fe = n0(g.ce) / 10, cu = n0(g.cu), oc = pp + Math.max(fe, n0(g.cy) / 10) + cu / 20, H = n0(g.H), Hw = n0(g.Hw) || H;
  const icinde = (k, c) => { const [x, y] = k.f(0, 0), s = (c.x - x) * k.ds[0] + (c.y - y) * k.ds[1], t = (c.x - x) * k.dt[0] + (c.y - y) * k.dt[1]; return s > 0 && s < k.L && Math.abs(t) < k.b / 2 ? s : -1; };
  let P;
  if (!cok) {
    const L = n0(g.Lw), b = n0(g.bw), k = { ad: '', ek: '', y: false, L, b, kar: 0, uc: ['serbest', 'serbest'], gov: Math.max(0, o.govdeBoy), gx: o.gx, f: (s, t) => [s - L / 2, t], ds: [1, 0], dt: [0, 1] };
    k.blg = [0, 1].map(j => ({ tip: 'serbest', j, a: j ? L - o.lu : 0, b: j ? L : o.lu, A: o.A, B: o.B, kon: [pp + fe / 2, ...o.cir, o.lu - fe / 2], bag: [o.kol[0], ...o.cir, o.kol[o.kol.length - 1]], ad: 'uç bölgesi' })); P = [k];
  } else P = o.K.map(k => {
    const B = k.b - 2 * pp, bas = pp + fe / 2, BL = o.bas ? 'birleşim' : 'köşe';
    return { ...k, ek: ', ' + k.ad, blg: k.blg.map(z => {
      const S = s => z.j ? k.L - s : s, yari = z.tip === 'ara' || z.tip === 'tam', e = k.L / 2, h = k.kar / 2 - oc;
      const kon = [z.tip === 'ara' ? z.a + fe / 2 : bas, ...(yari ? [e - k.kar / 2 + bas, e + k.kar / 2 - bas] : z.tip === 'kose' ? [k.kar - bas] : []), ...z.cir.map(S), z.tip === 'ara' ? z.b - fe / 2 : z.tip === 'tam' ? k.L - bas : z.b - z.a - fe / 2];
      const bag = yari ? [e - h, e + h, ...z.sira] : z.tip === 'kose' ? [oc, k.kar - oc, ...z.sira.map(S)] : [Math.min(...z.sira), Math.max(...z.sira), ...z.cir];
      return { ...z, B, kon, bag, ad: `${z.tip === 'serbest' ? 'serbest uç' : BL}, ${k.ad}` };
    }) };
  });
  for (const k of P) {
    const bar = o.cubuk.map(c => [icinde(k, c), c]).filter(q => q[0] >= 0); k.narin = Hw / k.L >= 2; k.As = bar.reduce((t, [, c]) => t + alan(c.cap), 0);
    k.uctaki = (x, j) => bar.reduce((t, [s, c]) => t + ((j ? k.L - s : s) <= x ? alan(c.cap) : 0), 0);
    k.roD = k.gov > 0 ? k.gx.length * 2 * alan(n0(g.cd)) / (k.gov * k.b * 100) : 0; k.roY = 2 * alan(n0(g.cy)) / (k.b * H * 100 / Math.ceil(H / (n0(g.sy) || 25) - 1e-9));
    for (const z of k.blg) {
      z.k = k; z.boy = z.b - z.a; z.As = bar.reduce((t, [s, c]) => t + (s > z.a - 1e-6 && s < z.b + 1e-6 ? alan(c.cap) : 0), 0); z.ro = z.As / (z.boy * k.b * 100); z.bag.sort((p, q) => p - q);
      z.dizi = z.bag.slice(1).map((x, i) => (x - z.bag[i]) * 10); z.en = (k.b - 2 * oc) * 10; z.ara = Math.max(...z.dizi, z.en); // tutulan çubukların eksen aralıkları, mm
    }
  }
  const yk = adli(g.yukler).map(y => cok ? y : { ...y, Mx: y.M, My: 0, Vx: y.V, Vy: 0 }).filter(y => ['N', 'Mx', 'My', 'Vx', 'Vy'].some(q => n0(y[q]))).map(y => ({ ad: y.ad, E: !!y.E, N: n0(y.N), Mx: n0(y.Mx), My: n0(y.My), Vx: n0(y.Vx), Vy: n0(y.Vy) }));
  const yon = [{ e: 'x', ad: cok ? ', x yönü' : '', P: P.filter(k => !k.y) }, ...(cok ? [{ e: 'y', ad: ', y yönü', P: P.filter(k => k.y) }] : [])];
  for (const q of yon) { q.ana = q.P.reduce((a, b) => b.L > a.L ? b : a); q.Lw = q.ana.L; q.narin = Hw / q.Lw >= 2; q.Acv = q.P.reduce((t, k) => t + k.L * k.b * 100, 0); q.uc = [q.ana.blg[q.ana.blg.length - 1], q.ana.blg[0]]; }
  return { o, cok, P, tek: P.filter(k => !k.es), yon, yk, E: yk.filter(y => y.E), k: (cok ? kollu : duz).kesitYap(g, ayar, o), H, Hw, hs: H - (n0(g.hp) || 0), Ac: (cok ? o.Ac : n0(g.Lw) * n0(g.bw)) * 100, ters: !cok || g.ters };
}
export const mEnb = (yk, e) => Math.max(0, ...yk.map(y => Math.abs(y['M' + e])));
export const nEnb = (D, g) => Math.max(n0(g.Ndm), ...D.E.map(y => y.N), ...(D.E.length || n0(g.Ndm) ? [] : D.yk.map(y => y.N)), ...(D.yk.length || n0(g.Ndm) ? [] : [0]));
// e yönünde, öteki eksende moment yokken taşıma gücü: [+, −]
export const mrYon = (D, k, e, N) => D.cok ? (cv => [1, -1].map(s => ikiEksenliOran(k, N, EKS[e][0] * s, EKS[e][1] * s, cv).Mr))(cevre(k, N)) : [0, Math.PI].map(t => mr(k, t, N).Mr);
// Tarafsız eksen derinliği (mm), i = 0: artı uç basınçta, 1: eksi uç
export const cYon = (k, e, i, N) => momentN(k, ACI[e][i], N).c;
/* Aynı perdenin taban kesiti. kes(D, g): kullanılacak kesit; Md: taban momenti */
export function tabani(g, ayar, ctx, D, kes) {
  const tip = D.cok ? 'kperde' : 'perde', t0 = g.taban ? ((ctx && ctx.elemanlar) || []).find(e => e.id === g.taban && e.tip === tip) : null, mod = D.cok ? kollu : duz, ver = (G, d) => ({ D: d, k: kes(d), N: nEnb(d, G), Md: e => n0(G['Md' + (D.cok ? e : '')]) || mEnb(d.yk, e) });
  if (t0 && t0.g !== g) { const d = duvar(t0.g, ayar, mod.uret(t0.g, ayar)); if (d.yk.length) return { ad: t0.ad, ...ver(t0.g, d) }; }
  return { yok: !!g.taban && !(t0 && t0.g === g), kendi: true, ...ver(g, D) };
}
/* Elle girilen taban momenti tablodakinden büyükse taşıma gücü / istem oranı, dolayısıyla tasarım kesmesi küçülür */
export const mdUyari = (L, madde, g, D, TB, q) => { const e = D.cok ? q.e : '', M = n0(g['Md' + e]), T = mEnb(D.yk, q.e); if (TB.kendi && !g.taban && g.kritik && M > 1.005 * T && T > 0) L.push(uyari(madde, 'Taban momenti' + q.ad, `Girilen ${tr(M, 0)} kNm, yük tablosundaki en büyük momentten (${tr(T, 0)} kNm) büyük: tasarım kesmesi küçük çıkar. Alanı boş bırakın ya da tabloyu düzeltin`)); };
/* Eğilme ve eksenel kuvvet: en elverişsiz birleşim, çizim eğrileri */
export function egilme(D, k) {
  const yk = D.yk, P = { kesit: k, noktalar: yk.map(y => ({ ad: y.ad, N: y.N, Mb: Math.abs(y.Mx), ...(D.cok ? { Mh: Math.abs(y.My) } : {}) })) }, n1 = Npmax(k), n2 = Npmin(k);
  if (!D.cok) P.egri = { b: etkilesim(k, 0) };
  else {
    P.ro = k.As / k.Ac * 100; P.yonler = ['x yönü', 'y yönü'];
    tembel(P, 'egri', () => {
      const Nl = Array.from({ length: 21 }, (_, i) => n1 + (n2 - n1) * i / 20), cl = Nl.map((N, i) => i % 20 ? cevre(k, N, 36) : null);
      return Object.fromEntries([['b', 'x'], ['h', 'y']].map(([a, e]) => [a, Nl.map((N, i) => ({ N, M: cl[i] ? Math.min(...[1, -1].map(s => ikiEksenliOran(k, N, EKS[e][0] * s, EKS[e][1] * s, cl[i]).Mr)) : 0 }))]));
    });
  }
  let en = null;
  for (const y of yk) {
    const N = y.N, ic = N < n1 && N > n2, cv = ic && D.cok ? cevre(k, N) : null, sx = y.E && D.ters && D.cok ? [1, -1] : [1];
    for (const a of sx) for (const b of sx) {
      const Mx = a * y.Mx, My = b * y.My, Mr = ic && !D.cok ? mr(k, 0, N).Mr : 0, r = !ic ? { oran: Infinity, Mr: 0 } : D.cok ? ikiEksenliOran(k, N, Mx, My, cv) : { oran: Mr > 0 ? Math.abs(Mx) / Mr : Infinity, Mr };
      if (!en || r.oran > en.oran) en = { ...r, N, Mx, My, M: Math.hypot(Mx, My), ad: y.ad };
    }
  }
  if (en) P.enKotu = { ad: en.ad, N: en.N, x: Math.abs(en.Mx), ...(D.cok ? { z: Math.abs(en.My) } : {}), oran: en.oran };
  return { P, en };
}
/* Brüt kesitte elastik gerilme: e yönünün i ucundaki en büyük basınç, MPa */
export function ucGerilme(D, e, i) {
  const k = D.k, top = { A: 0, xx: 0, yy: 0, xy: 0 }, ekle = (p, s) => {
    const q = p.map(([x, y]) => [x - k.xo, y - k.yo]), yonu = Math.sign(q.reduce((t, [x, y], n) => { const [a, b] = q[(n + 1) % q.length]; return t + x * b - a * y; }, 0));
    q.forEach(([x0, y0], n) => { const [x1, y1] = q[(n + 1) % q.length], c = (x0 * y1 - x1 * y0) * yonu * s; top.A += c / 2; top.xx += c * (x0 * x0 + x0 * x1 + x1 * x1) / 12; top.yy += c * (y0 * y0 + y0 * y1 + y1 * y1) / 12; top.xy += c * (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) / 24; });
  };
  ekle(k.poly, 1); for (const b of k.bosluk || []) ekle(b, -1);
  const det = top.xx * top.yy - top.xy * top.xy, j = e === 'x' ? 0 : 1, son = (i ? Math.min : Math.max)(...k.poly.map(p => p[j])), uc = k.poly.filter(p => Math.abs(p[j] - son) < 1); let en = -Infinity;
  for (const y of D.E.length ? D.E : D.yk) for (const a of D.ters ? [1, -1] : [1]) for (const b of D.ters && D.cok ? [1, -1] : [1]) {
    const Mx = a * y.Mx * 1e6, My = b * y.My * 1e6; for (const p of uc) { const X = p[0] - k.xo, Y = p[1] - k.yo; en = Math.max(en, y.N * 1e3 / top.A + ((Mx * top.yy - My * top.xy) * X + (My * top.xx - Mx * top.xy) * Y) / det); }
  }
  return en;
}
export { cokgen };
