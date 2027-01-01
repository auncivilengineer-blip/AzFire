/* dxf.test.js bunu iki dilde çalıştırır: çizelgelerde yazısı sütununa sığmayan hücreleri JSON olarak yazar. */
import { ornek } from '../src/motor/proje.js';
import { YONETMELIK } from '../src/motor/kural.js';
import { projeHesap } from '../src/motor/eleman.js';
import { dxf, KATMAN } from '../src/cikti/dxf.js';

const tasan = [], KAT = KATMAN.cizelge[0], YAZI = KATMAN.yazi[0]; let sayi = 0;
for (const k of Object.keys(YONETMELIK)) {
  const D = ornek(k), s = new TextDecoder('windows-1254').decode(dxf(D, projeHesap(D))).split('\r\n'), n = [];
  for (let i = 0; i + 1 < s.length; i += 2) if (+s[i] === 0) n.push({ tur: s[i + 1] }); else if (n.length) n.at(-1)[+s[i]] = s[i + 1];
  const dik = n.filter(x => x.tur === 'LINE' && x[8] === KAT && x[10] === x[11]).map(x => [+x[10], Math.min(+x[20], +x[21]), Math.max(+x[20], +x[21])]);
  for (const x of n) {
    if (x.tur !== 'TEXT' || x[8] !== YAZI || x[50]) continue;
    const y = +x[20] + +x[40] / 2, X = +x[10], sut = dik.filter(c => c[1] < y && c[2] > y).map(c => c[0]).sort((a, b) => a - b), sol = sut.filter(c => c < X + .01).at(-1), sag = sut.find(c => c > X + .01); if (sol == null || sag == null) continue;
    const w = x[1].replace(/%%c/g, 'Ø').replace(/\\U\+[0-9A-F]{4}/g, '·').length * x[40] * .78, a = X - w * (x[72] || 0) / 2; sayi++; if (a < sol || a + w > sag) tasan.push(`${k}: ${x[1]}`);
  }
}
console.log(JSON.stringify({ sayi, tasan: [...new Set(tasan)] }));
