/* Eurocode denetimlerinin bağımsız sınaması. Beklenen değerler programın fonksiyonlarıyla değil, bu dosyadaki şeritli
   kesit hesabı, sayısal çevre toplamı ve formüllerin elle yazılmış karşılıklarıyla bulunur. N, mm, MPa. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { yeniG, hesapla } from '../src/motor/eleman.js';
import { KOD_AYAR } from '../src/motor/kural.js';
import { varsayilan } from '../src/motor/sismik.js';
import { hesap as deprem } from '../src/motor/ec/deprem.js';
import { kenet } from '../src/motor/malzeme.js';

const ayar = (s, ek = {}) => ({ agrega: 22, yonetmelik: 'ec', suneklik: s, ...KOD_AYAR.ec, ...ek });
const eleman = (id, tip, a, ek = {}) => ({ id, tip, ad: id, benzer: 1, g: { ...yeniG(tip, a), ...ek } });
const dene = (tip, s, ek = {}, aEk = {}) => { const a = ayar(s, aEk), e = eleman('x', tip, a, ek); return hesapla(e, a, [e]); };
const sat = (h, ad, madde = '') => { const r = h.liste.find(x => x.ad.startsWith(ad) && x.madde.includes(madde)); assert.ok(r, `satır yok: ${ad}`); return r; };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad}: ${x} ≈ ${y}`);

/* C30, B500: αcc = 1,0 ve γc = 1,5 */
const fck = 30, fcd = 20, fyd = 500 / 1.15, Es = 2e5, fctm = 0.3 * 30 ** (2 / 3), fctd = 0.7 * fctm / 1.5, nu = 0.6 * (1 - fck / 250), A = d => Math.PI * d * d / 4;
/* Parabol–dikdörtgen diyagramı, n şerit. en(s): basınç yüzünden s uzaktaki genişlik; cub: [[uzaklık, As], …] */
function NM(en, H, cub, c, n = 6000) {
  const e0 = c > H ? 0.002 * c / (c - 3 / 7 * H) : 0.0035, sc = e => e <= 0 ? 0 : e >= 0.002 ? fcd : fcd * (1 - (1 - e / 0.002) ** 2); let N = 0, M = 0;
  for (let i = 0; i < n; i++) { const s = (i + 0.5) * H / n, F = sc(e0 * (c - s) / c) * en(s) * H / n; N += F; M += F * (H / 2 - s); }
  for (const [d, As] of cub) { const e = e0 * (c - d) / c, F = As * (Math.max(-fyd, Math.min(fyd, e * Es)) - sc(e)); N += F; M += F * (H / 2 - d); }
  return [N / 1e3, M / 1e6];
}
function MR(en, H, cub, N) { let a = 1, b = 60 * H; for (let i = 0; i < 70; i++) { const c = (a + b) / 2; NM(en, H, cub, c)[0] < N ? a = c : b = c; } return { M: NM(en, H, cub, a)[1], c: a }; }

test('EN 1992 8.4.2: ℓb,rqd = (φ/4)·fyd/(2,25·η1·fctd)', () => {
  for (const [f, el] of [[14, 50.0], [16, 57.2], [20, 71.5]]) { const k = kenet(f, ayar('sinirli')); yakin(k, f / 4 * fyd / (2.25 * fctd) / 10, 0.002, 'Ø' + f); yakin(k, el, 0.002, 'Ø' + f); }
});

