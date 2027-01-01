/* dil.test.js bunu iki dilde ayrı ayrı çalıştırır: aynı projelerin sayıları ve bütün metinleri JSON olarak yazılır. */
import fs from 'node:fs';
import { ornek } from '../src/motor/proje.js';
import { bina } from '../src/motor/bina.js';
import { TIP, yeniG, projeHesap } from '../src/motor/eleman.js';
import { SUNEKLIK, YONETMELIK } from '../src/motor/kural.js';
import { belge } from '../src/motor/belge.js';
import { proDeprem } from '../src/motor/sismik.js';
import { ORNEKLER, ornekHesap } from '../src/motor/ornekler.js';
import { dxf } from '../src/cikti/dxf.js';

const metin = new Set(), sayi = [];
const gez = (x, gor = new Set()) => { if (typeof x === 'string') { metin.add(x); return; } if (!x || typeof x !== 'object' || gor.has(x)) return; gor.add(x); for (const v of Array.isArray(x) || x instanceof Set ? x : Object.values(x)) gez(v, gor); };
const yu = x => typeof x === 'number' ? Number.isFinite(x) ? +x.toPrecision(9) : String(x) : typeof x === 'boolean' ? x : null;
const dok = async (ad, D) => {
  const H = projeHesap(D), dx = String(dxf(D, H)).replace(/\\U\+([0-9A-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16))).split(/\r?\n/); gez([...H.H.values()]); gez(H.pozlar); gez(H.fazla); gez(proDeprem(D)); gez(belge(D.ayar)); gez(dx); gez(D.elemanlar.map(e => e.ad));
  for (const e of D.elemanlar) sayi.push([ad, e.tip, (H.H.get(e.id).liste || []).map(c => [c.durum, yu(c.deger), yu(c.sinir), yu(c.oran), c.birim ?? ''])]);
  sayi.push([ad, 'dxf', [...new Set(dx.filter(x => /^[A-Z]{4,}$/.test(x) && ['LINE', 'POLYLINE', 'CIRCLE', 'ARC'].includes(x)))].map(t => [t, dx.filter(x => x === t).length])]); // iki dilde aynı sayıda çizgi
  sayi.push([ad, 'poz', H.pozlar.map(p => [p.cap, yu(p.L ?? p.boy), p.adet])]);
};
for (const k of Object.keys(YONETMELIK)) for (const [s] of SUNEKLIK[k]) {
  const D = ornek(k); D.ayar.suneklik = s; let i = 900;
  const ek = (tip, o = {}) => D.elemanlar.push({ id: 'z' + i++, tip, ad: 'X' + i, benzer: 1, imalat: '', g: { ...yeniG(tip, D.ayar), ...o } });
  for (const t of Object.keys(TIP)) if (t !== 'dugum') ek(t);
  for (const t of ['T', 'I', 'kutu']) ek('kperde', { sekil: t });
  await dok(k + '/' + s, D);
}
await dok('bina', bina());
for (const o of ornekHesap()) { sayi.push(['ornek', o.id ?? '', o.satir.map(x => [yu(x.az), yu(x.ref)])]); gez(o); }
gez(ORNEKLER);
fs.writeFileSync(process.argv[2], JSON.stringify({ sayi, metin: [...metin] }));
