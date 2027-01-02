/* Zemin hesapları: toprak itkisi (Coulomb, Mononobe–Okabe), su basıncı, yüzeysel temelin taşıma gücü ve konsol istinat duvarının dengesi.
     TBDY 2018 16.8, 16.12 ile EN 1998-5 Ek E aynı bağıntıları verir; EN 1997-1 Ek D
   Açılar derece, uzunluk m, kuvvet kN, 1 m genişlik için. Duvarda x: ön ampatmanın ucundan arkaya, z: temel tabanından yukarı. */
const D = Math.PI / 180, { sin, cos, tan, atan, exp, sqrt, PI, max, min } = Math;
export const GW = 9.81; // suyun birim ağırlığı, kN/m³
export const tanB = (phi, g) => atan(tan(phi * D) / g) / D; // içsel sürtünme açısını kısmi katsayıya böler

/* Denk. 16.24 / E.2–E.3. psi: duvar arkasının yatayla açısı, beta: şev, del: duvar sürtünmesi, th: deprem açısı */
export function kAktif(phi, { psi = 90, beta = 0, del = 0, th = 0 } = {}) {
  const f = phi * D, p = psi * D, b = beta * D, d = del * D, t = th * D, ust = sin(p + f - t) ** 2, alt = cos(t) * sin(p) ** 2 * sin(p - t - d);
  if (b > f - t + 1e-12) return ust / alt;
  return ust / (alt * (1 + sqrt(sin(f + d) * Math.max(0, sin(f - b - t)) / (sin(p - t - d) * sin(p + b)))) ** 2);
}
/* Denk. 16.25 / E.4: duvar sürtünmesi yok */
export function kPasif(phi, { psi = 90, beta = 0, th = 0 } = {}) {
  const f = phi * D, p = psi * D, b = beta * D, t = th * D, k = 1 - sqrt(Math.max(0, sin(f) * sin(f + b - t)) / (sin(p + t) * sin(p + b)));
  return sin(p + f - t) ** 2 / (cos(t) * sin(p) ** 2 * sin(p + t) * k * k);
}
// Denk. 16.26a: duvarın arkasında su yok. kv yukarı doğruysa artı
export const depremAcisi = (kh, kv = 0) => atan(kh / (1 - kv)) / D;

/* Denk. 16.8b = EN 1997-1 D.4 */
export function tasimaKats(phi) { if (!(phi > 0)) return { Nq: 1, Nc: PI + 2, Ng: 0 }; const t = tan(phi * D), Nq = exp(PI * t) * tan((45 + phi / 2) * D) ** 2; return { Nq, Nc: (Nq - 1) / t, Ng: 2 * (Nq - 1) * t }; }
/* Şerit temel, drenajlı, yatay taban; derinlik katsayısı alınmaz. B: etkili genişlik. Sonuç kPa (karakteristik) */
export function tasimaGucu({ phi, c = 0, q = 0, gam, B, V, H }) {
  const k = tasimaKats(phi), t = tan(phi * D), o = Math.max(0, 1 - H / (V + B * c / t)), iq = o * o, ig = o ** 3, ic = k.Nc > 0 && t > 0 ? iq - (1 - iq) / (k.Nc * t) : 1;
  return { ...k, iq, ig, ic, qk: c * k.Nc * Math.max(0, ic) + q * k.Nq * iq + 0.5 * gam * B * k.Ng * ig };
}

/* Konsol duvar. w: Hs, tu, ta, h, on, arka, yuz ('on': ön yüz eğik, 'arka': arka yüz eğik), dk, dg, dx (diş; dx ön yüzünün yeri),
   gc beton, gz dolgu, beta şev, q ek yük, Df ön dolgunun temel tabanından yüksekliği, gb ön dolgu, ona: ön dolgunun ağırlığı sayılsın mı,
   su: arkada su varsa { ha arkadaki, ho öndeki su düzeyi (temel tabanından), gd dolgunun doygun birim ağırlığı, gec: dolgu depremde de suyu geçirir } */
