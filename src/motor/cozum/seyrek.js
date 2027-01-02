/* Simetrik, pozitif tanımlı denklem takımı: ufuk çizgisi (skyline) depolama, LDLᵀ çarpanlara ayırma.
   Sıralama: Ters Cuthill–McKee; ortak serbestlikler (kat ana düğümleri) en sona alınır. */

/* komsu: her düğümün komşu listesi. son: en sona konacak düğümler. Dönen dizi: sıra → düğüm */
export function rcm(komsu, son = new Set()) {
  const n = komsu.length, der = komsu.map(k => k.length), gor = new Uint8Array(n), sira = []; for (const s of son) gor[s] = 1;
  const katman = b => { const d = new Map([[b, 0]]), q = [b]; for (let i = 0; i < q.length; i++) for (const k of komsu[q[i]]) if (!gor[k] && !d.has(k)) { d.set(k, d.get(q[i]) + 1); q.push(k); } return { q, e: d.get(q[q.length - 1]) }; };
  for (;;) {
    let b = -1; for (let i = 0; i < n; i++) if (!gor[i] && (b < 0 || der[i] < der[b])) b = i; if (b < 0) break;
    let k = katman(b); for (let t = 0; t < 4; t++) { const u = k.q.filter(x => x !== undefined).slice(-Math.max(1, Math.ceil(k.q.length / 20))).reduce((a, c) => der[c] < der[a] ? c : a), y = katman(u); if (y.e <= k.e) break; k = y; b = u; }
    const q = [b]; gor[b] = 1; for (let i = 0; i < q.length; i++) for (const x of komsu[q[i]].filter(x => !gor[x]).sort((a, c) => der[a] - der[c])) { if (gor[x]) continue; gor[x] = 1; q.push(x); }
    sira.push(...q);
  }
  return [...sira.reverse(), ...son];
}

export class Ufuk {
  /* dof listeleri: her elemanın denklem numaraları */
  constructor(n, listeler) {
    const t = Int32Array.from({ length: n }, (_, i) => i); for (const l of listeler) { let m = n; for (const d of l) if (d >= 0 && d < m) m = d; for (const d of l) if (d >= 0 && m < t[d]) t[d] = m; }
    const b = new Float64Array(n + 1); for (let j = 0; j < n; j++) b[j + 1] = b[j] + j - t[j] + 1; this.n = n; this.t = t; this.b = b; this.a = new Float64Array(b[n]);
  }
  /* K: m×m yoğun (satır satır), d: denklem numaraları (<0: tutulu) */
  ekle(d, K) { const m = d.length, { t, b, a } = this; for (let j = 0; j < m; j++) { const J = d[j]; if (J < 0) continue; const o = b[J] - t[J]; for (let i = 0; i < m; i++) { const I = d[i]; if (I >= 0 && I <= J) a[o + I] += K[i * m + j]; } } return this; }
  carpanla() {
    const { n, t, b, a } = this; let kopuk = -1;
    for (let j = 0; j < n; j++) {
      const tj = t[j], oj = b[j] - tj, d0 = a[oj + j];
      for (let i = tj + 1; i < j; i++) { const ti = t[i], oi = b[i] - ti, k0 = ti > tj ? ti : tj; let s = 0; for (let p = oi + k0, q = oj + k0, e = oi + i; p < e; p++, q++) s += a[p] * a[q]; a[oj + i] -= s; }
      let d = d0; for (let i = tj; i < j; i++) { const g = a[oj + i], l = g / a[b[i + 1] - 1]; a[oj + i] = l; d -= g * l; }
      if (!(d > 1e-11 * Math.abs(d0)) || !(d0 > 0)) { if (kopuk < 0) kopuk = j; d = Math.abs(d0) * 1e6 || 1e12; } a[oj + j] = d;
    }
    this.kopuk = kopuk; return this;
  }
  coz(f) {
    const { n, t, b, a } = this, x = Float64Array.from(f);
    for (let j = 0; j < n; j++) { const tj = t[j]; let s = 0; for (let i = tj, p = b[j]; i < j; i++, p++) s += a[p] * x[i]; x[j] -= s; }
    for (let j = 0; j < n; j++) x[j] /= a[b[j + 1] - 1];
    for (let j = n - 1; j >= 0; j--) { const v = x[j]; if (v !== 0) for (let i = t[j], p = b[j]; i < j; i++, p++) x[i] -= a[p] * v; }
    return x;
  }
  /* Dört sağ tarafı birlikte çözer; işlem sırası coz ile aynıdır. F: en çok 4 vektör. Dönen: x[4·satır + sütun] */
  coz4(F) {
    const { n, t, b, a } = this, x = new Float64Array(4 * n); let bas = n; F.forEach((f, q) => { for (let i = 0; i < n; i++) if (f[i]) { x[4 * i + q] = f[i]; if (i < bas) bas = i; } });
    for (let j = bas; j < n; j++) {
      const i0 = Math.max(t[j], bas); let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
      for (let i = 4 * i0, p = b[j] + i0 - t[j], e = 4 * j; i < e; i += 4, p++) { const v = a[p]; s0 += v * x[i]; s1 += v * x[i + 1]; s2 += v * x[i + 2]; s3 += v * x[i + 3]; }
      const o = 4 * j; x[o] -= s0; x[o + 1] -= s1; x[o + 2] -= s2; x[o + 3] -= s3;
    }
    for (let j = bas; j < n; j++) { const d = a[b[j + 1] - 1], o = 4 * j; x[o] /= d; x[o + 1] /= d; x[o + 2] /= d; x[o + 3] /= d; }
    for (let j = n - 1; j >= 0; j--) { const o = 4 * j, v0 = x[o], v1 = x[o + 1], v2 = x[o + 2], v3 = x[o + 3]; if (v0 || v1 || v2 || v3) for (let i = 4 * t[j], p = b[j]; i < o; i += 4, p++) { const v = a[p]; x[i] -= v * v0; x[i + 1] -= v * v1; x[i + 2] -= v * v2; x[i + 3] -= v * v3; } }
    return x;
  }
}

