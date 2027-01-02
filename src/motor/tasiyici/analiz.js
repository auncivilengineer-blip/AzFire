/* Binanın üç boyutlu çözümü: düşey yükler, rüzgâr, serbest titreşim, iki yönde deprem.
   Döşemeler rijit diyaframdır (TBDY 4.5.6.3); kiriş ve kolon çubuk, perde kabuk elemandır (TBDY 4.5.2, 4.5.3).
   TBDY ve EN 1998’de iki model kurulur: depremsiz birleşimler brüt, depremliler etkin kesit rijitliğiyle çözülür (TBDY 4.5.8.3); ACI’de tek model vardır. */
import { n0 } from '../bicim.js';
import { kod } from '../kural.js';
import { malzeme } from '../malzeme.js';
import { depremYon } from '../sismik.js';
import { Yapi, cqc, cqcRo } from '../cozum/yapi.js';
import { burulmaJ, yukEt } from '../cozum/cubuk.js';
import { geometri, katBirles, perdeGrup, yamaBul, an } from './geometri.js';
import { yukKur, kirp, dugumlere } from './yuk.js';
import { duzenBul, binaSatir } from './duzensiz.js';

const YER = 9.81, BRUT = { kb: 1, bb: 1, pe: 1, pk: 1, pd: 1 }, KOLB = 12, KATB = 9, GENB = 8;
const noktada = (l, x, y) => l.find(s => x > s.x1 && x < s.x2 && y > s.y1 && y < s.y2);
/* Kirişin bir yanındaki etkili tabla genişliği, m. L: açıklık, ln: net açıklık, hf: döşeme, ara: komşu kirişe net uzaklığın yarısı, ikiYan: iki yanda da döşeme var.
   TS 500 Denk. 7.1, 7.2 (lp = 0,6·l) · ACI 318 Tablo 6.3.2.1 · EN 1992-1-1 5.3.2.1 (ℓ0 = 0,7·ℓ) */
export function tablaYani(kd, { L, ln, hf, ara, ikiYan }) {
  if (kd === 'aci') return ikiYan ? Math.min(8 * hf, ara, ln / 8) : Math.min(6 * hf, ara, ln / 12);
  if (kd === 'ec') { const l0 = 0.7 * L; return Math.min(0.2 * ara + 0.1 * l0, 0.2 * l0, ara); }
  return Math.min(0.1 * 0.6 * L, 6 * hf, ara);
}
/* Kirişin düşey eğilmedeki atalet momenti; istenirse etkili tabla genişliğiyle */
function kirisI(o, Sk, tabla, kd) {
  const { r } = o, { bw, h } = r, Ib = bw * h ** 3 / 12; if (!tabla) return Ib; const [x, y] = r.nk((o.s0 + o.s1) / 2), yan = [1, -1].map(s => noktada(Sk, x - s * r.s * (bw / 2 + 0.05), y + s * r.c * (bw / 2 + 0.05))).filter(Boolean); if (!yan.length) return Ib;
  const hf = Math.min(...yan.map(s => s.h)), b = bw + yan.reduce((t, s) => t + tablaYani(kd, { L: r.L, ln: o.s1 - o.s0, hf, ara: Math.max(0, (Math.abs(r.c) > 0.7 ? s.y2 - s.y1 : s.x2 - s.x1) - bw) / 2, ikiYan: yan.length > 1 }), 0), A1 = bw * (h - hf), A2 = b * hf, yc = (A1 * (h - hf) / 2 + A2 * (h - hf / 2)) / (A1 + A2); return bw * (h - hf) ** 3 / 12 + A1 * (yc - (h - hf) / 2) ** 2 + b * hf ** 3 / 12 + A2 * (h - hf / 2 - yc) ** 2;
}

/* Sonlu eleman modeli. car: rijitlik çarpanları.
   ayar.rb: kolon–kiriş birleşim bölgesinin rijit sayılan payı (0: eksenden eksene, 1: mesnet yüzüne kadar). Kirişte kolon ekseninden kolon yüzüne, kolonda kat kotundan kiriş altına uzanır */
