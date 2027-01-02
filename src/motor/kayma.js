/* Toptan göçme: dairesel kayma yüzeyi, dilim yöntemi, Bishop.
     TBDY 2018 16.13.11 (Denk. 16.30–16.32); EN 1997-1 11.5.1; EN 1998-5 4.1.3.3
   x sağa, z yukarı; zemin sola doğru kayar. Uzunluk m, kuvvet kN, 1 m genişlik için.
   Kesit: { kat: [{ ust: [[x, z], …], g, gd, fi, c, tur }], su: [[x, z], …], doy, q: [[x0, x1, yük]], ic: [[x, z], …], dip, a, b }
     kat   yukarıdan aşağıya tabakalar; ust üst yüzü, çizgisi dışında o tabaka yoktur; drenajsız dayanım fi: 0, c: cu ile verilir. tur 'beton': yüzey içinden geçemez, 'su': dayanımı ve depremde kütlesi yok
     su    su yüzeyi; boşluk suyu basıncı ondan aşağı hidrostatik. Yoksa kuru. doy: zeminin doygun olduğu kot ondan farklıysa
     ic    dairenin içinde kalması gereken noktalar (temelin köşeleri); dip: inilebilecek en alt kot
     a, b  yüzeyin önde çıkabileceği ve arkada girebileceği x aralıkları */
import { GW } from './zemin.js';
const D = Math.PI / 180, YOK = -1e9, { sqrt, min, max, abs, tan } = Math;

/* Kırık noktalar arasında her çizgi doğrusaldır: değerleri baştan çıkarılır, dilimlerde yalnız a + b·x hesaplanır */
function hazirla(S) {
  const K = S.kat, cz = [...K.map(k => k.ust), S.su || [], S.doy || []], X = [...new Set([...cz.flat().map(p => p[0]), ...(S.q || []).flatMap(q => [q[0], q[1]])].filter(isFinite).map(x => Math.round(x * 1e9) / 1e9))].sort((p, q) => p - q);
  const cizgi = (l, x0, x1) => { const xm = (x0 + x1) / 2; for (let i = 1; i < l.length; i++) if (l[i - 1][0] <= xm && l[i][0] >= xm && l[i][0] > l[i - 1][0]) { const e = (l[i][1] - l[i - 1][1]) / (l[i][0] - l[i - 1][0]); return [l[i - 1][1] - e * l[i - 1][0], e]; } return [YOK, 0]; };
  const ar = []; for (let i = 1; i < X.length; i++) if (X[i] - X[i - 1] > 1e-9) ar.push({ x0: X[i - 1], x1: X[i], k: K.map(k => cizgi(k.ust, X[i - 1], X[i])), su: cizgi(S.su || [], X[i - 1], X[i]), doy: cizgi(S.doy || S.su || [], X[i - 1], X[i]), q: (S.q || []).reduce((t, q) => t + (q[0] <= X[i - 1] + 1e-9 && q[1] >= X[i] - 1e-9 ? q[2] : 0), 0) });
  return { ...S, ar, mz: K.map(k => ({ ...k, t: tan((k.fi || 0) * D), gd: k.gd ?? k.g })) };
}
const aralik = (H, x) => { for (const a of H.ar) if (x >= a.x0 - 1e-9 && x <= a.x1 + 1e-9) return a; return null; };
/* Yüzeyin kotu */
export function yuzey(H, x) { const a = aralik(H, x); return a ? a.k.reduce((m, [p, e]) => max(m, p + e * x), YOK) : YOK; }

/* Dairenin alt yayının p–q arasında tabaka ve su çizgilerini kestiği yerler: dilim sınırları oraya konur, taban zemini dilim içinde değişmez */
function kesim(a, xo, zo, R, p, q) {
  const l = [p, q]; for (const [s, e] of [...a.k, a.su]) { if (s <= YOK / 2) continue; const h = zo - s - e * xo, A = 1 + e * e, d = h * h * e * e - A * (h * h - R * R); if (d <= 0) continue; for (const i of [-1, 1]) { const v = (h * e + i * sqrt(d)) / A, x = xo + v; if (h - e * v >= 0 && x > p + 1e-7 && x < q - 1e-7) l.push(x); } }
  return l.length > 2 ? l.sort((m, n) => m - n) : l;
}

