/* Çatlak genişliği: bağıntılar elle, sınırlar, ayrıca hesap istenmeyen durumlar, yük girilmemiş kiriş, hattan gelen mesnet momentleri */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catlakHesap, catlakSatir, muafTr, muafEc, ORTAM } from '../src/motor/catlak.js';
import { kesitI, sehimHesap } from '../src/motor/sehim.js';
import { hesapla, yeniG, TIP } from '../src/motor/eleman.js';
import { alanlar } from '../src/motor/alan.js';
import { bos, yukle } from '../src/motor/proje.js';
import { malzeme } from '../src/motor/malzeme.js';
import { hatCoz, hatYaz, hatBos, acBos, mesBos } from '../src/motor/hat.js';

const AY = { tr: bos('tr').ayar, aci: bos('aci').ayar, ec: bos('ec').ayar }, yakin = (a, b, m, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1e-3, Math.abs(b)), `${m}: ${a} / ${b}`);
const K = { b: 300, h: 600, d: 550, As: 4 * Math.PI * 100, cap: 20, fi: 20, ara: 70, cc: 38 };
const gerilme = (n, M) => { const a = K.b / 2, b = n * K.As, c = -b * K.d, x = (-b + Math.sqrt(b * b - 4 * a * c)) / 2 / a; return { x, f: M * 1e6 / K.As / (K.d - x / 3) }; };
const bul = (r, a) => r.liste.filter(x => x.ad.startsWith(a)), hes = (tip, kk, g, ek = {}) => { const a = { ...AY[kk], ...ek }, e = { id: 'x', tip, ad: 'X', benzer: 1, g: { ...yeniG(tip, a), ...g } }; return hesapla(e, a, [e]); };