export function modelKur(B, G, kutle, E, car, bellek, kd = 'tr') {
  const Y = new Yapi({ E, nu: 0.2, onbellek: bellek }), ay = B.ayar, rb = Math.min(1, Math.max(0, n0(ay.rb))), yer = new Map(), taban = ay.taban === 'mafsal' ? [1, 1, 1, 0, 0, 0] : [1, 1, 1, 1, 1, 1]; G.kat.forEach((_, k) => Y.katEkle(G.z[k + 1], kutle[k].xm, kutle[k].ym));
  const dug = (f, x, y) => { const s = f + '|' + an(x, y); let i = yer.get(s); if (i === undefined) yer.set(s, i = Y.dugum(x, y, G.z[f], f - 1, f ? undefined : taban)); return i; };
  const kol = [], kir = [], gr = [], UP = [0, 0, 1];
  for (const c of G.K) for (let k = c.a; k <= c.u; k++) {
    const b = c.bx, h = c.by, al = k === c.a && c.altD || [c.nx, c.ny], A = b * h, y = c.don, hy = y ? b : h, bx = y ? h : b, hb = Math.max(0, ...G.kat[k].kirisler.filter(o => o.m.some(m => m.tur === 'kolon' && an(...m.n) === an(c.nx, c.ny))).map(o => o.r.h));
    const H = G.z[k + 1] - G.z[k], hb_ = Math.min(hb, 0.5 * H), ust = rb * hb_, cub = Y.cubuk({ i: dug(k, ...al), j: dug(k + 1, c.nx, c.ny), e2: y ? [1, 0, 0] : [0, 1, 0], di: [c.x - al[0], c.y - al[1], 0], dj: [c.x - c.nx, c.y - c.ny, -ust], kes: { A, I3: bx * hy ** 3 / 12 * car.kb, I2: hy * bx ** 3 / 12 * car.kb, J: burulmaJ(b, h) * car.kb, As2: 5 / 6 * A, As3: 5 / 6 * A } }); kol.push({ c, k, cub, L: H, hb: hb_, ust, A });
  }
  for (const { k, Pk } of G.kat) for (const g of perdeGrup(Pk)) {
    const alan = g.kol.map(w => w.t * w.Lg), A = alan.reduce((a, b) => a + b, 0), x0 = g.mer.reduce((t, m, i) => t + m.x * alan[i], 0) / A, y0 = g.mer.reduce((t, m, i) => t + m.y * alan[i], 0) / A, H = G.z[k + 1] - G.z[k];
    const per = Y.perde({ alt: g.nok.map(p => dug(k, ...p)), ust: g.nok.map(p => dug(k + 1, ...p)), par: g.par, mer: g.mer, nz: Math.max(2, Math.ceil(H / Math.min(1, Math.max(0.2, n0(ay.ag) || 0.5)) - 1e-6)), ce: car.pe, ck: car.pk, cd: car.pd, yama: { alt: k ? yamaBul(g, G.kat[k - 1].kirisler, H) : [], ust: yamaBul(g, G.kat[k].kirisler, H) } }); gr.push({ k, per, kol: g.kol, x0, y0, A });
  }
  for (const { k, kirisler, Pk, Sk } of G.kat) {
    const gom = new Set(), nokta = Pk.map(w => new Set(w.nok.map(p => an(...p))));
    for (const o of kirisler) {
      const { r } = o, A = r.bw * r.h, I3 = kirisI(o, Sk, ay.tabla, kd) * car.bb, kes = { A, I3, I2: r.h * r.bw ** 3 / 12 * car.bb, J: burulmaJ(r.bw, r.h) * n0(ay.bj), As2: 5 / 6 * A, As3: 5 / 6 * A }, kol_ = (t, n) => { const p = r.nk(t); return [p[0] - n[0], p[1] - n[1], 0]; };
      const u = o.par.map(p => [p.ilk && o.m[0].tur === 'kolon' ? p.a + rb * Math.max(0, o.s0 - p.a) : p.a, p.son && o.m[1].tur === 'kolon' ? p.b - rb * Math.max(0, p.b - o.s1) : p.b]), cub = o.par.map((p, i) => Y.cubuk({ i: dug(k + 1, ...p.na), j: dug(k + 1, ...p.nb), e2: UP, di: kol_(u[i][0], p.na), dj: kol_(u[i][1], p.nb), kes, bos: [...(r.m1 && !i ? [5] : []), ...(r.m2 && i === o.par.length - 1 ? [11] : [])] })); kir.push({ o, k, cub, u, EI: E * I3 });
      // Perde ucuna kendi doğrultusunda (ya da eğik) saplanan kiriş: uç momentinin perde düzlemindeki bileşeni perde içine uzatılan gömülü kirişle aktarılır
      Pk.forEach((w, i) => { if (Math.abs(r.c * w.c + r.s * w.s) > 0.1 && !gom.has(i) && o.par.flatMap((p, j) => [...(r.m1 && !j ? [] : [p.na]), ...(r.m2 && j === o.par.length - 1 ? [] : [p.nb])]).some(n => nokta[i].has(an(...n)))) gom.add(i); });
    }
    // Perdenin üstünde başlayan kolon (bodrum perdesi, perdeye oturan kolon): taban momenti aynı gömülü kirişle perdeye geçer. Perde yukarıda sürüyorsa gerekmez
    if (k + 1 < G.N) { const ust = new Set(G.kat[k + 1].Pk.flatMap(w => w.nok.map(p => an(...p)))); for (const c of G.kat[k + 1].Kk) { const s = an(...(c.a === k + 1 && c.altD || [c.nx, c.ny])); if (!ust.has(s)) Pk.forEach((w, i) => { if (nokta[i].has(s)) gom.add(i); }); } }
    for (const i of gom) { const w = Pk[i]; for (let j = 1; j < w.nok.length; j++) Y.cubuk({ i: dug(k + 1, ...w.nok[j - 1]), j: dug(k + 1, ...w.nok[j]), e2: UP, kes: { A: 1e-6, I3: w.t / 12, I2: 1e-9, J: 1e-9, As2: 0, As3: 0 } }); }
  }
  Y.kur(); return { Y, dug, kol, kir, gr, ok: Y.kararsiz < 0 };
}

