import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/motor/cekirdek.js';
import * as M from '../src/motor/malzeme.js';
const A = { ...M, ...C }, S = A.VARSAYILAN;
const yakin = (x, y, t) => assert.ok(Math.abs(x - y) <= t, `${x} ≈ ${y} (±${t})`);

test('birim ağırlıklar anma çapından hesaplananla uyuşur', () => {
  for (const c of A.CAPLAR) yakin(A.BIRIM[c], Math.PI * c * c / 4 * 7850 / 1e6, 0.0025);
});

test('kenetlenme boyu yayımlanmış tabloyla uyuşur (TS 500, α1 = 1)', () => {
  // insapedia.com tablosu, 5 cm'ye yuvarlı. Sıra: Ø14 16 18 20 22 24 26 28
  const caps = [14, 16, 18, 20, 22, 24, 26, 28];
  const tablo = { 'B420C C25': [55, 65, 70, 80, 85, 95, 100, 110], 'B420C C30': [50, 55, 65, 70, 80, 85, 90, 100], 'B500C C30': [60, 70, 75, 85, 90, 100, 110, 115] };
  for (const [k, v] of Object.entries(tablo)) {
    const [celik, beton] = k.split(' ');
    caps.forEach((c, i) => yakin(A.kenet(c, { ...S, celik, beton }), v[i], 5));
  }
  yakin(A.kenet(16, { ...S, beton: 'C30' }), 54.9, 0.1);
});

// Etriye eksenini yay ve doğru parçalarına bölüp sayısal toplar: kapalı formülden bağımsız denetim
function etriyeSayisal(A0, B0, f) {
  const R = 2.5 * f, r = R + f / 2, kose = R + f, duz = Math.max(6 * f, 80), W = A0 * 10, H = B0 * 10;
  const yay = aci => { let t = 0; const n = 20000; for (let i = 0; i < n; i++) { const x = aci * i / n, y = aci * (i + 1) / n; t += Math.hypot(r * (Math.cos(y) - Math.cos(x)), r * (Math.sin(y) - Math.sin(x))); } return t; };
  return 2 * (W - 2 * kose) + 2 * (H - 2 * kose) + 3 * yay(Math.PI / 2) + 2 * yay(0.75 * Math.PI) + 2 * duz;
}
test('etriye kesim boyu geometrik eksen boyuna eşittir', () => {
  for (const [a, b, f] of [[25, 55, 8], [35, 55, 10], [45, 45, 12], [20, 90, 8]]) {
    const e = etriyeSayisal(a, b, f), k = A.kesimBoyu({ cap: f, sekil: 'ETR', a, b }, S);
    assert.ok(k >= e - 0.01 && k - e < 10.01, `${k} ${e}`);
  }
});
test('gönyeli çubuk ve büküm payı', () => {
  const p = { cap: 16, sekil: 'U', a: 500, b: 20, c: 20 };
  assert.equal(A.kesimBoyu(p, { ...S, bukumPayi: false }), 5400);
  // Ø16, iç çap 6φ: R=48, düşüm = 2·64 − π/2·56 = 40,04 mm
  yakin(A.dusum90(16, 6), 40.04, 0.01);
  assert.equal(A.kesimBoyu(p, S), 5320);
  assert.equal(A.kesimBoyu({ cap: 12, sekil: 'DUZ', a: 285.5 }, S), 2860);
});

test('uzun çubuk bindirmeli bölünür ve boy korunur', () => {
  for (const [L, l0] of [[12010, 850], [23150, 850], [23200, 850], [28000, 700], [60000, 1100]]) {
    const p = A.parcala(L, 12000, l0);
    assert.equal(p.reduce((a, b) => a + b, 0) - (p.length - 1) * l0, L);
    assert.ok(p.every(x => x <= 12000 && x >= 2 * l0), p.join());
    assert.ok((p.length - 1) * 12000 - (p.length - 2) * l0 < L, 'gereksiz ek var');
  }
  assert.deepEqual(A.parcala(12000, 12000, 800), [12000]);
});