/* Verilen dairede güvenlik sayısı. o: { kh, kv (yukarı artı), n dilim sayısı, dok: dilimleri de ver }
   Dilim tabanında N′ = [W(1 − kv) − u·b − c′·b·tanα/F] / mα, mα = cosα + sinα·tanφ′/F; itki ΣW(1 − kv)sinα + kh·W·(zo − zg)/R */
export function daire(H, { xo, zo, R }, xa, xb, o = {}) {
  const { kh = 0, kv = 0, n = 30, dok } = o, L = xb - xa, dl = [], M = H.mz, kn = M.length; let Sg = 0;
  for (const a of H.ar) {
    const p0 = max(a.x0, xa), q0 = min(a.x1, xb); if (q0 - p0 < 1e-9) continue; const kes = kesim(a, xo, zo, R, p0, q0);
    for (let y = 1; y < kes.length; y++) for (let p = kes[y - 1], m = max(1, Math.ceil((kes[y] - p) / L * n)), b = (kes[y] - p) / m, i = 0; i < m; i++) {
      const x = p + (i + .5) * b, dx = x - xo, kk = R * R - dx * dx; if (kk <= 0) return null; const co = sqrt(kk) / R, si = dx / R, z = zo - R * co, zs = a.su[0] + a.su[1] * x, zd = a.doy[0] + a.doy[1] * x;
      let ust = YOK, W = 0, Wd = 0, Mz = 0, tb = -1, alt = YOK;
      // Tabakalar yukarıdan aşağı: her birinin altı, sonrakilerin en yüksek üst yüzüdür
      for (let j = 0; j < kn; j++) {
        const t = a.k[j][0] + a.k[j][1] * x; if (t <= YOK / 2) continue; if (t > ust) ust = t;
        alt = YOK; for (let v = j + 1; v < kn; v++) alt = max(alt, a.k[v][0] + a.k[v][1] * x);
        const u = t, d = max(alt, z); if (u > d + 1e-12) { const k = M[j], sz = min(u, max(d, zd)), w1 = k.g * (u - sz), w2 = k.gd * (sz - d), w = (w1 + w2) * b; W += w; if (k.tur !== 'su') { Wd += w; Mz += b * (w1 * (u + sz) / 2 + w2 * (sz + d) / 2); } }
        if (alt < z) { tb = j; break; } // dilimin tabanı bu tabakada
      }
      if (tb < 0 || ust < z - 1e-6) return null; const k = M[tb]; if (k.tur === 'beton') return null;
      const su = k.tur === 'su', c = su ? 0 : k.c || 0, t = su ? 0 : k.t, u = GW * max(0, zs - z);
      if (a.q) { const w = a.q * b; W += w; Wd += w; Mz += w * ust; }
      const dv = W * (1 - kv); Sg += dv * si + (kh ? kh * (Wd * zo - Mz) / R : 0); dl.push({ cb: c * b, t, N: dv - u * b, co, si, ...(dok && { x, b, W, z, ust, u, al: Math.asin(si) / D }) });
    }
  }
  if (!dl.length) return null; if (Sg <= 1e-9) return { F: Infinity };
  let F = 1, k = 0; for (; k < 60; k++) {
    let T = 0; for (const d of dl) { const ma = d.co + d.si * d.t / F; if (ma < .2) { if (F > 50) return null; T = NaN; break; } T += max(0, (d.cb + d.N * d.t) / ma); } // ma < 0,2: dik çıkışta yöntem geçersiz
    if (T !== T) { if (k > 40) return null; F *= 1.5; continue; }
    const y = T / Sg; if (abs(y - F) < 1e-5 * max(1, y)) { F = y; break; } F = max(.02, y); if (F > 500) return { F: Infinity };
  }
  if (dl.some(d => d.co + d.si * d.t / F < .2)) return null;
  return { F, ...(dok && { dl, Sg }) };
}

