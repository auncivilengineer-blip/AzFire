/* Üç boyutlu çözümün deprem hesabına yazdığı alanlar, toplu donatı önerisinin sırası ve uyarıların birleştirilmesi */
import test from 'node:test';
import assert from 'node:assert/strict';
import { varsayilanDeprem, depremHesap, SISTEM } from '../src/motor/deprem.js';
import { depremYon, denetleVeri, varsayilan } from '../src/motor/sismik.js';
import { katBirles } from '../src/motor/tasiyici/geometri.js';
import { satirHal, aktarimHazirla, aktar } from '../src/motor/tasiyici/aktar.js';
import { onerAsama, onerBozulan, onerYaz } from '../src/ui/binaOner.js';
import { oner, ONER_CAP } from '../src/motor/oner.js';
import { binaCoz } from '../src/motor/tasiyici/analiz.js';
import { bina as ornekBina } from '../src/motor/bina.js';
import { bos } from '../src/motor/proje.js';
import { projeHesap, yeniG } from '../src/motor/eleman.js';

const kopya = o => JSON.parse(JSON.stringify(o)), d0 = o => ({ ...kopya(varsayilanDeprem), ...o }), D0 = o => ({ ...kopya(varsayilan), ...o });
const bul = (l, s) => l.find(x => x.ad.startsWith(s)), yak = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const ayar = { ...bos().ayar };

test('perde payı ΣMDEV: %40 ile %75 arası uygun, dışı uygun değil, boşsa yalnız hatırlatma', () => {
  const r = md => bul(depremHesap(d0({ md })).liste, 'Perde payı');
  assert.equal(r('').durum, 'bilgi'); assert.equal(r(60).durum, 'uygun'); assert.equal(r(80).durum, 'uygunsuz'); assert.ok(r(80).metin.includes('A13'));
  /* %40 ve altı: izin verilen yükseklik sınıfı bir artar; altı katlı bina BYS = 6, sınır 3 */
  const h = depremHesap(d0({ md: 30 })); assert.equal(bul(h.liste, 'Perde payı').durum, h.bys >= SISTEM.A15.bys + 1 ? 'uygun' : 'uygunsuz');
});
test('karma ve sınırlı sistemde perdeler en az %75 karşılar', () => {
  const r = (sistem, md) => bul(depremHesap(d0({ sistem, md })).liste, 'Perde payı');
  assert.equal(r('A33', 70).durum, 'uygunsuz'); assert.equal(r('A33', 80).durum, 'uygun'); assert.equal(r('A33', 80).madde, 'TBDY 4.3.4.7');
  assert.equal(r('A22', 70).madde, 'TBDY 4.3.4.6');
});
test('yalnız perdeli sistemde tek perdeye çok pay düşerse R beşte bir azalır', () => {
  const s = { sistem: 'A13', SS: 1.5, S1: 0.4 }, iyi = depremHesap(d0({ ...s, mt: 30, mk: 20 })), kotu = depremHesap(d0({ ...s, mt: 40, mk: 20 })), kenar = depremHesap(d0({ ...s, mt: 30, mk: 10 })), yok = depremHesap(d0(s));
  assert.ok(+iyi.dts[0] <= 2); yak(iyi.R, 6); yak(yok.R, 6); yak(kotu.R, 4.8); yak(kenar.R, 4.8); assert.equal(bul(kotu.liste, 'Perde dağılımı').durum, 'uyari'); assert.equal(bul(iyi.liste, 'Perde dağılımı').durum, 'uygun');
  yak(kotu.SaR / iyi.SaR, 6 / 4.8, 1e-6);
});
test('R katsayısı rk ile azalır, 1’i geçemez', () => { yak(depremHesap(d0({ rk: 0.5 })).R, 3.5); yak(depremHesap(d0({ rk: 2 })).R, 7); yak(depremHesap(d0({ rk: '' })).R, 7); });
test('hesap periyodu iki doğrultuda ayrı ayrı 1,4·TpA ile sınırlanır', () => {
  const y = depremYon(D0({ Tp: 0.5, TpY: 9 }), ayar); yak(y.x.Tp, 0.5); yak(y.y.Tp, 1.4 * y.y.TpA);
});
test('iki doğrultuda ayrı taşıyıcı sistem ve perde payı', () => {
  const y = depremYon(D0({ sistemY: 'A13', md: 60, mdY: 90 }), ayar); assert.ok(y.y); assert.equal(y.x.R, 7); assert.equal(y.y.R, 6);
  assert.equal(bul(y.liste, 'Perde payı').ad, 'Perde payı, X yönü');
  assert.equal(depremYon(D0({ sistemY: '' }), ayar).y, null); assert.equal(denetleVeri(D0({ sistemY: 'yok' })).sistemY, ''); assert.equal(denetleVeri(D0({ yontem: 'baska' })).yontem, '');
});
test('mod birleştirmede eşdeğer yük yönteminin koşulu aranmaz, Dbi uygulanmaz', () => {
  const k = kopya(varsayilanDeprem.katlar).map((q, i) => ({ ...q, d: 3 * (i + 1), d2: 3 * (i + 1), eb: 1.3 })), e = depremHesap(d0({ katlar: k })), m = depremHesap(d0({ katlar: k, yontem: 'modal' }));
  assert.ok(bul(e.liste, 'Eşdeğer deprem yükü')); assert.ok(!bul(m.liste, 'Eşdeğer deprem yükü')); assert.ok(bul(m.liste, 'Mod birleştirme')); assert.equal(bul(m.liste, 'A1 burulma').durum, 'bilgi'); yak(e.kat[0].eta, 1.3); yak(e.kat[0].Dbi, (1.3 / 1.2) ** 2);
});
test('burulma katsayısı eb verilmezse iki kenardan, verilirse doğrudan alınır', () => {
  const k = kopya(varsayilanDeprem.katlar).map((q, i) => ({ ...q, d: 4 * (i + 1), d2: 2 * (i + 1) })); yak(depremHesap(d0({ katlar: k })).kat[0].eta, 4 / 3, 1e-9); k[0].eb = 1.1; yak(depremHesap(d0({ katlar: k })).kat[0].eta, 1.1);
});

