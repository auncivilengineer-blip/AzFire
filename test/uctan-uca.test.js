/* Baştan sona bir proje: plan → çözüm → birleşimler → eleman denetimi.
   Beklenen değerler AzFire'dan alınmadı. Aynı binalar Python'da ayrı yazılmış bir programla çözüldü (12×12 çubuk çerçeve, perde için ayrı kabuk eleman;
   birleşimler, zarflar ve lif kesit dayanımı da orada hesaplandı). Taban kesmelerinin ACI ve Eurocode değerleri elle hesaptır. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bos } from '../src/motor/proje.js';
import { birlesimAyar } from '../src/motor/birlesim.js';
import { hazirKur, sistemUydur, KURULUS } from '../src/motor/tasiyici/kur.js';
import { binaCoz } from '../src/motor/tasiyici/analiz.js';
import { aktarimHazirla, aktar, satirHal } from '../src/motor/tasiyici/aktar.js';
import { yeniG, hesapla } from '../src/motor/eleman.js';

const yak = (a, b, t, ad) => assert.ok(Math.abs(a - b) <= t * Math.abs(b), `${ad}: ${a} ≠ ${b}`);
const CERCEVE = { ax: '4 6 5', ay: '5 4', kat: 4, kb: 50, kh: 50, bw: 30, bh: 55 }, PERDE = { ax: '5 6 5', ay: '5 5 4', kat: 6, perde: 'kenar', kb: 50, kh: 50, bh: 50, tp: 25 };
const kur = (o, y = 'tr') => {
  const D = bos(y); D.bina = hazirKur({ ...KURULUS, ...o }, y); Object.assign(D.deprem, { SS: 0.9, S1: 0.25, zemin: 'ZC', bks: 3, sistem: 'A11' }); Object.assign(D.deprem, sistemUydur(D.bina, D.deprem, D.ayar, y)); for (const p of D.bina.poz) if (p.tip === 'kiris') p.g = 3.5;
  const s = binaCoz(D); assert.deepEqual(s.hata, []); aktar(D, s, aktarimHazirla(D, s).liste.filter(q => q.sec), yeniG);
  const el = ad => D.elemanlar.find(e => e.ad === ad), sat = (ad, m) => { const q = hesapla(el(ad), D.ayar, D.elemanlar).liste.find(q => q.ad.includes(m)); assert.ok(q, `${ad}: ${m} satırı yok`); return q; }; return { D, s, el, sat };
};

test('çerçeveli proje: periyot, taban kesmesi, zarflar ve dayanımlar ayrı yazılmış programla aynı', () => {
  const { s, el, sat } = kur(CERCEVE); yak(s.Tx, 0.6317, 2e-4, 'Tx'); yak(s.Ty, 0.6402, 2e-4, 'Ty'); yak(s.dep.Vx, 457.3, 2e-4, 'Vx'); yak(s.dep.Vy, 451.2, 2e-4, 'Vy');
  // Kolonlar: N + iki eksenli eğilmede etki ve dayanım, kesme
  for (const [ad, M, Mr, V, Vr] of [['S1-1', 73.48, 330.63, 108.85, 516.3], ['S4-Z', 120.05, 346.4, 144.3, 685.8]]) { const e = sat(ad, 'iki eksenli'), k = sat(ad, 'Kesme, sarılma bölgesi, h'); yak(e.deger, M, 1e-3, ad + ' M'); yak(e.sinir, Mr, 3e-3, ad + ' Mr'); yak(k.deger, V, 1e-3, ad + ' Ve'); yak(k.sinir, Vr, 1e-3, ad + ' Vr'); }
  // Kiriş: uç ve açıklık momentleri, dayanımları, kapasite tasarımı kesmesi
  const g = el('K6-Z').g; for (const [k, v] of Object.entries({ Msol: 99.43, Msag: 107.7, Msolp: 29.03, Msagp: 21.78, Mac: 52.9 })) yak(Number(g[k]), v, 2e-3, 'K6-Z ' + k);
  for (const [m, v] of [['Sol mesnet M (−)', 173.5], ['Sağ mesnet M (−)', 203.9], ['Açıklık M', 150.29], ['Kesme, sarılma', 301.9]]) yak(sat('K6-Z', m).sinir, v, 1e-3, 'K6-Z ' + m); yak(sat('K6-Z', 'Kesme, sarılma').deger, 140.87, 1e-3, 'K6-Z Ve');
});

test('perdeli proje: ayrı yazılmış kabuk çözümüyle aynı; perdede eğilme ve kesme', () => {
  const { s, sat } = kur(PERDE); yak(s.Tx, 0.4664, 5e-4, 'Tx'); yak(s.Ty, 0.5548, 5e-4, 'Ty'); yak(s.dep.Vx, 1674, 1e-3, 'Vx'); yak(s.dep.Vy, 1407, 1e-3, 'Vy');
  for (const [ad, M, Mr, V] of [['P1-Z', 9417, 9670, 2251.3], ['P2-Z', 6892, 7208, 1759.1]]) { const e = sat(ad, 'Eksenel kuvvet + eğilme'); yak(e.deger, M, 1e-3, ad + ' M'); yak(e.sinir, Mr, 8e-3, ad + ' Mr'); yak(sat(ad, 'Kesme dayanımı').deger, V, 3e-3, ad + ' Ve'); }
});

test('aynı bina ACI ve Eurocode ile: taban kesmesi elle, kolon dayanımı ayrı lif hesabıyla aynı', () => {
  // ASCE 7: SDS = 2/3·1,02·1,2 = 0,816; R = 8; V = 0,102·W. Ta = 0,0466·12,5^0,9, Cu = 1,4
  const a = kur(CERCEVE, 'aci'); yak(a.s.dep.Vx, 0.102 * a.s.kutle.reduce((t, k) => t + k.w, 0), 1e-6, 'ASCE V'); yak(a.s.dep.TpX, 1.4 * 0.0466 * 12.5 ** 0.9, 1e-6, 'CuTa');
  // EN 1998-1: q = 3·1,3; Sd = 0,25·1,2·2,5/3,9·0,5/T, λ = 0,85
  const e = kur(CERCEVE, 'ec'); yak(e.s.dep.Vx, 0.25 * 1.2 * 2.5 / 3.9 * 0.5 / e.s.Tx * 0.85 * e.s.kutle.reduce((t, k) => t + k.w, 0), 1e-6, 'EC8 Fb');
  for (const [x, ad, Mr] of [[a, 'S1-Z', 289.5], [a, 'S4-Z', 336.7], [e, 'S2-Z', 390.6], [e, 'S4-Z', 413.1]]) yak(x.sat(ad, 'iki eksenli').sinir, Mr, 3e-3, ad + ' Mr');
});

test('Deprem sayfası boşken yazılan kuvvetler, sayfa dolduktan sonrakiyle aynı', () => {
  // ASCE 7 12.3.4: SDC D'de ρ = 1,3; kategori SS, S1 ve zeminden gelir, katların girilmiş olması gerekmez
  const A = bos('aci'); A.deprem.katlar = []; assert.equal(birlesimAyar(A).ro, 1.3); A.deprem.uRo = '1'; assert.equal(birlesimAyar(A).ro, 1); Object.assign(A.deprem, { uSs: 0.1, uS1: 0.04, uRo: 1.3 }); assert.deepEqual([birlesimAyar(A).ro, birlesimAyar(A).ikiYon], [1, false]);
  for (const y of ['tr', 'aci', 'ec']) {
    const D = bos(y); D.deprem.katlar = []; D.bina = hazirKur({ ...KURULUS, kat: 3, perde: 'kenar' }, y); Object.assign(D.deprem, sistemUydur(D.bina, D.deprem, D.ayar, y)); aktar(D, binaCoz(D), aktarimHazirla(D, binaCoz(D)).liste.filter(q => q.sec), yeniG); assert.ok(D.deprem.katlar.length === 3);
    const l = aktarimHazirla(D, binaCoz(D)).liste.filter(q => q.sec); assert.ok(l.length > 20); for (const q of l) assert.equal(satirHal(q, D.elemanlar.find(e => e.id === q.el)), 'ayni', `${y} ${q.ad}`);
  }
});