export function agirliklar(w) {
  const B = w.on + w.ta + w.arka, e = Math.max(0, w.ta - w.tu), arkaEgik = w.yuz === 'arka', xg = arkaEgik ? w.on : w.on + e, xt = xg + w.tu, zu = w.h + w.Hs, Lh = B - xt, tb = tan(w.beta * D), P = [];
  const al = (ad, W, x, z, zemin) => { if (W > 1e-9) P.push({ ad, W, x, z, zemin }); };
  al('Gövde', w.gc * w.tu * w.Hs, xg + w.tu / 2, w.h + w.Hs / 2);
  al('Gövdenin eğik parçası', w.gc * e * w.Hs / 2, arkaEgik ? xt + e / 3 : w.on + 2 * e / 3, w.h + w.Hs / 3);
  al('Temel', w.gc * B * w.h, B / 2, w.h / 2);
  if (w.dk > 0) al('Temel dişi', w.gc * w.dk * w.dg, w.dx + w.dg / 2, -w.dk / 2);
  al('Arka dolgu', w.gz * w.arka * w.Hs, B - w.arka / 2, w.h + w.Hs / 2, 1);
  if (arkaEgik) al('Eğik yüzün üstündeki dolgu', w.gz * e * w.Hs / 2, xt + 2 * e / 3, w.h + 2 * w.Hs / 3, 1);
  al('Şev dolgusu', w.gz * Lh * Lh * tb / 2, xt + 2 * Lh / 3, zu + Lh * tb / 3, 1);
  if (w.su && w.su.ha > w.h) { const s = w.su.ha - w.h, d = w.su.gd - w.gz, b = arkaEgik ? e * s / w.Hs : 0, x0 = w.on + w.ta; al('Suya doygun dolgunun fazlası', d * w.arka * s, B - w.arka / 2, w.h + s / 2, 1); al('Eğik yüzün üstünde, doygun fazlası', d * b * s / 2, x0 - b / 3, w.h + 2 * s / 3, 1); }
  if (w.ona) al('Ön dolgu', w.gb * w.on * Math.max(0, w.Df - w.h), w.on / 2, (w.Df + w.h) / 2, 1);
  return { P, B, xt, Lh, H: zu + Lh * tb, W: P.reduce((t, p) => t + p.W, 0), M: P.reduce((t, p) => t + p.W * p.x, 0), S: P.reduce((t, p) => t + p.W * p.z, 0) };
}

/* Düşey düzlemde y derinliğe kadar efektif düşey gerilmenin toplamı P ve y düzeyine göre momenti M; en alttaki s kadarı su altında */
const efektif = (w, y, s) => { const d = s > 0 ? w.gz - w.su.gd + GW : 0; return { P: (w.gz * y * y - d * s * s) / 2, M: (w.gz * y ** 3 - d * s ** 3) / 6 }; };
/* Su altındaki dolguda depremin etkisi büyür: tanθ = γd/(γd − γsu)·kh/(1 ∓ kv), geçirgen dolguda γ/(γd − γsu) (Denk. 16.26b, c; E.13, E.16).
   Suyun üstünde kalan parça kendi ağırlığıyla katılır: s = 0 ve s = y uçlarında yönetmeliğin bağıntılarına iner */
const khSu = (w, kh, y, s) => { if (!(s > 0) || !(y > 0)) return kh; const u = w.gz * (y * y - s * s), a = s * s; return kh * (u + (w.su.gec ? w.gz : w.su.gd) * a) / (u + (w.su.gd - GW) * a); };
/* Depremde h derinliğindeki suyun duvara ek basıncı, ⅞·kh·γsu·√(h·z); yüzeyden d derinliğe kadar toplamı ve d düzeyine göre momenti (Denk. 16.20, E.18) */
export const suDeprem = (k, h, d = h) => { const a = min(d, h), V = h > 0 && a > 0 ? 7 / 12 * k * GW * sqrt(h) * a ** 1.5 : 0; return { V, M: V * (0.4 * a + max(0, d - h)) }; };
/* Taban altında kaldırma: arka uçta ha, ön uçta ho su yüksekliği, arada doğrusal. x0'dan x1'e kadar toplamı ve x0'a göre momenti */
const kaldirma = (w, B, x0, x1) => { if (!w.su) return [0, 0]; const u = x => GW * (w.su.ho + (w.su.ha - w.su.ho) * x / B), a = u(x0), b = u(x1), L = x1 - x0; return [(a + b) / 2 * L, L * L / 6 * (a + 2 * b)]; };
const onSu = w => w.su ? max(0, w.su.ho - (w.ona ? max(w.Df, w.h) : w.h)) : 0; // ön ampatmanın üstünde serbest duran su