/* G, Q ya da S durumunun yük verisi */
export function duseyYuk(M, G, yuk, tur, gama) {
  const cubuk = {}, dugum = [], tekil = (d, P, dx, dy) => { dugum.push([d, 2, -P]); if (dx || dy) dugum.push([d, 3, -P * dy], [d, 4, P * dx]); }; let i = 0;
  if (tur === 'G') for (const q of M.kol) { const w = q.A * gama; cubuk[q.cub] = { par: [[0, w, q.L - q.ust, w]] }; if (q.ust) tekil(M.dug(q.k + 1, q.c.nx, q.c.ny), w * q.ust, q.c.x - q.c.nx, q.c.y - q.c.ny); }
  // Rijit uç bölgesine düşen yük doğrudan düğüme gider
  const rijit = (h, k, n, a, b, son) => { if (b - a < 1e-9) return; const y = kirp(h.yuk[tur], a, b, son), [P, m] = yukEt(y.par, y.tek, b - a + 1e-6); if (!P) return; const [x, z] = h.o.r.nk(b - m / P); tekil(M.dug(k + 1, ...n), P, x - n[0], z - n[1]); };
  yuk.kat.forEach((kt, k) => { for (const h of kt.kiris) { const q = M.kir[i++]; h.o.par.forEach((p, j) => { const [a, b] = q.u[j], son = !h.o.par.some(z => Math.abs(z.a - p.b) < 1e-6), y = kirp(h.yuk[tur], a, b, son && p.b - b < 1e-9); rijit(h, k, p.na, p.a, a, false); rijit(h, k, p.nb, b, p.b, son); if (y.par.length || y.tek.length) cubuk[q.cub[j]] = y; }); } for (const h of kt.perde) if (h.yuk[tur].par.length || h.yuk[tur].tek.length) dugumlere(h.yuk[tur], h.w.ag).forEach((P, j) => { if (P) dugum.push([M.dug(k + 1, ...h.w.nok[j]), 2, -P]); }); });
  return { cubuk, dugum, ...(tur === 'G' ? { perde: gama } : {}) };
}

/* Sonuç vektörünün düzeni: her durum tek bir sayı dizisidir, mod katkıları eleman eleman birleştirilir */
function duzenKur(M, G, kutu) {
  let n = 0; const kolon = M.kol.map(q => { const o = { k: q.k, no: q.c.no, p: q.c.p, yer: n, L: q.L, hb: q.hb }; n += KOLB; return o; });
  const kiris = M.kir.map(({ o, k }) => { const x = []; o.par.forEach((p, j) => { const a = Math.max(p.a, o.s0), b = Math.min(p.b, o.s1); if (b - a < 1e-6) return; x.push([a, j]); for (let i = 1; i < 10; i++) { const s = o.s0 + (o.s1 - o.s0) * i / 10; if (s > a + 0.02 && s < b - 0.02) x.push([s, j]); } x.push([b, j]); }); const q = { k, no: o.r.no, p: o.r.p, L: o.r.L, s0: o.s0, s1: o.s1, x, yer: n, m: o.m.map(m => m.tur) }; n += 4 * x.length; return q; });
  const perde = [], grup = M.gr.map((g, i) => { g.kol.forEach((w, j) => { perde.push({ k: g.k, no: w.no, p: w.p, yer: n, grup: i, kol: j, Lw: w.Lg, t: w.t, c: w.c, s: w.s }); n += 6; }); const o = { k: g.k, nolar: g.kol.map(w => w.no), x0: g.x0, y0: g.y0, A: g.A, yer: n }; n += 12; return o; });
  const kat = G.kat.map((_, k) => { const o = { k, yer: n, kutu: kutu[k] }; n += KATB; return o; }); const genel = n; n += GENB; return { kolon, kiris, perde, grup, kat, genel, n };
}
function cikar(M, Dz, G, kutle, r, F) {
  const v = new Float64Array(Dz.n), { Y } = M, koy = (o, q) => { v[o] = q.N; v[o + 1] = q.V2; v[o + 2] = q.V3; v[o + 3] = q.M3; v[o + 4] = q.M2; v[o + 5] = q.T; };
  Dz.kolon.forEach((q, i) => { const c = M.kol[i], f = Y.uc(r, c.cub); koy(q.yer, Y.kesit(r, c.cub, 0, f)); koy(q.yer + 6, Y.kesit(r, c.cub, q.L - q.hb, f)); });
  Dz.kiris.forEach((q, i) => {
    const b = M.kir[i], f = b.cub.map(c => Y.uc(r, c)), du = b.cub.map(c => Y.yerel(r, c));
    // Sehim: uç yerdeğiştirmeleri arasındaki doğru eksi moment alanından gelen çökme
    const m = b.cub.map((c, j) => { const L = Y.cub[c].L, N = 16; return Array.from({ length: N + 1 }, (_, a) => Y.kesit(r, c, L * a / N, f[j]).M3); }), cok = (j, x) => { const L = Y.cub[b.cub[j]].L, l = m[j], N = l.length - 1, d = L / N; let s = 0; for (let a = 1; a < N; a++) { const z = a * d; s += l[a] * (z < x ? z * (L - x) : x * (L - z)) / L * d; } const t = x / d, a = Math.min(N - 1, Math.floor(t)), mx = l[a] + (l[a + 1] - l[a]) * (t - a); return du[j][1] + (du[j][7] - du[j][1]) * x / L - (s - mx * d * d / 12) / b.EI; };
    q.x.forEach(([s, j], a) => { const x = Math.min(Y.cub[b.cub[j]].L, Math.max(0, s - b.u[j][0])), z = Y.kesit(r, b.cub[j], x, f[j]), o = q.yer + 4 * a; v[o] = z.V2; v[o + 1] = z.M3; v[o + 2] = z.T; v[o + 3] = cok(j, x); });
  });
  for (const q of Dz.perde) { const s = Y.kol(r, M.gr[q.grup].per, q.kol); v.set([s.a.N, s.a.V, s.a.M, s.u.N, s.u.V, s.u.M], q.yer); }
  let Mx = 0, My = 0, Px = 0, Py = 0; Dz.grup.forEach((q, i) => { const s = Y.grup(r, M.gr[i].per, q.x0, q.y0); v.set([s.a.N, s.a.Vx, s.a.Vy, s.a.Mx, s.a.My, s.a.T, s.u.N, s.u.Vx, s.u.Vy, s.u.Mx, s.u.My, s.u.T], q.yer); if (!q.k) { Mx += s.a.My; My += s.a.Mx; Px += s.a.Vx; Py += s.a.Vy; } });
  let on = [0, 0, 0, 0], Vx = 0, Vy = 0, Dx = 0, Dy = 0; for (const q of Dz.kat) { const [ux, uy, rz] = Y.ot(r, q.k), { xm, ym } = kutle[q.k], t = q.kutu, e = [ux - rz * (t.y0 - ym), ux - rz * (t.y1 - ym), uy + rz * (t.x0 - xm), uy + rz * (t.x1 - xm)]; v.set([ux, uy, rz, ...e.map((a, i) => a - on[i])], q.yer); on = e; }
  if (F) for (let k = Dz.kat.length - 1; k >= 0; k--) { Vx += F[3 * k]; Vy += F[3 * k + 1]; Dx += F[3 * k] * G.z[k + 1]; Dy += F[3 * k + 1] * G.z[k + 1]; v[Dz.kat[k].yer + 7] = Vx; v[Dz.kat[k].yer + 8] = Vy; } v.set([Dx, Dy, Mx, My, Vx, Vy, Px, Py], Dz.genel); return v;
}

