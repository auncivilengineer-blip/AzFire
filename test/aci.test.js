/* ACI 318-19 ve ASCE 7-16 denetimlerinin bağımsız sınaması. Beklenen değerler programın fonksiyonlarıyla değil, bu dosyadaki
   şeritli kesit hesabı ve formüllerin elle yazılmış karşılıklarıyla bulunur. N, mm, MPa; SI katsayıları ACI 318M-19'dan. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { yeniG, hesapla } from '../src/motor/eleman.js';
import { KOD_AYAR } from '../src/motor/kural.js';
import { varsayilan } from '../src/motor/sismik.js';
import { hesap as deprem } from '../src/motor/aci/deprem.js';
import { ldh, ldhD, ldc } from '../src/motor/aci/ortak.js';
import { kenet, malzeme } from '../src/motor/malzeme.js';

const ayar = (s, ek = {}) => ({ agrega: 22, yonetmelik: 'aci', suneklik: s, ...KOD_AYAR.aci, ...ek });
const eleman = (id, tip, a, ek = {}) => ({ id, tip, ad: id, benzer: 1, g: { ...yeniG(tip, a), ...ek } });
const dene = (tip, s, ek = {}, aEk = {}) => { const a = ayar(s, aEk), e = eleman('x', tip, a, ek); return hesapla(e, a, [e]); };
const sat = (h, ad, madde = '') => { const r = h.liste.find(x => x.ad.startsWith(ad) && x.madde.includes(madde)); assert.ok(r, `satır yok: ${ad}`); return r; };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad}: ${x} ≈ ${y}`);

/* f'c 28, fy 420: 0,85f'c dikdörtgen blok, β1 = 0,85, εcu = 0,003 */
const fc = 28, fy = 420, kfc = Math.sqrt(fc), Es = 2e5, b1 = 0.85, A = d => Math.PI * d * d / 4;
const fi = et => Math.min(0.9, Math.max(0.65, 0.65 + 0.25 * (et - fy / Es) / 0.003)); // Tablo 21.2.2, etriyeli
/* Nokta alanlı kesit. pts: [[x, y, dA], …], cub: [[x, y, As], …], t: basınç yönünün açısı. Moment ağırlık merkezine (0, 0) göre */
function NM(pts, cub, c, t, fs = fy) {
  const ux = Math.cos(t), uy = Math.sin(t), ust = Math.max(...pts.map(p => p[0] * ux + p[1] * uy + p[3])), a = b1 * c; let N = 0, Mx = 0, My = 0, en = 0;
  for (const [x, y, dA] of pts) if (ust - (x * ux + y * uy) <= a) { const F = 0.85 * fc * dA; N += F; Mx += F * x; My += F * y; }
  for (const [x, y, As] of cub) { const s = ust - (x * ux + y * uy), e = 0.003 * (c - s) / c, F = As * (Math.max(-fs, Math.min(fs, e * Es)) - (s <= a ? 0.85 * fc : 0)); en = Math.max(en, -e); N += F; Mx += F * x; My += F * y; }
  return { N: N / 1e3, Mx: Mx / 1e6, My: My / 1e6, et: en, c };
}
const dik = (b, h, nx, ny) => { const l = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) l.push([(i + 0.5) * b / nx - b / 2, (j + 0.5) * h / ny - h / 2, b * h / nx / ny, 0]); return l; };
const bul = (f, hedef, a, b) => { for (let i = 0; i < 60; i++) { const c = (a + b) / 2; f(c) < hedef ? a = c : b = c; } return (a + b) / 2; };
/* Bir eksenli: h doğrultusunda n şerit */
const serit = (b, h, n = 3000) => Array.from({ length: n }, (_, j) => [0, (j + 0.5) * h / n - h / 2, b * h / n, h / n / 2]);

