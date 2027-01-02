/* Perde kabuğu: kat arası perde parçası sonlu elemanlara bölünür, ara düğümler elenir (TBDY 4.5.3.7).
   Düzlem içi: uyumsuz modlu dört düğümlü levha (Q6). Düzlem dışı: dikdörtgen plak (ACM). Ara düğümler elendiği için binanın denklem takımında yalnız kat hizasındaki düğümler kalır. */
import { Ufuk, rcm, yogunCoz } from './seyrek.js';

const KX = [-1, 1, 1, -1], KY = [-1, -1, 1, 1], g3 = Math.sqrt(0.6), G3 = [-g3, 0, g3], W3 = [5 / 9, 8 / 9, 5 / 9], g2 = 1 / Math.sqrt(3), YAK = 0.05;
/* Levha: a×b, kalınlık t; ce: eksenel/eğilme, ck: kayma çarpanı. Serbestlik: köşe başına (u, w) → 8×8 */
export function levhaK(a, b, t, E, nu, ce, ck) {
  const d0 = E * t / (1 - nu * nu) * ce, d1 = d0 * nu, ds = E * t / (2 * (1 + nu)) * ck, K = new Float64Array(144);
  for (const p of [-g2, g2]) for (const q of [-g2, g2]) {
    const B = new Float64Array(36); for (let i = 0; i < 4; i++) { const x = KX[i] * (1 + KY[i] * q) / (2 * a), y = KY[i] * (1 + KX[i] * p) / (2 * b); B[2 * i] = x; B[12 + 2 * i + 1] = y; B[24 + 2 * i] = y; B[24 + 2 * i + 1] = x; }
    B[8] = -4 * p / a; B[24 + 9] = -4 * p / a; B[24 + 10] = -4 * q / b; B[12 + 11] = -4 * q / b;
    for (let j = 0; j < 12; j++) { const s0 = d0 * B[j] + d1 * B[12 + j], s1 = d1 * B[j] + d0 * B[12 + j], s2 = ds * B[24 + j]; for (let i = 0; i < 12; i++) K[i * 12 + j] += (B[i] * s0 + B[12 + i] * s1 + B[24 + i] * s2) * a * b / 4; }
  }
  const C = new Float64Array(16), R = new Float64Array(32); for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) C[i * 4 + j] = K[(8 + i) * 12 + 8 + j]; for (let j = 0; j < 8; j++) R[i * 8 + j] = K[(8 + i) * 12 + j]; }
  const X = yogunCoz(C, R, 4, 8), M = new Float64Array(64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { let s = K[i * 12 + j]; for (let k = 0; k < 4; k++) s -= K[i * 12 + 8 + k] * X[k * 8 + j]; M[i * 8 + j] = s; } return M;
}
/* Plak: serbestlik köşe başına (w, rx = ∂w/∂y, ry = −∂w/∂x) → 12×12 */
export function plakK(a, b, t, E, nu, c) {
  const D = E * t ** 3 / 12 / (1 - nu * nu) * c, D1 = D * nu, Ds = D * (1 - nu) / 2, C = [];
  for (const [x, y] of [[0, 0], [a, 0], [a, b], [0, b]]) C.push(1, x, y, x * x, x * y, y * y, x ** 3, x * x * y, x * y * y, y ** 3, x ** 3 * y, x * y ** 3, 0, 0, 1, 0, x, 2 * y, 0, x * x, 2 * x * y, 3 * y * y, x ** 3, 3 * x * y * y, 0, -1, 0, -2 * x, -y, 0, -3 * x * x, -2 * x * y, -y * y, 0, -3 * x * x * y, -(y ** 3));
  const I = new Float64Array(144); for (let i = 0; i < 12; i++) I[i * 13] = 1; const Ci = yogunCoz(C, I, 12, 12), K = new Float64Array(144);
  for (let gi = 0; gi < 3; gi++) for (let gj = 0; gj < 3; gj++) {
    const x = (G3[gi] + 1) * a / 2, y = (G3[gj] + 1) * b / 2, P = [[0, 0, 0, 2, 0, 0, 6 * x, 2 * y, 0, 0, 6 * x * y, 0], [0, 0, 0, 0, 0, 2, 0, 0, 2 * x, 6 * y, 0, 6 * x * y], [0, 0, 0, 0, 2, 0, 0, 4 * x, 4 * y, 0, 6 * x * x, 6 * y * y]];
    const B = P.map(r => Float64Array.from({ length: 12 }, (_, j) => { let s = 0; for (let k = 0; k < 12; k++) s += r[k] * Ci[k * 12 + j]; return s; })), w = W3[gi] * W3[gj] * a * b / 4;
    for (let j = 0; j < 12; j++) { const s0 = D * B[0][j] + D1 * B[1][j], s1 = D1 * B[0][j] + D * B[1][j], s2 = Ds * B[2][j]; for (let i = 0; i < 12; i++) K[i * 12 + j] += (B[0][i] * s0 + B[1][i] * s1 + B[2][i] * s2) * w; }
  }
  return K;
}

