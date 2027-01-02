/* Üç boyutlu çözücü: kapalı çözümü bilinen sistemler */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Yapi, cqcRo, cqc } from '../src/motor/cozum/yapi.js';
import { rcm, Ufuk, jacobi } from '../src/motor/cozum/seyrek.js';
import { ankastre, burulmaJ } from '../src/motor/cozum/cubuk.js';

const yak = (a, b, t = 1e-6, ad = '') => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${ad} ${a} ≠ ${b}`);
const E = 30e6, kes = (b, h, k = 1) => ({ A: b * h, I3: k * b * h ** 3 / 12, I2: k * h * b ** 3 / 12, J: burulmaJ(b, h), As2: 0, As3: 0 });

test('ufuk çizgisi çözücü ve özdeğer', () => {
  const n = 30, A = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) A[i * n + j] = i === j ? 10 + i : Math.abs(i - j) < 4 ? -1 / (1 + Math.abs(i - j)) : 0;
  const el = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < Math.min(n, i + 4); j++) el.push([i, j]);
  const U = new Ufuk(n, el); for (const [i, j] of el) U.ekle([i, j], [0, A[i * n + j], A[i * n + j], 0]); for (let i = 0; i < n; i++) U.ekle([i], [A[i * n + i]]); U.carpanla(); const f = Array.from({ length: n }, (_, i) => Math.sin(i)), x = U.coz(f);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += A[i * n + j] * x[j]; yak(s, f[i], 1e-12); }
  const { w } = jacobi([2, -1, 0, -1, 2, -1, 0, -1, 2], 3), s = [...w].sort((a, b) => a - b); [2 - Math.SQRT2, 2, 2 + Math.SQRT2].forEach((v, i) => yak(s[i], v, 1e-12));
  assert.deepEqual([...rcm([[1], [0, 2], [1, 3], [2]])].sort(), [0, 1, 2, 3]);
});

test('konsol: uç yükü, yayılı yük, burulma, kayma şekildeğiştirmesi', () => {
  const Y = new Yapi({ E }), a = Y.dugum(0, 0, 0), b = Y.dugum(4, 0, 0, -1, [0, 0, 0, 0, 0, 0]), k = kes(0.3, 0.6), c = Y.cubuk({ i: a, j: b, e2: [0, 0, 1], kes: k }); Y.kur();
  let r = Y.coz({ dugum: [[b, 2, -10]] }); yak(Y.yer(r, b)[2], -10 * 64 / (3 * E * k.I3)); yak(Y.kesit(r, c, 0).M3, -40); yak(Y.kesit(r, c, 4).M3, 0, 1e-6); yak(Y.kesit(r, c, 1).V2, 10);
  r = Y.coz({ cubuk: { [c]: { par: [[0, 5, 4, 5]] } } }); yak(Y.yer(r, b)[2], -5 * 256 / (8 * E * k.I3)); yak(Y.kesit(r, c, 0).M3, -40); yak(Y.kesit(r, c, 2).M3, -10); yak(Y.tepki(r, a)[2], 20); yak(Y.tepki(r, a)[4], -40);
  r = Y.coz({ dugum: [[b, 3, 7]] }); yak(Y.yer(r, b)[3], 7 * 4 / (Y.G * k.J)); yak(Y.kesit(r, c, 2).T, 7);
  r = Y.coz({ dugum: [[b, 1, 3]] }); yak(Y.yer(r, b)[1], 3 * 64 / (3 * E * k.I2)); yak(Math.abs(Y.kesit(r, c, 0).M2), 12);
  const Z = new Yapi({ E }), p = Z.dugum(0, 0, 0), q = Z.dugum(4, 0, 0, -1, [0, 0, 0, 0, 0, 0]), As = 0.15; Z.cubuk({ i: p, j: q, e2: [0, 0, 1], kes: { ...k, As2: As } }); Z.kur(); yak(Z.yer(Z.coz({ dugum: [[q, 2, -10]] }), q)[2], -10 * (64 / (3 * E * k.I3) + 4 / (Z.G * As)));
});

test('ankastre uç kuvvetleri', () => {
  const o = { E, G: E / 2.4, I3: 1e-3, As2: 0 }, L = 6, f = (par, tek = []) => ankastre(L, par, tek, o);
  f([[0, 2, 6, 2]]).forEach((v, i) => yak(v, [6, 6, 6, -6][i])); f([], [[2, 9]]).forEach((v, i) => yak(v, [9 * 16 * 10 / 216, 9 * 2 * 16 / 36, 9 * 4 * 14 / 216, -9 * 4 * 4 / 36][i])); // P·a·b²/L²
  f([[0, 0, 6, 3]]).forEach((v, i) => yak(v, [3 * 3 * 6 / 20, 3 * 36 / 30, 7 * 3 * 6 / 20, -3 * 36 / 20][i])); // üçgen yük
  f([[0, 0, 3, 4], [3, 4, 6, 0]]).forEach((v, i) => yak(v, [6, 5 * 4 * 36 / 96, 6, -5 * 4 * 36 / 96][i])); // ikizkenar üçgen: 5wL²/96
  const k = ankastre(L, [[0, 2, 6, 2]], [], { ...o, As2: 0.05 }); [6, 6, 6, -6].forEach((v, i) => yak(k[i], v)); // simetrik yükte kayma etkisizdir
});

test('mafsallı uç ve rijit kol', () => {
  const k = kes(0.25, 0.5), Y = new Yapi({ E }), a = Y.dugum(0, 0, 0), b = Y.dugum(6, 0, 0), c = Y.cubuk({ i: a, j: b, e2: [0, 0, 1], kes: k, bos: [11] }); Y.kur(); const yuk = { cubuk: { [c]: { par: [[0, 8, 6, 8]] } } }, r = Y.coz(yuk);
  yak(Y.kesit(r, c, 0).M3, -8 * 36 / 8); yak(Y.kesit(r, c, 6).M3, 0, 1e-9); yak(Y.kesit(r, c, 0).V2, 5 / 8 * 48); yak(Y.kesit(r, c, 3.75).M3, 9 * 8 * 36 / 128, 1e-9);
  const Z = new Yapi({ E }), p = Z.dugum(0, 0, 0), q = Z.dugum(6.5, 0, 0), d = Z.cubuk({ i: p, j: q, e2: [0, 0, 1], kes: k, di: [0.25, 0, 0], dj: [-0.25, 0, 0] }); Z.kur(); const s = Z.coz({ cubuk: { [d]: { par: [[0, 8, 6, 8]] } } }); yak(Z.kesit(s, d, 0).M3, -24); yak(Z.tepki(s, p)[2], 24); yak(Z.tepki(s, p)[4], -24 - 24 * 0.25);
});

test('portal çerçeve: yatay yük, kapalı çözüm', () => {
  // Ankastre portal: k = (Ib/Ic)(h/L); kolon altı M = Ph/2·(3k+1)/(6k+1), üstü Ph/2·3k/(6k+1)
  const h = 4, L = 6, kc = { ...kes(0.4, 0.4), A: 1e6 }, kb = { ...kes(0.3, 0.6), A: 1e6 }, Y = new Yapi({ E }); const a = Y.dugum(0, 0, 0), b = Y.dugum(L, 0, 0), t = [0, 1, 0, 1, 0, 1], c = Y.dugum(0, 0, h, -1, t), d = Y.dugum(L, 0, h, -1, t);
  const k1 = Y.cubuk({ i: a, j: c, e2: [1, 0, 0], kes: kc }); Y.cubuk({ i: b, j: d, e2: [1, 0, 0], kes: kc }); Y.cubuk({ i: c, j: d, e2: [0, 0, 1], kes: kb }); Y.kur(); const r = Y.coz({ dugum: [[c, 0, 50]] }), k = kb.I3 / kc.I3 * h / L;
  yak(Math.abs(Y.kesit(r, k1, 0).M3), 50 * h / 2 * (3 * k + 1) / (6 * k + 1), 1e-4); yak(Math.abs(Y.kesit(r, k1, h).M3), 50 * h / 2 * 3 * k / (6 * k + 1), 1e-4);
});

test('rijit diyafram: burulma ve denge', () => {
  // Dört eşit konsol kolon, üst uçları dönmeye karşı tutulu: kat rijitliği 4·12EI/h³, burulma Σk·r²
  const h = 3, kc = { ...kes(0.4, 0.4), J: 0 }, Y = new Yapi({ E }), K = Y.katEkle(h, 3, 2), al = [], us = []; for (const [x, y] of [[0, 0], [6, 0], [6, 4], [0, 4]]) { const a = Y.dugum(x, y, 0), b = Y.dugum(x, y, h, 0, [0, 0, 1, 1, 1, 0]); al.push(a); us.push(b); Y.cubuk({ i: a, j: b, e2: [1, 0, 0], kes: kc }); } Y.kur();
  const k = 12 * E * kc.I3 / h ** 3, r = Y.coz({ ana: [[K, 0, 100], [K, 2, 60]] }), [ux, uy, rz] = Y.ot(r, K); yak(ux, 100 / (4 * k)); yak(uy, 0, 1e-9); yak(rz, 60 / (4 * k * 13)); yak(Y.yer(r, us[2])[0], ux - rz * 2);
  const t = al.map(a => Y.tepki(r, a)); yak(t.reduce((s, v) => s + v[0], 0), -100); yak(t.reduce((s, v) => s + v[1], 0), 0, 1e-9); yak(t.reduce((s, v, i) => s - v[0] * (Y.dug[al[i]].y - 2) + v[1] * (Y.dug[al[i]].x - 3) + v[5], 0), -60);
});

test('kabuk perde: konsol perde eğilme ve kayma, kat kat kesit kuvveti', () => {
  const Lw = 4, t = 0.25, n = 8, kat = 6, h = 3, Y = new Yapi({ E }); let alt = Array.from({ length: n + 1 }, (_, i) => Y.dugum(i * Lw / n, 0, 0)); const par = Array.from({ length: n }, (_, i) => ({ p: i, q: i + 1, t, kol: 0 })), mer = [{ x: Lw / 2, y: 0, dx: 1, dy: 0 }];
  for (let k = 0; k < kat; k++) { const q = Y.katEkle(h * (k + 1), Lw / 2, 0), ust = Array.from({ length: n + 1 }, (_, i) => Y.dugum(i * Lw / n, 0, h * (k + 1), q)); Y.perde({ alt, ust, par, mer, nz: 6, ce: 1, ck: 1, cd: 1 }); alt = ust; }
  Y.kur(); assert.equal(Y.kararsiz, -1); const r = Y.coz({ ana: [[kat - 1, 0, 200]] }), H = kat * h, I = t * Lw ** 3 / 12, d = 200 * (H ** 3 / (3 * E * I) + H / (Y.G * t * Lw * 5 / 6)); yak(Y.ot(r, kat - 1)[0], d, 0.01);
  for (let k = 0; k < kat; k++) { const s = Y.kol(r, k, 0), g = Y.grup(r, k, Lw / 2, 0); yak(s.a.V, -200, 1e-3, 'V'); yak(s.a.M, 200 * (H - k * h), 1e-3, 'M'); yak(s.u.M, 200 * (H - (k + 1) * h), 2e-3, 'Mu'); yak(s.a.N, 0, 1e-3); yak(g.a.My, 200 * (H - k * h), 1e-6, 'grup'); yak(g.a.Vx, -200, 1e-6); }
  const w = Y.coz({ perde: 25 }); for (let k = 0; k < kat; k++) { yak(Y.kol(w, k, 0).a.N, 25 * t * Lw * h * (kat - k), 1e-3, 'N'); yak(Y.kol(w, k, 0).u.N, 25 * t * Lw * h * (kat - k - 1), 1e-3, 'Nu'); }
  const y = Y.coz({ ana: [[kat - 1, 1, 1]] }); yak(Y.ot(y, kat - 1)[1], H ** 3 / (3 * E * Lw * t ** 3 / 12), 0.08, 'düzlem dışı'); // geniş şerit: plak rijitliği (1−ν²) kadar büyük
});

test('serbest titreşim: kayma kirişi ve etkin kütle', () => {
  // Kolonları üstte dönmeyen eş katlı çerçeve: ωₙ = 2√(k/m)·sin((2n−1)π/(2(2N+1)))
  const N = 5, h = 3, m = 50, kc = { ...kes(0.4, 0.4), J: 0 }, Y = new Yapi({ E }); let al = [[-3, -2], [3, -2], [3, 2], [-3, 2]].map(([x, y]) => Y.dugum(x, y, 0)); for (let k = 0; k < N; k++) { const q = Y.katEkle(h * (k + 1)), us = al.map(a => Y.dugum(Y.dug[a].x, Y.dug[a].y, h * (k + 1), q, [0, 0, 1, 1, 1, 0])); al.forEach((a, i) => Y.cubuk({ i: a, j: us[i], e2: [1, 0, 0], kes: kc })); al = us; }
  Y.kur(); const J = m * 30, k = 4 * 12 * E * kc.I3 / h ** 3, M = Y.modlar(Array.from({ length: N }, () => ({ m, J }))), x = M.filter(a => a.mx + a.my > 1e-6); for (let n = 1; n <= N; n++) { const w = 2 * Math.sqrt(k / m) * Math.sin((2 * n - 1) * Math.PI / (2 * (2 * N + 1))); yak(x[2 * n - 2].T, 2 * Math.PI / w, 1e-6); }
  yak(M.reduce((s, a) => s + a.mx, 0), 1, 1e-9); yak(M.reduce((s, a) => s + a.my, 0), 1, 1e-9); const ro = cqcRo([1, 0.5]); yak(ro[0][0], 1); yak(cqc([3, 0], ro), 3);
  // Kütle merkezi kaydırılınca toplam etkin kütle değişmez
  const S = Y.modlar(Array.from({ length: N }, () => ({ m, J, dy: 0.5 }))); yak(S.reduce((s, a) => s + a.mx, 0), 1, 1e-9); yak(S.reduce((s, a) => s + a.md, 0), 1, 1e-9); assert.ok(S[0].T > M[0].T);
  // Kayma kirişinde burulma modları yatay modlarla aynı payları taşır
  const B = M.filter(a => a.md > 1e-6); yak(M.reduce((s, a) => s + a.md, 0), 1, 1e-9); yak(B[0].md, Math.max(...M.map(a => a.mx + a.my)), 1e-6);
});