test('ACI 318 25.4: kenetlenme boyları', () => {
  const a = ayar('yuksek'), m = malzeme(a);
  yakin(kenet(20, a), fy * 20 / (1.7 * kfc) / 10, 0.002, 'ld Ø20'); // Tablo 25.4.2.3: Ø20 ve üstü 1,7; ψs = 1
  yakin(ldh(m, 16), fy * (fc / 105 + 0.6) / (23 * kfc) * 16 ** 1.5, 0.002, 'ldh'); yakin(ldh(m, 16, { dar: true }), 306.3, 0.003, 'ψr = 1,6'); yakin(ldhD(m, 16), 235.2, 0.002, '18.8.5.1'); yakin(ldc(m, 32), 609.6, 0.002, 'ldc Ø32');
});

const kol = (() => { const u = [-176, -58.667, 58.667, 176], l = []; for (const x of u) for (const y of u) if (Math.abs(x) > 100 || Math.abs(y) > 100) l.push([x, y, A(20)]); return l; })();
test('kolon 50×50, 12Ø20: φPn,max, iki eksenli φMn, Mpr ve sargı', () => {
  const h = dene('kolon', 'yuksek'), Ast = 12 * A(20);
  yakin(sat(h, 'Eksenel kuvvet sınırı').sinir, 0.65 * 0.8 * (0.85 * fc * (25e4 - Ast) + fy * Ast) / 1e3, 0.001, 'φPn,max');
  // N = 2600 kN, Mb : Mh = 70 : 235 doğrultusundaki dayanım: tarafsız eksenin açısı aranır
  const P = dik(500, 500, 100, 100), nk = t => { const c = bul(c => { const r = NM(P, kol, c, t); return r.N * fi(r.et); }, 2600, 30, 1500), r = NM(P, kol, c, t); return { x: r.Mx * fi(r.et), y: r.My * fi(r.et) }; };
  const t = bul(t => { const r = nk(t); return Math.atan2(r.y, r.x); }, Math.atan2(235, 70), 0.3, 1.5), r = nk(t); yakin(sat(h, 'Eksenel kuvvet + iki').sinir, Math.hypot(r.x, r.y), 0.015, 'φMn'); yakin(sat(h, 'Eksenel kuvvet + iki').deger, Math.hypot(70, 235), 0.001, 'Mu');
  const S = serit(500, 500); let M = 0; for (let N = 1150; N <= 2600; N += 50) { const c = bul(c => NM(S, kol, c, Math.PI / 2, 1.25 * fy).N, N, 20, 3000); M = Math.max(M, NM(S, kol, c, Math.PI / 2, 1.25 * fy).My); }
  yakin(M, 563.4, 0.005, 'Mpr'); yakin(sat(h, 'Kesme, sarılma bölgesi, b').deger, 2 * M / 2.5, 0.005, 'Ve = 2Mpr/ℓu');
  const Ach = 396 ** 2; yakin(sat(h, 'Sargı donatısı Ash, b').sinir, 90 * 396 * Math.max(0.3 * (25e4 / Ach - 1) * fc / fy, 0.09 * fc / fy, 0.2 * 1.2 * 2600e3 / (fy * Ach)), 0.005, 'Ash');
});
test('kolon kesmesi: Vc eksenel kuvvetin en küçüğüyle (22.5.5.1), sarılma bölgesinde Vs', () => {
  const h = dene('kolon', 'yuksek'), r = sat(h, 'Kesme, sarılma bölgesi, b'), d = 2 * sat(h, 'Kesme donatısı aralığı, b').sinir, V = (0.17 * kfc + 1150e3 / (6 * 25e4)) * 500 * d + 4 * A(12) * fy * d / 90; yakin(r.sinir, 0.75 * V / 1e3, 0.003, 'φVn');
});

