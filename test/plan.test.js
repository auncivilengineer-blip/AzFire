/* Plan düzenleme işlemleri: aks, kat, poz, eleman */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hazirKur, KURULUS } from '../src/motor/tasiyici/kur.js';
import { geometri } from '../src/motor/tasiyici/geometri.js';
import { binaBasla } from '../src/motor/tasiyici/veri.js';
import * as P from '../src/motor/tasiyici/plan.js';

const B0 = () => hazirKur({ ...KURULUS, ax: '5 5', ay: '4 6', kat: 3 });
const temiz = B => { const g = geometri(B); assert.deepEqual(g.hata, []); return g; };

test('aks aralığı değişince elemanlar taşınır, verilen bina bozulmaz', () => {
  const B = B0(), es = JSON.stringify(B), Y = P.aksAralik(B, 'x', 0, 7); assert.equal(JSON.stringify(B), es);
  assert.deepEqual(Y.x.map(a => a.u), [0, 7, 12]); assert.deepEqual([...new Set(Y.kolon.map(c => c.x))].sort((a, b) => a - b), [0, 7, 12]); assert.ok(Y.kiris.every(k => [0, 7, 12].includes(k.x1) && [0, 7, 12].includes(k.x2))); temiz(Y);
  const K = { ...B, kolon: [...B.kolon, { ...B.kolon[0], no: 999, x: 2.5, y: 0 }] }; assert.equal(P.aksAralik(K, 'x', 0, 7).kolon.at(-1).x, 3.5);
});
test('aks ekleme ve silme elemanları yerinden oynatmaz', () => {
  const B = B0(), A = P.aksEkle(B, 'x', 0); assert.deepEqual(A.x.map(a => a.ad + ':' + a.u), ['1:0', "1':2.5", '2:5', '3:10']); assert.deepEqual(A.kolon, B.kolon);
  assert.deepEqual(P.aksEkle(B, 'y').y.at(-1), { ad: 'D', u: 16 }); assert.equal(P.aksSil(A, 'x', 1).x.length, 3);
});
test('kat ekleme ve silme: elemanların kat aralığı ve çatı işareti', () => {
  const B = B0(), A = P.katEkle(B); assert.equal(A.kat.length, 4); assert.deepEqual(A.kat.map(k => k.ad), ['Zemin', '1. kat', '2. kat', '3. kat']); assert.deepEqual(A.kat.map(k => k.cati), [false, false, false, true]); assert.ok(A.kolon.every(c => c.a === 0 && c.u === 3)); assert.equal(new Set(A.kat.map(k => k.gd)).size, 4); assert.equal(new Set(A.kat.map(k => k.gk)).size, 4); temiz(A);
  const O = P.katEkle(P.elDegis(B, [B.kolon[0].no], { u: 0 }), 1); assert.equal(O.kolon[0].u, 0); assert.equal(O.kolon[1].u, 3);
  const S = P.katSil(A, 3); assert.deepEqual(S.kat.map(k => k.cati), [false, false, true]); assert.ok(S.kolon.every(c => c.u === 2)); temiz(S); assert.equal(P.katSil(binaBasla({ kat: 1 }), 0).kat.length, 0); assert.equal(P.katEkle(P.katSil(binaBasla({ kat: 1 }), 0)).kat.length, 1);
});
test('pozlar: ad değişince elemanlar ve kat grubu kesitleri izler', () => {
  let B = P.pozGrup(B0(), 'kolon', 'S1', 'Z'); assert.ok(B.poz.some(p => p.ad === 'S1-Z')); assert.deepEqual(P.altPoz(B, 'kolon', 'S1-Z'), ['S1', 'Z']); assert.equal(P.anaPozlar(B, 'kolon').length, 4);
  B = P.pozDegis(B, 'kolon', 'S1-Z', { h: 60 }); const g = temiz(B), c = g.K.filter(k => k.p === 'S1'); assert.deepEqual([...new Set(c.map(k => `${k.a}-${k.u}:${k.by}`))], ['0-0:0.6', '1-2:0.4']);
  const Y = P.pozAdla(B, 'kolon', 'S1', 'SK'); assert.ok(Y.poz.some(p => p.ad === 'SK-Z')); assert.equal(P.pozSay(Y, 'kolon', 'SK'), 4); assert.equal(P.pozAdla(B, 'kolon', 'S1', 'S2'), null); temiz(Y);
  const [Z, ad] = P.pozYeni(B, 'kolon'); assert.equal(ad, 'S5'); assert.equal(Z.poz.at(-1).b, 40); assert.equal(P.pozSil(B, 'kolon', 'S1').poz.some(p => p.ad === 'S1-Z'), false);
});
test('boş plana çizerek kurulan bina, hazır kurulumla aynı modeli verir', () => {
  let B = binaBasla({ ax: '5 5', ay: '4 6', kat: 3 }); const poz = t => { const [Y, ad] = P.pozYeni(B, t); B = Y; return ad; }, [s, k, d] = [poz('kolon'), poz('kiris'), poz('doseme')];
  for (const x of B.x) for (const y of B.y) B = P.kolonKoy(B, s, x.u, y.u, 0, 2); for (const y of B.y) B = P.cizgiKoy(B, 'kiris', k, 0, y.u, 10, y.u, 0, 2); for (const x of B.x) B = P.cizgiKoy(B, 'kiris', k, x.u, 10, x.u, 0, 0, 2);
  assert.equal(B.kiris.length, 12); let n; [B, n] = P.dosemeDoldur(B, 0, d, 0, 2); assert.equal(n, 4); assert.equal(P.dosemeDoldur(B, 0, d, 0, 2)[1], 0);
  const a = temiz(B), b = temiz(B0()), iz = g => g.kat[1].kirisler.map(o => [o.r.x1, o.r.y1, o.r.x2, o.r.y2].join()).sort(); assert.deepEqual(iz(a), iz(b)); assert.equal(P.kolonKoy(B, s, 5, 4, 0, 2).kolon.length, 9);
});
test('kiriş perdede bölünür, perdenin içinde kalan kiriş kalkar', () => {
  let B = B0(); const n = B.kiris.length; B = P.cizgiKoy(B, 'perde', 'P1', 0, 0, 5, 0, 0, 2); assert.equal(B.kiris.length, n - 1); assert.deepEqual(P.kirisBol(B, 0, 0, 10, 0, 0, 2), [[5, 0, 10, 0]]);
  const C = P.cizgiKoy(binaBasla({ ax: '6', ay: '6', kat: 1 }), 'perde', 'P1', 3, 1, 3, 5, 0, 0); assert.deepEqual(P.kirisBol(C, 0, 3, 6, 3, 0, 0), [[0, 3, 3, 3], [3, 3, 6, 3]]);
});
test('tutunma ve tıklanan eleman', () => {
  const B = B0(); assert.equal(P.tutun(B, 0, 4.9, 4.1, 0.3).ad, 'B-2'); assert.deepEqual([P.tutun(B, 0, 2.52, 4.1, 0.3)].map(q => [q.x, q.y, q.tur])[0], [2.5, 4, 'ustu']); assert.deepEqual([P.tutun(B, 0, 2.52, 1.97, 0.3)].map(q => [q.x, q.y])[0], [2.5, 1.95]);
  assert.equal(P.noktadaki(B, 0, 5, 4, 0.1).tip, 'kolon'); assert.equal(P.noktadaki(B, 0, 2.5, 4.05, 0.1).tip, 'kiris'); assert.equal(P.noktadaki(B, 0, 2.5, 2, 0.1).tip, 'doseme'); assert.equal(P.noktadaki(B, 0, 30, 30, 0.1), null);
  const no = B.doseme[0].no, S = P.elSil(B, [no]); assert.equal(S.doseme.length, B.doseme.length - 1); assert.equal(P.elBul(S, no), null); assert.equal(P.dosemeKoy(S, 0, 'D1', 2.5, 2, 0, 2).doseme.length, B.doseme.length); assert.equal(P.dosemeKoy(S, 0, 'D1', 30, 30, 0, 2), null);
});
