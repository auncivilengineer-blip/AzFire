/* DXF dosyası: biçim kuralları, çizilen çubukların listeyle tutarlılığı, Türkçe yazı */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import * as P from '../src/motor/proje.js';
import { bina } from '../src/motor/bina.js';
import { projeHesap, TIP } from '../src/motor/eleman.js';
import { dxf, kodla, KATMAN } from '../src/cikti/dxf.js';

const coz = b => new TextDecoder('windows-1254').decode(b);
function oku(b) {
  const s = coz(b).split('\r\n'); assert.equal(s.pop(), ''); assert.equal(s.length % 2, 0);
  const c = []; for (let i = 0; i < s.length; i += 2) { assert.match(s[i], /^\d+$/); c.push([+s[i], s[i + 1]]); }
  const bol = c.findIndex((x, i) => x[1] === 'ENTITIES' && c[i - 1][1] === 'SECTION'), n = []; for (const x of c.slice(bol + 1)) if (x[0] === 0) n.push({ tur: x[1], k: {} }); else n.at(-1).k[x[0]] = x[1];
  return { c, n };
}
const ic = D => { const H = projeHesap(D); return { H, ...oku(dxf(D, H)) }; };

test('dxf: biçim, katmanlar ve sayılar geçerli', () => {
  const { c, n } = ic(P.ornek());
  const say = t => c.filter(x => x[0] === 0 && x[1] === t).length;
  assert.equal(say('SECTION'), 4); assert.equal(say('ENDSEC'), 4); assert.equal(say('TABLE'), say('ENDTAB')); assert.equal(say('POLYLINE'), say('SEQEND')); assert.equal(c.at(-1)[1], 'EOF');
  const kat = new Set(Object.values(KATMAN).map(k => k[0])); assert.equal(say('LAYER'), kat.size + 1);
  for (const x of n) if (!['ENDSEC', 'EOF'].includes(x.tur)) { assert.ok(kat.has(x.k[8]), x.tur + ' ' + x.k[8]); for (const k of [10, 20, 11, 21, 40, 42]) if (k in x.k) assert.ok(isFinite(+x.k[k]) && x.k[k] !== '', k + '=' + x.k[k]); }
});
test('dxf: poz numarası, adet ve kg listeden gelir; enkesitte her çubuk çizilir', () => {
  const D = P.ornek();
  for (const e of D.elemanlar) {
    const H = projeHesap(D), b = dxf(D, H, [e.id]); if (TIP[e.tip].sayimsiz) { assert.equal(b, null); continue; }
    const { n } = oku(b), yz = new Set(n.filter(x => x.tur === 'TEXT').map(x => x.k[1])), u = H.H.get(e.id).u;
    for (const p of H.pozlar.filter(p => p.el === e.id)) assert.ok(yz.has(p.poz), e.ad + ' ' + p.poz);
    const dolu = n.filter(x => x.tur === 'POLYLINE' && x.k[70] === '1' && +x.k[40] > 0).length; const bek = u.kesitler.reduce((t, k) => t + k.cubuk.length, 0);
    if (u.nokta) assert.ok(dolu > bek, e.ad); else assert.equal(dolu, bek, e.ad); // boy kesitte dik çubuklar da nokta çizilir
  }
});
test('dxf: açılımdaki çubuk sayısı eleman donatısıyla aynı', () => {
  const D = P.ornek(), H = projeHesap(D);
  for (const ad of ['S101', 'S201', 'P101', 'PK101', 'K101', 'K102', 'BK1']) {
    const e = D.elemanlar.find(x => x.ad === ad), { n } = oku(dxf(D, H, [e.id])), t = new Map();
    for (const x of n) { const m = x.tur === 'TEXT' && /^(\S+) (\d+)%%c(\d+) L=/.exec(x.k[1]); if (m) t.set(m[1], (t.get(m[1]) || 0) + +m[2]); }
    for (const p of H.pozlar.filter(p => p.el === e.id && ['boyuna', 'ilave', 'govde', 'filiz', 'montaj'].includes(p.rol))) assert.equal(t.get(p.poz), p.adet, ad + ' ' + p.poz);
  }
});
test('dxf: Türkçe harf, çap imi ve kod sayfası dışı harf', () => {
  assert.equal(kodla('Ø16 ğüşiöçıİ ℓn'), '%%c16 ğüşiöçıİ ln'); assert.equal(kodla('β ≥ 1'), '\\U+03B2 \\U+2265 1');
  const D = P.ornek(); D.ayar.proje = 'Çağrı Işık Şantiyesi'; assert.ok(ic(D).n.some(x => x.k[1]?.startsWith('Çağrı Işık Şantiyesi')));
});
test('dxf: altı katlı bina tek dosyada', () => { const D = bina(), { n } = ic(D); assert.equal(n.filter(x => x.tur === 'TEXT' && x.k[40] === '12').length, D.elemanlar.filter(e => !TIP[e.tip].sayimsiz).length); });
test('dxf: çizelgede her yazı sütununa sığar, Türkçe ve İngilizce', async () => {
  const KOK = fileURLToPath(new URL('..', import.meta.url)), kos = (dil, ek) => promisify(execFile)(process.execPath, [...ek, 'test/dxf-tablo.mjs'], { cwd: KOK, env: { ...process.env, AZ_DIL: dil, NODE_TEST_CONTEXT: '' } });
  for (const { stdout } of await Promise.all([kos('tr', []), kos('en', ['--import', './arac/dil-yukle.mjs'])])) { const { sayi, tasan } = JSON.parse(stdout); assert.ok(sayi > 1000); assert.deepEqual(tasan, []); }
});
