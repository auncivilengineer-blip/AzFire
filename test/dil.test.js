/* İngilizce sürüm: sözlük eksiksiz mi, hesap dile göre değişiyor mu? */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { yerler, cevir, sozlukOku, otomatik, disarida } from '../arac/dil.mjs';
import { doldur, dizi } from '../src/dil.js';

const OZEL = /ÇŞB|İMO|İ\. Asgarov|ODTÜ|Ü\. Ersoy|G\. Özcebe|K\. Darılmaz|A\. Topçu|Çukurova|Dündar|M\. Hüsem|Eskişehir|ESOGÜ|Türkiye|Türkçe( sürüm)?|Vü/g; // özel adlar İngilizcede de aynı kalır
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), S = sozlukOku(KOK), TURKCE = /[çğıöşüÇĞİÖŞÜ]/, yerTut = s => [...s.matchAll(/\{(\d+)(?:\|[^}]*)?\}/g)].map(m => m[1]);
const dosyalar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? dosyalar(path.join(d, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(d, e.name)] : []);

test('sözlük: Türkçe harf taşıyan her metnin İngilizcesi var', () => {
  const eksik = [];
  for (const f of dosyalar(path.join(KOK, 'src'))) { if (disarida(f)) continue; for (const y of yerler(fs.readFileSync(f, 'utf8'), f)) if (!y.yok && (TURKCE.test(y.k.replace(OZEL, '')) || /\d,\d/.test(y.k) && !/^https?:/.test(y.k) && !/bina\.js$/.test(f) && !/^IF\(/.test(y.k)) && !S.has(y.k) && !otomatik(y.k)) eksik.push(`${path.relative(KOK, f)}:${y.satir} ${y.k}`); }
  assert.deepEqual(eksik, []);
});

test('sözlük: Türkçe harf taşımayan kısa sözcükler de çevrilmiş', () => {
  const SOZ = /(?<![\p{L}-])(en az|ve|ya da|ile|var|yok|Al|Ad|Adet|Boy|Toplam|Eleman|Kolon|Perde|Temel|Donatı)(?![\p{L}(])/u, eksik = [];
  for (const f of dosyalar(path.join(KOK, 'src'))) { if (disarida(f)) continue; for (const y of yerler(fs.readFileSync(f, 'utf8'), f)) if (!y.yok && (y.tip === 'jsx' || / /.test(y.k)) && SOZ.test(y.k) && !S.has(y.k) && !otomatik(y.k)) eksik.push(`${path.relative(KOK, f)}:${y.satir} ${y.k}`); }
  assert.deepEqual(eksik, []);
});

test('sözlük: yer tutucular iki dilde aynı, İngilizcede Türkçe harf kalmamış', () => {
  for (const [tr, en] of S) {
    const a = new Set(yerTut(tr)), b = new Set(yerTut(en)); assert.ok([...b].every(x => a.has(x)) && [...a].every(x => b.has(x)), `${tr} => ${en}`);
    assert.ok(!TURKCE.test(en.replace(OZEL, '')), en);
  }
});

test('çeviri derleyicisi: dizgi, şablon ve JSX metni', () => {
  const s = new Map([['Kolon', 'Column'], ['N = {0} kN, {1} çubuk', 'N = {0} kN, {1} bar{1|s}'], ['Çap {0} mm', 'Diameter {0} mm']]);
  const c = cevir('const a = "Kolon", b = `N = ${x} kN, ${y} çubuk`, k = { Kolon: 1 }; const J = <p>Çap <b>{z}</b> mm</p>;', 'x.jsx', s, './dil.js').code;
  assert.match(c, /a = \(\$E\?"Column":"Kolon"\)/); assert.match(c, /k = \{ Kolon: 1 \}/); assert.match(c, /\$d\(\$E\?"N = \{0\} kN, \{1\} bar\{1\|s\}"/); assert.match(c, /\$z\(\$E\?"Diameter \{0\} mm"/);
  assert.equal(doldur('{1}: {0}', 'a', 2), '2: a'); assert.equal(doldur('{0} bar{0|s}', 1), '1 bar'); assert.equal(doldur('{0} bar{0|s}', 3), '3 bars'); assert.deepEqual(dizi('a {0} b', 5).filter(x => x != null && x !== ''), ['a ', 5, ' b']);
});

test('üç yönetmelik, bütün süneklik düzeyleri: İngilizce sürüm aynı sayıları ve aynı sonucu verir', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'azfire-')), cal = promisify(execFile), dok = path.join(KOK, 'test/dil-dokum.mjs');
  try {
    const kos = (dil, ek) => cal(process.execPath, [...ek, dok, path.join(d, dil + '.json')], { cwd: KOK, env: { ...process.env, AZ_DIL: dil, NODE_TEST_CONTEXT: '' } });
    await Promise.all([kos('tr', []), kos('en', ['--import', './arac/dil-yukle.mjs'])]);
    const [tr, en] = ['tr', 'en'].map(x => JSON.parse(fs.readFileSync(path.join(d, x + '.json'), 'utf8'))), sade = x => JSON.stringify(x).replace(/"(adet|pcs)/g, '"');
    assert.ok(tr.sayi.length > 250); assert.equal(tr.sayi.length, en.sayi.length);
    tr.sayi.forEach((x, i) => assert.equal(sade(en.sayi[i]), sade(x), `${x[0]} ${x[1]}`));
    assert.deepEqual(en.metin.filter(x => TURKCE.test(x.replace(OZEL, ''))), []);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
