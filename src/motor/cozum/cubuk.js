/* Üç boyutlu çubuk eleman: eğilme, kayma, eksenel, burulma. Yerel eksenler: 1 çubuk ekseni, 2 ve 3 kesit eksenleri.
   Serbestlikler: u1 u2 u3 r1 r2 r3 (i ucu), aynısı j ucunda. Birim: kN, m, rad.
   { E, G, L, A, I3 (2 doğrultusunda eğilme), I2 (3 doğrultusunda eğilme), J, As2, As3 }; As = 0: kayma şekildeğiştirmesi yok */
export function cubukK({ E, G, L, A, I3, I2, J, As2, As3 }) {
  const K = new Float64Array(144), ek = (i, j, v) => { K[i * 12 + j] += v; if (i !== j) K[j * 12 + i] += v; };
  const a = E * A / L, t = G * J / L; ek(0, 0, a); ek(6, 6, a); ek(0, 6, -a); ek(3, 3, t); ek(9, 9, t); ek(3, 9, -t);
  const eg = (I, As, d, s) => { // d: [v_i, θ_i, v_j, θ_j], s: dönmenin işareti
    const f = As > 0 ? 12 * E * I / (G * As * L * L) : 0, c = E * I / (L ** 3 * (1 + f));
    ek(d[0], d[0], 12 * c); ek(d[0], d[1], 6 * L * c * s); ek(d[0], d[2], -12 * c); ek(d[0], d[3], 6 * L * c * s);
    ek(d[1], d[1], (4 + f) * L * L * c); ek(d[1], d[2], -6 * L * c * s); ek(d[1], d[3], (2 - f) * L * L * c); ek(d[2], d[2], 12 * c); ek(d[2], d[3], -6 * L * c * s); ek(d[3], d[3], (4 + f) * L * L * c);
  };
  eg(I3, As2, [1, 5, 7, 11], 1); eg(I2, As3, [2, 4, 8, 10], -1); return K;
}

/* Yükün x'e kadarki toplamı ve x'e göre momenti. Parçalar [x1, w1, x2, w2] (kN/m, aralarında doğrusal), tekiller [a, P] */
export function yukEt(par, tek, x) {
  let F = 0, M = 0;
  for (const [a, w, b, v] of par) { if (x <= a || b <= a) continue; const e = Math.min(x, b), l = e - a, we = w + (v - w) * l / (b - a); F += (w + we) / 2 * l; M += l * (w * (2 * (x - a) + (x - e)) + we * ((x - a) + 2 * (x - e))) / 6; }
  for (const [a, p] of tek) if (x > a) { F += p; M += p * (x - a); }
  return [F, M];
}
/* İki ucu ankastre çubukta 2 doğrultusundaki yükün düğüm karşılığı [V_i, M_i, V_j, M_j]. Basit kirişin uç dönmeleri sıfırlanarak bulunur; kayma şekildeğiştirmesi hesaptadır */
const GP = [-0.906179845938664, -0.538469310105683, 0, 0.538469310105683, 0.906179845938664], GW = [0.236926885056189, 0.478628670499366, 0.568888888888889, 0.478628670499366, 0.236926885056189];
export function ankastre(L, par, tek, { E, G, I3, As2 }) {
  let P = 0, S = 0, ti = 0, tj = 0; { const [F, M] = yukEt(par, tek, L * (1 + 1e-12)); P = F; S = M; } const Ri = S / L;
  const kes = [0, L, ...par.flatMap(p => [p[0], p[2]]), ...tek.map(t => t[0])].filter(x => x >= 0 && x <= L).sort((a, b) => a - b);
  for (let k = 1; k < kes.length; k++) { const a = kes[k - 1], l = kes[k] - a; if (l < 1e-9) continue; for (let g = 0; g < 5; g++) { const x = a + l * (1 + GP[g]) / 2, M0 = Ri * x - yukEt(par, tek, x)[1], w = GW[g] * l / 2; ti += w * M0 * (1 - x / L); tj += w * M0 * x / L; } }
  const f = As2 > 0 ? 12 * E * I3 / (G * As2 * L * L) : 0, a = L / 3 * (1 + f / 4), b = L / 6 * (1 - f / 2), D = a * a - b * b, mi = (a * ti - b * tj) / D, mj = (a * tj - b * ti) / D, Vi = Ri + (mi - mj) / L;
  return [Vi, mi, P - Vi, -mj];
}

/* Dikdörtgen kesitin burulma atalet momenti */
export const burulmaJ = (a, b) => { const u = Math.max(a, b), k = Math.min(a, b); return u * k ** 3 * (1 / 3 - 0.21 * k / u * (1 - (k / u) ** 4 / 12)); };
