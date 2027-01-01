/* Yayımlanmış çözümlü örneklerle karşılaştırma ve örneklerin ortaya çıkardığı hataların testleri. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ornekHesap } from '../src/motor/ornekler.js';
import { VARSAYILAN } from '../src/motor/cekirdek.js';
import { malzeme } from '../src/motor/malzeme.js';
import { TIP, yeniG, hesapla, projeHesap } from '../src/motor/eleman.js';
import { depremYon } from '../src/motor/deprem.js';
import { bina, binaVeri } from '../src/motor/bina.js';
import { bos, yukle } from '../src/motor/proje.js';
import { zimba } from '../src/motor/tipler/plak.js';
const S = { ...VARSAYILAN, dts: '1', SDS: 1.27, zemin: 'ZC' };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const el = (tip, g = {}, id = 'x') => ({ id, tip, ad: id, benzer: 1, g: { ...yeniG(tip), ...g } });

for (const o of ornekHesap()) test(`${o.kaynak}: ${o.ad}`, () => {
  for (const s of o.satir) { assert.ok(isFinite(s.az), s.ad); if (!s.not) yakin(s.az, s.ref, 0.02, s.ad); }
});
test('yayımlanmış örnekler: üç yönetmelik de var, kimlikler tek, nedeni yazılı fark gerçekten fark', () => {
  const l = ornekHesap(); assert.equal(new Set(l.map(o => o.id)).size, l.length); assert.deepEqual(['tr', 'aci', 'ec'].map(k => l.filter(o => o.kod === k).length), [13, 6, 7]);
  for (const o of l) for (const s of o.satir) if (s.not) assert.ok(s.not.length > 20 && Math.abs(s.fark) > 0.5, s.ad);
});
test('Prota temeli: kılavuzun yaklaşımı elle uygulanınca kılavuzun momentleri çıkar', () => {
  // En yüklü kenardaki basınç bütün genişliğe yayılır; ağırlık düşülür
  const A = 2.1 * 1.9, N = 698.73, w = 100.15 / A, qx = 6 * 182.8 / (1.9 * 2.1 ** 2), qy = 6 * 59.7 / (2.1 * 1.9 ** 2), u = N / A + qx + qy;
  const M = (B, G, a, q) => { const e = 2 * q * a / B; return G * ((u - e - w) * a * a / 2 + e * a * a / 3); };
  yakin(u, 353.3, 0.002); yakin(M(2.1, 1.9, 0.75, qx), 158.7, 0.005, 'x'); yakin(M(1.9, 2.1, 0.8, qy), 211.6, 0.005, 'y');
});
test('birleşim: bj dar kirişle belirlenir, biri dar olunca kuşatılmış sayılmaz (TBDY Şekil 7.10)', () => {
  const l = [el('kolon', { b: 50, h: 60 }, 'k'), el('kiris', { bw: 60 }, 's'), el('kiris', { bw: 25 }, 'g')], coz = ek => { const d = el('dugum', { alt: 'k', sonKat: true, yon: 'h', ...ek }, 'd'); return hesapla(d, S, [...l, d]); };
  assert.equal(coz({ sol: 's', sag: 'g' }).kapasite.dk.bj, 50); assert.equal(coz({ sol: 's', sag: 'g', e: 10 }).kapasite.dk.bj, 30); assert.equal(coz({ sol: 's', e: 10 }).kapasite.dk.bj, 50);
  assert.equal(coz({ sol: 's', sag: 'g', kus: true }).liste.find(x => /Kuşatılmışlık/.test(x.ad)).durum, 'uygunsuz');
});
test('zımbalama: momentin %40’ı, kritik kesit özellikleri sayısal toplamla aynı (TS 500 8.3.1, TBDY 7.11.8)', () => {
  const m = malzeme(S), a = zimba(m, { c1: 500, c2: 500, d: 500, N: 1000, M1: 200 }); yakin(a.g, 1 / (1 + 1.5 * 0.4 * 200 / 1000), 1e-9);
  for (const konum of ['ic', 'kenar', 'kose']) {
    const d = 300, z = zimba(m, { c1: 400, c2: 600, d, N: 900, M1: 80, M2: 50, konum }), { b1, b2 } = z, n = 600, N = [];
    const yuz = (x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; for (let j = 0; j < 60; j++) N.push([x0 + t * (x1 - x0), y0 + t * (y1 - y0), ((j + 0.5) / 60 - 0.5) * d, Math.hypot(x1 - x0, y1 - y0) / n * d / 60]); } };
    yuz(b1, 0, b1, b2); yuz(0, 0, b1, 0); if (konum !== 'kose') yuz(0, b2, b1, b2); if (konum === 'ic') yuz(0, 0, 0, b2);
    const A = N.reduce((t, p) => t + p[3], 0), ox = N.reduce((t, p) => t + p[0] * p[3], 0) / A, oy = N.reduce((t, p) => t + p[1] * p[3], 0) / A; yakin(z.up * d, A, 1e-9, konum);
    // Moment doğrultusuna paralel yüzlerde derinliğin katkısı da vardır
    const J = (k, o) => N.reduce((t, p) => t + p[3] * (p[k] - o) ** 2, 0);
    const pay1 = (konum === 'kose' ? 1 : 2) * b1 * d ** 3 / 12, pay2 = (konum === 'ic' ? 2 : 1) * b2 * d ** 3 / 12;
    yakin(z.K1.J, J(0, ox) + pay1, 1e-4, konum + ' J1'); yakin(z.K2.J, J(1, oy) + pay2, 1e-4, konum + ' J2');
    yakin(z.K1.W, z.K1.J / Math.max(ox, b1 - ox), 1e-6); yakin(z.K2.W, z.K2.J / Math.max(oy, b2 - oy), 1e-6);
    assert.ok(z.tau(900) * 1e-3 > 900 / A - 1e-12); assert.ok(z.g < 1);
  }
  // Kare iç kolonda Denk. 8.22 ile yalın Denk. 8.24 aynı γ'yı verir (d³ terimi dışında)
  const k = zimba(m, { c1: 900, c2: 900, d: 100, N: 1000, M1: 300 }), e = 0.4 * 300; yakin(1 / (1 + k.K1.eta * e * k.up * 100 / k.K1.W), k.g, 0.002);
});
test('yatay kuvveti olmayan temelde kayma satırı istenmez', () => {
  const r = hesapla(el('temel', { yukler: [{ ad: '1', N: 1100, Mx: 0, My: 0, Vx: 0, Vy: 0, kg: 1 }] }), S, []); assert.equal(r.kapasite.enKotu.K, undefined); assert.ok(r.kapasite.enKotu.Z.r > 0);
});

test('veri girilmemiş eleman "uygun" sayılmaz, girilmiş eleman eksik görünmez', () => {
  const ayar = S;
  const bosYuk = { kolon: { yukler: [], Ndm: '' }, perde: { yukler: [] }, temel: { yukler: [] }, radye: { kolonlar: [], bolge: [], Vd: '', Max: '', May: '', Mux: '', Muy: '' }, bagkirisi: { SDS: '', Nk: '' }, kiris: { Msol: '', Msolp: '', Mac: '', Msag: '', Msagp: '' }, dugum: {} };
  for (const [tip, g] of Object.entries(bosYuk)) { const e = el(tip, g), h = hesapla(e, ayar, [e]); assert.ok(!h.hata, tip + ': ' + h.ayrinti); assert.ok(h.sonuc.eksik > 0, tip); assert.notEqual(h.sonuc.sonuc, 'uygun', tip); }
  for (const tip of Object.keys(TIP).filter(t => t !== 'dugum')) { const e = el(tip, {}), h = hesapla(e, ayar, [e]); assert.equal(h.sonuc.eksik, 0, tip + ': ' + h.liste.filter(x => x.eksik).map(x => x.metin)); }
});

test('dosyadan açılan projede birleşim, kolon ve kirişlerini korur', () => {
  const D = { ...bos(), elemanlar: [el('kolon', {}, 'k'), el('kiris', {}, 'e7'), el('dugum', { alt: 'k', sol: 'e7', sonKat: true }, 'j')] }, Y = yukle(JSON.stringify(D)), [k, s, j] = Y.elemanlar;
  assert.deepEqual([j.g.alt, j.g.sol, j.g.sag], [k.id, s.id, '']); assert.equal(hesapla(j, S, Y.elemanlar).sonuc.eksik, 0);
});

test('örnek bina: bütün denetimler sağlanır, dosyaya yazılıp okununca sonuç aynı kalır', () => {
  const D = bina(), H = projeHesap(D); assert.equal(D.elemanlar.length, binaVeri.elemanlar.length); assert.equal(H.den.uygunsuz, 0); assert.equal(H.den.eksik, 0); assert.ok(H.den.uygun > 2500);
  // Açık kalan uyarılar yalnız sehim (TS 500 13.2); elle hesapta kalıcı sehim ≈ 2 mm, sınır ℓ/360 ≈ 14 mm
  const uy = D.elemanlar.flatMap(e => H.H.get(e.id).liste.filter(x => x.durum === 'uyari')); assert.equal(uy.length, 9); assert.ok(uy.every(x => x.ad === 'Sehim'));
  assert.ok(!depremYon(D.deprem).liste.some(x => x.durum === 'uygunsuz' || x.durum === 'uyari'));
  yakin(H.metraj.netKg, H.elm.reduce((t, e) => t + e.kg, 0), 1e-9); const H2 = projeHesap(yukle(JSON.stringify(D))); assert.deepEqual(H2.den, H.den); yakin(H2.metraj.netKg, H.metraj.netKg, 1e-12);
});