const KUVVET = (v, o) => ({ N: v[o], Va: v[o + 1], Vb: v[o + 2], Ma: v[o + 3], Mb: v[o + 4], T: v[o + 5] });
/* Okuyucular: durumun vektöründen elemanın kuvvetleri */
export const oku = {
  kolon: (v, q) => ({ a: KUVVET(v, q.yer), u: KUVVET(v, q.yer + 6) }),
  kiris: (v, q) => q.x.map(([s], i) => { const o = q.yer + 4 * i; return { s, V: v[o], M: v[o + 1], T: v[o + 2], w: v[o + 3] }; }),
  perde: (v, q) => { const o = q.yer; return { a: { N: v[o], V: v[o + 1], M: v[o + 2] }, u: { N: v[o + 3], V: v[o + 4], M: v[o + 5] } }; },
  grup: (v, q) => { const f = o => ({ N: v[o], Vx: v[o + 1], Vy: v[o + 2], Mx: v[o + 3], My: v[o + 4], T: v[o + 5] }); return { a: f(q.yer), u: f(q.yer + 6) }; },
  kat: (v, q) => { const o = q.yer; return { ux: v[o], uy: v[o + 1], rz: v[o + 2], X: [v[o + 3], v[o + 4]], Y: [v[o + 5], v[o + 6]], Vx: v[o + 7], Vy: v[o + 8] }; }
};

/* TS 498 Çizelge 5: yükseklikle değişen rüzgâr basıncı (kN/m²); C = 0,8 + 0,4. Kat kuvveti iki komşu katın yarı yüksekliğinden gelir; zemin katın alt yarısı temele gider */
const ts498 = z => z <= 8 ? 0.5 : z <= 20 ? 0.8 : z <= 100 ? 1.1 : 1.3;
export function ruzgarKat(B, G, kutu) {
  const ay = B.ayar, N = G.N, F = { x: [], y: [] }; if (ay.ruz !== 'ts498' && ay.ruz !== 'elle') return null;
  for (let k = 0; k < N; k++) { const b = (G.z[k] + G.z[k + 1]) / 2, u = k === N - 1 ? G.z[N] : (G.z[k + 1] + G.z[k + 2]) / 2, al = (a, c) => { if (ay.ruz === 'elle') return (c - a) * 1; let s = 0, z = a; for (const t of [8, 20, 100, 1e9]) { if (z >= c) break; if (z < t) { const e = Math.min(t, c); s += (e - z) * ts498(z + 1e-6) * 1.2; z = e; } } return s; }, p = al(b, u), t = kutu[k]; F.x.push(p * (t.y1 - t.y0 + t.by) * (ay.ruz === 'elle' ? n0(ay.rx) : 1)); F.y.push(p * (t.x1 - t.x0 + t.bx) * (ay.ruz === 'elle' ? n0(ay.ry) : 1)); } return F;
}

/* Düşey elemanların plandaki sınırları (eksenlerden) ve kesit genişliği */
export function katKutu(G) {
  return G.kat.map(({ Kk, Pk, Sk, kirisler }) => { const X = [...Kk.map(c => c.x), ...Pk.flatMap(w => w.nok.map(p => p[0]))], Y = [...Kk.map(c => c.y), ...Pk.flatMap(w => w.nok.map(p => p[1]))], dx = [...X, ...Sk.flatMap(s => [s.x1, s.x2]), ...kirisler.flatMap(o => [o.r.x1, o.r.x2])], dy = [...Y, ...Sk.flatMap(s => [s.y1, s.y2]), ...kirisler.flatMap(o => [o.r.y1, o.r.y2])], m = (f, l) => l.reduce((a, b) => f(a, b), l[0]); return { x0: m(Math.min, X), x1: m(Math.max, X), y0: m(Math.min, Y), y1: m(Math.max, Y), Lx: m(Math.max, dx) - m(Math.min, dx), Ly: m(Math.max, dy) - m(Math.min, dy), bx: Kk.length ? Math.min(...Kk.map(c => c.bx)) : 0, by: Kk.length ? Math.min(...Kk.map(c => c.by)) : 0 }; });
}