const kolCub = k => { const a = (500 - 2 * k) / 3; return [[k, 4 * A(20)], [k + a, 2 * A(20)], [k + 2 * a, 2 * A(20)], [500 - k, 4 * A(20)]]; };
test('kolon 50×50, 12Ø20: MRc, kapasite kesmesi, λlim ve sargı, DCH', () => {
  const h = dene('kolon', 'yuksek'), c = kolCub(40 + 12 + 10); let en = 0; for (let N = 1150; N <= 2600; N += 50) en = Math.max(en, MR(() => 500, 500, c, N).M);
  yakin(sat(h, 'Kesme, sarılma bölgesi, b').deger, 2 * 1.3 * en / 2.5, 0.01, 'VEd');
  const n = 2600e3 / (25e4 * fcd), om = 12 * A(20) * fyd / (25e4 * fcd); yakin(sat(h, 'Narinlik').sinir, 20 / (1 + 0.2 * 1.5) * Math.sqrt(1 + 2 * om) * 0.7 / Math.sqrt(n), 0.005, 'λlim'); yakin(sat(h, 'Narinlik').deger, 2500 / (500 / Math.sqrt(12)), 0.001, 'λ');
  const b0 = 500 - 80 - 12, s = 70, bi = (500 - 124) / 3, al = (1 - 12 * bi * bi / (6 * b0 * b0)) * (1 - s / (2 * b0)) ** 2, ww = 2 * 4 * A(12) * b0 / (s * b0 * b0) * fyd / fcd, r = sat(h, 'Sargı etkinliği');
  yakin(sat(h, 'Mekanik sargı').deger, ww, 0.005, 'ωwd'); yakin(r.deger, al * ww, 0.005, 'α·ωwd'); yakin(r.sinir, 30 * (2 * 5.85 - 1) * n * fyd / Es * 500 / b0 - 0.035, 0.005, 'gereken α·ωwd');
});
test('kolon kesmesi: VRd,s ile VRd,max’ın kesiştiği cotθ, αcw eksenel kuvvetten', () => {
  const d = 500 - 62, ara = []; // en dıştaki çekme sırası
  for (const N of [1150e3, 2600e3]) { const sc = N / 25e4 / fcd, ac = sc <= 0.25 ? 1 + sc : sc <= 0.5 ? 1.25 : 2.5 * (1 - sc); let en = 0; for (let c = 1; c <= 2.5; c += 0.0005) en = Math.max(en, Math.min(4 * A(12) / 150 * 0.9 * d * fyd * c, ac * 500 * 0.9 * d * nu * fcd / (c + 1 / c))); ara.push(en / 1e3); }
  yakin(sat(dene('kolon', 'yuksek'), 'Kesme, orta bölge, b').sinir, Math.min(...ara), 0.01, 'VRd');
});
test('kiriş 30×50: MRd,c basınç donatısıyla, VEd = g payı + ΣMRb/ℓcl', () => {
  const h = dene('kiris', 'sinirli'), sol = MR(() => 300, 500, [[51, 4 * A(16)], [449, 5 * A(16)]], 0);
  yakin(sat(h, 'Sol mesnet M (−)').sinir, sol.M, 0.005, 'sol mesnet'); yakin(sat(h, 'En az kesme donatısı').sinir, 0.08 * Math.sqrt(fck) / 500 * 100, 0.01, 'ρw,min');
  const v = sat(h, 'Kesme, sarılma bölgesi'), d = h.liste.find(x => x.ad === 'Orta bölge aralığı').sinir / 0.75, R = 300 * 0.9 * d * nu * fcd, q = 2 * A(8) / 90 * 0.9 * d * fyd, c = Math.min(2.5, Math.max(1, Math.sqrt(R / q - 1)));
  yakin(v.sinir, Math.min(q * c, R / (c + 1 / c)) / 1e3, 0.005, 'VRd');
});

const dugum = (ust) => {
  const a = ayar('yuksek'), y = N => ({ ad: 'E' + N, N, Mb: 60, Mh: 60, E: true }), l = [eleman('k', 'kolon', a, { yukler: [900, 2500].map(y) }), eleman('k2', 'kolon', a, { yukler: ust.map(y) }), eleman('a', 'kiris', a), eleman('b', 'kiris', a)];
  const d = eleman('d', 'dugum', a, { alt: 'k', ust: ust.length ? 'k2' : '', sol: 'a', sag: 'b', Vkol: 120 }); l.push(d); return hesapla(d, a, l);
};
test('DCH düğüm kesmesi (5.33): üst kolonun en büyük eksenel kuvveti belirler', () => {
  const V = N => nu * fcd * Math.sqrt(1 - N * 1e3 / (25e4 * fcd) / nu) * 500 * (500 - 2 * 52 - 20) / 1e3, r1 = sat(dugum([700]), 'Düğüm kesmesi'), r2 = sat(dugum([700, 2250]), 'Düğüm kesmesi');
  yakin(r1.sinir, V(700), 0.005, 'N = 700'); yakin(r1.sinir, 1701.8, 0.005, 'N = 700'); yakin(r2.sinir, V(2250), 0.005, 'N = 2250'); assert.equal(r1.durum, 'uygun'); assert.equal(r2.durum, 'uygunsuz');
  assert.equal(sat(dugum([]), 'Üst kolonun eksenel').eksik, true);
});

