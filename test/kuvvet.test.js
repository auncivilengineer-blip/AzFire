/* İç kuvvet tablosu: ETABS, SAP2000 ve şablon biçimleri */
import test from 'node:test';
import assert from 'node:assert/strict';
import { metniAyir } from '../src/motor/cekirdek.js';
import * as K from '../src/motor/kuvvet.js';
import { ornek } from '../src/motor/proje.js';

const oku = (t, ek = {}) => { const s = metniAyir(t), o = { ...K.kuvvetOner(s), ...ek }; return { o, ...K.kuvvetSatir(s, o) }; };
const ETABS = ['Story\tColumn\tUnique Name\tOutput Case\tCase Type\tStep Type\tStation\tP\tV2\tV3\tT\tM2\tM3', '\t\t\t\t\t\tm\tkN\tkN\tkN\tkN-m\tkN-m\tkN-m',
  'Story1\tC1\t12\tDead\tLinStatic\t\t0\t-900\t5\t3\t0\t4\t6', 'Story1\tC1\t12\tDead\tLinStatic\t\t2.5\t-885\t5\t3\t0\t-3.5\t-6.5',
  'Story1\tC1\t12\tG+Q+Ex\tCombination\tMax\t0\t-1500.5\t80\t20\t0\t35\t210', 'Story1\tC1\t12\tG+Q+Ex\tCombination\tMax\t2.5\t-1485\t80\t20\t0\t-40\t-150',
  'Story2\tC1\t13\tG+Q+Ex\tCombination\tMax\t0\t-1000\t60\t10\t0\t20\t90'].join('\n');

