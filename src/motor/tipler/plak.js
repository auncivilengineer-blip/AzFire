/* Plak ve temel ortak hesapları: birim şerit taşıma gücü, zımbalama, rijit temel taban basıncı */
import { alan } from '../malzeme.js';

export const asM = (cap, s) => cap > 0 && s > 0 ? alan(cap) * 100 / s : 0; // mm²/m, s cm
// Tek donatılı dikdörtgen kesit: As mm², b ve d mm → kNm
export function mrPlak(m, As, b, d) { const a = As * m.fyd / (m.sb * b); return { Mr: As * m.fyd * (d - a / 2) / 1e6, a, x: a / m.k1 }; }
/* Dayanımı M olan en az donatı, mm². mr: As → kNm; çok donatıda düşebildiği için önce ilk aşıldığı yer aranır */
export const asBul = (mr, M) => { let b = 1; while (mr(b) < M && b < 1e5) b *= 1.05; let a = b / 1.05; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; mr(c) < M ? a = c : b = c; } return (a + b) / 2; };
export const rhoB = m => m.sb / m.fyd * m.k1 * 600 / (600 + m.fyd);

/* Zımbalama: TS 500 8.3.1 dayanımı ve TBDY 7.11.8 kayma gerilmesi. c1 (x), c2 (y), d mm; N kN.
   M1 (x yönünde), M2 (kNm): kolondan plağa aktarılan momentin tamamı; TS 500’ün %40 payı burada uygulanır.
   konum: ic | kenar | kose. Kenarda üç, köşede iki yüz çalışır (kolon plağın kenarında); kenar kolonda c1 kenara diktir. */
export function zimba(m, { c1, c2, d, N = 0, M1 = 0, M2 = 0, daire, konum = 'ic', tam }) {
  const dis = M => N > 0 ? 0.4 * Math.abs(M) / N * 1e3 : 0, e1 = dis(M1), e2 = dis(M2);
  if (daire) { const up = Math.PI * (c1 + d), g = 1 / (1 + 2 * Math.hypot(e1, e2) / (d + c1)); return { up, g, Ap: Math.PI * (c1 + d) ** 2 / 4, Vpr: g * m.fctd * up * d / 1e3 }; }
  // Uzunluk/genişlik oranı 3'ü geçen kolonda uzun kenar 3b alınır
  const k = Math.min(c1, c2), a1 = tam ? c1 : Math.min(c1, 3 * k), a2 = tam ? c2 : Math.min(c2, 3 * k), ic = konum === 'ic';
  const b1 = ic ? a1 + d : a1 + d / 2, b2 = konum === 'kose' ? a2 + d / 2 : a2 + d, n1 = konum === 'kose' ? 1 : 2, n2 = ic ? 2 : 1, up = n1 * b1 + n2 * b2;
  // Kritik kesit: moment doğrultusunda np adet p, ona dik nq adet q uzunluğunda yüz; W = J/c
  const kesit = (p, np, q, nq) => {
    const x = nq === 2 ? p / 2 : np * p * p / 2 / (np * p + q), J = np * (d * p ** 3 / 12 + p * d ** 3 / 12 + p * d * (p / 2 - x) ** 2) + q * d * (nq === 2 ? p * p / 2 : x * x);
    return { J, W: J / Math.max(x, p - x), eta: 1 / (1 + Math.sqrt(q / p)), gf: 1 / (1 + 2 / 3 * Math.sqrt(p / q)) };
  };
  const K1 = kesit(b1, n1, b2, n2), K2 = kesit(b2, n2, b1, n1);
  // İç kolonda yalın Denk. 8.24; kenar ve köşede Denk. 8.22–8.23
  const g = 1 / (1 + (ic ? 1.5 * (e1 + e2) / Math.sqrt(b1 * b2) : up * d * (K1.eta * e1 / K1.W + K2.eta * e2 / K2.W)));
  // Denk. 7.28: momentin 1 − γf payı kayma gerilmesiyle aktarılır (MPa)
  const tau = V => V * 1e3 / (up * d) + ((1 - K1.gf) * Math.abs(M1) / K1.W + (1 - K2.gf) * Math.abs(M2) / K2.W) * 1e6;
  return { up, g, b1, b2, K1, K2, tau, Ap: b1 * b2, Vpr: g * m.fctd * up * d / 1e3 };
}

