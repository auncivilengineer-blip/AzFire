/* Radye temel: EN 1992-1-1 9.3, 6.1, 6.2.2, 6.4 */
import { malzeme, kenet, n0, tr } from '../tipler/ortak.js';
import { asM, mrPlak } from '../tipler/plak.js';
import { enAz, enCok, dayanim, bilgi, eksik } from '../bicim.js';
import { E2, asMin, vrdc, netAra } from './ortak.js';
import { zimbaEc } from './zimba.js';
import { zimbaYaz } from './temel.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), As = { ax: asM(n0(g.ax), n0(g.asx)), ay: asM(n0(g.ay), n0(g.asy)), ux: asM(n0(g.ux), n0(g.usx)), uy: asM(n0(g.uy), n0(g.usy)) }, P = { satir: [], kolon: [] }, sm = Math.min(20 * h, 250);
  L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'), enAz(E2 + '4.4.1.3(4)', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 40, 'mm', { hesap: 'Grobeton üstüne döküm', not: 'Doğrudan zemine dökülüyorsa 75 mm' }));
  for (const [ad, k] of [['Alt', 'a'], ['Üst', 'u']]) L.push(enAz(E2 + '9.3.1.1(1)', `${ad} donatı, en küçük yön`, Math.min(As[k + 'x'], As[k + 'y']), asMin(m, 1e3, Math.max(o['d' + k + 'x'], o['d' + k + 'y']) * 10), 'mm²/m', { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }), enCok(E2 + '9.3.1.1(3)', `${ad} donatı aralığı`, Math.max(n0(g[k + 'sx']), n0(g[k + 'sy'])) * 10, sm, 'mm', { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' }));
  if (n0(g.qo) && n0(g.qt)) L.push(dayanim('EN 1997-1 6.5.2', 'Taban basıncı', n0(g.qo), n0(g.qt), 'kPa')); else L.push(eksik('EN 1997-1 6.5.2', 'Taban basıncı', 'qo ya da zemin dayanımı girilmedi; taban basıncı denetlenmedi'));
  const sat = (ad, M, a, d, hs) => { const r = mrPlak(m, a, 1e3, d * 10); P.satir.push({ ad, Md: M, Mr: r.Mr, As: a }); L.push(dayanim(E2 + '6.1', `Eğilme: ${ad}`, M, r.Mr, 'kNm/m', { hesap: `${hs}, d = ${tr(d, 1)} cm` })); };
  for (const [k, ad, a, d] of [['Max', 'Alt, x', As.ax, o.dax], ['May', 'Alt, y', As.ay, o.day], ['Mux', 'Üst, x', As.ux, o.dux], ['Muy', 'Üst, y', As.uy, o.duy]]) if (n0(g[k])) sat(ad, n0(g[k]), a, d, `As = ${tr(a, 0)} mm²/m`);
  for (const b of o.BL) {
    const k = b.yer, ust = k[0] === 'u', y = k[1], c = n0(b.c), hc = n0(g[k]), a = As[k] + asM(c, n0(b.s)), sira = y === 'y' ? Math.max(o.ekX[k[0]], n0(g[k[0] + 'x'])) / 10 : 0, d = h - n0(g.pp) - sira - Math.max(c, hc) / 20, ad = `${b.ad || 'Bölge'} (${ust ? 'üst' : 'alt'} ${y})`;
    if (n0(b.M)) sat(ad, n0(b.M), a, d, `Hasır + ilave As = ${tr(As[k], 0)} + ${tr(a - As[k], 0)} mm²/m`); else L.push(eksik(E2 + '6.1', `Eğilme: ${ad}`, 'Bölgenin Md değeri girilmedi; eğilme denetlenmedi'));
    L.push(enAz(E2 + '8.2(2)', `Çubuk net aralığı: ${ad}`, 1e4 / (1e3 / n0(g[k[0] + 's' + y]) + 1e3 / n0(b.s)) - Math.max(c, hc), netAra(Math.max(c, hc), ayar), 'mm', { hesap: 'Hasır ve ilave çubuklar bir arada; max(φ; dg + 5; 20) mm' }));
    L.push(enAz(E2 + '8.4.4', `İlave çubuğun yarı boyu: ${ad}`, n0(b.boy) / 2, kenet(c, ayar, ust) + d, 'cm', { hesap: 'Bölge ortasındaki gerilme için iki yana ℓbd + aℓ, aℓ = d (9.2.1.3(2)); çubuk, hasırın yettiği noktayı da ayrıca geçmeli' }));
  }
  if (!P.satir.length) L.push(eksik(E2 + '6.1', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi'));
  const dv = Math.min(o.dax, o.day, o.dux, o.duy) * 10, am = Math.min(...Object.values(As));
  if (n0(g.Vd)) L.push(dayanim(E2 + '6.2.2', 'Kesme (etriyesiz)', n0(g.Vd), vrdc(m, 1e3, dv, { Asl: am }), 'kN/m', { hesap: `VRd,c = CRd,c·k·(100ρl·fck)^⅓·b·d ≥ vmin·b·d, d = ${tr(dv / 10, 1)} cm, As = ${tr(am, 0)} mm²/m` })); else L.push(eksik(E2 + '6.2.2', 'Kesme (etriyesiz)', 'Kesme kuvveti girilmedi; kesme denetlenmedi'));
  const d = (o.dax + o.day) * 5, ro = Math.sqrt(As.ax / (1e4 * o.dax) * As.ay / (1e4 * o.day));
  for (const c of g.kolonlar || []) if (n0(c.N)) {
    const kon = c.konum || 'ic', z = zimbaEc(m, { c1: n0(c.c1) * 10, c2: n0(c.c2) * 10, d, N: n0(c.N), M1: n0(c.M1), M2: n0(c.M2), konum: kon, ro, bMin: n0(c.M1) || n0(c.M2) ? 1 : ({ ic: 1.15, kenar: 1.4, kose: 1.5 })[kon], tepki: (a, q) => n0(c.q) * q.A / 1e6 }), e = z.en; if (!e) continue;
    P.kolon.push({ ad: c.ad, V: e.V, Vpr: e.r * e.u * d / 1e3, tau: e.v, fctd: e.r });
    L.push(dayanim(E2 + '6.4.4(2)', `Zımbalama: ${c.ad || 'kolon'}`, e.v, e.r, 'MPa', { hesap: `${zimbaYaz(e, d)}; vRd = vRd,c·2d/a; ilave donatı ρl’ye katılmadı` }), dayanim(E2 + '6.4.5(3)', `Kolon yüzünde üst sınır: ${c.ad || 'kolon'}`, z.v0, z.vMax, 'MPa', { hesap: 'β·VEd/(u0·d) ≤ 0,4·ν·fcd' }));
  }
  if (!P.kolon.length) L.push(eksik(E2 + '6.4', 'Zımbalama', 'Kolon yükü girilmedi; zımbalama denetlenmedi'));
  const S = n0(ayar.stokBoy) || 1200; if (Math.max(n0(g.Lx), n0(g.Ly)) + 2 * o.gn > S) L.push(bilgi(E2 + '8.7.3', 'Bindirmeli ek', `Çubuk boyunu aşan donatı kesim listesinde ${tr(1.5 * kenet(Math.max(n0(g.ax), n0(g.ux)), ayar), 0)} cm bindirmeyle bölünür; ekleri şaşırtın`));
  L.push(bilgi(E2 + '9.8', 'İç kuvvetler', 'Momentler zemin-yapı çözümlemesinden girilir; program kesiti denetler'), bilgi(E2 + '7.3', 'Çatlak genişliği', 'Temelde çatlak genişliği ayrıca hesaplanmadı; saldırgan zeminde wk denetimi gerekir'));
  return { liste: L, kapasite: P };
}