/* Perde grubunun bir kat arası.
   nok: plan noktaları [[x, y]…]; par: [{ p, q, t, kol }] komşu iki nokta arasındaki şerit (kol: perde kolu numarası);
   mer: kol başına { x, y, dx, dy } kol ortası ve doğrultusu. Sınır serbestlikleri: alt düğümler 6·i+o, üst düğümler 6·(n+i)+o.
   yama: { alt, ust } — perdeye dik saplanan kirişin kesitinin kapladığı alan, [şerit no, kat hizasından yükseklik] listesi. Bu alan eğilmede rijit alınır; kiriş ucu momenti tek düğüme değil alana yayılır, sonuç ağ sıklığına bağlı kalmaz.
   Dönen: K (sınıra indirgenmiş), F0 (birim hacim ağırlığı γ = 1 için düğüm yükleri), S / S0: kol başına altta ve üstte N (basınç +), V, M (kol ortasına göre) */
export function perdeParca({ nok, par, mer, H, nz: nz0, E, nu, ce, ck, cd, yama = { alt: [], ust: [] } }) {
  const ciz = [0, H]; for (const z of [...yama.alt.map(y => y[1]), ...yama.ust.map(y => H - y[1])]) if (ciz.every(c => Math.abs(c - z) > YAK)) ciz.push(z); ciz.sort((a, b) => a - b);
  const zz = ciz.slice(1).flatMap((z, i) => { const d = z - ciz[i], s = Math.ceil(d / H * nz0 - 1e-6); return Array.from({ length: s }, (_, q) => ciz[i] + d * q / s); }).concat(H), rij = (i, j) => yama.alt.some(([s, h]) => s === i && zz[j + 1] < h + YAK) || yama.ust.some(([s, h]) => s === i && zz[j] > H - h - YAK);
  const n = nok.length, nz = zz.length - 1, ni = n * (nz - 1), kom = Array.from({ length: ni }, () => new Set()), ic = (i, j) => i * (nz - 1) + j - 1, el = [];
  for (const s of par) for (let j = 0; j < nz; j++) { const d = [[s.p, j], [s.q, j], [s.q, j + 1], [s.p, j + 1]], k = d.filter(([, v]) => v > 0 && v < nz).map(([i, v]) => ic(i, v)); for (const u of k) for (const v of k) if (u !== v) kom[u].add(v); el.push({ s, j, d, r: rij(par.indexOf(s), j) }); }
  const sira = rcm(kom.map(x => [...x])), yer = new Int32Array(ni); sira.forEach((d, i) => { yer[d] = i; });
  const nb = 12 * n, NI = 6 * ni, NS = 6 * mer.length, don = ([i, j], o) => j === 0 ? -(6 * i + o) - 1 : j === nz ? -(6 * (n + i) + o) - 1 : 6 * yer[ic(i, j)] + o;
  const U = new Ufuk(NI, el.map(e => e.d.flatMap(c => [0, 1, 2, 3, 4, 5].map(o => Math.max(-1, don(c, o)))))), Kib = Array.from({ length: nb }, () => null), Kbb = new Float64Array(nb * nb), fi = new Float64Array(NI), F0 = new Float64Array(nb), Sb = new Float64Array(NS * nb), Si = Array.from({ length: NS }, () => []), bel = new Map();
  for (const { s, j, d, r } of el) {
    const P = nok[s.p], Q = nok[s.q], a = Math.hypot(Q[0] - P[0], Q[1] - P[1]), cx = (Q[0] - P[0]) / a, cy = (Q[1] - P[1]) / a, b = zz[j + 1] - zz[j], an = `${a.toFixed(6)}|${b.toFixed(6)}|${s.t}|${r}`;
    let M = bel.get(an); if (!M) bel.set(an, M = [levhaK(a, b, s.t, E, nu, ce, ck), plakK(a, b, s.t, E, nu, r ? 1e3 * cd : cd)]);
    // Genel serbestliklere çevirme: düzlem içi (c, z), düzlem dışı normal (cy, −cx, 0)
    const Tm = new Float64Array(8 * 24), Tp = new Float64Array(12 * 24); for (let k = 0; k < 4; k++) { const o = 6 * k; Tm[2 * k * 24 + o] = cx; Tm[2 * k * 24 + o + 1] = cy; Tm[(2 * k + 1) * 24 + o + 2] = 1; Tp[3 * k * 24 + o] = cy; Tp[3 * k * 24 + o + 1] = -cx; Tp[(3 * k + 1) * 24 + o + 3] = cx; Tp[(3 * k + 1) * 24 + o + 4] = cy; Tp[(3 * k + 2) * 24 + o + 5] = 1; }
    const K = new Float64Array(576), KT = carp(M[0], Tm, 8, 8, 24); ekT(K, Tm, KT, 8, 24); ekT(K, Tp, carp(M[1], Tp, 12, 12, 24), 12, 24);
    const kd = 1e-5 * E * s.t * a * b; for (let k = 0; k < 4; k++) { const o = 6 * k + 3; K[o * 24 + o] += kd * cy * cy; K[(o + 1) * 24 + o + 1] += kd * cx * cx; K[o * 24 + o + 1] -= kd * cx * cy; K[(o + 1) * 24 + o] -= kd * cx * cy; } // düzlem içi dönmenin sayısal tutulması
    const D = d.flatMap(c => [0, 1, 2, 3, 4, 5].map(o => don(c, o))); U.ekle(D, K);
    for (let p = 0; p < 24; p++) for (let q = 0; q < 24; q++) { const I = D[p], J = D[q], v = K[p * 24 + q]; if (!v || J >= 0) continue; const B = -J - 1; if (I >= 0) (Kib[B] ||= new Float64Array(NI))[I] += v; else Kbb[(-I - 1) * nb + B] += v; }
    for (let k = 0; k < 4; k++) { const z = D[6 * k + 2], w = -a * b * s.t / 4; if (z >= 0) fi[z] += w; else F0[-z - 1] += w; }
    for (const [ust, kose, is] of [[0, [0, 1], 1], [1, [2, 3], -1]]) if (ust ? j === nz - 1 : j === 0) { const m = mer[s.kol], sr = 6 * s.kol + 3 * ust; for (const k of kose) { const c = nok[d[k][0]], u = (c[0] - m.x) * m.dx + (c[1] - m.y) * m.dy, yon = cx * m.dx + cy * m.dy; for (let q = 0; q < 24; q++) { const fu = KT[2 * k * 24 + q] * yon * is, fz = KT[(2 * k + 1) * 24 + q] * is; for (const [r, v] of [[0, fz], [1, fu], [2, fz * u]]) { if (!v) continue; if (D[q] >= 0) Si[sr + r].push([D[q], v]); else Sb[(sr + r) * nb - D[q] - 1] += v; } } } }
  }
  U.carpanla(); const K = Kbb, x0 = U.coz(fi), S0 = new Float64Array(NS);
  for (let c = 0; c < nb; c++) { const k = Kib[c]; if (!k) continue; let s = 0; for (let i = 0; i < NI; i++) s += k[i] * x0[i]; F0[c] -= s; }
  // Kib sütunları seyrektir: her çözümden sonra yalnız dolu yerleri çarpılır
  const dolu = Kib.map(k => { const l = []; if (k) for (let i = 0; i < NI; i++) if (k[i]) l.push(i); return l; });
  const sut = Kib.flatMap((k, c) => k ? [c] : []);
  for (let g = 0; g < sut.length; g += 4) {
    const grup = sut.slice(g, g + 4), x = U.coz4(grup.map(c => Kib[c]));
    grup.forEach((c, q) => { for (let r = 0; r <= c; r++) { const k = Kib[r], l = dolu[r]; if (!k) continue; let s = 0; for (let h = 0; h < l.length; h++) { const i = l[h]; s += k[i] * x[4 * i + q]; } K[r * nb + c] -= s; if (r !== c) K[c * nb + r] -= s; } for (let r = 0; r < NS; r++) { let s = 0; for (const [i, v] of Si[r]) s += v * x[4 * i + q]; Sb[r * nb + c] -= s; } });
  }
  for (let r = 0; r < NS; r++) for (const [i, v] of Si[r]) S0[r] += v * x0[i];
  for (const s of par) { const a = Math.hypot(nok[s.q][0] - nok[s.p][0], nok[s.q][1] - nok[s.p][1]), w = a * s.t / 2; S0[6 * s.kol] += w * zz[1]; S0[6 * s.kol + 3] -= w * (H - zz[nz - 1]); } // kesit, kenar düğümüne toplanan yarım sıranın dışından geçer
  return { n, nb, K, F0, S: Sb, S0 };
}
/* C = A(n×m)·B(m×k) */
export function carp(A, B, n, m, k) { const C = new Float64Array(n * k); for (let i = 0; i < n; i++) for (let p = 0; p < m; p++) { const a = A[i * m + p]; if (a) for (let j = 0; j < k; j++) C[i * k + j] += a * B[p * k + j]; } return C; }
/* K += Tᵀ·C; T, C: m×n */
export function ekT(K, T, C, m, n) { for (let p = 0; p < m; p++) for (let i = 0; i < n; i++) { const a = T[p * n + i]; if (a) for (let j = 0; j < n; j++) K[i * n + j] += a * C[p * n + j]; } return K; }