/* Rijit temel, çekme almayan zemin: q = a + bx·x + by·y ≥ 0 (kN/m²). Boyutlar m, N kN, M kNm. */
export function tabanBasinci(B, L, N, Mx, My) {
  const n = 48, dA = B * L / n / n, X = Array.from({ length: n }, (_, i) => (i + 0.5) / n * B - B / 2), Yy = Array.from({ length: n }, (_, i) => (i + 0.5) / n * L - L / 2);
  if (!(N > 0)) return null;
  if (Math.abs(Mx) / N >= B / 2 - 1e-6 || Math.abs(My) / N >= L / 2 - 1e-6) return { devrilme: true };
  let p = [N / B / L, 12 * Mx / (L * B ** 3), 12 * My / (B * L ** 3)];
  const kose = q => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => q[0] + q[1] * i * B / 2 + q[2] * j * L / 2);
  let temas = 1;
  if (Math.min(...kose(p)) < 0) {
    for (let it = 0; it < 80; it++) {
      const K = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], F = [N, Mx, My], R = [0, 0, 0]; let s = 0;
      for (const x of X) for (const y of Yy) { const q = p[0] + p[1] * x + p[2] * y; if (q <= 0) continue; s++; const v = [1, x, y]; for (let i = 0; i < 3; i++) { R[i] += q * v[i] * dA; for (let j = 0; j < 3; j++) K[i][j] += v[i] * v[j] * dA; } }
      temas = s / n / n; const r = F.map((f, i) => f - R[i]);
      if (Math.max(Math.abs(r[0]), Math.abs(r[1]) / B, Math.abs(r[2]) / L) < 1e-4 * N) break;
      const d = coz(K, r); if (!d) break;
      let t = 1; const p2 = [0, 0, 0]; for (let i = 0; i < 3; i++) p2[i] = p[i] + t * d[i]; p = p2;
    }
  }
  const k = kose(p), q = (x, y) => Math.max(0, p[0] + p[1] * x + p[2] * y);
  // f(x,y) ağırlığıyla bölge integrali
  const topla = f => { let t = 0; for (const x of X) for (const y of Yy) { const w = f(x, y); if (w) t += w * q(x, y) * dA; } return t; };
  // Merkezdeki b1 × b2 dikdörtgenine gelen zemin tepkisi (zımbalama çevresinin içi)
  const ortada = (b1, b2) => { const c = Math.min(b1, B), e = Math.min(b2, L), s = 40; let t = 0; for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) t += q(((i + 0.5) / s - 0.5) * c, ((j + 0.5) / s - 0.5) * e); return t * c * e / s / s; };
  return { qmax: Math.max(...k), qmin: Math.max(0, Math.min(...k)), temas, q, topla, ortada, kose: k.map(v => Math.max(0, v)) };
}
function coz(A, b) {
  const M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < 3; i++) { let k = i; for (let j = i + 1; j < 3; j++) if (Math.abs(M[j][i]) > Math.abs(M[k][i])) k = j; [M[i], M[k]] = [M[k], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return null; for (let j = 0; j < 3; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c < 4; c++) M[j][c] -= f * M[i][c]; } }
  return M.map((r, i) => r[3] / r[i]);
}
// Konsol parçası: kolon yüzünden taşan bölgenin kesme (kN) ve momenti (kNm); w: düşülecek düzgün ağırlık
export function konsol(t, B, L, yon, yuz, w) {
  const U = yon === 'x' ? B / 2 : L / 2, G = yon === 'x' ? L : B; let en = { V: 0, M: 0 }; const n = 60, a = U - yuz;
  if (a <= 0) return en;
  for (const s of [-1, 1]) {
    let V = 0, M = 0;
    for (let i = 0; i < n; i++) { const r = yuz + a * (i + 0.5) / n; for (let j = 0; j < n; j++) { const g = (j + 0.5) / n * G - G / 2, q = (yon === 'x' ? t.q(s * r, g) : t.q(g, s * r)) - w, dA = a / n * G / n; V += q * dA; M += q * dA * (r - yuz); } }
    if (Math.abs(M) > Math.abs(en.M)) en = { V, M };
  }
  return en;
}
