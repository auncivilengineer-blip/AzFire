/* Örnek binanın planı (ODTÜ yüksek lisans tezi, İ. Asgarov, hdl 11511/101202): kesitler, yükler ve taban mafsalı tezdeki gibidir.
   Kiriş ve döşeme pozları örnek binanın elemanlarıyla aynı adı taşır. */
import { binaBos, RIJIT } from './veri.js';
const X = { 1: 0, 2: 3.5, 3: 5, 4: 7, 5: 9.5, 6: 12, 7: 14, 8: 15.5, 9: 19 }, Y = { A: 0, B: 4, C: 5.5, D: 7, E: 8.5, F: 10, G: 14 };
export function ornekPlan() {
  const B = binaBos(); let no = 0; B.x = Object.entries(X).map(([ad, u]) => ({ ad, u })); B.y = Object.entries(Y).map(([ad, u]) => ({ ad, u }));
  [['Zemin', 'Z', 'A'], ['1. kat', '1', 'A'], ['2. kat', '2', 'A'], ['3. kat', '2', 'B'], ['4. kat', '4', 'B'], ['5. kat', '5', 'C']].forEach(([ad, gd, gk], k) => B.kat.push({ ad, h: k ? 3 : 3.5, gd, gk, gs: k === 5 ? 'Ç' : 'N', cati: k === 5 }));
  const poz = (l, tip, b, h, g = 0, q = 0) => l.split(' ').forEach(ad => B.poz.push({ ad, tip, b, h, g, q, yon: 'iki' })), ciz = (tip, p, x1, y1, x2, y2, m = false) => B[tip].push({ no: ++no, p, x1, y1, x2, y2, m1: m, m2: m, a: 0, u: 5 });
  poz('S1 S2 S3 S4', 'kolon', 30, 50); poz('P1 P2', 'perde', 25, 0); poz('P2-Z', 'perde', 30, 0); poz('K1 K2a K2b K3 K4 K5 K6 K7 K8a K8b K9 K10', 'kiris', 25, 45); poz('D1 D2a D2b D3a D3b D4a D4b', 'doseme', 0, 14, 3.8, 2); poz('D5a D5b', 'doseme', 0, 14, 3.8, 3.5);
  for (const [p, l] of [['S1', '1A 1G 9A 9G'], ['S2', '1B 1D 1F 9B 9D 9F'], ['S3', '3A 5A 7A 3G 5G 7G'], ['S4', '3B 5B 7B 3F 5F 7F']]) for (const a of l.split(' ')) B.kolon.push({ no: ++no, p, x: X[a[0]], y: Y[a[1]], don: false, kx: 0, ky: 0, a: 0, u: 5 });
  for (const x of [5, 12]) for (const y of [5.5, 8.5]) ciz('perde', 'P1', x, y, x + 2, y); for (const x of [5, 14]) ciz('perde', 'P2', x, 5.5, x, 8.5);
  const K = (...a) => ciz('kiris', ...a), D = (...a) => ciz('doseme', ...a);
  for (const y of [0, 4, 10, 14]) { K('K1', 0, y, 5, y); K('K2a', 5, y, 9.5, y); K('K2b', 9.5, y, 14, y); K('K1', 14, y, 19, y); }
  K('K3', 0, 7, 5, 7); K('K3', 14, 7, 19, 7); K('K4', 7, 7, 12, 7); K('K5', 7, 5.5, 12, 5.5, true); K('K5', 7, 8.5, 12, 8.5, true); K('K6', 7, 5.5, 7, 8.5); K('K6', 12, 5.5, 12, 8.5);
  for (const x of [0, 5, 9.5, 14, 19]) { K('K7', x, 0, x, 4); K('K7', x, 10, x, 14); } for (const x of [0, 19]) { K('K8a', x, 4, x, 7); K('K8b', x, 7, x, 10); }
  for (const x of [5, 14]) { K('K9', x, 4, x, 5.5, true); K('K9', x, 8.5, x, 10, true); } K('K10', 9.5, 4, 9.5, 5.5, true); K('K10', 9.5, 8.5, 9.5, 10, true);
  for (const y of [0, 10]) { D('D1', 0, y, 5, y + 4); D('D2a', 5, y, 9.5, y + 4); D('D2b', 9.5, y, 14, y + 4); D('D1', 14, y, 19, y + 4); }
  for (const x of [0, 14]) { D('D3a', x, 4, x + 5, 7); D('D3b', x, 7, x + 5, 10); } for (const y of [4, 8.5]) { D('D4a', 5, y, 9.5, y + 1.5); D('D4b', 9.5, y, 14, y + 1.5); } D('D5a', 7, 5.5, 12, 7); D('D5b', 7, 7, 12, 8.5);
  Object.assign(B.ayar, RIJIT.tr, { cg: 1.7, cq: 0.8, cs: 1.2, taban: 'mafsal', n: 0.3, bj: 0.35 }); return B;
}