const ONBELLEK = new Map();
/* D: proje (ayar, deprem, bina). Dönen nesnede hal: { ad: { v, tur, model, sp } }; v yukarıdaki düzende sayı dizisi */
export function binaCoz(D, { ilerle = () => {} } = {}) {
  const B = D.bina, kd = kod(D.ayar), G = geometri(B); if (G.hata.length) return { hata: G.hata, uyari: G.uyari };
  const ay = B.ayar, N = G.N, yuk = yukKur(B, G, { S: kd === 'tr' ? 0.3 : kd === 'aci' ? (n0(ay.cs) > 1.44 ? 0.2 : 0) : 0, nc: kd === 'ec' ? n0(ay.nc) : undefined }), kutle = yuk.kutle, uyari = [...G.uyari, ...katBirles(B, yuk.uyari)]; if (kutle.some(k => !(k.w > 0))) return { hata: ['Ağırlığı olmayan kat var: döşeme ve kirişleri girin'], uyari };
  if (ONBELLEK.size > 400) ONBELLEK.clear(); const E = malzeme(D.ayar).Ec * 1000, car = { kb: n0(ay.kb) || 1, bb: n0(ay.bb) || 1, pe: n0(ay.pe) || 1, pk: n0(ay.pk) || 1, pd: n0(ay.pd) || 1 }, tek = kd === 'aci' || Object.values(car).every(c => c === 1), kutu = katKutu(G);
  ilerle('Taşıyıcı sistem kuruluyor'); const C = modelKur(B, G, kutle, E, car, ONBELLEK, kd); if (!C.ok) return { hata: [`Taşıyıcı sistem kararsız: ${kararsizYer(C, B)}`], uyari }; const M = tek ? C : modelKur(B, G, kutle, E, BRUT, ONBELLEK, kd);
  const Dz = duzenKur(C, G, kutu), hal = {}, yer = {}, al = (ad, mdl, tur, r, F) => { hal[ad] = { v: cikar(mdl, Dz, G, kutle, r, F), tur, model: mdl === C ? 'c' : 'b' }; yer[ad] = dugYer(mdl, r); return hal[ad]; };
  ilerle('Düşey yükler çözülüyor'); const gama = n0(ay.gama), turler = ['G', ...(yuk.W.some(w => w.Q) ? ['Q'] : []), ...(yuk.W.some(w => w.S) ? ['S'] : [])];
  for (const t of turler) { al(t, M, t, M.Y.coz(duseyYuk(M, G, yuk, t, gama))); if (!tek) al(t + '*', C, t, C.Y.coz(duseyYuk(C, G, yuk, t, gama))); }
  const ruz = ruzgarKat(B, G, kutu); if (ruz) for (const [ad, l, o] of [['Wx', ruz.x, 0], ['Wy', ruz.y, 1]]) if (l.some(f => f)) { const F = new Float64Array(3 * N); l.forEach((f, k) => { F[3 * k + o] = f; }); al(ad, M, 'W', M.Y.anaCoz(F), F); }
  ilerle('Serbest titreşim'); const km = kutle.map(k => ({ m: k.w / YER, J: k.w / YER * k.r2 })), mod = C.Y.modlar(km), enB = a => mod.reduce((p, q) => q[a] > p[a] ? q : p), Tx = enB('mx').T, Ty = enB('my').T;
  const sonuc = { hata: [], uyari, B, G: { z: G.z, N }, kutle, kutu, W: yuk.W, hal, yer, Dz, mod: mod.slice(0, 3 * N).map(m => ({ T: m.T, mx: m.mx, my: m.my, mt: m.md, fi: m.fi })), Tx, Ty, tek, kod: kd, ruz, dug: C.Y.dug.map(d => [d.x, d.y, d.z]) };
  sonuc.denge = dengeBak(sonuc, yuk); ilerle('Deprem hesabı'); const dz = duzenBul(B, G); sonuc.sis = kd === 'ec' ? D.deprem.eSis : ''; sonuc.dep = depremCoz(D, sonuc, C, { km, al, G, kutle, kutu, mod, dz }); if (!sonuc.dep.hata && kd !== 'ec') { sonuc.brutOt = brutOteleme(M, sonuc); sonuc.dur = duralilik(sonuc); } sonuc.satir = binaSatir(sonuc, dz, !sonuc.dep.hata); return sonuc;
}
const dugYer = (M, r) => { const o = new Float32Array(6 * M.Y.dug.length); M.Y.dug.forEach((_, i) => { o.set(M.Y.yer(r, i), 6 * i); }); return o; };
function kararsizYer(M, B) { const d = M.Y.dug.find(d => d.den.includes(M.Y.kararsiz)); if (!d) return 'kat diyaframı'; const yer = `x = ${d.x.toFixed(2)}, y = ${d.y.toFixed(2)} m`; return d.kat < 0 ? `${yer}, tabanda` : `${yer}, ${B.kat[d.kat].ad}`; }
function dengeBak(s, yuk) { const o = {}; for (const t of ['G', 'Q', 'S']) if (s.hal[t]) { let N = 0; for (const q of s.Dz.kolon) if (!q.k) N += s.hal[t].v[q.yer]; for (const q of s.Dz.grup) if (!q.k) N += s.hal[t].v[q.yer]; o[t] = { R: N, Wm: yuk.W.reduce((a, w) => a + w[t], 0) }; } return o; }

