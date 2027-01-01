/* Kiriş hattı: kapalı çözümler, üç moment denklemi, ince ağlı sayısal çözüm, denge, zarf ve kirişe yazma */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../src/motor/hat.js';
import { ornek, yukle, bos } from '../src/motor/proje.js';
import { hesapla } from '../src/motor/eleman.js';
import { malzeme } from '../src/motor/malzeme.js';

const EI = 4e4, yakin = (a, b, m, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${m}: ${a} / ${b}`), es = (L, w) => ({ seg: [[0, L, w, w]], nok: [] }), BOS = { seg: [], nok: [] };
let tohum = 7; const ras = (a, b) => { tohum = (tohum * 48271) % 2147483647; return a + (b - a) * tohum / 2147483647; };
const mafsal = n => Array.from({ length: n + 1 }, () => ({ k: 0 }));

test('eşit açıklıklı sürekli kirişin bilinen katsayıları', () => {
  const K = { 2: [-1 / 8], 3: [-1 / 10, -1 / 10], 4: [-3 / 28, -2 / 28, -3 / 28], 5: [-4 / 38, -3 / 38, -3 / 38, -4 / 38] };
  for (const n of [2, 3, 4, 5]) { const ac = Array.from({ length: n }, () => ({ L: 6, EI })), c = H.cozum(ac, mafsal(n), ac.map(() => es(6, 10))); K[n].forEach((k, i) => { yakin(c.m[i][1], k * 360, n + ' açıklık'); yakin(c.m[i + 1][0], k * 360, n + ' açıklık'); }); }
  const c = H.cozum([{ L: 6, EI }, { L: 6, EI }], mafsal(2), [es(6, 10), BOS]); yakin(c.m[0][1], -360 / 16, 'tek açıklık yüklü'); // −wL²/16
  const s = H.cozum([{ L: 1, EI }, { L: 1, EI }, { L: 1, EI }], mafsal(3), [es(1, 1), es(1, 1), BOS]); yakin(s.m[0][1], -7 / 60, 'yan yana iki açıklık'); // −0,1167
});
test('ankastre uçlar: tekil, üçgen ve bölümlü yük', () => {
  const c = (L, y) => H.cozum([{ L, EI }], [{ k: Infinity }, { k: Infinity }], [y]);
  const t = c(6, { seg: [], nok: [[2, 30]] }); yakin(t.m[0][0], -30 * 2 * 16 / 36, 'P sol'); yakin(t.m[0][1], -30 * 4 * 4 / 36, 'P sağ');
  const u = c(6, { seg: [[0, 3, 0, 20], [3, 6, 20, 0]], nok: [] }); yakin(u.m[0][0], -5 * 20 * 36 / 96, 'üçgen'); // 5wL²/96
  const r = c(5, { seg: [[0, 5, 0, 12]], nok: [] }); yakin(r.m[0][0], -12 * 25 / 30, 'tek yönlü üçgen, hafif uç'); yakin(r.m[0][1], -12 * 25 / 20, 'ağır uç');
  const a = 2, L = 5, tr = H.cozum([{ L, EI }], mafsal(1), [{ seg: [[0, a, 0, 9], [a, L - a, 9, 9], [L - a, L, 9, 0]], nok: [] }]); yakin(tr.ic(0, L / 2).M, 9 * (3 * L * L - 4 * a * a) / 24, 'trapez yükte açıklık ortası');
});
/* Bağımsız çözüm: çok sayıda küçük çubuk elemanla sonlu elemanlar; yük düğümlere eşdeğer kuvvet olarak dağıtılır */
function sonlu(ac, mes, yuk, N = 60) {
  const nd = ac.length * N + 1, s = 2 * nd, A = Array.from({ length: s }, () => new Float64Array(s)), b = new Float64Array(s); let x0 = 0;
  ac.forEach(({ L, EI }, j) => { const h = L / N; for (let e = 0; e < N; e++) { const i = (j * N + e) * 2, k = EI / h ** 3, K = [[12, 6 * h, -12, 6 * h], [6 * h, 4 * h * h, -6 * h, 2 * h * h], [-12, -6 * h, 12, -6 * h], [6 * h, 2 * h * h, -6 * h, 4 * h * h]]; for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) A[i + p][i + q] += k * K[p][q];
    const X = e * h, sek = t => [1 - 3 * t * t + 2 * t ** 3, h * (t - 2 * t * t + t ** 3), 3 * t * t - 2 * t ** 3, h * (t ** 3 - t * t)], M = 40; for (let q = 0; q < M; q++) { const t = (q + 0.5) / M, w = H.siddet(yuk[j], X + t * h); sek(t).forEach((f, p) => { b[i + p] -= w * f * h / M; }); } for (const [a, P] of yuk[j].nok) if (a > X - 1e-12 && a <= X + h && !(e && a <= X)) sek((a - X) / h).forEach((f, p) => { b[i + p] -= P * f; }); } x0 += L; });
  mes.forEach((m, i) => { const d = i * N * 2; if (m.bos) return; A[d][d] += 1e13; A[d + 1][d + 1] += m.k === Infinity ? 1e13 : m.k || 0; });
  for (let i = 0; i < s; i++) for (let r = i + 1; r < Math.min(s, i + 4); r++) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < Math.min(s, i + 4); c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
  const u = new Float64Array(s); for (let i = s - 1; i >= 0; i--) { let t = b[i]; for (let c = i + 1; c < Math.min(s, i + 4); c++) t -= A[i][c] * u[c]; u[i] = t / A[i][i]; }
  return { R: mes.map((m, i) => m.bos ? 0 : -1e13 * u[i * N * 2]), t: mes.map((_, i) => u[i * N * 2 + 1]) };
}
test('rastgele hatlarda sonlu eleman çözümüyle aynı tepki, denge ve mesnette moment sürekliliği', () => {
  for (let q = 0; q < 25; q++) {
    const n = 1 + Math.floor(ras(0, 5)), ac = Array.from({ length: n }, () => ({ L: ras(1.5, 9), EI: ras(1e4, 2e5) })), mes = Array.from({ length: n + 1 }, () => ({ k: [0, ras(1e3, 1e5), Infinity][Math.floor(ras(0, 2.999))] }));
    if (n > 1 && ras(0, 1) < 0.35) mes[0] = { bos: true }; if (n > 2 && ras(0, 1) < 0.35) mes[n] = { bos: true }; if (n === 1 && mes.every(m => !m.k)) mes[0].k = 0;
    const yuk = ac.map(({ L }) => ({ seg: [[0, L, ras(0, 30), ras(0, 30)], ...(ras(0, 1) < 0.5 ? [[L * 0.2, L * 0.6, ras(0, 40), ras(0, 40)]] : [])], nok: ras(0, 1) < 0.6 ? [[ras(0.1, 0.9) * L, ras(5, 80)]] : [] })), c = H.cozum(ac, mes, yuk), s = sonlu(ac, mes, yuk);
    const W = yuk.reduce((t, y) => t + y.seg.reduce((a, [p, r, x, z]) => a + (r - p) * (x + z) / 2, 0) + y.nok.reduce((a, p) => a + p[1], 0), 0); yakin(c.R.reduce((a, b) => a + b, 0), W, 'düşey denge');
    c.R.forEach((r, i) => assert.ok(Math.abs(r - s.R[i]) < 2e-3 * W + 1e-6, `hat ${q}, mesnet ${i}: ${r} / ${s.R[i]}`));
    ac.forEach((a, j) => { yakin(c.ic(j, a.L).M, c.m[j][1], 'sağ uç momenti', 1e-6); yakin(c.ic(j, 0).M, c.m[j][0], 'sol uç momenti'); const x = ras(0.1, 0.9) * a.L, h = 1e-4; if (!yuk[j].nok.some(p => Math.abs(p[0] - x) < 0.01)) assert.ok(Math.abs((c.ic(j, x + h).M - c.ic(j, x - h).M) / (2 * h) - c.ic(j, x).V) < 0.02 * W + 0.05, 'dM/dx = V'); });
    for (let i = 0; i <= n; i++) if (!mes[i].bos && i && i < n) { if (mes[i].k === 0) yakin(c.m[i - 1][1], c.m[i][0], 'mafsalda süreklilik'); }
  }
});
const hat = (D, o) => ({ ...H.hatBos(D.ayar.yonetmelik, o.ac.length), id: 'h1', ad: 'T', oz: false, duzelt: false, ...o, ac: o.ac.map(a => ({ ...H.acBos(), ...a })), mes: (o.mes || Array.from({ length: o.ac.length + 1 }, () => ({ t: 'mafsal' }))).map(m => ({ ...H.mesBos(m.t), ...m })) });
test('zarf: düzenlerin hepsi ayrı ayrı çözülünce çıkan en büyük ve en küçük değer', () => {
  for (const kk of ['tr', 'aci', 'ec']) {
    const D = bos(kk), L = [5, 6, 4, 5.5], g = 18, q = 12, f = { tr: [[1.4, 1.6]], aci: [[1.4, 0], [1.2, 1.6]], ec: [[1.35, 1.5]] }[kk], h = hat(D, { duzen: 'tam', ac: L.map(x => ({ L: x, g, q })) }), c = H.hatCoz(h, D), ac = L.map(x => ({ L: x, EI })), n = 4; // EI sabit: sonuç EI'den bağımsız
    for (const j of [0, 1, 2, 3]) for (const t of [0.15, 0.4, 0.5, 0.85]) { let mx = -1e9, mn = 1e9, vx = -1e9; const z = c.acik[j].X.reduce((a, b) => Math.abs(b.x - t * L[j]) < Math.abs(a.x - t * L[j]) ? b : a); for (let m = 0; m < 1 << n; m++) for (const [a, b] of f) { const s = H.cozum(ac, mafsal(n), L.map((x, i) => es(x, a * g + (m >> i & 1 ? b * q : 0)))).ic(j, z.x); mx = Math.max(mx, s.M); mn = Math.min(mn, s.M); vx = Math.max(vx, s.V); } yakin(z.Mp, mx, kk + ' M+', 1e-6); yakin(z.Mn, mn, kk + ' M−', 1e-6); yakin(z.Vp, vx, kk + ' V', 1e-6); }
    const k = H.hatCoz({ ...h, duzen: 'kod' }, D), d = H.hatCoz({ ...h, duzen: 'hepsi' }, D); c.acik.forEach((a, j) => { assert.ok(a.Mac >= k.acik[j].Mac - 1e-9 && k.acik[j].Mac >= d.acik[j].Mac - 1e-9); assert.ok(a.sag.Me >= k.acik[j].sag.Me - 1e-9 && k.acik[j].sag.Me >= d.acik[j].sag.Me - 1e-9); });
    assert.ok(Math.abs(k.acik[1].Mac - c.acik[1].Mac) < 0.01 * c.acik[1].Mac, 'iki düzen açıklıkta yakın');
  }
  assert.deepEqual(H.duzenler(4), [[0, 1, 2, 3], [0, 2], [1, 3], [0, 1], [1, 2], [2, 3]]); assert.deepEqual(H.duzenler(2), [[0, 1], [0], [1]]); assert.deepEqual(H.duzenler(1), [[0]]);
});
test('mesnet momentinin düzeltilmesi: TS 500 V·a/3, ACI mesnet yüzü, EC2 yüz ve F·t/8', () => {
  const ac = [{ L: 6, g: 20, q: 10 }, { L: 6, g: 20, q: 10 }], kol = { t: 'kolon', w: 40, ab: 1, ah: 1, aL: 3, ub: '', uh: '', uL: '' }, maf = { t: 'mafsal', w: 40 };
  let D = bos('tr'), h = hat(D, { duzen: 'hepsi', duzelt: true, ac, mes: [maf, maf, maf] }), c = H.hatCoz(h, D), w = 1.4 * 20 + 1.6 * 10, M = w * 36 / 8, V = 5 * w * 6 / 8; yakin(c.acik[0].sag.M, M - V * 0.4 / 3, 'TS 500'); yakin(c.acik[0].sag.V, V - w * 0.2, 'yüzde kesme'); yakin(c.acik[0].Mac, 9 * w * 36 / 128, 'açıklık', 1e-4); assert.equal(c.acik[0].sol.M, 0);
  D = bos('ec'); h = hat(D, { duzen: 'hepsi', duzelt: true, ac, mes: [maf, maf, maf] }); c = H.hatCoz(h, D); w = 1.35 * 20 + 1.5 * 10; yakin(c.acik[0].sag.M, w * 36 / 8 - 2 * 5 * w * 6 / 8 * 0.4 / 8, 'EC2 F·t/8');
  D = bos('aci'); h = hat(D, { duzen: 'hepsi', duzelt: true, ac, mes: [maf, kol, maf] }); c = H.hatCoz(h, D); w = 1.2 * 20 + 1.6 * 10; yakin(c.acik[0].sag.M, w * 36 / 8 - 5 * w * 6 / 8 * 0.2 + w * 0.02, 'ACI yüz', 1e-4);
});
test('kolon yayı: 4EI/L rijitliği ve kolonlara dağılan moment', () => {
  const D = bos('tr'), E = malzeme(D.ayar).Ec * 1000, h = hat(D, { duzen: 'hepsi', ac: [{ L: 6, b: 30, h: 60, g: 30, q: 0 }], mes: [{ t: 'kolon', ab: 40, ah: 40, aL: 3, ub: 40, uh: 40, uL: 3 }, { t: 'mafsal' }] }), c = H.hatCoz(h, D), kc = 2 * 4 * E * 0.4 ** 4 / 12 / 3, kb = 3 * E * 0.3 * 0.6 ** 3 / 12 / 6;
  yakin(c.acik[0].sol.M, 1.4 * 30 * 36 / 8 * kc / (kc + kb), 'moment dağıtma', 1e-6); yakin(c.mes[0].Mk, c.acik[0].sol.M, 'kolon momenti', 1e-6);
});
test('döşeme yükü: üçgen ve trapezin toplamı plaktan düşen alana eşittir', () => {
  for (const [L, B, yan] of [[5, 5, 2], [6, 4, 2], [4, 6, 1], [5, 3.2, 1]]) { const y = H.yukDag({ g: 0, q: 0, yuk: [{ t: 'd', b: B, yan, g: 6, q: 2 }] }, 'g', L), W = y.seg.reduce((t, [a, b, p, q]) => t + (b - a) * (p + q) / 2, 0), k = Math.min(L, B), A = L <= B ? L * L / 4 : k / 2 * (L - k / 2); yakin(W, 6 * A * yan, `${L}×${B}`); }
});
test('kirişe yazma: birleşim, büyük olanın korunması, deprem satırları ve geri okuma', () => {
  for (const kk of ['tr', 'aci', 'ec']) {
    const D = ornek(kk), h = D.hatlar[0], c = H.hatCoz(h, D); assert.ok(!c.hata, kk); const l = H.hatYaz(h, D, c), k1 = D.elemanlar.find(e => e.id === l[0].id); assert.equal(l.length, 2);
    yakin(l[0].g.Mac, c.acik[0].Mac, 'açıklık momenti', 0.01); yakin(l[0].g.Msag, c.acik[0].sag.M, 'mesnet momenti', 0.01); assert.ok(l[0].g.MgA > 0 && l[0].g.MgM > 0);
    const b = H.hatYaz(h, D, c, { [k1.id]: true })[0]; assert.equal(b.g.Msol, Math.max(k1.g.Msol, l[0].g.Msol)); assert.equal(b.g.Mac, Math.max(k1.g.Mac, l[0].g.Mac));
    k1.yalin = [{ ad: 'G', tur: 'G', Msol: -1, Mac: 1, Msag: -1, V: 1 }, { ad: 'Ex', tur: 'Ex', Msol: 90, Mac: 5, Msag: 90, V: 35 }]; const e = H.hatYaz(h, D, c)[0]; assert.ok(e.E); assert.equal(e.yalin.filter(r => r.tur === 'Ex').length, 1); assert.equal(e.yalin.filter(r => r.tur === 'G').length, 1); assert.ok(e.g.Msol > l[0].g.Msol + 10, 'deprem birleşimi'); assert.ok(e.g.Msolp > 0, 'depremde alt lif');
    const H2 = hesapla({ ...k1, g: { ...k1.g, ...e.g } }, D.ayar, D.elemanlar); assert.ok(H2.liste.length > 5 && H2.liste.every(x => !/NaN|undefined/.test(JSON.stringify([x.ad, x.metin, x.hesap]))));
  }
});
test('dosya: hat kaydedilip okununca aynıdır, bozuk veri düzelir, silinen kirişin açıklığı ölçüsünü korur', () => {
  const D = ornek('tr'), E = yukle(JSON.stringify(D)); assert.deepEqual(E.hatlar, D.hatlar);
  const B = yukle({ ...JSON.parse(JSON.stringify(D)), hatlar: [{ ac: [{ el: 'yok', L: '5', yuk: [{ t: 'zz', g: 'x' }] }, { el: D.hatlar[0].ac[0].el }], mes: [{ t: 'bos' }, { t: 'bos' }] }, 5, { ac: [] }] }); assert.equal(B.hatlar.length, 1); assert.equal(B.hatlar[0].mes.length, 3); assert.equal(B.hatlar[0].mes[1].t, 'mafsal'); assert.equal(B.hatlar[0].ac[0].el, ''); assert.equal(B.hatlar[0].ac[0].yuk[0].t, 'd'); assert.ok(!H.hatCoz(B.hatlar[0], B).hata);
  const id = D.hatlar[0].ac[1].el, a = H.hatAyir(D, id)[0], F = { ...D, elemanlar: D.elemanlar.filter(e => e.id !== id), hatlar: [a] }; assert.equal(a.ac[1].el, ''); assert.ok(a.ac[1].L > 3); assert.ok(!H.hatCoz(a, F).hata); assert.deepEqual(yukle({ ...JSON.parse(JSON.stringify(D)), hatlar: undefined }).hatlar, []);
  assert.deepEqual(H.hatOner({ ...D, hatlar: [] }).map(g => g.map(e => e.g.ln)), [[D.elemanlar.find(e => e.id === D.hatlar[0].ac[0].el).g.ln, 430]]); assert.equal(H.hatOner(D).length, 0);
});
test('oynak ve eksik hatlar açıkça söylenir', () => {
  const D = bos('tr'); assert.match(H.hatCoz(hat(D, { ac: [{ L: 3 }], mes: [{ t: 'bos' }, { t: 'mafsal' }] }), D).hata, /oynak/); assert.ok(!H.hatCoz(hat(D, { ac: [{ L: 3 }], mes: [{ t: 'bos' }, { t: 'ankastre' }] }), D).hata); assert.match(H.hatCoz(hat(D, { ac: [{ L: '' }] }), D).hata, /boyu/);
  const k = H.hatCoz(hat(D, { ac: [{ L: 2, g: 20, q: 10 }, { L: 2, g: 1, q: 1 }], mes: [{ t: 'bos' }, { t: 'mafsal' }, { t: 'mafsal' }] }), D); assert.ok(k.uyari.some(u => /yukarı/.test(u))); yakin(k.acik[0].sag.Me, (1.4 * 20 + 1.6 * 10) * 2, 'konsol momenti');
});