/* Eurocode 8 çözümlü örneğindeki bina (P. Fajfar, M. Kreslin; JRC raporu EUR 25204, 2. bölüm): altı kat, altında rijit çevre perdeli iki bodrum.
   Döşeme ile kirişin çakışan payı kaynaktaki gibi bir kez sayılır (kirişe −1,125 kN/m). Çevre perdeleri kaynakta rijit kirişle bağlıdır, burada 3 m kalınlıkla rijit alınır. */
export function ec8Plan() {
  const B = binaBos(), XA = [0, 6, 12, 18, 24, 30], N = 7, BP = 'BP', ic = XA.slice(1, 5); let no = 0; B.x = XA.map((u, i) => ({ ad: i + 1 + '', u })); B.y = [['C', 0], ['B', 7], ['A', 14]].map(([ad, u]) => ({ ad, u }));
  for (let k = 0; k <= N; k++) B.kat.push({ ad: k < 2 ? `B${2 - k}` : k - 1 + '', h: k === 2 ? 4 : 3, gd: k + '', gk: k + '', gs: 'N', cati: k === N });
  const poz = (ad, tip, b, h, g = 0, q = 0) => B.poz.push({ ad, tip, b, h, g, q, yon: 'iki' }), ciz = (tip, p, x1, y1, x2, y2, a = 0, u = N) => B[tip].push({ no: ++no, p, x1, y1, x2, y2, m1: false, m2: false, a, u }), kol = (p, x, y) => B.kolon.push({ no: ++no, p, x, y, don: false, kx: 0, ky: 0, a: 0, u: N });
  poz('C1', 'kolon', 30, 70); poz('C2', 'kolon', 70, 30); poz('C7', 'kolon', 50, 50); poz('W1', 'perde', 30, 0); poz('W3', 'perde', 25, 0); poz('N1', 'perde', 25, 0); poz(BP, 'perde', 300, 0); poz('K', 'kiris', 25, 50, -1.125); poz('D', 'doseme', 0, 18, 2, 2);
  for (const x of [0, 30]) { kol('C1', x, 0); kol('C1', x, 14); ciz('perde', 'W1', x, 5, x, 9, 2); for (const [a, b] of [[-7, 0], [0, 5], [5, 9], [9, 14]]) ciz('perde', BP, x, a, x, b, 0, 1); ciz('kiris', 'K', x, 0, x, 5, 2); ciz('kiris', 'K', x, 9, x, 14, 2); }
  for (const x of ic) { kol('C2', x, 0); kol('C2', x, 14); kol('C7', x, 7); ciz('kiris', 'K', x, 0, x, 7); ciz('kiris', 'K', x, 7, x, 14); ciz('kiris', 'K', x, -7, x, 0, 0, 1); }
  for (const x of [13.325, 16.675]) { ciz('perde', 'W3', x, 6.875, x, 10.875); ciz('perde', 'N1', x, 3.525, x, 5.2); } ciz('perde', 'N1', 13.325, 3.525, 16.675, 3.525);
  for (let i = 0; i < 5; i++) { const a = 6 * i, b = a + 6; ciz('kiris', 'K', a, 0, b, 0); ciz('kiris', 'K', a, 14, b, 14, 2); ciz('perde', BP, a, 14, b, 14, 0, 1); ciz('perde', BP, a, -7, b, -7, 0, 1); if (i !== 2) ciz('kiris', 'K', a, 7, b, 7); ciz('doseme', 'D', a, -7, b, 0, 0, 1); ciz('doseme', 'D', a, 0, b, 7); ciz('doseme', 'D', a, 7, b, 14); }
  Object.assign(B.ayar, RIJIT.ec, { cg: 2 - 180 / 420, cq: 2, cs: 0, n: 0.15, nc: 0.3, bj: 0.1, tabla: true, ag: 1 }); return B;
}