/* Yanal ötelenme ölçütü için kütle merkezinin göreli kat ötelemeleri (m), depremsiz birleşimlerin modelinde deprem kuvvetleri altında */
function brutOteleme(M, s) { const N = s.G.N, o = {}; for (const [y, F, e] of [['x', s.dep.Fx, 0], ['y', s.dep.Fy, 1]]) { const f = new Float64Array(3 * N); F.forEach((v, k) => { f[3 * k + e] = v; }); const r = M.Y.anaCoz(f); let on = 0; o[y] = F.map((_, k) => { const u = M.Y.ot(r, k)[e], d = u - on; on = u; return Math.abs(d); }); } return o; }

/* Yanal ötelenme ölçütü: TS 500 Denk. 7.13 (φ), ACI 318-19 Denk. 6.6.4.4.1 (Q) */
export function duralilik(s) {
  if (!s.brutOt) return null; const aci = s.kod === 'aci', n = s.G.N, o = {}, P = Array(n).fill(0); for (let k = n - 1, t = 0; k >= 0; k--) { const w = s.W[k]; t += (aci ? 1.2 : 1) * w.G + w.Q; P[k] = t; }
  for (const [y, F] of [['x', s.dep.Fx], ['y', s.dep.Fy]]) { let V = 0; o[y] = Array(n).fill(0); for (let k = n - 1; k >= 0; k--) { V += F[k]; o[y][k] = (aci ? 1 : 1.5) * s.brutOt[y][k] * P[k] / (V * (s.G.z[k + 1] - s.G.z[k])); } } return o;
}