test('DCH perde: kritik bölge dışında cotθ = 1, tabanda derz yalnız gövde çubuklarıyla', () => {
  const y = (N, M, V) => ({ ad: 'E' + N, N, M, V, E: true }), ust = sat(dene('perde', 'yuksek', { kritik: false, sy: 30, yukler: [y(1350, 4000, 600), y(1100, 4000, 600)] }), 'Kesme dayanımı');
  yakin(ust.sinir, 2 * A(12) / 300 * 0.8 * 3000 * fyd / 1e3, 0.001, 'VRd,s, θ = 45°'); assert.equal(ust.durum, 'uygunsuz');
  const d = sat(dene('perde', 'yuksek'), 'Kesme sürtünmesi'), uc = [0, 1, 2, 3, 4, 5].map(i => 55 + 105.8 * i), cub = [...uc.flatMap(s => [[s, 2 * A(16)], [3000 - s, 2 * A(16)]]), ...Array.from({ length: 8 }, (_, i) => [800 + 200 * i, 2 * A(10)])];
  const Asv = 16 * A(10), ks = MR(() => 250, 3000, cub, 800).c / 3000, Vdd = Math.min(1.3 * Asv * Math.sqrt(fcd * fyd), 0.25 * fyd * Asv), Vfd = Math.min(0.7 * ((Asv * fyd + 800e3) * ks + 2000e6 / 2400), 0.5 * nu * fcd * ks * 3000 * 250);
  assert.match(d.hesap, /yalnız gövde/); yakin(d.sinir, (Vdd + Vfd) / 1e3, 0.01, 'Vdd + Vfd');
  assert.equal(sat(dene('perde', 'yuksek', { yukler: [y(1350, 2000, 260), y(800, 2000, 250)] }), 'Kesme sürtünmesi').durum, 'uygunsuz');
});
test('DCH bodur perde çapraz donatı ister; toplam yükseklik girilmemişse eksik denir', () => {
  assert.equal(sat(dene('perde', 'yuksek', { Hw: 600 }), 'Bodur perdede').durum, 'uygunsuz'); assert.equal(sat(dene('perde', 'yuksek', { Hw: '' }), 'Bodur perdede').eksik, true);
  assert.ok(!dene('perde', 'sinirli', { Hw: 600 }).liste.some(x => x.ad.startsWith('Bodur')));
});
test('perde düzlem dışı ikinci mertebe (5.8.8): nominal eğrilik', () => {
  const h = dene('perde', 'normal', { bw: 15, Ndm: '', yukler: [{ ad: 'G', N: 3600, M: 500, V: 100, E: false }] }), r = sat(h, 'Düzlem dışı ikinci'), g = yeniG('perde', ayar('normal'));
  const L = +g.Lw, hs = (g.H - (+g.hp || 0)) * 10, b = 150, Nm = 3600 / (L / 100), dp = g.pp * 10 + +g.cy + g.cd / 2, n = Nm / (b * fcd), lam = hs * Math.sqrt(12) / b;
  const As = 2 * A(+g.cd) / (+g.sd * 10) * 1e3, om = As * fyd / (1e3 * b * fcd), Kr = Math.min(1, (1 + om - n) / (0.6 + om)), Kf = Math.max(1, 1 + (0.35 + fck / 200 - lam / 150) * 1.5), e2 = Kr * Kf * fyd / Es / (0.45 * (b - dp)) * hs * hs / 10;
  yakin(r.deger, Nm * (hs / 400 + e2) / 1e3, 0.03, 'N(ei + e2)'); yakin(r.sinir, MR(() => 1000, b, [[dp, As / 2], [b - dp, As / 2]], Nm).M, 0.03, 'MRd'); assert.equal(r.durum, 'uygunsuz');
});
test('T perdede serbest gövde ucu: νd bütün alana değil gövdeye göre', () => {
  const g = { sekil: 'T', Lg: 300, Lk: 300, bg: 25, bk: 25 }, h = dene('kperde', 'yuksek', g), r = h.liste.find(x => x.ad.startsWith('Sargı etkinliği') && /serbest uç, gövde/.test(x.ad)); assert.ok(r, 'gövde ucu satırı');
  const nud = sat(h, 'Boyutsuz').deger, nw = +r.hesap.match(/ νd = (\d,\d+)/)[1].replace(',', '.'); yakin(nw, nud * (300 * 25 + 275 * 25) / (300 * 25), 0.03, 'νd gövde');
});