test('toplu öneri sırası: kiriş, kolon ve taban perdesi, üst perde, temel', () => {
  const e = (id, tip, g = {}) => ({ id, tip, g }), a = onerAsama([e(1, 'temel'), e(2, 'perde', { taban: 3 }), e(3, 'perde'), e(4, 'kolon'), e(5, 'kiris'), e(6, 'doseme'), e(7, 'dugum')]);
  assert.equal(a.length, 4); assert.deepEqual(a[0].map(x => x.id).sort(), [5, 6]); assert.deepEqual(a[1].map(x => x.id), [3, 4]); assert.deepEqual(a[2].map(x => x.id), [2]); assert.ok(a[3].some(x => x.id === 1)); assert.ok(!a.flat().some(x => x.id === 7));
});
test('bağlı elemanın yeni donatısı yüzünden bozulan eleman yeniden aranır, baştan uygun olmayan aranmaz', () => {
  const l = [1, 2, 3, 4].map(id => ({ id, tip: 'kolon', g: {} })), H = o => ({ H: new Map(Object.entries(o).map(([k, v]) => [+k, { sonuc: { sonuc: v } }])) });
  const once = H({ 1: 'uygun', 2: 'uygunsuz', 3: 'uygun', 4: 'uygunsuz' }), P = H({ 1: 'uygunsuz', 2: 'uygunsuz', 3: 'uygun', 4: 'uygunsuz' });
  assert.deepEqual(onerBozulan(once, P, l, new Map([[4, { sonra: { d: 'uygun' } }]])).map(e => e.id), [1, 4]);
  assert.deepEqual(onerBozulan(once, P, l, new Map([[1, { bozuldu: true, sonra: { d: 'uygun' } }], [4, { sonra: { d: 'uygunsuz' } }]])), []);
});
test('öneri yalnız ilgili elemanın verisini değiştirir', () => { const D = { a: 1, elemanlar: [{ id: 1, g: { n: 1 } }, { id: 2, g: { n: 2 } }] }, Y = onerYaz(D, new Map([[2, { g: { n: 5 } }]])); assert.equal(Y.elemanlar[0], D.elemanlar[0]); assert.equal(Y.elemanlar[1].g.n, 5); assert.equal(D.elemanlar[1].g.n, 2); assert.equal(onerYaz(D, new Map()), D); });