/* Kat ötelemeleri (mm): her katta en elverişsiz dışmerkezlik durumu, iki kenarda; η = Δmax/Δort */
function oteleme(s, adlar, yon) {
  return s.Dz.kat.map(q => { let en = null, eta = 1; for (const a of adlar) { const [p, r] = oku.kat(s.hal[a].v, q)[yon].map(x => Math.abs(x) * 1000), m = Math.max(p, r), e = p + r > 0 ? 2 * m / (p + r) : 1; if (e > eta) eta = e; if (!en || m > en.m) en = { m, p, r, a }; } return { a: en.p, b: en.r, hal: en.a, eta }; });
}
/* Perdelerin etkili alanı: TBDY Denk. 4.28b; EN 1998-1 Denk. 4.8 (lwi/H ≤ 0,9) */
const perdeAlan = (G, y, ec) => G.kat[0].Pk.filter(w => Math.abs(y ? w.s : w.c) > 0.94).reduce((t, w) => { const r = w.Lg / G.z[G.N], A = w.t * w.Lg; return t + A * (ec ? (0.2 + Math.min(0.9, r)) ** 2 : Math.min(1, 0.2 + r * r)); }, 0);
const yv = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
/* Perdelerin taban devrilme momentindeki payları (%): toplam, tek perde, kenar akslar. TBDY 4.3.2.4 ve 4.3.4.5 */
function perdePay(s, G, v, y, Mo, kutu) {
  const kol = y ? 'Mx' : 'My', g = s.Dz.grup.filter(q => !q.k).map(q => ({ M: Math.abs(oku.grup(v, q).a[kol]), q })), top = Math.abs(v[s.Dz.genel + (y ? 3 : 2)]), t = kutu[0], sn = y ? [t.x0, t.x1] : [t.y0, t.y1], e = sn.map(c => s.Dz.perde.filter(p => !p.k && Math.abs(y ? p.s : p.c) > 0.94).reduce((a, p) => { const w = G.kat[0].Pk.find(w => w.no === p.no); return a + (Math.abs((y ? w.x1 : w.y1) - c) < 0.6 ? Math.abs(oku.perde(v, p).a.M) : 0); }, 0));
  return { md: 100 * top / Mo, mt: g.length ? 100 * Math.max(...g.map(q => q.M)) / Mo : 0, mk: 100 * Math.min(...e) / Mo };
}
function depremCoz(D, s, C, { km, al, G, kutle, kutu, mod, dz }) {
  const N = G.N, kd = s.kod, dp = { ...D.deprem, periyot: 'elle', Tp: s.Tx, TpY: s.Ty, yontem: s.B.ayar.yontem === 'modal' ? 'modal' : '', dbi: true, md: '', mdY: '', mt: '', mtY: '', mk: '', mkY: '', rk: '', otS: false, otV: '', otVY: '', ...(kd === 'tr' ? { aw: yv(perdeAlan(G, 0), 3) || '', awY: yv(perdeAlan(G, 1), 3) || '' } : kd === 'ec' ? { eAc: yv(Math.min(perdeAlan(G, 0, 1) || 1e9, perdeAlan(G, 1, 1) || 1e9), 3) } : {}), katlar: s.B.kat.map((k, i) => ({ ad: k.ad, h: n0(k.h), w: kutle[i].w, d: '', d2: '', dy: '', dy2: '', eb: '', ebY: '' })) };
  if (kd === 'ec' && !(dp.eAc < 1e8)) dp.eAc = ''; s.B3 = dz.sap.length > 0; if (kd === 'tr' && dz.rk < 1) dp.rk = yv(dz.rk, 4);
  const h0 = depremYon(dp, D.ayar); if (!h0.y) return { hata: h0.x.hata || 'Deprem verisi eksik' };
  // Payları kuvvetin büyüklüğü değiştirmez; R’yi etkiledikleri için önce bulunurlar
  const pay = {}, bur = {}; { const coz = (F, o) => { const f = new Float64Array(3 * N); F.forEach((v, k) => { f[3 * k + o] = v; }); const r = C.Y.anaCoz(f); return [cikar(C, s.Dz, G, kutle, r, f), r]; };
    for (const [y, hy, o] of [['x', h0.x, 0], ['y', h0.y, 1]]) { const F = hy.kat.map(k => k.F), [v, r] = coz(F, o), [, d] = coz(F, 2), g = s.Dz.genel; pay[y] = { ...perdePay(s, G, v, o, hy.Mo, kutu), v: Math.abs(v[g + 6 + o]) / hy.Vt, var_: G.kat[0].Pk.some(w => Math.abs(o ? w.s : w.c) > 0.3) }; bur[y] = s.Dz.kat.map(q => { const a = C.Y.ot(r, q.k), b = C.Y.ot(d, q.k), th = Math.abs(b[2]) || 1e-12, e = Math.abs(a[2]) / th; return { k: q.k, e, r: Math.sqrt(Math.max(0, Math.abs(a[o]) / th - e * e)), ls: Math.sqrt(kutle[q.k].r2) }; }); } }
  if (kd === 'tr') for (const [y, e] of [['x', ''], ['y', 'Y']]) if (pay[y].var_) for (const a of ['md', 'mt', 'mk']) dp[a + e] = yv(pay[y][a], 1);
  const h = depremYon(dp, D.ayar);
  const Fx = h.x.kat.map(k => k.F), Fy = h.y.kat.map(k => k.F), ek = kutu.map(t => [0.05 * t.Ly, 0.05 * t.Lx]), yuk = (F, o, is, Db) => { const f = new Float64Array(3 * N); F.forEach((v, k) => { f[3 * k + o] = v; f[3 * k + 2] = (o ? 1 : -1) * v * is * ek[k][o] * Db[k]; }); return f; }, bir = Array(N).fill(1);
  const kos = (Dbx, Dby) => { for (const [ad, F, o, Db] of [['Ex', Fx, 0, Dbx], ['Ey', Fy, 1, Dby]]) for (const [e, is] of [['+', 1], ['-', -1]]) { const f = yuk(F, o, is, Db); al(ad + e, C, ad, C.Y.anaCoz(f), f); } };
  kos(bir, bir); const o1 = { x: oteleme(s, ['Ex+', 'Ex-'], 'X'), y: oteleme(s, ['Ey+', 'Ey-'], 'Y') }, buyut = kd === 'tr' ? e => e > 1.2 ? (e / 1.2) ** 2 : 1 : kd === 'aci' ? e => Math.min(3, Math.max(1, (e / 1.2) ** 2)) : () => 1, sis = kd !== 'aci' || !/[AB]/.test(h.x.sdc || ''), Dbx = o1.x.map(q => sis ? buyut(q.eta) : 1), Dby = o1.y.map(q => sis ? buyut(q.eta) : 1);
  const modal = s.B.ayar.yontem === 'modal', son = { Fx, Fy, Vx: h.x.Vt, Vy: h.y.Vt, Mox: h.x.Mo, Moy: h.y.Mo, TpX: h.x.Tp, TpY: h.y.Tp, eta: { x: o1.x.map(q => q.eta), y: o1.y.map(q => q.eta) }, Dbx, Dby, modal, bur, sis: { x: h.x.s.tur, y: h.y.s.tur }, R: { x: h.x.R, y: h.y.R } };
  if (!modal) { if ([...Dbx, ...Dby].some(d => d > 1)) kos(Dbx, Dby); { const f = yuk(Fx, 0, 0, bir); al('Ex', C, '', C.Y.anaCoz(f), f); const g = yuk(Fy, 1, 0, bir); al('Ey', C, '', C.Y.anaCoz(g), g); } son.haller = { x: ['Ex+', 'Ex-'], y: ['Ey+', 'Ey-'] }; }
  else {
    const ekle = kd === 'tr' ? 0.95 : 0.9, alt = kd === 'tr' ? 0.03 : kd === 'ec' ? 0.05 : 0.03, mt = kutle.reduce((a, k) => a + k.w, 0), Sar = x => kd === 'tr' ? T => x.sp.Sae(T) / x.Ra(T) : kd === 'aci' ? T => x.sp.Sae(T) / x.RI : T => x.Sd(T), SaR = { x: Sar(h.x), y: Sar(h.y) };
    for (const a of ['Ex+', 'Ex-', 'Ey+', 'Ey-']) { delete s.hal[a]; delete s.yer[a]; }
    // Kütle merkezinin beş konumu: yerinde, ±%5 y (X depremi), ±%5 x (Y depremi)
    const kon = [['', 0, 0, 'xy'], ['+', 0, 1, 'x'], ['-', 0, -1, 'x'], ['+', 1, 0, 'y'], ['-', -1, 0, 'y']], V = {};
    for (const [e, sx, sy, yon] of kon) {
      const md = sx || sy ? C.Y.modlar(km.map((q, k) => ({ ...q, dx: sx * ek[k][1], dy: sy * ek[k][0] }))) : mod; let n = 0, tx = 0, ty = 0; md.forEach((m, i) => { const ger = tx < ekle || ty < ekle || m.mx > alt || m.my > alt; if (ger) n = i + 1; tx += m.mx; ty += m.my; }); const l = md.slice(0, n), ro = cqcRo(l.map(m => m.T)), R = l.map(m => cikar(C, s.Dz, G, kutle, C.Y.anaCoz(m.Mf), m.Mf)); if (!e) son.nMod = n;
      for (const y of yon) { const k = l.map(m => (y === 'x' ? m.Gx : m.Gy) * SaR[y](m.T) * YER), v = new Float64Array(s.Dz.n), q = new Array(n); for (let i = 0; i < v.length; i++) { for (let j = 0; j < n; j++) q[j] = k[j] * R[j][i]; v[i] = cqc(q, ro); } const ad = (y === 'x' ? 'Ex' : 'Ey') + e; s.hal[ad] = { v, tur: ad.slice(0, 2), model: 'c', sp: true }; V[ad] = v[s.Dz.genel + (y === 'x' ? 4 : 5)]; }
    }
    const b2 = l => l.some((q, i) => [i - 1, i + 1].some(j => l[j] && (q.a + q.b) / s.B.kat[i].h > 2 * (l[j].a + l[j].b) / s.B.kat[j].h)), duz = [...son.eta.x, ...son.eta.y].some(e => e > 1.2) || b2(o1.x) || b2(o1.y) || s.B3, ge = kd === 'tr' ? duz ? 0.9 : 0.8 : kd === 'aci' ? 1 : 0; son.gammaE = ge; son.Vmod = {}; son.beta = {};
    for (const [y, Vt] of [['x', son.Vx], ['y', son.Vy]]) { const a = y === 'x' ? 'Ex' : 'Ey', be = Math.max(1, ge * Vt / V[a]); son.Vmod[y] = V[a]; son.beta[y] = be; for (const e of ['', '+', '-']) { const v = s.hal[a + e].v; for (let i = 0; i < v.length; i++) v[i] *= be; } } son.haller = { x: ['Ex', 'Ex+', 'Ex-'], y: ['Ey', 'Ey+', 'Ey-'] }; son.mt = mt;
  }
  /* Göreli öteleme: TBDY 4.9.1.1 ve ASCE 7 12.8.6 periyot sınırını ve en küçük taban kesmesini uygulatmaz. Eşdeğer yöntemde bu kuvvetlerle ayrıca çözülür, mod birleştirmede yalnız büyütme çarpanı değişir */
  son.ot = {}; son.Vot = {}; const serbest = kd !== 'ec';
  for (const [y, hy, o] of [['x', h.x, 0], ['y', h.y, 1]]) {
    const Y_ = y.toUpperCase(), ad = o ? 'Ey' : 'Ex';
    if (modal) { const Vm = son.Vmod[y], be = kd === 'tr' ? Math.max(1, son.gammaE * hy.Vo / Vm) : kd === 'aci' ? hy.c6 > hy.c0 ? Math.max(1, hy.c6 * hy.W / Vm) : 1 : son.beta[y], c = be / son.beta[y]; son.Vot[y] = be * Vm; son.ot[y] = oteleme(s, son.haller[y], Y_).map(q => ({ ...q, a: q.a * c, b: q.b * c })); }
    else if (serbest && hy.Vo < 0.9999 * hy.Vt) { const hal = {}; for (const [e, is] of [['+', 1], ['-', -1]]) { const f = yuk(hy.Fo, o, is, o ? Dby : Dbx); hal[ad + e] = { v: cikar(C, s.Dz, G, kutle, C.Y.anaCoz(f), f) }; } son.Vot[y] = hy.Vo; son.ot[y] = oteleme({ Dz: s.Dz, hal }, son.haller[y], Y_); }
    else { son.Vot[y] = hy.Vt; son.ot[y] = oteleme(s, son.haller[y], Y_); }
  }
  son.perdeVar = { x: pay.x.var_, y: pay.y.var_ }; son.pay = { x: [pay.x.md / 100 * son.Mox, son.Mox], y: [pay.y.md / 100 * son.Moy, son.Moy] }; son.payV = { x: [pay.x.v * son.Vx, son.Vx], y: [pay.y.v * son.Vy, son.Vy] };
  // Deprem sayfasına yazılacak veri: katların iki kenardaki yerdeğiştirmesi göreli ötelemelerin toplamıdır (mm)
  let a = 0, b = 0, c = 0, d = 0; son.veri = { ...dp, otS: serbest, otV: serbest ? yv(son.Vot.x, 1) : '', otVY: serbest ? yv(son.Vot.y, 1) : '', Tp: yv(s.Tx, 3), TpY: yv(s.Ty, 3), katlar: dp.katlar.map((k, i) => ({ ...k, w: yv(k.w, 1), d: yv(a += son.ot.x[i].a, 3), d2: yv(b += son.ot.x[i].b, 3), dy: yv(c += son.ot.y[i].a, 3), dy2: yv(d += son.ot.y[i].b, 3), eb: yv(son.eta.x[i], 3), ebY: yv(son.eta.y[i], 3) })) };
  const hs = depremYon(son.veri, D.ayar); son.liste = kd === 'ec' ? hs.liste.filter(q => q.durum !== 'bilgi' || !/ 4\.2\.3\.2$| 4\.3\.2$/.test(q.madde)) : hs.liste; /* planda düzenlilik ve ek dışmerkezlik burada modelden denetlenir */ const oz = h => h.hata ? null : { Tp: h.Tp, TpA: h.TpA, oran: h.kat.map(k => k.oran), sn: h.kat.map(k => k.ot) }; son.hx = oz(hs.x); son.hy = oz(hs.y || hs.x); return son;
}