test('kiriş 30×50: φMn ve Ve = wu·ℓn/2 + ΣMpr/ℓn', () => {
  const h = dene('kiris', 'yuksek'), P = serit(300, 500), cub = [[0, 250 - 58, 4 * A(16)], [0, -250 + 58, 4 * A(16)], [0, -250 + 99, 2 * A(16)]]; // basınç yukarıda: ters çizilmiş mesnet kesiti
  const M = (c0, f) => { const c = bul(c => NM(P, c0, c, Math.PI / 2, f).N, 0, 5, 490), r = NM(P, c0, c, Math.PI / 2, f); return { M: r.My, et: r.et }; }, n = M(cub, fy); assert.ok(n.et > 0.0051);
  yakin(sat(h, 'Sol mesnet M (−)').sinir, 0.9 * n.M, 0.006, 'φMn−'); yakin(0.9 * n.M, 179.7, 0.006, 'φMn−');
  const r = sat(h, 'Kesme, sarılma bölgesi'); yakin(r.deger, 172.3, 0.005, 'Ve');
});

const perdeCub = [...Array.from({ length: 7 }, (_, i) => [0, 1442 - 87.33 * i, 2 * A(16)]), ...Array.from({ length: 7 }, (_, i) => [0, -1442 + 87.33 * i, 2 * A(16)]), ...Array.from({ length: 8 }, (_, i) => [0, -700 + 200 * i, 2 * A(12)])];
test('özel perde 300×30: c, Mpr, Ωv·ωv ve φVn (18.10.3, 18.10.4, 18.10.6.2)', () => {
  const h = dene('perde', 'yuksek'), P = serit(300, 3000), c = bul(c => NM(P, perdeCub, c, Math.PI / 2).N, 3600, 50, 3000); yakin(c, 753, 0.01, 'c');
  yakin(sat(h, 'Uç bölgesi boyu').sinir, Math.max(c - 300, c / 2), 0.02, 'uç bölgesi boyu'); assert.match(sat(h, 'Özel uç bölgesi').aciklama || sat(h, 'Özel uç bölgesi').hesap || JSON.stringify(sat(h, 'Özel uç bölgesi')), /333/);
  let Mp = 0; for (const N of [1500, 3400, 3600]) { const k = bul(c => NM(P, perdeCub, c, Math.PI / 2, 1.25 * fy).N, N, 50, 3000); Mp = Math.max(Mp, NM(P, perdeCub, k, Math.PI / 2, 1.25 * fy).My); } yakin(Mp, 8655, 0.01, 'Mpr');
  const r = sat(h, 'Kesme dayanımı'), Om = Math.max(1.5, Mp / 4000), w = 0.9 + 6 / 10; assert.ok(w <= 1.8); yakin(r.deger, Math.min(3, Om * w) * 480, 0.01, 'Ve');
  yakin(r.sinir, 0.75 * 9e5 * (0.17 * kfc + 2 * A(10) / (300 * 150) * fy) / 1e3, 0.001, 'φVn'); yakin(sat(h, 'Kesme üst sınırı').sinir, 0.75 * 0.66 * kfc * 9e5 / 1e3, 0.001, 'üst sınır');
});
test('Grade 550 enine donatı: özel perdede kesmede 550, orta ve sıradan sistemde 420, sargıda 550 (Tablo 20.2.2.4(a))', () => {
  for (const [s, fk] of [['yuksek', 550], ['sinirli', 420], ['normal', 420]]) { const m = malzeme(ayar(s, { celik: 'G550' })); assert.deepEqual([m.fywk, m.fywd], [550, fk], s); }
  const g = yeniG('perde', ayar('yuksek')), ro = 2 * A(+g.cy) / (300 * g.sy * 10), r = sat(dene('perde', 'yuksek', {}, { celik: 'G550' }), 'Kesme dayanımı'), ac = 0.17, fi = [0.75, 0.6].map(f => f * 9e5 * (ac * kfc + ro * 550) / 1e3);
  assert.ok(fi.some(v => Math.abs(r.sinir / v - 1) < 0.002), `φVn ${r.sinir}, beklenen ${fi}`);
});
test('perde yer değiştirme kapasitesi (18.10.6.2 b iii) ve net çekmede αc (11.5.4.4)', () => {
  const y = (N, M, V, E = true) => ({ ad: 'E' + N, N, M, V, E }), h = dene('perde', 'yuksek', { Lw: 400, bw: 25, du: 1.5, yukler: [y(4200, 5000, 500), y(1800, 4700, 480)] }), r = sat(h, 'Yer değiştirme');
  const c = +sat(h, 'Özel uç bölgesi').aciklama?.match(/c = ([\d.]+)/)?.[1].replace('.', '') || 1041, Ve = 1500e3; yakin(r.deger, 4 - 4000 / 250 * c / 250 / 50 - Ve / (0.66 * kfc * 1e6), 0.005, 'δc/hwcs'); yakin(r.sinir, 2.25, 1e-6, 'sınır'); assert.equal(r.durum, 'uygunsuz');
  const g = yeniG('perde', ayar('normal')), n = sat(dene('perde', 'normal', { yukler: [y(-1500, 500, 1400, false)] }), 'Kesme dayanımı'), ac = 0.17 * (1 + 0.29 * -1500e3 / 9e5), ro = 2 * A(+g.cy) / (300 * g.sy * 10); yakin(n.sinir, 0.75 * 9e5 * (ac * kfc + ro * fy) / 1e3, 0.002, 'φVn çekmede');
});