test('aynı uyarı katlar boyunca tek satırda toplanır', () => {
  const B = { kat: ['Zemin', '1. kat', '2. kat', '3. kat'].map(ad => ({ ad })) };
  assert.deepEqual(katBirles(B, ['K3, Zemin: boşta', 'K3, 1. kat: boşta', 'K3, 3. kat: boşta', 'Genel uyarı', 'K4, 2. kat: boşta']), ['K3, Zemin – 1. kat, 3. kat: boşta', 'Genel uyarı', 'K4, 2. kat: boşta']);
});
test('aktarım satırının durumu: yeni, farklı, aynı', () => { const q = { g: { b: 30, h: 50 } }; assert.equal(satirHal(q, null), 'yeni'); assert.equal(satirHal(q, { g: { b: 30, h: 50, n: 4 } }), 'ayni'); assert.equal(satirHal(q, { g: { b: 30, h: 60 } }), 'farkli'); });
test('kirişte alt ve üst donatının birlikte artması gereken öneri bulunur', async () => {
  const D = kopya(ornekBina()), s = binaCoz(D), A = aktarimHazirla(D, s, {}); aktar(D, s, A.liste.filter(q => q.sec), yeniG);
  const P = projeHesap(D), e = D.elemanlar.find(x => x.ad === 'K1-C'); assert.equal(P.H.get(e.id).sonuc.sonuc, 'uygunsuz');
  const r = await oner(e, P.ayar, D.elemanlar, { cap: ONER_CAP, adim: 1, sure: 30000 }); assert.notEqual(r.sonra.sonuc.sonuc, 'uygunsuz'); assert.deepEqual(r.kalan, []);
  for (const k of Object.keys(s.dep.veri)) assert.deepEqual(D.deprem[k], s.dep.veri[k], k);
});
test('öteleme hesabı periyot sınırı ve en küçük taban kesmesi olmadan: TBDY 4.9.1.1, ASCE 7 12.8.6', () => {
  const k = kopya(varsayilanDeprem.katlar).map((q, i) => ({ ...q, d: 3 * (i + 1), d2: 3 * (i + 1) })), o = { Tp: 2, TpY: '', katlar: k }, a = depremHesap(d0(o)), b = depremHesap(d0({ ...o, otS: true }));
  /* Tp sınırlanır, öteleme kuvveti sınırsız periyotla bulunur; dağılım aynı kalır */
  yak(a.Tp, 1.4 * a.TpA); assert.equal(a.Tu, 2); yak(a.Vo, a.W * a.sp.Sae(2) / 7); yak(a.Fo[3] / a.kat[3].F, a.Vo / a.Vt); assert.equal(a.Vt, b.Vt);
  /* θ = Δ·w/(V·h): küçük kuvvetten gelen yerdeğiştirme küçük kuvvete bölünür */
  yak(b.kat[0].teta / a.kat[0].teta, a.Vt / a.Vo); assert.equal(bul(a.liste, 'Öteleme hesabındaki').durum, 'bilgi'); assert.equal(bul(depremHesap(d0({ ...o, Tp: 0.5 })).liste, 'Öteleme hesabındaki'), undefined);
  /* ASCE 7: (12.8-5) düşer, S1 ≥ 0,6 ise (12.8-6) kalır */
  const u = f => depremYon(D0({ katlar: k, Tp: 9, TpY: '', uSis: 'C5', ...f }), { yonetmelik: 'aci' }).x, p = u({}), s = u({ uS1: 0.7 }); assert.ok(p.Vo < p.Vt); yak(p.Vo, p.W * p.sp.SD1 * p.sp.TL / 81 / p.RI * 1.5, 1e-6); yak(s.Vo, s.W * 0.5 * 0.7 / s.RI, 1e-6);
});
