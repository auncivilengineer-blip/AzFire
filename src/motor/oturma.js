/* Duvar temelinin oturması: temel altındaki net basınç ve arkadaki yeni dolgunun yükü zeminde elastik yayılır (Boussinesq, şerit yük),
   her dilimin sıkışması toplanır: Δσ/Es ya da normal yüklenmiş kilde Cc/(1 + e0)·log10(σ′/σ′0). EN 1997-1 6.6.2, Ek F; TBDY 2018 16.8.3.4
   Uzunluk m, gerilme kPa, Es MPa (yanal genişlemesi önlenmiş sıkışma modülü, 1/mv). Kabarma sayılmaz, zamanla gelişim hesaplanmaz. */
import { GW } from './zemin.js';
const { atan, sin, cos, max, min, abs, log10, tan, PI } = Math;

/* q şiddetindeki, x1–x2 arasındaki sonsuz şerit yükün (x, z) noktasındaki düşey gerilmesi */
export function seritYuk(q, x1, x2, x, z) { if (!(z > 1e-9)) return x > x1 && x < x2 ? q : 0; const a = atan((x - x1) / z), b = atan((x - x2) / z); return q / PI * (a - b + sin(a) * cos(a) - sin(b) * cos(b)); }

/* yuk: [[x1, x2, q], …] taban düzeyinde net yükler; L: tabakalar (toptan.js); s0: taban düzeyinde ilk efektif gerilme; su: tabandan yeraltı suyuna derinlik (yok: null);
   zk: sıkışabilir zemin kalınlığı (0: Δσ = 0,2σ′0 olan derinliğe kadar). Sonuç m */
export function oturma({ B, yuk, L, s0 = 0, su = null, zk = 0, n = 9 }) {
  const xs = Array.from({ length: n }, (_, i) => (i + .5) * B / n), s = xs.map(() => 0), sig = (x, z) => max(0, yuk.reduce((t, [a, b, q]) => t + seritYuk(q, a, b, x, z), 0)); let z = 0, sv = s0, dip = 0;
  const son = zk > 0 ? zk : 100; let dur = false;
  for (let k = 0; k < L.length && !dur; k++) { // son tabaka aşağı doğru sürer
    const alt = min(son, k === L.length - 1 ? son : z + L[k].t);
    while (alt - z > 1e-9) {
      const d = min(alt - z, max(.02 * B, .04 * z, .02)), zo = z + d / 2, g = su != null && zo > su ? L[k].g - GW : L[k].g, so = max(1e-3, sv + g * d / 2);
      if (!(zk > 0) && sig(B / 2, zo) <= .2 * so) { dur = true; break; }
      xs.forEach((x, i) => { const q = sig(x, zo); s[i] += L[k].cr > 0 ? L[k].cr * log10((so + q) / so) * d : q / (1e3 * L[k].Es) * d; }); z += d; sv += g * d; dip = z;
    }
  }
  const ort = s.reduce((t, v) => t + v, 0) / n, xm = B / 2, e = xs.reduce((t, x, i) => t + (x - xm) * (s[i] - ort), 0) / xs.reduce((t, x) => t + (x - xm) ** 2, 0); // rijit temel: en küçük kareler doğrusu
  return { ort, on: max(0, ort - e * xm), arka: max(0, ort + e * xm), e, dip, s, xs };
}

/* Duvar için yükler: w, a zemin.js duvarı ve ağırlıkları; r katsayısız denge; yd: arka dolgu yeni yapılıyor; qk: kalıcı sayılan ek yük */
export function duvarOturma(w, a, r, L, { yd = true, zk = 0, qk = w.q } = {}) {
  if (r.t.dis || !(r.N > 0)) return null; const { ha, ho } = w.su || { ha: 0, ho: 0 }, B = a.B, m = 24, s0 = max(0, w.gb * w.Df - GW * min(ho, w.Df)), yuk = [];
  for (let i = 0; i < m; i++) yuk.push([i * B / m, (i + 1) * B / m, r.t.q((i + .5) * B / m) - s0]);
  if (yd) { const q0 = z => w.gz * z - (w.su ? w.gz - w.su.gd + GW : 0) * min(ha, z) + qk - s0, H0 = a.H, tb = tan(w.beta * PI / 180), b = 5 * H0, k = tb > 0 ? 15 : 0; for (let i = 0; i < k; i++) yuk.push([B + i * b / k, B + (i + 1) * b / k, max(0, q0(H0 + (i + .5) * b / k * tb))]); yuk.push([B + (k ? b : 0), B + 60 * H0, max(0, q0(H0 + (k ? b * tb : 0)))]); }
  return { ...oturma({ B, yuk, L, s0, su: w.su ? 0 : w.yas, zk }), H: w.h + w.Hs };
}
