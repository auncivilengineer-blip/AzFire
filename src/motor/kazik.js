/* Kazıklı temel hesabının yönetmelikten bağımsız kısmı. Boylar m, kuvvet kN, gerilme kPa (aksi yazılmadıkça).
   Kazıklar düşey ve aynı boydadır; başlık rijit sayılır, kazık başındaki eksenel yük uzaklıkla doğru orantılı değişir. */

/* nx × ny ızgara; orta: 2 × 2 ızgaranın ortasına beşinci kazık */
export function kazikYer({ nx, ny, sx, sy, orta }) {
  const y = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) y.push([(i - (nx - 1) / 2) * sx, (j - (ny - 1) / 2) * sy]);
  if (orta && nx === 2 && ny === 2) y.push([0, 0]);
  return y;
}
/* R = N/n + Mx·x/Σx² + My·y/Σy². Tek sıralı yönde Σ = 0: o yöndeki momenti kazık çifti taşıyamaz (bos) */
export function kazikYuk(yer, N, Mx = 0, My = 0) {
  const n = yer.length, Sx = yer.reduce((t, p) => t + p[0] ** 2, 0), Sy = yer.reduce((t, p) => t + p[1] ** 2, 0);
  const R = yer.map(([x, y]) => N / n + (Sx > 1e-9 ? Mx * x / Sx : 0) + (Sy > 1e-9 ? My * y / Sy : 0));
  return { R, max: Math.max(...R), min: Math.min(...R), bosX: Sx <= 1e-9, bosY: Sy <= 1e-9 };
}

/* Tabakalı zemin: her tabakada kalınlık t (m) ve birim sürtünme qs (kPa). Eksi qs negatif sürtünmedir: dayanım değil yük sayılır.
   Döner: Σt·qs (kN/m çevre), negatif kısım ve kazığın tabakalarla karşılanan boyu */
export function surtunme(tabaka, L) {
  let z = 0, arti = 0, eksi = 0;
  for (const k of tabaka || []) { const t = Math.min(Math.max(0, +k.t || 0), Math.max(0, L - z)), q = +k.qs || 0; z += t; if (q >= 0) arti += t * q; else eksi -= t * q; }
  return { arti, eksi, boy: z };
}
/* Tek kazık: çevre sürtünmesi Qs, uç Qb, negatif sürtünme Qn */
export function tekKazik({ D, L, tabaka, qb }) {
  const s = surtunme(tabaka, L), cv = Math.PI * D;
  return { Qs: cv * s.arti, Qb: Math.PI * D * D / 4 * (+qb || 0), Qn: cv * s.eksi, boy: s.boy };
}
/* Kazık grubu, çevresindeki zeminle birlikte tek blok gibi göçerse: blok çevresinde aynı sürtünme, tabanında aynı uç direnci */
export function blokGrup({ Bg, Lg, L, tabaka, qb }) {
  const s = surtunme(tabaka, L), cv = 2 * (Bg + Lg);
  return { Qs: cv * s.arti, Qb: Bg * Lg * (+qb || 0), Qn: cv * s.eksi };
}

/* Başı başlığa ankastre, uzun kazıkta yatay yükten doğan en büyük (baş) momenti.
   nh: yatak katsayısı derinlikle artan zemin (kum, yumuşak kil), kN/m³ → T = (EI/nh)^(1/5), M = 0,93·H·T, y = 0,93·H·T³/EI
   ks: derinlikle sabit k = kh·D (katı kil), kN/m² → β = (k/4EI)^(1/4), M = H/(2β), y = H·β/k
   Uzun kazık: L ≥ 4T ya da β·L ≥ 2,5 */
export function yatayKazik({ H, EI, L, nh, ks }) {
  if (nh > 0) { const T = Math.pow(EI / nh, 0.2); return { M: 0.93 * H * T, y: 0.93 * H * T ** 3 / EI, boy: T, uzun: L >= 4 * T }; }
  if (ks > 0) { const b = Math.pow(ks / (4 * EI), 0.25); return { M: H / (2 * b), y: H * b / ks, boy: 1 / b, uzun: b * L >= 2.5 }; }
  return null;
}

/* ---------- Başlık ---------- */
/* ACI 318-19 13.4.6.5: kazık yükünün kritik kesitte sayılan payı. u: kazık ekseninin kesitten dışarı uzaklığı (içeride eksi) */
export const disPay = (u, D) => Math.min(1, Math.max(0, 0.5 + u / D));
/* Kolon yüzünden yuz uzaktaki düşey kesitten bakınca: bir yandaki kazıkların kesme ve momenti. e: 0 x yönü, 1 y yönü */
export function yanKazik(yer, R, e, yuz, pay = u => u > 1e-9 ? 1 : 0) {
  let en = { V: 0, M: 0 };
  for (const s of [1, -1]) { let V = 0, M = 0; yer.forEach((p, i) => { const u = s * p[e] - yuz, k = pay(u); V += k * R[i]; if (u > 0) M += R[i] * u; }); if (M > en.M || V > en.V) en = { V: Math.max(V, en.V), M: Math.max(M, en.M) }; }
  return en;
}
/* Kazık çevresinde zımbalama: kazık yüzünden a uzaktaki çevrenin başlık kenarlarıyla kesilmiş en kısa boyu.
   ax, ay: kazık ekseninden başlık kenarlarına; s: bitişik iki kazık birlikte alınıyorsa aralıkları (0: tek kazık) */
export function kazikCevre({ D, a, ax, ay, s = 0, yon = 0 }) {
  const r = D / 2 + a, P = Math.PI, ak = yon ? ax : ay, ab = yon ? ay : ax; // ak: kazık çiftine paralel kenar, ab: dik kenar
  return Math.min(2 * P * r + 2 * s, P * r + s + 2 * ak, P * r + 2 * s + 2 * ab, P / 2 * r + s + ax + ay);
}
/* Çubuk–bağ modeli: kolon ekseninden kazıklara inen basınç çubukları, altta x ve y doğrultusunda çekme bağları.
   z: alt donatı ile üstteki düğüm arasındaki düşey uzaklık. Döner: bağ kuvvetleri, en eğik çubuğun yatayla açısı */
export function kafes(yer, R, z) {
  const T = [0, 1].map(e => Math.max(...[1, -1].map(s => yer.reduce((t, p, i) => t + (s * p[e] > 1e-9 ? Math.max(0, R[i]) * s * p[e] / z : 0), 0))));
  let aci = 90, cubuk = 0;
  yer.forEach((p, i) => { const u = Math.hypot(p[0], p[1]), t = Math.atan2(z, u) * 180 / Math.PI; aci = Math.min(aci, t); if (R[i] > 0) cubuk = Math.max(cubuk, R[i] / Math.sin(t * Math.PI / 180)); });
  return { Tx: T[0], Ty: T[1], aci, cubuk };
}