test('ETABS kolon tablosu: sütunlar, birim satırı, basınç işareti ve yükleme türü', () => {
  const r = oku(ETABS); assert.deepEqual(r.o.harita.filter(Boolean), ['kat', 'el', 'no', 'ad', 'tur', 'adim', 'kon', 'N', 'Va', 'Vb', 'T', 'Mb', 'Ma']);
  assert.equal(r.o.basinc, -1); assert.equal(r.o.F, 'kN'); assert.equal(r.o.M, 'kNm'); assert.equal(r.satir.length, 5); assert.equal(r.atlanan.length, 0);
  assert.deepEqual(K.birlesimler(r.satir).map(b => [b.ad, b.al, b.E]), [['Dead', false, false], ['G+Q+Ex', true, true]]);
  const el = [{ id: 'e1', tip: 'kolon', ad: 'Story1-C1' }, { id: 'e2', tip: 'kolon', ad: 'C1' }, { id: 'e3', tip: 'kolon', ad: '13' }, { id: 'e4', tip: 'doseme', ad: 'C1' }];
  assert.deepEqual(K.eslestir(el, r.satir).map(x => x.kaynak), ['Story1 / C1', '', 'Story2 / C1']); // "C1" iki katta var: seçim kullanıcıya kalır
  const s = r.satir.filter(x => K.kaynakAd(x) === 'Story1 / C1' && x.yuk !== 'Dead'), a = K.kuvvetAlan('kolon', s).g;
  assert.deepEqual(a.yukler, [{ ad: 'G+Q+Ex Max', N: 1500.5, Mb: 35, Mh: 210, Vb: 20, Vh: 80, E: true }, { ad: 'G+Q+Ex Max', N: 1485, Mb: 40, Mh: 150, Vb: 20, Vh: 80, E: true }]); assert.equal(a.Ndm, 1500.5);
  const c = K.kuvvetAlan('kolon', s, { cevir: true }).g.yukler[0]; assert.deepEqual([c.Mb, c.Mh, c.Vb, c.Vh], [210, 35, 80, 20]);
});
test('kiriş: kesitlerden mesnet ve açıklık zarfı, moment işareti kendiliğinden', () => {
  const t = s => ['Frame;Station;OutputCase;P;V2;V3;T;M2;M3', ...[['1,4G+1,6Q', 0, -120, -95], ['1,4G+1,6Q', 2.5, 0, 80], ['1,4G+1,6Q', 5, 118, -90], ['0,9G+Ex', 0, 60, 40], ['0,9G+Ex', 2.5, 50, 10], ['0,9G+Ex', 5, 70, -140], ['0,9G-Ex', 0, -75, -150], ['0,9G-Ex', 2.5, 50, 12], ['0,9G-Ex', 5, 60, 30]].map(([c, x, v, m]) => ['K1', x, c, 0, v, 0, 0, 0, m * s].join(';'))].join('\n');
  for (const s of [1, -1]) assert.deepEqual(K.kuvvetAlan('kiris', oku(t(s)).satir).g, { Msol: 150, Msolp: 40, Mac: 80, Msag: 140, Msagp: 30, Vd: 120, Td: 0 });
});
test('birim çevirme, mesnet tepkileri ve şablonun geri okunması', () => {
  const r = oku('Joint\tOutputCase\tFX (tonf)\tFY (tonf)\tFZ (tonf)\tMX (tonf-m)\tMY (tonf-m)\n7\t0,9G+Ex\t1\t2\t100\t3\t4'), y = K.kuvvetAlan('temel', r.satir).g.yukler[0];
  assert.equal(r.o.F, 'tf'); assert.equal(r.o.M, 'tfm'); assert.deepEqual(y, { ad: '0,9G+Ex', N: 980.7, Mx: 39.2, My: 29.4, Vx: 9.8, Vy: 19.6, kg: 0.9 });
  const k = oku('Column\tCombo\tP\tV2\tM3\n\t\tkip\tkip\tkip-ft\nC1\tEQX\t-100\t10\t50').satir[0]; assert.ok(Math.abs(k.N - 444.82) < 0.01 && Math.abs(k.Ma - 67.79) < 0.01 && k.E);
  const D = ornek(), t = K.kuvvetSablon(D.elemanlar), s = oku(t.map(x => x.join('\t')).join('\n')), es = K.eslestir(D.elemanlar, s.satir); assert.ok(es.length >= 7 && es.every(x => x.kaynak));
  for (const { id, kaynak } of es) { const e = D.elemanlar.find(x => x.id === id), g = K.kuvvetAlan(e.tip, s.satir.filter(r => K.kaynakAd(r) === kaynak)).g; if (e.tip === 'kiris') for (const q of ['Msol', 'Msag', 'Mac', 'Msolp', 'Msagp', 'Vd']) assert.equal(g[q], +e.g[q] || 0, e.ad + ' ' + q); else assert.deepEqual(g.yukler.map(({ kg, ...x }) => x), e.g.yukler.map(({ kg, tur, ...x }) => x), e.ad); }
});
test('ondalık ayırıcı ve üslü sayılar', () => {
  const t = (a, ...l) => oku(['Column\tCombo\tP\tV2\tM3', ...l.map(x => 'C1\tG\t' + x)].join('\n')).satir.map(r => r[a]);
  assert.deepEqual(t('N', '-885.123\t1\t1', '-1,850.5\t0\t2'), [885.123, 1850.5]); assert.deepEqual(t('N', '-885,123\t1\t1', '-1.850\t0\t2,5'), [885.123, 1850]); assert.deepEqual(t('N', '-885,123\t1\t1'), [885.123]);
  assert.deepEqual(t('Ma', '-10\t0\t-1.137E-13', '-10\t0\t3.5E+02'), [-1.137e-13, 350]);
});
test('deprem birleşimi adından tanınır', () => {
  for (const a of ['G+Q+Ex', '0,9G-Ey', 'EQX', 'DEPREM X', '1.2D+1.0L+1.0E', 'SPECX', 'G+Q+E(x)', 'RSx', '0.9D - 1.0 Ex']) assert.ok(K.depremMi(a), a);
  for (const a of ['1,4G+1,6Q', 'Dead', 'Live', 'DL+LL', 'Rüzgar', 'Wind', 'G+Q', 'Envelope']) assert.ok(!K.depremMi(a), a);
});