/* P1 (önde çıkış) ve P2 (arkada giriş) noktalarından geçen, kirişin s altına inen daire */
function cember(H, xa, xb, s) {
  const za = yuzey(H, xa), zb = yuzey(H, xb), L = Math.hypot(xb - xa, zb - za), a = L / 2, R = (a * a + s * s) / (2 * s), c = (xb - xa) / L, e = (zb - za) / L;
  return { xo: (xa + xb) / 2 - e * (R - s), zo: (za + zb) / 2 + c * (R - s), R };
}
/* s sınırları: altta ic noktaları dairenin içinde kalır, üstte merkez giriş noktasından aşağı ve daire dip kotundan aşağı inmez */
function sinirlar(H, xa, xb) {
  const za = yuzey(H, xa), zb = yuzey(H, xb), L = Math.hypot(xb - xa, zb - za); if (!(L > .05) || za < YOK / 2 || zb < YOK / 2) return null;
  const a = L / 2, c = (xb - xa) / L, e = (zb - za) / L, xm = (xa + xb) / 2, zm = (za + zb) / 2; let s0 = .01 * L;
  for (const [x, z] of H.ic || []) { const t = (x - xm) * c + (z - zm) * e, v = (x - xm) * e - (z - zm) * c; if (v <= 1e-9) { if (abs(t) > a) return null; continue; } const K = t * t + v * v - a * a; s0 = max(s0, (K + sqrt(K * K + 4 * v * v * a * a)) / (2 * v) * 1.0001); }
  let s1 = min(a, a * (sqrt(1 + (e / c) ** 2) - abs(e / c))) * .999;
  if (H.dip > YOK / 2) { const al = s => { const R = (a * a + s * s) / (2 * s), xo = xm - e * (R - s); return xo <= xa ? za : xo >= xb ? zb : zm + c * (R - s) - R; }; if (al(s0) < H.dip) return null; if (al(s1) < H.dip) { let p = s0, q = s1; for (let i = 0; i < 40; i++) { const m = (p + q) / 2; if (al(m) < H.dip) q = m; else p = m; } s1 = p; } }
  return s1 > s0 ? [s0, s1] : null;
}

/* En elverişsiz daire: çıkış, giriş ve derinlik üzerinde tarama, sonra en iyi başlangıçlardan adım küçülterek arama.
   dur: taramada bulunan başlangıçlar verilirse (statik sonuçtan depreme geçerken) tarama seyrek tutulur */
export function enKritik(S, o = {}) {
  const H = S.ar ? S : hazirla(S), [a0, a1] = H.a, [b0, b1] = H.b, na = o.na || 11, nb = o.nb || 13, ns = o.ns || 7, say = { n: 0 };
  const dene = (u, v, w, n) => { // u, v, w: 0–1 arasında çıkış, giriş ve derinlik
    if (u < 0 || u > 1 || v < 0 || v > 1 || w < 0 || w > 1) return null; const xa = a1 - (a1 - a0) * u * u, xb = b0 + (b1 - b0) * v * v, s = sinirlar(H, xa, xb); if (!s) return null;
    const c = cember(H, xa, xb, s[0] + (s[1] - s[0]) * w), r = daire(H, c, xa, xb, { ...o, n }); say.n++; return r && isFinite(r.F) ? { F: r.F, u, v, w, ...c, xa, xb } : null;
  };
  const l = [], koy = x => { if (x) l.push(x); };
  for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) for (let k = 0; k < ns; k++) koy(dene(i / (na - 1), j / (nb - 1), k / (ns - 1), 18));
  for (const x of o.bas || []) koy(dene(x.u, x.v, x.w, 18));
  if (!l.length) return null; l.sort((p, q) => p.F - q.F);
  const bas = []; for (const x of l) { if (bas.every(y => abs(x.u - y.u) + abs(x.v - y.v) + abs(x.w - y.w) > .3)) bas.push(x); if (bas.length >= (o.nbas || 4)) break; }
  const son = bas.map(b => { let e = b, h = .06; const n = 40; e = dene(b.u, b.v, b.w, n) || b; for (let t = 0; t < 120 && h > 4e-4; t++) { let iy = null; for (const [p, q, r] of YON) { const x = dene(kis(e.u + p * h), kis(e.v + q * h), kis(e.w + r * h), n); if (x && x.F < (iy || e).F - 1e-7) iy = x; } if (iy) e = iy; else h /= 2; } return e; }).sort((p, q) => p.F - q.F);
  const e = son[0], c = daire(H, e, e.xa, e.xb, { ...o, n: 80, dok: true }); return { ...e, F: c ? c.F : e.F, dilim: c ? c.dl : [], bas: son, deneme: say.n, H };
}
const kis = x => min(1, max(0, x)), YON = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 1, 0], [-1, -1, 0], [1, -1, 0], [-1, 1, 0], [0, 1, 1], [0, -1, -1], [0, 1, -1], [0, -1, 1], [1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1]];
export { hazirla };
