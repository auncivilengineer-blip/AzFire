/* Yük birleşimleri, sehim hesabı ve burulma: kuralların kendisi, elle çözülebilen durumlar. Yayımlanmış örnekler ornekler.test.js içinde. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARSAYILAN } from '../src/motor/cekirdek.js';
import { yeniG, hesapla } from '../src/motor/eleman.js';
import { KOD_AYAR } from '../src/motor/kural.js';
import { malzeme } from '../src/motor/malzeme.js';
import { birlesimListe, birlestir, yalinAlan } from '../src/motor/birlesim.js';
import { kesitI, etkiliI, plakKatsayi, sehimHesap } from '../src/motor/sehim.js';
import { bina } from '../src/motor/bina.js';
import { projeHesap } from '../src/motor/eleman.js';

const yakin = (x, y, oran = 1e-6, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const AY = { tr: { ...VARSAYILAN, yonetmelik: 'tr', suneklik: 'yuksek', beton: 'C30', celik: 'B420C' }, aci: { ...VARSAYILAN, yonetmelik: 'aci', ...KOD_AYAR.aci }, ec: { ...VARSAYILAN, yonetmelik: 'ec', ...KOD_AYAR.ec } };
const kiris = (k, g = {}) => { const e = { id: 'x', tip: 'kiris', ad: 'x', benzer: 1, g: { ...yeniG('kiris', AY[k]), ng: 2, ...g } }; return hesapla(e, AY[k], [e]).liste; };
const bul = (l, r) => l.filter(x => r.test(x.ad));

test('birleşimler: üç yönetmeliğin katsayıları', () => {
  const k = (a, t, o) => birlesimListe(AY[a], t, o).map(b => b.k);
  assert.deepEqual(k('tr', ['G', 'Q'])[0], { G: 1.4, Q: 1.6 }); assert.deepEqual(k('aci', ['G', 'Q']), [{ G: 1.4 }, { G: 1.2, Q: 1.6 }]); assert.deepEqual(k('ec', ['G', 'Q'])[0], { G: 1.35, Q: 1.5 });
  // Düşey deprem: TBDY 0,3·(2/3)·SDS·G = 0,2·SDS·G; ASCE 7 0,2·SDS·D
  const t = k('tr', ['G', 'Q', 'Ex', 'Ey'], { SDS: 1 }).filter(x => x.Ex); yakin(Math.max(...t.map(x => x.G)), 1.2); yakin(Math.min(...t.map(x => x.G)), 0.7); assert.ok(t.some(x => x.Ex === 1 && x.Ey === 0.3) && t.some(x => x.Ex === 0.3 && x.Ey === 1));
  const a = k('aci', ['G', 'Q', 'Ex'], { SDS: 1, ro: 1.3 }).filter(x => x.Ex); yakin(Math.max(...a.map(x => x.G)), 1.4); yakin(Math.min(...a.map(x => x.G)), 0.7); assert.ok(a.every(x => x.Ex === 1.3));
  assert.deepEqual(k('ec', ['G', 'Q', 'Ex'], { psi: 'E' }).filter(x => x.Ex && x.Q).map(x => x.Q), [0.8]);
});
test('birleştirme: deprem iki işaretli, kiriş momentleri elle bulunan zarf', () => {
  const s = (yuk, kon, Ma, Va) => ({ kat: '', el: 'K1', yuk, tur: '', adim: '', kon, N: 0, Va, Vb: 0, T: 0, Ma, Mb: 0 }), r = [s('G', 0, -50, 40), s('G', 3, 30, 0), s('G', 6, -50, -40), s('Q', 0, -20, 15), s('Q', 3, 12, 0), s('Q', 6, -20, -15), s('Ex', 0, 60, 20), s('Ex', 3, 0, 20), s('Ex', 6, -60, 20)], tur = { G: 'G', Q: 'Q', Ex: 'Ex' };
  const l = birlesimListe(AY.tr, ['G', 'Q', 'Ex'], { SDS: 0 }), c = birlestir(r, tur, l).satir.filter(x => x.kon === 0).map(x => x.Ma);
  yakin(Math.min(...c), -50 - 20 - 60); yakin(Math.max(...c), 0.9 * -50 + 60); yakin(c.find(x => Math.abs(x + 102) < 1e-6), 1.4 * -50 - 1.6 * 20);
  const g = yalinAlan('kiris', r, tur, l).g; yakin(g.Msol, 130, 1e-3); yakin(g.Msolp, 15, 1e-3); yakin(g.Mac, 1.4 * 30 + 1.6 * 12, 2e-3); assert.deepEqual([g.MgA, g.MqA, g.MgM, g.MqM], [30, 12, 50, 20]);
});
test('çatlamış kesit: tek donatılı dikdörtgende kapalı çözüm, tabla sınırda dikdörtgene döner', () => {
  const b = 300, d = 450, As = 1000, n = 7, k = kesitI({ b, h: 500, d, As }, n), x = (-n * As + Math.sqrt((n * As) ** 2 + 2 * b * n * As * d)) / b;
  yakin(k.x, x, 1e-6); yakin(k.Icr, b * x ** 3 / 3 + n * As * (d - x) ** 2, 1e-6); yakin(k.Ic, b * 500 ** 3 / 12);
  yakin(kesitI({ b, bw: 300, hf: 120, h: 500, d, As }, n).Icr, k.Icr, 1e-6);
});
test('etkili eylemsizlik: çatlama altında brüt, çok büyük momentte çatlamış kesit', () => {
  for (const kk of ['tr', 'aci']) { assert.equal(etkiliI(kk, 10, 20, 100, 30), 100); yakin(etkiliI(kk, 1e6, 20, 100, 30), 30, 1e-3); let o = 100; for (let M = 15; M < 200; M += 5) { const x = etkiliI(kk, M, 20, 100, 30); assert.ok(x <= o + 1e-9 && x >= 30); o = x; } }
  yakin(etkiliI('tr', 40, 20, 100, 30), 0.125 * 100 + 0.875 * 30); yakin(etkiliI('aci', 40, 20, 100, 30), 30 / (1 - (1 / 3) ** 2 * 0.7));
});
test('plak katsayısı: Timoshenko çizelgeleri (w·ℓ⁴/D)', () => {
  for (const [or, k, u, ref] of [[1, [0, 0], [0, 0], 0.00406], [2, [0, 0], [0, 0], 0.01013], [1, [1, 1], [1, 1], 0.00126], [1.5, [1, 1], [1, 1], 0.0022], [1, [1, 1], [0, 0], 0.00192], [1, [1, 0], [0, 0], 0.0028]]) yakin(plakKatsayi(or, k, u), ref, 0.03, or + '');
});
test('Eurocode sehimi: sünme sıfır ve çatlamamışken elastik çözüm', () => {
  const a = AY.ec, m = malzeme(a), L = 5000, w = 5, r = sehimHesap(a, { L, kq: 0, kr: 0.125, ro2: 0, fi: 0, ecs: 0, uc: [], m: { b: 300, h: 500, d: 450, As: 1e-3 }, etki: () => ({ M: w * L * L / 8e6, Mu: [] }), sehimI: EI => 5 * w * L ** 4 / 384 / EI });
  assert.equal(r.z, 0); yakin(r.dT, 5 * w * L ** 4 / 384 / (m.Ec * 300 * 500 ** 3 / 12), 1e-4);
});
test('sehim satırları: yük yoksa eksik, yük girilince hesap; gerekmeyen kirişte hesap istenmez', () => {
  for (const k of ['tr', 'aci', 'ec']) {
    const ince = k === 'ec' ? { ln: 1800, h: 45 } : { ln: 900, h: 45 }, yok = bul(kiris(k, ince), /^Sehim$/); assert.deepEqual(yok.map(x => !!x.eksik), [true], k);
    const var_ = bul(kiris(k, { ...ince, sg: 20, sq: 10 }), /sehim/i).filter(x => x.durum !== 'bilgi'); assert.ok(var_.length >= 1 && var_.every(x => x.deger > 0 && x.sinir > 0 && !x.eksik), k);
    const kalin = bul(kiris(k, { ln: 300, h: 60 }), /^Sehim/); assert.ok(kalin.every(x => x.durum === 'uygun'), k + ' ' + kalin.map(x => x.durum));
    const ikisi = bul(kiris(k, { ln: 500, h: 60, sg: 20, sq: 10 }), /^Sehim$/); assert.deepEqual(ikisi.map(x => x.durum), ['bilgi'], k);
  }
});
test('burulma: küçük Td ihmal, uygunlukta azaltılmış Td, denge burulmasında Td ile doğru orantılı', () => {
  for (const k of ['tr', 'aci']) assert.ok(bul(kiris(k, { Td: 2 }), /^Burulma$/)[0].durum === 'uygun' && bul(kiris(k, { Td: 2 }), /boyuna/).length === 0, k);
  for (const k of ['tr', 'aci', 'ec']) { const s = T => bul(kiris(k, { Td: T, kol: '2' }), /Burulma boyuna donatısı, gövde/)[0].sinir; yakin(s(80) / s(40), 2, k === 'ec' ? 0.2 : 1e-6, k); }
  const m = malzeme(AY.tr), g = yeniG('kiris', AY.tr), b = g.bw * 10, h = g.h * 10, Tcr = 1.35 * m.fctd * b * b * h / 3, ez = bul(kiris('tr', { Td: 200, bur: 'uygunluk' }), /gövde ezilmesi/)[0], ez0 = bul(kiris('tr', { Td: Tcr / 1e6, bur: 'denge' }), /gövde ezilmesi/)[0]; yakin(ez.deger, ez0.deger, 1e-6);
  assert.ok(!kiris('tr', { Td: '' }).some(x => /urulma/.test(x.ad)));
  for (const k of ['tr', 'aci', 'ec']) assert.ok(bul(kiris(k, { Td: 30, Vd: '', VD: '', pd: 0 }), /urulma/).length > 0, k);
});
test('örnek bina: sehimi hesaplanan kirişlerin hepsi uygun, hesapsız uyarı kalmaz', () => {
  const l = [...projeHesap(bina()).H.values()].flatMap(h => h.liste || []).filter(x => /sehim/i.test(x.ad)); assert.ok(l.filter(x => x.deger > 0).length >= 18); assert.ok(l.every(x => x.durum === 'uygun'));
});