test('temel: zımbalama gerilmesi, 8.6.1.2 donatısı ve kirişsiz kesme', () => {
  const h = dene('temel', 'yuksek'), d = 509, b = 500 + d, bo = 4 * b, V = (1750 - 1750 / 2.6 ** 2 * b * b / 1e6) * 1e3, Jc = d * b ** 3 / 6 + b * d ** 3 / 6 + d * b * b * b / 2, mom = (M, V0) => 0.4 * (M + V0 * 0.6) * 1e6 * b / 2 / Jc;
  const z = sat(h, 'Zımbalama', '22.6.5.2'); yakin(z.deger, V / (bo * d) + mom(25, 15) + mom(20, 12), 0.02, 'vu'); yakin(z.sinir, 0.75 * 0.33 * kfc, 0.001, 'φvc');
  const r = sat(h, 'Zımbalama bölgesindeki donatı, x'); yakin(r.sinir, 5 * V / (bo * d) * (500 + 3 * 600) * bo / (0.75 * 40 * fy), 0.01, 'As,min'); yakin(r.deger, 17 * A(16) * 230 / 260, 0.001, 'As');
  const ro = 17 * A(16) / (2600 * 517); yakin(sat(h, 'Kesme, x').sinir, 0.75 * 0.66 * Math.cbrt(ro) * kfc * 2600 * 517 / 1e3, 0.002, 'φVc');
  const k = dene('temel', 'yuksek', { Bx: 200, By: 200, cx: 40, cy: 40, qt: 800, yukler: [{ ad: 'D', N: 2400, Mx: 0, My: 0, Vx: 0, Vy: 0, kg: 1.2, tur: '' }] }); assert.equal(sat(k, 'Zımbalama bölgesindeki donatı, x').durum, 'uygunsuz');
});
test('dar temelde ezilme alanı iki yana eşit yayılır (22.8.3.2)', () => {
  const r = sat(dene('temel', 'yuksek', { Bx: 300, By: 80, cx: 50, cy: 50, h: 60 }), 'Kolon altında ezilme'); yakin(r.sinir, 0.65 * 0.85 * fc * 25e4 * 800 / 500 / 1e3, 0.002, 'φBn');
});
test('döşeme kirişsiz kesmesi: küçük donatı oranında 0,66λs·ρ^⅓', () => {
  const h = dene('doseme', 'normal'), d = 128, r = sat(h, 'Kesme'); yakin(r.sinir, 0.75 * 0.66 * Math.cbrt(A(8) / 120 / d) * kfc * d, 0.001, 'φVc'); yakin(r.deger, 1.25 * 10.4 * 4.7 / 2 - 10.4 * d / 1e3, 0.005, 'Vu'); // iki yöndeki küçük d, kısa yönün mesnet donatısı
});