/* Zımbalama: kolon yüzünden a uzaktaki çevre noktalara bölünür, W1 = Σ|e|·dl */
function cevre(c1, c2, a) {
  const P = [], n = 3000, dz = (x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, Math.hypot(x1 - x0, y1 - y0) / n]); } }, yay = (x, y, t0) => { for (let i = 0; i < n; i++) { const t = t0 + (i + 0.5) / n * Math.PI / 2; P.push([x + a * Math.cos(t), y + a * Math.sin(t), a * Math.PI / 2 / n]); } }, p = c1 / 2, q = c2 / 2;
  dz(p + a, -q, p + a, q); dz(-p - a, -q, -p - a, q); dz(-p, q + a, p, q + a); dz(-p, -q - a, p, -q - a); yay(p, q, 0); yay(-p, q, Math.PI / 2); yay(-p, -q, Math.PI); yay(p, -q, 1.5 * Math.PI);
  return { u: P.reduce((t, x) => t + x[2], 0), W1: P.reduce((t, x) => t + Math.abs(x[0]) * x[2], 0), W2: P.reduce((t, x) => t + Math.abs(x[1]) * x[2], 0), A: c1 * c2 + 2 * a * (c1 + c2) + Math.PI * a * a };
}
test('temel zımbalaması (6.4.4(2)): 0,5d–2d arasındaki en elverişsiz çevre', () => {
  const h = dene('temel', 'sinirli'), r = sat(h, 'Zımbalama'), d = 534, k = 1 + Math.sqrt(200 / d), ro = (18 * A(16) / 2600) / d, v0 = Math.max(0.12 * k * Math.cbrt(100 * ro * fck), 0.035 * k ** 1.5 * Math.sqrt(fck)); let en = null;
  for (let f = 0.5; f <= 2.0001; f += 0.1) { const p = cevre(500, 500, f * d), V = 1450 - 1450 / 2.6 ** 2 * p.A / 1e6, M1 = 165 + 85 * 0.6, M2 = 40 + 25 * 0.6, b = 1 + 0.6 * M1 * 1e3 / V * p.u / p.W1 + 0.6 * M2 * 1e3 / V * p.u / p.W2, v = b * V * 1e3 / (p.u * d), s = v0 * 2 / f; if (!en || v / s > en.v / en.s) en = { v, s }; }
  yakin(r.deger, en.v, 0.02, 'vEd'); yakin(r.sinir, en.s, 0.02, 'vRd');
});

test('yatay kuvvet yöntemi: Sd(T1), Fb, q0 ve düşey düzensizlik', () => {
  const kat = Array.from({ length: 5 }, (_, i) => ({ ad: 'K' + i, h: 3, w: 2000 })), d = { ...varsayilan, periyot: 'ampirik', Tp: '', TpY: '', eAg: 0.25, eZemin: 'B', eTip: 1, eOnem: 2, eSis: 'C3', eQ: '', ePlan: true, eDusey: true, katlar: kat }, r = deprem(d, { suneklik: 'sinirli' });
  const T = 0.075 * 15 ** 0.75, q = 3 * 1.3, Sd = 0.25 * 1.2 * 2.5 / q * 0.5 / T; yakin(r.Tp, T, 1e-6); yakin(r.q, q, 1e-6); yakin(r.Vt, Sd * 10000 * 0.85, 1e-6, 'Fb'); yakin(r.kat[4].F, r.Vt * 5 / 15, 1e-6, 'F5');
  const H = deprem({ ...d, eDusey: false }, { suneklik: 'yuksek' }); yakin(H.q0, 0.8 * 4.5 * 1.3, 1e-6, '0,8q0'); yakin(H.q0T, 4.5 * 1.3, 1e-6, 'eğrilik sünekliği için q0'); assert.equal(H.liste.find(x => x.ad === 'Yatay kuvvet yöntemi').durum, 'uygunsuz');
});
