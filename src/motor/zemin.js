/* Zemin hesapları: toprak itkisi (Coulomb, Mononobe–Okabe), yüzeysel temelin taşıma gücü ve konsol istinat duvarının dengesi.
     TBDY 2018 16.8, 16.12 ile EN 1998-5 Ek E aynı bağıntıları verir; EN 1997-1 Ek D
   Açılar derece, uzunluk m, kuvvet kN, 1 m genişlik için. Duvarda x: ön ampatmanın ucundan arkaya, z: temel tabanından yukarı. */
const D = Math.PI / 180, { sin, cos, tan, atan, exp, sqrt, PI } = Math;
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
   gc beton, gz dolgu, beta şev, q ek yük, Df ön dolgunun temel tabanından yüksekliği, gb ön dolgu, ona: ön dolgunun ağırlığı sayılsın mı */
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
  if (w.ona) al('Ön dolgu', w.gb * w.on * Math.max(0, w.Df - w.h), w.on / 2, (w.Df + w.h) / 2, 1);
  return { P, B, xt, Lh, H: zu + Lh * tb, W: P.reduce((t, p) => t + p.W, 0), M: P.reduce((t, p) => t + p.W * p.x, 0), S: P.reduce((t, p) => t + p.W * p.z, 0) };
}

/* Bir yük birleşiminde temel tabanındaki denge.
   i: { phi, del } itkide kullanılan açılar; b: { G ağırlık, H toprak itkisi, Q ek yük itkisi, q topuk üstündeki ek yük, E deprem, kh, kv } katsayılar.
   Deprem: toplam itki Pt = K(1 ∓ kv)(½γH² + qH) (Denk. 16.23); statikten fazlası H/2 yüksekliğinde, ağırlıkların atalet kuvveti kendi merkezlerinde. */
export function duvarDenge(w, A, i, b) {
  const { G = 1, H: gH = 1, Q = 1, q: gq = 0, E = 0, kh = 0, kv = 0, qE = 1 } = b, del = i.del, K = i.K ?? kAktif(i.phi, { beta: w.beta, del }), th = E ? depremAcisi(kh, kv) : 0, Kt = E ? i.Kt ?? kAktif(i.phi, { beta: w.beta, del, th }) : K;
  const H = A.H, Pz = w.gz * H * H / 2, Pq = w.q * H, ca = cos(del * D), sa = sin(del * D), gv = G * (1 - E * kv);
  const ps = gH * K * Pz, pq = Q * K * Pq, pd = E ? E * (Kt * (1 - kv) - K) * (Pz + qE * Pq) : 0, at = E * kh, top = ps + pq + pd, qa = gq * w.q * A.Lh;
  const N = gv * A.W + top * sa + qa, V = top * ca + at * A.W, MR = gv * A.M + top * sa * A.B + qa * (A.B - A.Lh / 2), MO = ca * (ps * H / 3 + (pq + pd) * H / 2) + at * A.S;
  const x = (MR - MO) / N;
  return { ...b, K, Kt, th, ps, pq, pd, at: at * A.W, N, V, MR, MO, x, e: A.B / 2 - x, Bp: Math.max(0, 2 * Math.min(x, A.B - x)), t: taban(A.B, N, x), G, gv, gH, gQ: Q, gq, E, kh, kv, qE, del };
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
/* Duvar kesitlerindeki moment (kNm/m) ve kesme (kN/m). y: gövde tepesinden derinlik */
export function govdeEtki(w, r, y) {
  const ca = cos(r.del * D), e = Math.max(0, w.ta - w.tu) * y / w.Hs, dp = r.E * (r.Kt * (1 - r.kv) - r.K) * ca;
  const s = r.gH * r.K * ca * w.gz * y * y / 2, q = r.gQ * r.K * ca * w.q * y, d = dp * (w.gz * y * y / 2 + r.qE * w.q * y), at = r.E * r.kh * w.gc;
  return { V: s + q + d + at * (w.tu + e / 2) * y, M: s * y / 3 + (q + d) * y / 2 + at * (w.tu * y * y / 2 + e * y * y / 6) };
}
// Ön ampatman, gövdenin ön yüzünde (a: yüzden uzaklık, kesme için)
export function onEtki(w, r, a = 0) { const x0 = Math.max(0, w.on - a), [V, M] = r.t.on(x0), g = r.gv * (w.gc * w.h + (w.ona ? w.gb * Math.max(0, w.Df - w.h) : 0)); return { V: V - g * x0, M: M - g * x0 * x0 / 2 }; }
// Arka ampatman, gövdenin arka yüzünde: dolgu, ek yük ve itkinin düşey bileşeni aşağı, taban tepkisi yukarı
export function arkaEtki(w, A, r) {
  const a = w.arka, tb = tan(w.beta * D), z0 = w.Hs + (A.Lh - a) * tb, g = r.gv * (w.gc * w.h + w.gz * z0) + r.gq * w.q, s = r.gv * w.gz * tb * a, Pv = (r.ps + r.pq + r.pd) * sin(r.del * D), x0 = A.B - a, [Vo, Mo] = r.t.on(x0), [Vt, Mt] = r.t.on(A.B);
  const Va = Vt - Vo, Ma = Math.max(0, Vt * A.B - Mt - (Vo * x0 - Mo)) - Va * x0; // arka parçanın tepkisi ve x0'a göre momenti
  return { V: g * a + s * a / 2 + Pv - Va, M: g * a * a / 2 + s * a * a / 3 + Pv * a - Ma };
}