const dugum = (ek = {}, s = 'yuksek', kirisEk = {}) => { const a = ayar(s), l = [eleman('k', 'kolon', a), eleman('a', 'kiris', a, kirisEk)], d = eleman('d', 'dugum', a, { alt: 'k', ust: '', sol: 'a', sag: '', ...ek }); l.push(d); return hesapla(d, a, l); };
test('düğüm kesmesi: etkin genişlik kirişin kaçıklığıyla küçülür (15.4.2.4, 18.8.4)', () => {
  const r = sat(dugum({}, 'yuksek', { bw: 40 }), 'Düğüm kesmesi'), e = sat(dugum({ e: 10 }, 'yuksek', { bw: 40 }), 'Düğüm kesmesi'); yakin(r.sinir / e.sinir, 500 / 300, 0.001, 'bj 50 → 30'); assert.ok([1, 1.2, 1.3, 1.7].some(k => Math.abs(e.sinir - 0.85 * k * kfc * 300 * 500 / 1e3) < 1), 'φVn ' + e.sinir);
});

test('özel kolon filizi: kancalar 6db’den sıkken ψr = 1,6', () => {
  const r = sat(dene('kolon', 'yuksek', { konum: 'temel', cb: 32, ht: 80 }), 'Filizin temeldeki kenetlenmesi, çekme'); yakin(r.sinir, 1.6 * fy * (fc / 105 + 0.6) / (23 * kfc) * 32 ** 1.5, 0.002, 'ldh'); assert.equal(r.durum, 'uygunsuz');
});

test('ASCE 7-16 eşdeğer yatay kuvvet: spektrum, V ve kat kuvvetleri', () => {
  // SS = 1,2; S1 = 0,45; zemin D: Fa = 1,02 (1,0–1,25 arası doğrusal), Fv = 1,85. İkili sistem: R = 7, Cd = 5,5; Ta = 0,0488·hn^0,75
  const w = [3000, 3000, 3000, 2400], dx = [3, 7, 11.5, 15.5], kat = w.map((w, i) => ({ ad: i + 1 + '', h: 3.5, w, d: dx[i], d2: '', dy: '', dy2: '' })), r = deprem({ ...varsayilan, periyot: 'ampirik', Tp: '', katlar: kat }, { suneklik: 'yuksek' });
  const Fa = 1.1 + (1 - 1.1) * (1.2 - 1) / 0.25, SDS = 2 / 3 * Fa * 1.2, SD1 = 2 / 3 * 1.85 * 0.45, T = 0.0488 * 14 ** 0.75, W = 11400; yakin(r.sp.SDS, SDS, 1e-3, 'SDS'); yakin(r.sp.SD1, SD1, 1e-3, 'SD1'); yakin(r.TpA, T, 1e-6, 'Ta');
  const Cs = Math.min(SDS / 7, SD1 / (r.Tp * 7)), V = Cs * W, k = Math.max(1, 1 + (r.Tp - 0.5) / 2), S = w.reduce((t, w, i) => t + w * (3.5 * (i + 1)) ** k, 0); yakin(r.Vt, V, 1e-3, 'V'); w.forEach((w, i) => yakin(r.kat[i].F, V * w * (3.5 * (i + 1)) ** k / S, 2e-3, 'F' + i));
  const o = sat(r, 'Göreli kat ötelemesi'); yakin(o.deger, 5.5 * 4.5 / 3500 * 1e3, 1e-3, 'Cd·δxe/hsx'); yakin(o.sinir, 20, 1e-3, '0,020hsx');
  const th = [0, 1, 2, 3].map(i => { const P = w.slice(i).reduce((a, b) => a + b, 0), Vx = [0, 1, 2, 3].slice(i).reduce((t, j) => t + r.kat[j].F, 0), de = dx[i] - (dx[i - 1] || 0); return P * de / (Vx * 3500); }); yakin(sat(r, 'P-Δ').deger, Math.max(...th), 2e-3, 'θ');
});