/* Simetrik özdeğer (Jacobi). A: n×n satır satır. { w: küçükten büyüğe değil, sırasız; V: sütunlar özvektör } */
export function jacobi(A0, n) {
  const A = Float64Array.from(A0), V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1;
  for (let t = 0; t < 60; t++) {
    let s = 0, k = 0; for (let i = 0; i < n; i++) { k += A[i * n + i] ** 2; for (let j = i + 1; j < n; j++) s += A[i * n + j] ** 2; } if (s <= 1e-26 * k) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      const g = A[p * n + q]; if (Math.abs(g) < 1e-300) continue;
      const th = (A[q * n + q] - A[p * n + p]) / (2 * g), u = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(u * u + 1), z = u * c;
      for (let i = 0; i < n; i++) { const a = A[i * n + p], b = A[i * n + q]; A[i * n + p] = c * a - z * b; A[i * n + q] = z * a + c * b; }
      for (let i = 0; i < n; i++) { const a = A[p * n + i], b = A[q * n + i]; A[p * n + i] = c * a - z * b; A[q * n + i] = z * a + c * b; }
      for (let i = 0; i < n; i++) { const a = V[i * n + p], b = V[i * n + q]; V[i * n + p] = c * a - z * b; V[i * n + q] = z * a + c * b; }
    }
  }
  return { w: Float64Array.from({ length: n }, (_, i) => A[i * n + i]), V };
}

/* Küçük yoğun doğrusal takım: A·X = B (n×n, n×m), kısmi eksen seçmeli */
export function yogunCoz(A0, B0, n, m) {
  const A = Float64Array.from(A0), B = Float64Array.from(B0);
  for (let k = 0; k < n; k++) {
    let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(A[i * n + k]) > Math.abs(A[p * n + k])) p = i;
    if (p !== k) { for (let j = 0; j < n; j++) [A[k * n + j], A[p * n + j]] = [A[p * n + j], A[k * n + j]]; for (let j = 0; j < m; j++) [B[k * m + j], B[p * m + j]] = [B[p * m + j], B[k * m + j]]; }
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; for (let j = 0; j < m; j++) B[i * m + j] -= f * B[k * m + j]; }
  }
  for (let i = n - 1; i >= 0; i--) for (let j = 0; j < m; j++) { let s = B[i * m + j]; for (let k = i + 1; k < n; k++) s -= A[i * n + k] * B[k * m + j]; B[i * m + j] = s / A[i * n + i]; }
  return B;
}
