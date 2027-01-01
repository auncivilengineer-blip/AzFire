/* Radye temel: ACI 318-19 13.3.4, 8.6, 22.5, 22.6 */
import { malzeme, kenet, n0, tr } from '../tipler/ortak.js';
import { asM, zimba } from '../tipler/plak.js';
import { enAz, enCok, dayanim, bilgi, uyari, eksik } from '../bicim.js';
import { A, catlakAra, malzemeSat, sikSat } from './ortak.js';
import { serit, vcPlak } from './doseme.js';
import { vcZimba, asZimba } from './temel.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), As = { ax: asM(n0(g.ax), n0(g.asx)), ay: asM(n0(g.ay), n0(g.asy)), ux: asM(n0(g.ux), n0(g.usx)), uy: asM(n0(g.uy), n0(g.usy)) }, P = { satir: [], kolon: [] }, sm = Math.min(20 * h, 450, catlakAra(m, n0(g.pp) * 10)), mn = 0.0018 * h * 1e4;
  malzemeSat(L, m, ayar, false);
  L.push(enAz(A + '13.3.1.2', 'Alt donatının faydalı yüksekliği', Math.min(o.dax, o.day) * 10, 150, 'mm'), enAz(A + '20.5.1.3.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 75, 'mm', { hesap: 'Doğrudan zemine dökülen beton; üst yüzde 50 mm yeter' }));
  for (const [ad, k] of [['Alt', 'a'], ['Üst', 'u']]) L.push(enAz(A + '13.3.4.4', `${ad} donatı, en küçük yön`, Math.min(As[k + 'x'], As[k + 'y']), mn, 'mm²/m', { hesap: '0,0018·Ag, çekme yüzünde' }), enCok(A + '8.7.2.2', `${ad} donatı aralığı`, Math.max(n0(g[k + 'sx']), n0(g[k + 'sy'])) * 10, sm, 'mm', { hesap: 'min(2h; 450; 24.3.2) mm' }));
  if (n0(g.qo) && n0(g.qt)) L.push(dayanim(A + '13.3.1.1', 'Taban basıncı', n0(g.qo), n0(g.qt), 'kPa')); else L.push(eksik(A + '13.3.1.1', 'Taban basıncı', 'qo ya da zemin dayanımı girilmedi; taban basıncı denetlenmedi'));
  let et = 1; const sat = (ad, M, a, d, hs) => { const r = serit(m, a, 1000, d * 10); et = Math.min(et, r.et); P.satir.push({ ad, Md: M, Mr: r.Mr, As: a }); L.push(dayanim(A + '8.5.2', `Eğilme: ${ad}`, M, r.Mr, 'kNm/m', { hesap: `${hs}, d = ${tr(d, 1)} cm, φ = ${tr(r.phi, 2)}` })); };
  for (const [k, ad, a, d] of [['Max', 'Alt, x', As.ax, o.dax], ['May', 'Alt, y', As.ay, o.day], ['Mux', 'Üst, x', As.ux, o.dux], ['Muy', 'Üst, y', As.uy, o.duy]]) if (n0(g[k])) sat(ad, n0(g[k]), a, d, `As = ${tr(a, 0)} mm²/m`);
  for (const b of o.BL) {
    const k = b.yer, ust = k[0] === 'u', y = k[1], c = n0(b.c), hc = n0(g[k]), a = As[k] + asM(c, n0(b.s)), sira = y === 'y' ? Math.max(o.ekX[k[0]], n0(g[k[0] + 'x'])) / 10 : 0, d = h - n0(g.pp) - sira - Math.max(c, hc) / 20, ad = `${b.ad || 'Bölge'} (${ust ? 'üst' : 'alt'} ${y})`;
    if (n0(b.M)) sat(ad, n0(b.M), a, d, `Hasır + ilave As = ${tr(As[k], 0)} + ${tr(a - As[k], 0)} mm²/m`); else L.push(eksik(A + '8.5.2', `Eğilme: ${ad}`, 'Bölgenin Md değeri girilmedi; eğilme denetlenmedi'));
    L.push(enAz(A + '25.2.1', `Çubuk net aralığı: ${ad}`, 1e4 / (1e3 / n0(g[k[0] + 's' + y]) + 1e3 / n0(b.s)) - Math.max(c, hc), Math.max(c, hc, 25, 4 / 3 * n0(ayar.agrega || 22)), 'mm', { hesap: 'Hasır ve ilave çubuklar bir arada; max(db; 4/3·dagg; 25 mm)' }));
    L.push(enAz(A + '25.4.2', `İlave çubuğun yarı boyu: ${ad}`, n0(b.boy) / 2, kenet(c, ayar, ust), 'cm', { hesap: 'Bölge ortasındaki gerilme için iki yana ℓd; çubuk, hasırın yettiği noktayı da ayrıca geçmeli' }));
  }
  if (!P.satir.length) L.push(eksik(A + '8.5.2', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi')); else L.push(enAz(A + '8.3.3.1', 'Çekme donatısı birim uzaması εt', et * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003; en elverişsiz kesit' }));
  const dv = Math.min(o.dax, o.day, o.dux, o.duy) * 10, am = Math.min(...Object.values(As));
  if (n0(g.Vd)) L.push(dayanim(A + '22.5.5.1', 'Kesme (etriyesiz)', n0(g.Vd), vcPlak(m, am, 1000, dv, 1), 'kN/m', { hesap: `φVc = 0,75·0,66·ρw^⅓·√f'c·b·d, λs = 1 (13.2.6.2), d = ${tr(dv / 10, 1)} cm, As = ${tr(am, 0)} mm²/m` })); else L.push(eksik(A + '22.5.5.1', 'Kesme (etriyesiz)', 'Kesme kuvveti girilmedi; kesme denetlenmedi'));
  const d = Math.min((o.dax + o.day) / 2, (o.dux + o.duy) / 2) * 10;
  for (const c of g.kolonlar || []) if (n0(c.N)) {
    const c1 = n0(c.c1) * 10, c2 = n0(c.c2) * 10, kon = c.konum || 'ic', z = zimba(m, { c1, c2, d, N: n0(c.N), M1: n0(c.M1), M2: n0(c.M2), konum: kon, tam: true }), V = n0(c.N) - n0(c.q) * z.Ap / 1e6, vu = z.tau(V), vr = vcZimba(m, Math.max(c1, c2) / Math.min(c1, c2), d, z.up, kon); P.kolon.push({ ad: c.ad, V, Vpr: vr * z.up * d / 1e3, tau: vu, fctd: vr });
    L.push(dayanim(A + '22.6.5.2', `Zımbalama: ${c.ad || 'kolon'}`, vu, vr, 'MPa', { hesap: `vu = Vu/(bo·d) + Σγv·M·c/Jc = ${tr(V / (z.up * d) * 1e3, 2)} + ${tr(vu - V / (z.up * d) * 1e3, 2)} MPa; Vu = ${tr(V, 0)} kN, bo = ${tr(z.up / 10, 0)} cm, d = ${tr(d / 10, 1)} cm, αs = ${({ ic: 40, kenar: 30, kose: 20 })[kon]}` }));
    const ab = asZimba(m, V * 1e3 / (z.up * d), z.up, kon) * 1e3; // mm²/m
    if (ab) { const has = Math.min(As.ax, As.ay), ilv = e => Math.max(0, ...o.BL.filter(b => b.yer === 'a' + e).map(b => asM(n0(b.c), n0(b.s)))), tum = Math.min(As.ax + ilv('x'), As.ay + ilv('y')), ad = `Zımbalama bölgesindeki alt donatı: ${c.ad || 'kolon'}`, hs = `vuv = ${tr(V / (z.up * d) * 1e3, 2)} > φ·0,17√f'c = ${tr(0.75 * 0.17 * m.kfc, 2)} MPa: kolonun iki yanında 1,5h içinde 5·vuv·bo/(φ·αs·fy)`;
      L.push(has >= ab || tum < ab ? enAz(A + '8.6.1.2', ad, has >= ab ? has : tum, ab, 'mm²/m', { hesap: hs }) : uyari(A + '8.6.1.2', ad, `Hasır ${tr(has, 0)} mm²/m, gereken ${tr(ab, 0)} mm²/m. Alt ilave bu kolonun altında iki yönde de bulunmalı`, { hesap: hs })); }
  }
  if (!P.kolon.length) L.push(eksik(A + '22.6.5.2', 'Zımbalama', 'Kolon yükü girilmedi; zımbalama denetlenmedi'));
  const S = n0(ayar.stokBoy) || 1200; if (Math.max(n0(g.Lx), n0(g.Ly)) + 2 * o.gn > S) L.push(bilgi(A + '25.5.2', 'Bindirmeli ek', `Çubuk boyunu aşan donatı kesim listesinde ${tr(1.3 * kenet(Math.max(n0(g.ax), n0(g.ux)), ayar), 0)} cm bindirmeyle bölünür; ekleri şaşırtın`));
  sikSat(L, m, Math.min(...['asx', 'asy', 'usx', 'usy'].map(k => n0(g[k]))) * 10);
  L.push(bilgi(A + '13.3.4', 'İç kuvvetler', 'Momentler zemin-yapı çözümlemesinden girilir; program kesiti denetler'));
  return { liste: L, kapasite: P };
}
