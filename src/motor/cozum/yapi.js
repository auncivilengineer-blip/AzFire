/* Üç boyutlu taşıyıcı sistem çözücüsü: çubuklar, kabuk perdeler, katlarda rijit diyafram (TBDY 4.5).
   Her düğümde 6 serbestlik vardır; rijit diyaframlı katta ux, uy, rz kat ana düğümüne bağlıdır. Birim: kN, m, rad. */
import { Ufuk, rcm, jacobi } from './seyrek.js';
import { cubukK, ankastre, yukEt } from './cubuk.js';
import { perdeParca } from './kabuk.js';

const say = n => Array.from({ length: n }, (_, i) => i);
export class Yapi {
  constructor({ E, nu = 0.2, onbellek } = {}) { this.E = E; this.nu = nu; this.G = E / (2 * (1 + nu)); this.kat = []; this.dug = []; this.cub = []; this.per = []; this.bellek = onbellek || new Map(); }
  /* Kat: z kotu, ana düğümün planı (kütle merkezi) */
  katEkle(z, xm = 0, ym = 0, rijit = true) { this.kat.push({ z, xm, ym, rijit }); return this.kat.length - 1; }
  /* kat: −1 ise taban düğümü; tutulu: 6 elemanlı dizi (1: tutulu) */
  dugum(x, y, z, kat = -1, tutulu = kat < 0 ? [1, 1, 1, 1, 1, 1] : [0, 0, 0, 0, 0, 0]) { this.dug.push({ x, y, z, kat, tutulu }); return this.dug.length - 1; }
  /* i, j: düğümler; e2: kesitin 2 ekseni; di, dj: düğümden çubuk ucuna rijit kol; bos: serbest bırakılan yerel uç serbestlikleri */
  cubuk(c) {
    const a = this.dug[c.i], b = this.dug[c.j], di = c.di || [0, 0, 0], dj = c.dj || [0, 0, 0], p = [a.x + di[0], a.y + di[1], a.z + di[2]], q = [b.x + dj[0], b.y + dj[1], b.z + dj[2]], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...v), e1 = v.map(x => x / L);
    const u = c.e2, t = u[0] * e1[0] + u[1] * e1[1] + u[2] * e1[2], w = [u[0] - t * e1[0], u[1] - t * e1[1], u[2] - t * e1[2]], n = Math.hypot(...w), e2 = w.map(x => x / n), e3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    this.cub.push({ ...c, di, dj, p, q, L, R: [e1, e2, e3], bos: c.bos || [], oz: { E: c.E || this.E, G: c.G || this.G, L, ...c.kes } }); return this.cub.length - 1;
  }
  /* Kat arası perde parçası. alt, ust: aynı sırada plan noktalarının düğümleri; par, mer: perdeParca'daki gibi */
  perde(p) { this.per.push(p); return this.per.length - 1; }

  kur() {
    const { dug, kat, cub, per } = this, kom = dug.map(() => new Set()), bag = l => { for (const a of l) for (const b of l) if (a !== b) kom[a].add(b); };
    for (const c of cub) bag([c.i, c.j]); for (const p of per) bag([...new Set([...p.alt, ...p.ust])]);
    let n = 0; const ana = kat.map(() => null), sira = rcm(kom.map(s => [...s]));
    for (const i of sira) { const d = dug[i], r = d.kat >= 0 && kat[d.kat].rijit; d.den = [0, 1, 2, 3, 4, 5].map(o => d.tutulu[o] || r && (o < 2 || o === 5) ? -1 : n++); }
    this.nd = n; kat.forEach((k, i) => { if (k.rijit) ana[i] = [n++, n++, n++]; }); this.ana = ana; this.n = n;
    // Düğüm serbestliği → [denklem, katsayı] listesi
    this.cev = dug.map(d => { const r = d.kat >= 0 && kat[d.kat].rijit, m = r && ana[d.kat], k = r && kat[d.kat]; return say(6).map(o => d.tutulu[o] ? [] : r && o === 0 ? [[m[0], 1], [m[2], -(d.y - k.ym)]] : r && o === 1 ? [[m[1], 1], [m[2], d.x - k.xm]] : r && o === 5 ? [[m[2], 1]] : [[d.den[o], 1]]); });
    for (const c of cub) this.#cubukKur(c); for (const p of per) this.#perdeKur(p);
    const U = new Ufuk(n, [...cub.map(c => c.sut), ...per.map(p => p.sut)]); for (const c of cub) U.ekle(c.sut, c.Kg); for (const p of per) U.ekle(p.sut, p.Kg);
    this.U = U.carpanla(); this.kararsiz = U.kopuk; return this;
  }
  /* B: m×(sütun) çevirme matrisi, K: m×m → indirgenmiş K */
  #cubukKur(c) {
    const { R, di, dj } = c, sut = new Map(), B0 = Array.from({ length: 12 }, () => new Map());
    [[c.i, di], [c.j, dj]].forEach(([d, r], u) => {
      // Uç yerdeğiştirmesi = düğüm + dönme × kol
      const top = [[[0, 1], [4, r[2]], [5, -r[1]]], [[1, 1], [5, r[0]], [3, -r[2]]], [[2, 1], [3, r[1]], [4, -r[0]]], [[3, 1]], [[4, 1]], [[5, 1]]];
      for (let a = 0; a < 6; a++) for (let g = 0; g < 3; g++) { const k = R[a % 3][g]; if (!k) continue; for (const [o, v] of top[(a < 3 ? 0 : 3) + g]) { if (!v) continue; for (const [s, w] of this.cev[d][o]) { if (!sut.has(s)) sut.set(s, sut.size); const m = B0[6 * u + a]; m.set(s, (m.get(s) || 0) + k * v * w); } } }
    });
    const nc = sut.size, B = new Float64Array(12 * nc); B0.forEach((m, i) => { for (const [s, v] of m) B[i * nc + sut.get(s)] = v; });
    const K = cubukK(c.oz); c.serb = []; for (const o of c.bos) { const d = K[o * 13]; if (!(d > 0)) continue; const k = Float64Array.from({ length: 12 }, (_, i) => K[i * 12 + o] / d); c.serb.push([o, k]); const r = Float64Array.from({ length: 12 }, (_, j) => K[o * 12 + j]); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) K[i * 12 + j] -= k[i] * r[j]; }
    c.sut = [...sut.keys()]; c.B = B; c.K = K; c.KB = new Float64Array(12 * nc); for (let i = 0; i < 12; i++) for (let p = 0; p < 12; p++) { const a = K[i * 12 + p]; if (a) for (let j = 0; j < nc; j++) c.KB[i * nc + j] += a * B[p * nc + j]; }
    c.Kg = new Float64Array(nc * nc); for (let p = 0; p < 12; p++) for (let i = 0; i < nc; i++) { const a = B[p * nc + i]; if (a) for (let j = 0; j < nc; j++) c.Kg[i * nc + j] += a * c.KB[p * nc + j]; }
  }
  #perdeKur(p) {
    const { dug } = this, ek = { ce: p.ce, ck: p.ck, cd: p.cd }, xy = p.alt.map(i => [dug[i].x, dug[i].y]), o = xy[0], H = dug[p.ust[0]].z - dug[p.alt[0]].z, an = JSON.stringify([xy.map(a => [+(a[0] - o[0]).toFixed(5), +(a[1] - o[1]).toFixed(5)]), p.par, p.mer.map(m => [+(m.x - o[0]).toFixed(5), +(m.y - o[1]).toFixed(5), m.dx, m.dy]), +H.toFixed(5), p.nz, p.yama, ek, this.E, this.nu]);
    let b = this.bellek.get(an); if (!b) this.bellek.set(an, b = perdeParca({ nok: xy, par: p.par, mer: p.mer, H, nz: p.nz, yama: p.yama, E: this.E, nu: this.nu, ...ek }));
    const sut = new Map(), sat = [...p.alt, ...p.ust].flatMap(d => this.cev[d]).map(l => l.map(([s, v]) => { if (!sut.has(s)) sut.set(s, sut.size); return [sut.get(s), v]; })), nc = sut.size, nb = b.nb, KC = new Float64Array(nb * nc);
    for (let i = 0; i < nb; i++) for (let j = 0; j < nb; j++) { const v = b.K[i * nb + j]; if (v) for (const [s, w] of sat[j]) KC[i * nc + s] += v * w; }
    p.Kg = new Float64Array(nc * nc); for (let i = 0; i < nb; i++) for (const [s, w] of sat[i]) for (let j = 0; j < nc; j++) p.Kg[s * nc + j] += w * KC[i * nc + j];
    p.sut = [...sut.keys()]; p.sat = sat; p.b = b; p.H = H;
  }

  /* Yük durumu: { dugum: [[düğüm, serbestlik, değer]], ana: [[kat, serbestlik 0|1|2, değer]], cubuk: { no: { par, tek, n } }, perde: γ }
     cubuk yükü genel −z yönünde verilir (kN/m); düşey çubukta eksenele gider. Dönen: { u, yuk } */
  vektor(y) {
    const F = new Float64Array(this.n), ek = (d, o, v) => { for (const [s, k] of this.cev[d][o]) F[s] += k * v; };
    for (const [d, o, v] of y.dugum || []) ek(d, o, v); for (const [k, o, v] of y.ana || []) F[this.ana[k][o]] += v;
    for (const [i, q] of Object.entries(y.cubuk || {})) { const c = this.cub[i], f = this.#esdeger(c, q), nc = c.sut.length; for (let j = 0; j < nc; j++) { let s = 0; for (let p = 0; p < 12; p++) s += c.B[p * nc + j] * f[p]; F[c.sut[j]] += s; } }
    if (y.perde) for (const p of this.per) { const w = y.perde * (p.agir ?? 1); for (let i = 0; i < p.b.nb; i++) { const f = p.b.F0[i] * w; if (f) for (const [s, k] of p.sat[i]) F[p.sut[s]] += k * f; } }
    return F;
  }
  /* Genel −z yükünün çubuktaki düğüm karşılığı (yerel 12'li), uç serbestliklerine göre düzeltilmiş */
  #esdeger(c, q) {
    const f = new Float64Array(12), e1z = c.R[0][2], e2z = c.R[1][2], t = (l, k) => l.map(a => a.map((v, i) => i % 2 ? v * k : v)), par = q.par || [], tek = q.tek || [];
    if (Math.abs(e1z) > 1e-9) { const k = -e1z, [P, M] = yukEt(t(par, k), t(tek, k), c.L * (1 + 1e-12)); f[0] += M / c.L; f[6] += P - M / c.L; }
    if (Math.abs(e2z) > 1e-9 && (par.length || tek.length)) { const [a, b, d, e] = ankastre(c.L, t(par, -e2z), t(tek, -e2z), c.oz); f[1] += a; f[5] += b; f[7] += d; f[11] += e; }
    for (const [o, k] of c.serb) { const v = f[o]; if (v) for (let i = 0; i < 12; i++) f[i] -= k[i] * v; } return f;
  }
  coz(y) { return { u: this.U.coz(y instanceof Float64Array ? y : this.vektor(y)), yuk: y instanceof Float64Array ? {} : y }; }
  /* Düğüm yerdeğiştirmesi: 6 bileşen */
  yer(r, d) { return this.cev[d].map(l => l.reduce((s, [i, k]) => s + k * r.u[i], 0)); }
  ot(r, k) { return this.ana[k].map(i => r.u[i]); }
  /* Çubuk uçlarının yerel yerdeğiştirmeleri */
  yerel(r, i) { const c = this.cub[i], nc = c.sut.length, d = new Float64Array(12); for (let a = 0; a < 12; a++) for (let j = 0; j < nc; j++) d[a] += c.B[a * nc + j] * r.u[c.sut[j]]; return d; }
  /* Çubuk uç kuvvetleri (yerel, çubuğa etkiyen) */
  uc(r, i) { const c = this.cub[i], nc = c.sut.length, f = new Float64Array(12); for (let a = 0; a < 12; a++) { let s = 0; for (let j = 0; j < nc; j++) s += c.KB[a * nc + j] * r.u[c.sut[j]]; f[a] = s; } const q = r.yuk.cubuk && r.yuk.cubuk[i]; if (q) { const e = this.#esdeger(c, q); for (let a = 0; a < 12; a++) f[a] -= e[a]; } return f; }
  /* x kesitindeki iç kuvvet: N (basınç +), V2, V3, T, M2, M3. M3: 2 ekseninin − yüzünde çekme varsa + (kirişte altta çekme) */
  kesit(r, i, x, f = this.uc(r, i)) {
    const c = this.cub[i], q = r.yuk.cubuk && r.yuk.cubuk[i]; let F = 0, Mo = 0; if (q) [F, Mo] = yukEt(q.par || [], q.tek || [], x); const e1 = c.R[0][2], e2 = c.R[1][2];
    return { N: f[0] - F * e1, V2: f[1] - F * e2, V3: f[2], T: -f[3], M2: f[4] + f[2] * x, M3: -f[5] + f[1] * x - Mo * e2 };
  }
  /* Perde kolu: { a: {N, V, M}, u: {N, V, M} } — a: kat tabanında, u: kat tavanında */
  kol(r, i, k) { const p = this.per[i], { nb, S, S0 } = p.b, ub = this.#perdeU(r, p), g = (r.yuk.perde || 0) * (p.agir ?? 1), al = a => { let s = S0[6 * k + a] * g; for (let j = 0; j < nb; j++) s += S[(6 * k + a) * nb + j] * ub[j]; return s; }; return { a: { N: al(0), V: al(1), M: al(2) }, u: { N: al(3), V: al(4), M: al(5) } }; }
  #perdeU(r, p) { return p.sat.map(l => l.reduce((s, [i, k]) => s + k * r.u[p.sut[i]], 0)); }
  /* Perde grubunun bileşkesi, (x0, y0) noktasına göre: N, Vx, Vy, Mx (y ekseni boyunca değişen gerilme), My (x boyunca), T. alt: kat tabanı, ust: tavanı */
  grup(r, i, x0, y0) {
    const p = this.per[i], { nb, K, F0 } = p.b, ub = this.#perdeU(r, p), g = (r.yuk.perde || 0) * (p.agir ?? 1), n = p.alt.length, top = (bas, is, d) => { const o = { N: 0, Vx: 0, Vy: 0, Mx: 0, My: 0, T: 0 }; for (let a = 0; a < n; a++) { const q = this.dug[d[a]], f = say(6).map(e => { const s = 6 * (bas + a) + e; let v = -F0[s] * g; for (let j = 0; j < nb; j++) v += K[s * nb + j] * ub[j]; return v * is; }), rx = q.x - x0, ry = q.y - y0; o.N += f[2]; o.Vx += f[0]; o.Vy += f[1]; o.Mx += f[2] * ry + f[3]; o.My += f[2] * rx - f[4]; o.T += f[1] * rx - f[0] * ry + f[5]; } return o; };
    return { a: top(0, 1, p.alt), u: top(n, -1, p.ust) };
  }
  /* Tabandaki tepkiler: düğüm → 6 bileşen (düğüme yapının verdiği değil, zeminin yapıya verdiği kuvvet) */
  tepki(r, d) {
    const t = new Float64Array(6); this.cub.forEach((c, i) => { [[c.i, 0, c.di], [c.j, 6, c.dj]].forEach(([n, o, k]) => { if (n !== d) return; const f = this.uc(r, i), g = a => [0, 1, 2].map(j => c.R[0][j] * f[o + a] + c.R[1][j] * f[o + a + 1] + c.R[2][j] * f[o + a + 2]), F = g(0), M = g(3); t[0] += F[0]; t[1] += F[1]; t[2] += F[2]; t[3] += M[0] + k[1] * F[2] - k[2] * F[1]; t[4] += M[1] + k[2] * F[0] - k[0] * F[2]; t[5] += M[2] + k[0] * F[1] - k[1] * F[0]; }); });
    for (const p of this.per) { const k = p.alt.indexOf(d); if (k < 0) continue; const ub = this.#perdeU(r, p), { nb, K, F0 } = p.b, g = (r.yuk.perde || 0) * (p.agir ?? 1); for (let e = 0; e < 6; e++) { const s = 6 * k + e; let v = -F0[s] * g; for (let j = 0; j < nb; j++) v += K[s * nb + j] * ub[j]; t[e] += v; } }
    return t;
  }

  /* Ana düğümlerin esnekliği ve serbest titreşim. kutle: kat başına { m, J, dx, dy }: kütle (t), dönme ataleti (t·m²), kütle merkezinin kaydırılması (m) */
  #esneklik() { if (this.esnek) return this.esnek; const a = this.ana.flatMap(m => m || []), coz = a.map(i => { const F = new Float64Array(this.n); F[i] = 1; return this.U.coz(F); }), n = a.length, f = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) f[i * n + j] = (coz[j][a[i]] + coz[i][a[j]]) / 2; return this.esnek = { a, coz, f, n }; }
  modlar(kutle) {
    const { f, n } = this.#esneklik(), N = n / 3, M = new Float64Array(n * n), C = new Float64Array(n * n); // M = C·Cᵀ (kat blokları)
    for (let k = 0; k < N; k++) { const { m, J, dx = 0, dy = 0 } = kutle[k], b = [[m, 0, -m * dy], [0, m, m * dx], [-m * dy, m * dx, J + m * (dx * dx + dy * dy)]], c = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) { let s = b[i][j]; for (let p = 0; p < j; p++) s -= c[i][p] * c[j][p]; c[i][j] = i === j ? Math.sqrt(s) : s / c[j][j]; } for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { M[(3 * k + i) * n + 3 * k + j] = b[i][j]; C[(3 * k + i) * n + 3 * k + j] = c[i][j]; } }
    const kat = (A, B, tr) => { const R = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let p = 0; p < n; p++) { const a = tr ? A[p * n + i] : A[i * n + p]; if (a) for (let j = 0; j < n; j++) R[i * n + j] += a * B[p * n + j]; } return R; }, { w, V } = jacobi(kat(C, kat(f, C), true), n), sira = say(n).sort((a, b) => w[b] - w[a]), mt = kutle.reduce((s, k) => s + k.m, 0);
    // Burulma: bütün katların ortak kütle merkezi çevresinde birlikte dönmesi (rx, ry, 1); etkin kütle atalet momenti Lθ² / (rᵀMr)
    const yr = kutle.map((q, k) => [this.kat[k].xm + (q.dx || 0), this.kat[k].ym + (q.dy || 0)]), xo = yr.reduce((s, p, k) => s + p[0] * kutle[k].m, 0) / mt, yo = yr.reduce((s, p, k) => s + p[1] * kutle[k].m, 0) / mt, rd = this.kat.flatMap(q => [yo - q.ym, q.xm - xo, 1]), Jt = kutle.reduce((s, q, k) => s + q.J + q.m * ((yr[k][0] - xo) ** 2 + (yr[k][1] - yo) ** 2), 0);
    // φ = F·C·v / λ  (K·φ = ω²·M·φ); φᵀMφ = 1
    const FC = kat(f, C); return sira.filter(j => w[j] > 1e-14 * w[sira[0]]).map(j => { const fi = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let p = 0; p < n; p++) s += FC[i * n + p] * V[p * n + j]; fi[i] = s / Math.sqrt(w[j]) / Math.sqrt(w[j]); } const Mf = new Float64Array(n); for (let i = 0; i < n; i++) for (let p = 0; p < n; p++) Mf[i] += M[i * n + p] * fi[p]; let L = [0, 0, 0]; for (let k = 0; k < N; k++) { L[0] += Mf[3 * k]; L[1] += Mf[3 * k + 1]; } for (let i = 0; i < n; i++) L[2] += rd[i] * Mf[i]; return { T: 2 * Math.PI * Math.sqrt(w[j]), w: 1 / Math.sqrt(w[j]), fi, Mf, Gx: L[0], Gy: L[1], mx: L[0] ** 2 / mt, my: L[1] ** 2 / mt, md: L[2] ** 2 / Jt }; });
  }
  /* Kat ana düğümlerine verilen kuvvetlerden çözüm (esneklik sütunlarının toplamı) */
  anaCoz(F) { const { coz, n } = this.#esneklik(), u = new Float64Array(this.n); for (let j = 0; j < n; j++) { const a = F[j]; if (a) { const c = coz[j]; for (let i = 0; i < u.length; i++) u[i] += a * c[i]; } } return { u, yuk: {} }; }
}

/* Tam karesel birleştirme (CQC), eşit sönüm. T: periyotlar; dönen: ρ matrisi */
export function cqcRo(T, z = 0.05) { return T.map(a => T.map(b => { const r = Math.min(a, b) / Math.max(a, b); return 8 * z * z * (1 + r) * r ** 1.5 / ((1 - r * r) ** 2 + 4 * z * z * r * (1 + r) ** 2); })); }
export function cqc(l, ro) { let s = 0; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) s += ro[i][j] * l[i] * l[j]; return Math.sqrt(Math.max(0, s)); }