function denetle(kalem, plan, stok, kerf, artik) {
  const say = new Map(), kul = {};
  for (const k of plan.kaliplar) {
    const dolu = k.parcalar.reduce((t, p) => t + p.boy * p.adet, 0), n = k.parcalar.reduce((t, p) => t + p.adet, 0);
    assert.ok(dolu + (n - 1) * kerf <= k.stokBoy, 'kalıp çubuğa sığmıyor');
    for (const p of k.parcalar) say.set(p.boy, (say.get(p.boy) || 0) + p.adet * k.adet);
    if (k.kaynak === 'artik') kul[k.artikId] = (kul[k.artikId] || 0) + k.adet; else assert.equal(k.stokBoy, stok);
  }
  const ist = new Map(); for (const k of kalem) ist.set(k.boy, (ist.get(k.boy) || 0) + k.adet);
  assert.deepEqual([...say].sort((a, b) => a[0] - b[0]), [...ist].sort((a, b) => a[0] - b[0]), 'adetler tutmuyor');
  for (const a of artik) assert.ok((kul[a.id] || 0) <= a.adet, 'stokta olandan fazla artık kullanıldı');
  assert.equal(plan.netMm + plan.hurdaMm + plan.donenMm, plan.girenMm);
  assert.ok(plan.yeniCubuk >= plan.altSinir);
}
const uret = t => { let s = t; return () => (s = (s * 48271) % 2147483647) / 2147483647; };

// Küçük örneklerde bütün yerleşimleri tarayan kesin çözüm
function kesin(boylar, stok) {
  const b = boylar.slice().sort((x, y) => y - x); let en = b.length;
  (function git(i, kutu) {
    if (kutu.length >= en) return;
    if (i === b.length) { en = kutu.length; return; }
    const gor = new Set();
    for (let k = 0; k < kutu.length; k++) if (kutu[k] >= b[i] && !gor.has(kutu[k])) { gor.add(kutu[k]); kutu[k] -= b[i]; git(i + 1, kutu); kutu[k] += b[i]; }
    kutu.push(stok - b[i]); git(i + 1, kutu); kutu.pop();
  })(0, []);
  return en;
}
test('60 küçük örnekte kesin en iyi çözümle aynı çubuk sayısı', () => {
  const r = uret(7);
  for (let t = 0; t < 60; t++) {
    const kalem = Array.from({ length: 3 + Math.floor(r() * 3) }, () => ({ boy: (120 + Math.floor(r() * 700)) * 10, adet: 1 + Math.floor(r() * 3) }));
    const p = A.kesimPlani(kalem, 12000, [], { esik: 1000, sureMs: 400 });
    denetle(kalem, p, 12000, 0, []);
    const e = kesin(kalem.flatMap(k => Array(k.adet).fill(k.boy)), 12000);
    assert.equal(p.yeniCubuk, e, JSON.stringify(kalem));
    assert.ok(p.altSinir <= e, 'alt sınır en iyiyi aşıyor');
  }
});

test('büyük rastgele işler: plan geçerli, alt sınırdan en çok 1 çubuk uzakta', () => {
  const r = uret(99); let kanitli = 0, N = 25;
  for (let t = 0; t < N; t++) {
    const kerf = t % 3 === 0 ? 3 : 0, kalem = Array.from({ length: 8 + Math.floor(r() * 40) }, () => ({ boy: (60 + Math.floor(r() * 1140)) * 10, adet: 1 + Math.floor(r() * 300) }));
    const p = A.kesimPlani(kalem, 12000, [], { kerf, esik: 1000, sureMs: 2500 });
    denetle(kalem, p, 12000, kerf, []);
    assert.ok(p.yeniCubuk - p.altSinir <= 1, `fark ${p.yeniCubuk - p.altSinir}`);
    assert.ok(p.yeniCubuk <= A.pozPozCubuk(kalem, 12000, kerf));
    if (p.kanitli) kanitli++;
  }
  console.log(`   kanıtlı en iyi: ${kanitli}/${N}`);
  assert.ok(kanitli >= N * 0.8);
});

test('artık stok kullanılır, asla fazlası harcanmaz ve sonuç kötüleşmez', () => {
  const r = uret(5); let az = 0;
  for (let t = 0; t < 20; t++) {
    const kalem = Array.from({ length: 5 + Math.floor(r() * 10) }, () => ({ boy: (80 + Math.floor(r() * 600)) * 10, adet: 2 + Math.floor(r() * 40) }));
    const artik = Array.from({ length: 6 }, (_, i) => ({ id: 'A' + i, boy: (110 + Math.floor(r() * 800)) * 10, adet: 1 + Math.floor(r() * 5) }));
    const p0 = A.kesimPlani(kalem, 12000, [], { esik: 1000, sureMs: 600 }), p = A.kesimPlani(kalem, 12000, artik, { esik: 1000, sureMs: 1500 });
    denetle(kalem, p, 12000, 0, artik);
    assert.ok(p.yeniCubuk <= p0.yeniCubuk);
    if (p.yeniCubuk < p0.yeniCubuk) az++;
  }
  assert.ok(az >= 12, 'artıklar yeni çubuk sayısını azaltmalı: ' + az);
});