test('üç yönetmeliğin bağıntısı elle bulunan değeri verir', () => {
  const M = 120, t = malzeme(AY.tr), e = malzeme(AY.ec), c = malzeme(AY.aci); let r = catlakHesap(AY.tr, K, M), q = gerilme(t.Es / t.Ec, M);
  yakin(r.ss, q.f, 'TS σs', 1e-6); yakin(r.w, 1.3 * Math.cbrt(2 * 50 * 300 / 4 * 48) * q.f * 1e-5, 'TS 500 Denk. 13.5');
  r = catlakHesap(AY.ec, K, M, { fi: 2 }); q = gerilme(e.Es * 3 / e.Ec, M); yakin(r.ss, q.f, 'EC σs'); const hc = Math.min(125, (600 - q.x) / 3, 300), ro = K.As / (300 * hc), sr = 3.4 * 38 + 0.425 * 0.4 * 20 / ro; yakin(r.sr, sr, '7.11'); yakin(r.w, sr * Math.max((q.f - 0.4 * e.fctm / ro * (1 + e.Es / e.Ec * ro)) / e.Es, 0.6 * q.f / e.Es), '7.8');
  r = catlakHesap(AY.ec, { ...K, ara: 400 }, M, { fi: 2 }); yakin(r.sr, 1.3 * (600 - q.x), '7.14, seyrek çubuk');
  r = catlakHesap(AY.aci, K, M); q = gerilme(c.Es / c.Ec, M); yakin(r.w, 2 * q.f / c.Es * (600 - q.x) / (550 - q.x) * Math.hypot(48, 35), 'Frosch');
});
test('sünmeli çatlamış kesitin gerilmesi brüt ataletle sınırlanmaz', () => {
  const s = { b: 300, h: 550, d: 500, As: 1963 }, n = 24.1, k = kesitI(s, n); assert.ok(k.Ikes > k.Ic && k.Icr === k.Ic); yakin(n * 150e6 * (500 - k.x) / k.Ikes, 150e6 / 1963 / (500 - k.x / 3), 'M / (As·z)', 1e-6);
  const r = sehimHesap({ ...AY.ec, beton: 'C25' }, { L: 7000, kq: 0.2, kr: 0, ro2: 0, fi: 2.8, ecs: 0, uc: [], m: s, etki: (g, q) => ({ M: (21 * g + 17.5 * q) * 49 / 8, Mu: [] }), sehimI: (EI, g, q) => 5 * (21 * g + 17.5 * q) * 7000 ** 4 / 384 / EI }); assert.ok(r.Icr > k.Ic && r.Icr < r.Ic, 'çatlamış kesit, donatılı brüt kesitten küçük');
});
test('sınırlar ortama göre; ayrıca hesap istenmeyen durumda bilgi, istenende uygunsuz', () => {
  const s = { ...K, ara: 70 }, w = (kk, ort, ek) => catlakSatir(AY[kk], [{ ad: 'açıklık', s, G: 150, Q: 0 }], { ort, kq: 0.3, ...ek })[0];
  assert.deepEqual(ORTAM.map(([o]) => w('tr', o).sinir), [0.4, 0.3, 0.2, 0.1]); assert.deepEqual(ORTAM.map(([o]) => w('ec', o).sinir), [0.4, 0.3, 0.3, 0.3]);
  assert.equal(w('tr', 'zarar', { muaf: muafTr('zarar') }).durum, 'uygunsuz'); const b = w('tr', 'acik', { muaf: muafTr('acik') }); assert.equal(b.durum, 'bilgi'); assert.match(b.metin || b.deger, /200 mm/); assert.equal(muafTr('acik')({ ara: 210 }), ''); assert.ok(muafEc(20)() && !muafEc(21)());
  const a = w('aci', 'ic'); assert.equal(a.durum, 'bilgi'); assert.equal(catlakSatir(AY.tr, [{ ad: 'x', s: { ...s, As: 0 }, G: 10, Q: 0 }]).length, 0);
});
test('varsayılan elemanlarda satır var; ortam alanı ACI formunda yok', () => {
  for (const tip of ['doseme', 'balkon', 'merdiven', 'asmolen', 'istinat']) for (const kk of ['tr', 'aci', 'ec']) { const l = bul(hes(tip, kk, {}), 'Çatlak genişliği'); assert.ok(l.length, tip + kk); assert.ok(l.every(x => x.durum !== 'uygunsuz'), tip + kk); if (kk === 'aci') assert.equal(l.length, 1); }
  const var_ = (tip, kk) => alanlar({ id: 'x', tip, ad: 'X', g: yeniG(tip, AY[kk]) }, TIP[tip].mod, AY[kk], []).flatMap(x => x[1]).some(a => a.k === 'ort');
  for (const tip of ['kiris', 'doseme', 'balkon', 'merdiven', 'asmolen', 'istinat']) assert.deepEqual(['tr', 'aci', 'ec'].map(k => var_(tip, k)), [true, false, true], tip);
});
test('kiriş: yük yoksa TS 500 yaklaşık gerilme, Eurocode eksik bilgi; yük varsa üç bölge', () => {
  let l = bul(hes('kiris', 'tr', {}), 'Çatlak genişliği'); assert.equal(l.length, 3); assert.ok(l.every(x => /13\.3\.2/.test(x.not))); const f = 0.7 * malzeme(AY.tr).fyd; assert.ok(l[0].hesap.includes(`σs = ${Math.round(f)} MPa`));
  l = bul(hes('kiris', 'ec', {}), 'Çatlak genişliği'); assert.deepEqual([l.length, l[0].durum], [1, 'bilgi']); assert.ok(bul(hes('kiris', 'ec', { ort: 'acik' }), 'Çatlak genişliği')[0].eksik);
  const g = { MgA: 60, MqA: 20, MgM: 70, MqM: 25 }; l = bul(hes('kiris', 'tr', g), 'Çatlak genişliği'); assert.match(l[0].hesap, /M = 80 kNm/); assert.match(l[1].hesap, /M = 95 kNm/); assert.match(l[2].hesap, /M = 95 kNm/);
  l = bul(hes('kiris', 'tr', { ...g, Mg1: 40, Mq1: 10, Mg2: 100, Mq2: 40 }), 'Çatlak genişliği'); assert.match(l[1].hesap, /M = 50 kNm/); assert.match(l[2].hesap, /M = 140 kNm/); assert.ok(l[2].deger > l[1].deger);
  l = bul(hes('kiris', 'ec', { ...g, kq: 0.3 }), 'Çatlak genişliği'); assert.match(l[0].hesap, /M = 66 kNm/); // G + 0,3·Q
  const a0 = hes('kiris', 'aci', {}).liste.find(x => x.madde.endsWith('24.3.2')), a1 = hes('kiris', 'aci', g).liste.find(x => x.madde.endsWith('24.3.2')); assert.ok(a1.sinir >= a0.sinir);
});
test('hattan kirişe iki mesnedin katsayısız momenti ayrı ayrı yazılır; eski proje açılır', () => {
  const D = bos('tr'), k = (id, ad) => ({ id, tip: 'kiris', ad, benzer: 1, g: yeniG('kiris', D.ayar) }); D.elemanlar = [k('a', 'K1'), k('b', 'K2')];
  const h = { ...hatBos('tr', 2), id: 'h1', ad: 'A', ac: [{ ...acBos(), el: 'a', g: 20, q: 8 }, { ...acBos(), el: 'b', g: 30, q: 10 }], mes: [0, 1, 2].map(() => mesBos('kolon')) }, c = hatCoz(h, D), l = hatYaz(h, D, c); D.elemanlar.forEach(e => Object.assign(e.g, l.find(r => r.id === e.id).g));
  const [a, b] = D.elemanlar.map(e => e.g); yakin(+a.Mg2, -c.acik[0].sag.g, 'sağ mesnet G', 0.01); yakin(+b.Mg1, -c.acik[1].sol.g, 'sol mesnet G', 0.01); yakin(+b.Mq1, -c.acik[1].sol.q, 'sol mesnet Q', 0.02);
  const E = JSON.parse(JSON.stringify(D)); for (const e of E.elemanlar) for (const q of ['ort', 'Mg1', 'Mq1', 'Mg2', 'Mq2']) delete e.g[q]; const Y = yukle(E); assert.equal(Y.elemanlar[0].g.ort, 'ic'); assert.ok(hesapla(Y.elemanlar[0], Y.ayar, Y.elemanlar).liste.length);
});