/* Bir yük birleşiminde temel tabanındaki denge.
   i: { phi, del } itkide kullanılan açılar; b: { G ağırlık, H toprak itkisi, Q ek yük itkisi, q topuk üstündeki ek yük, W su (yazılmazsa H), E deprem, kh, kv, k1: r = 1 için kh } katsayılar.
   Deprem: toplam itki Pt = K(1 ∓ kv)(½γ*H² + qH) + Psu + ΔPsu (Denk. 16.23); toprakta statikten fazlası H/2 yüksekliğinde, ağırlıkların atalet kuvveti kendi merkezlerinde.
   Su: öndeki ve arkadaki suyun itkileri ile tabandaki kaldırma aynı kaynaktan gelir, hepsi W ile çarpılır (EN 1997-1 2.4.2(9)). N, kaldırma düşülmüş efektif kuvvettir. */
export function duvarDenge(w, A, i, b) {
  const { G = 1, H: gH = 1, Q = 1, q: gq = 0, W = gH, E = 0, kh = 0, kv = 0, k1 = kh, qE = 1 } = b, del = i.del, H = A.H, su = w.su, ha = su ? su.ha : 0, ho = su ? su.ho : 0;
  const K = i.K ?? kAktif(i.phi, { beta: w.beta, del }), th = E ? depremAcisi(khSu(w, kh, H, ha), kv) : 0, Kt = E ? i.Kt ?? kAktif(i.phi, { beta: w.beta, del, th }) : K;
  const { P: Pz, M: Mz } = efektif(w, H, ha), Pq = w.q * H, ca = cos(del * D), sa = sin(del * D), gv = G * (1 - E * kv);
  const ps = gH * K * Pz, pq = Q * K * Pq, pd = E ? E * (Kt * (1 - kv) - K) * (Pz + qE * Pq) : 0, at = E * kh, top = ps + pq + pd, qa = gq * w.q * A.Lh;
  const [U, MU] = kaldirma(w, A.B, 0, A.B), hs = onSu(w), Pf = GW * hs * w.on, hf = su ? max(0, ho - (w.ona ? w.Df : 0)) : 0; // hf: önde zeminin üstünde duran su
  const Pw = max(0, GW * (ha * ha - ho * ho) / 2 + GW * max(0, ha - ho) * (w.dk || 0)), Mw = max(0, GW * (ha ** 3 - ho ** 3) / 6), da = suDeprem(E * k1, su && su.gec ? ha : 0), df = suDeprem(E * k1, hf, ho);
  const N = gv * A.W + top * sa + qa - W * (U - Pf), V = top * ca + at * A.W + W * Pw + da.V + df.V, MR = gv * A.M + top * sa * A.B + qa * (A.B - A.Lh / 2) + W * Pf * w.on / 2, MO = ca * (gH * K * Mz + (pq + pd) * H / 2) + at * A.S + W * (Mw + MU) + da.M + df.M;
  const x = (MR - MO) / N;
  return { ...b, K, Kt, th, ps, pq, pd, at: at * A.W, N, V, MR, MO, x, e: A.B / 2 - x, Bp: Math.max(0, 2 * Math.min(x, A.B - x)), t: taban(A.B, N, x), G, gv, gH, gQ: Q, gq, E, kh, kv, k1, qE, del, phi: i.phi, B: A.B, W, U, Pf, Pw, Pd: da.V + df.V };
}
/* Rijit taban altında doğrusal basınç; çekme alınmaz. Bileşke tabanın dışına çıkarsa tepki uçtaki çizgide toplanır. */
export function taban(B, N, x) {
  const ters = x > B / 2, s = ters ? B - x : x, e = B / 2 - s;
  if (s <= 1e-9) return { dis: true, q: () => 0, qmax: Infinity, qmin: 0, temas: 0, on: x0 => ters ? [0, 0] : [N, N * x0] };
  const tam = e <= B / 6 + 1e-12, L = tam ? B : 3 * s, q1 = tam ? N / B * (1 + 6 * e / B) : 2 * N / L, q2 = tam ? N / B * (1 - 6 * e / B) : 0, f = y => y >= L ? 0 : q1 + (q2 - q1) * y / L, q = y => f(ters ? B - y : y);
  // Ön uçtan x0'a kadar olan tepki ve x0'a göre momenti
  const on = x0 => { const par = (a, b) => { const qa = q(a), qb = q(b), L2 = b - a; return [(qa + qb) / 2 * L2, L2 * L2 / 6 * (2 * qa + qb) + (x0 - b) * (qa + qb) / 2 * L2]; }, k = ters ? B - L : L, c = [0, ...(k > 1e-9 && k < x0 ? [k] : []), x0]; let V = 0, M = 0; for (let j = 1; j < c.length; j++) { const a = c[j - 1], b2 = c[j], m = ters && b2 <= B - L + 1e-9 || !ters && a >= L - 1e-9 ? [0, 0] : par(a + 1e-12, b2 - 1e-12); V += m[0]; M += m[1]; } return [V, M]; };
  return { q, qmax: q1, qmin: q2, temas: L / B, on };
}
/* Tabandaki en büyük basıncın bulunduğu uçtaki su basıncı (kPa), yük katsayılı */
export const ucSu = (w, r) => w.su ? r.W * GW * (r.x > r.B / 2 ? w.su.ha : w.su.ho) : 0;
/* Duvar kesitlerindeki moment (kNm/m) ve kesme (kN/m). y: gövde tepesinden derinlik */
export function govdeEtki(w, r, y) {
  const ust = w.h + w.Hs, sa = w.su ? max(0, y - ust + w.su.ha) : 0, so = w.su ? max(0, y - ust + w.su.ho) : 0, f = efektif(w, y, sa);
  const Kt = w.su && r.E && r.phi != null ? kAktif(r.phi, { beta: w.beta, del: r.del, th: depremAcisi(khSu(w, r.kh, y, sa), r.kv) }) : r.Kt;
  const ca = cos(r.del * D), e = Math.max(0, w.ta - w.tu) * y / w.Hs, dp = r.E * (Kt * (1 - r.kv) - r.K) * ca;
  const k = r.gH * r.K * ca, q = r.gQ * r.K * ca * w.q * y, d = dp * (f.P + r.qE * w.q * y), at = r.E * r.kh * w.gc;
  const da = suDeprem(r.E * r.k1, w.su && w.su.gec ? w.su.ha : 0, sa), df = suDeprem(r.E * r.k1, onSu(w), so); // öndeki suyun çekilmesi de duvarı öne iter
  return { V: k * f.P + q + d + at * (w.tu + e / 2) * y + r.W * max(0, GW * (sa * sa - so * so) / 2) + da.V + df.V, M: k * f.M + (q + d) * y / 2 + at * (w.tu * y * y / 2 + e * y * y / 6) + r.W * max(0, GW * (sa ** 3 - so ** 3) / 6) + da.M + df.M };
}
// Ön ampatman, gövdenin ön yüzünde (a: yüzden uzaklık, kesme için)
export function onEtki(w, r, a = 0) { const x0 = Math.max(0, w.on - a), [V, M] = r.t.on(x0), g = r.gv * (w.gc * w.h + (w.ona ? w.gb * Math.max(0, w.Df - w.h) : 0)) + r.W * GW * onSu(w), [U, Mu] = kaldirma(w, r.B, 0, x0); return { V: V - g * x0 + r.W * U, M: M - g * x0 * x0 / 2 + r.W * (U * x0 - Mu) }; }
// Arka ampatman, gövdenin arka yüzünde: dolgu, ek yük ve itkinin düşey bileşeni aşağı, taban tepkisi ve suyun kaldırması yukarı
export function arkaEtki(w, A, r) {
  const a = w.arka, tb = tan(w.beta * D), z0 = w.Hs + (A.Lh - a) * tb, g = r.gv * (w.gc * w.h + w.gz * z0 + (w.su ? (w.su.gd - w.gz) * max(0, w.su.ha - w.h) : 0)) + r.gq * w.q, s = r.gv * w.gz * tb * a, Pv = (r.ps + r.pq + r.pd) * sin(r.del * D), x0 = A.B - a, [Vo, Mo] = r.t.on(x0), [Vt, Mt] = r.t.on(A.B);
  const Va = Vt - Vo, Ma = Math.max(0, Vt * A.B - Mt - (Vo * x0 - Mo)) - Va * x0; // arka parçanın tepkisi ve x0'a göre momenti
  const [U, Mu] = kaldirma(w, A.B, x0, A.B); return { V: g * a + s * a / 2 + Pv - Va - r.W * U, M: g * a * a / 2 + s * a * a / 3 + Pv * a - Ma - r.W * Mu };
}