test('sayı ve tablo okuma', () => {
  assert.equal(A.sayi('3,20'), 3.2); assert.equal(A.sayi('1.234,5'), 1234.5); assert.equal(A.sayi('1.200', true), 1200);
  assert.equal(A.sayi('Ø16'), 16); assert.equal(A.sayi('4,65 m'), 4.65); assert.ok(isNaN(A.sayi('abc')));
  const t = A.metniAyir('Poz No\tÇap (mm)\tBoy (m)\tAdet\tBenzer\tYeri\nP1\t16\t3,20\t12\t4\tKolon\nP2\tØ8\t1,60\t1.200\t\tEtriye\nToplam\t\t\t\t\t\nP3\t16\t\t4\t\t');
  const o = A.haritaOner(t); assert.deepEqual(o.harita, ['poz', 'cap', 'boy', 'adet', 'benzer', 'not']); assert.equal(o.birim, 'm');
  const r = A.satirdanPoz(t, o.harita, o.baslik, o.birim);
  assert.equal(r.pozlar.length, 2); assert.equal(r.pozlar[0].a, 320); assert.equal(r.pozlar[1].adet, 1200); assert.equal(r.atlanan.length, 1);
  const y = A.metniAyir('16 320 12\n14 285 8'), oy = A.haritaOner(y);
  assert.deepEqual(oy.harita, ['cap', 'boy', 'adet']); assert.equal(oy.birim, 'cm');
  assert.equal(A.satirdanPoz(y, oy.harita, oy.baslik, oy.birim).pozlar.length, 2);
  const h = ['poz', 'cap', 'boy', 'adet'], b = [['P1', '16', '1.160', '4']];
  assert.equal(A.satirdanPoz(b, h, -1, 'cm').pozlar[0].a, 1160); assert.equal(A.satirdanPoz(b, h, -1, 'm').pozlar[0].a, 116); assert.equal(A.sayi('28.500', true), 28500); assert.equal(A.sayi('250.5', true), 250.5);
});

test('tablo okuma: her uzunluk sütunu kendi biriminde okunur', () => {
  const t = A.metniAyir('Poz\tÇap (mm)\ta (cm)\tb (cm)\tc (cm)\tKesim boyu (m)\tAdet\nP1\t16\t250\t26\t26\t2,94\t36\nP2\t8\t20\t40\t\t1,37\t23'), o = A.haritaOner(t), r = A.satirdanPoz(t, o.harita, o.baslik, o.birim);
  assert.equal(o.birim, 'sutun'); assert.deepEqual([r.pozlar[0].a, r.pozlar[1].a], [294, 137]); // şekil sütunu yoksa kesim boyu esas alınır
  const y = A.metniAyir('Poz\tÇap\tŞekil\ta\tb\tBoy\tAdet\nP1\t8\tEtriye\t44\t44\t1,93\t32'), q = A.haritaOner(y); assert.equal(A.satirdanPoz(y, q.harita, q.baslik, q.birim).pozlar[0].a, 44);
});

test('metraj: bindirme ayrı toplanır, fire eklenmez', () => {
  const p = [{ poz: 'P1', cap: 16, sekil: 'DUZ', a: 2000, adet: 10, benzer: 2 }], m = A.metraj(p, S);
  yakin(m.netKg, 20 * 20 * 1.578, 0.001);
  yakin(m.ekKg, 20 * (A.bindirme(16, S) / 100) * 1.578, 0.001);
  assert.equal(A.pozNo(12), '15.160.1003'); assert.equal(A.pozNo(14), '15.160.1004');
});
test('kangal çapı plana girmez, Ø32 ek uyarısı verir', () => {
  const ay = { ...S, kangal: { 8: true } };
  const pk = A.isPaketi([{ id: 1, poz: 'P1', cap: 8, sekil: 'ETR', a: 25, b: 55, adet: 100, benzer: 1 }], ay, []);
  assert.equal(A.paketCoz(pk[0], 500).plan, null);
  assert.match(A.pozHesap({ cap: 32, sekil: 'DUZ', a: 1500, adet: 1 }, S).uyari[0], /manşon/);
});
