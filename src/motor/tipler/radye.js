/* Radye (kirişsiz plak temel): TS 500 10.4, 11.4.5, 8.3; TBDY 7.11.8 */
import { ad1, takim, malzeme, alan, ucGonye, n0, tr } from './ortak.js';
import { bindirme, kenet } from '../malzeme.js';
import { gonyeliYol, dagit } from '../yol.js';
import { enAz, enCok, dayanim, bilgi, uyari, eksik } from '../bicim.js';
import { asM, mrPlak, rhoB, zimba } from './plak.js';

export const varsayilan = {
  Lx: 1200, Ly: 1000, h: 60, pp: 5, ax: 16, asx: 15, ay: 16, asy: 15, ux: 16, usx: 15, uy: 16, usy: 15, gon: 25,
  bolge: [{ ad: 'Perde altı', yer: 'ay', c: 16, s: 15, boy: 500, gen: 300, x: 600, y: 500, M: 420 }],
  Vd: 260, qt: 250, qo: 145, Max: 210, May: 195, Mux: 175, Muy: 165,
  kolonlar: [{ ad: 'İç kolon', konum: 'ic', c1: 60, c2: 60, N: 2100, M1: 90, M2: 60, q: 110 }, { ad: 'Kenar kolon', konum: 'kenar', c1: 60, c2: 60, N: 1150, M1: 45, M2: 30, q: 125 }]
};
// Sonradan eklenen alanlar: eski dosyada yoksa örnek değer değil, boş gelir
export const sonradan = { bolge: [], Vd: '' };
export const alanlar = [
  ['Boyutlar', [{ k: 'Lx', ad: 'x boyutu', b: 'cm' }, { k: 'Ly', ad: 'y boyutu', b: 'cm' }, { k: 'h', ad: 'Kalınlık', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }]],
  ['Alt donatı', [{ k: 'ax', ad: 'x çap', t: 'cap' }, { k: 'asx', ad: 'x aralık', b: 'cm' }, { k: 'ay', ad: 'y çap', t: 'cap' }, { k: 'asy', ad: 'y aralık', b: 'cm' }]],
  ['Üst donatı', [{ k: 'ux', ad: 'x çap', t: 'cap' }, { k: 'usx', ad: 'x aralık', b: 'cm' }, { k: 'uy', ad: 'y çap', t: 'cap' }, { k: 'usy', ad: 'y aralık', b: 'cm' }, { k: 'gon', ad: 'Uç gönyesi', b: 'cm' }]],
  ['Bölgesel ilave donatı', [{ k: 'bolge', t: 'yuk', ad: 'Bölgesel ilave donatı', yeni: 'Bölge', ip: 'Momenti hasırın taşıyamadığı yerler: perde ve çekirdek altı, büyük açıklık ortası. Çubuklar hasırın arasına, aynı sıraya konur; x ve y, bölgenin orta noktasıdır.', sutun: [['ad', 'Bölge'], ['yer', 'Donatı', '', [['ax', 'Alt x'], ['ay', 'Alt y'], ['ux', 'Üst x'], ['uy', 'Üst y']]], ['c', 'Çap', '', 'cap'], ['s', 'Aralık', 'cm'], ['boy', 'Boy', 'cm'], ['gen', 'Genişlik', 'cm'], ['x', 'Orta x', 'cm'], ['y', 'Orta y', 'cm'], ['M', 'Md', 'kNm/m']] }]],
  ['Tasarım etkileri', [
    { k: 'qo', ad: 'En büyük taban basıncı qo', b: 'kPa' }, { k: 'qt', ad: 'Tasarım dayanımı qt', b: 'kPa', ip: 'qk / 1,4 (Tablo 16.2)' },
    { k: 'Max', ad: 'Alt moment, x', b: 'kNm/m', ip: 'İlave donatılı bölgelerin dışındaki en büyük değer' }, { k: 'May', ad: 'Alt moment, y', b: 'kNm/m' }, { k: 'Mux', ad: 'Üst moment, x', b: 'kNm/m' }, { k: 'Muy', ad: 'Üst moment, y', b: 'kNm/m' },
    { k: 'Vd', ad: 'En büyük kesme kuvveti', b: 'kN/m', ip: 'Kolon ya da perde yüzünden d uzakta' },
    { k: 'kolonlar', t: 'yuk', ad: 'Zımbalama denetlenecek kolonlar (depremde D ile büyütülmüş)', yeni: 'Kolon', ip: 'Kenar ve köşe, kolon yüzü plak kenarında sayılır. Plak kolon dışına taşıyorsa çıkmayı c1 ve c2’ye ekleyin; iç kolon kesitiyle de karşılaştırın.', sutun: [['ad', 'Kolon'], ['konum', 'Konum', '', [['ic', 'İç'], ['kenar', 'Kenar'], ['kose', 'Köşe']]], ['c1', 'c1', 'cm'], ['c2', 'c2', 'cm'], ['N', 'N', 'kN'], ['M1', 'M1', 'kNm'], ['M2', 'M2', 'kNm'], ['q', 'qzemin', 'kPa']] }
  ]]
];
export function uret(g, ayar) {
  const Lx = n0(g.Lx), Ly = n0(g.Ly), h = n0(g.h), pp = n0(g.pp), gn = ucGonye(n0(g.gon), Math.max(n0(g.ax), n0(g.ay), n0(g.ux), n0(g.uy)), h - 2 * pp), T = [], X = [1, 0, 0], Y = [0, 1, 0], U = [0, 0, 1], A = [0, 0, -1], sek = gn > 0 ? 'U' : 'DUZ';
  const yer = (L, s) => dagit(pp + 4, L - pp - 4, s || 25);
  const izg = (ad, c, L, D, z, yon, yr, ic) => T.push(takim(ic ? 'ilave' : 'boyuna', ad, c, sek, [L - 2 * pp - 2 * ic, gn, gn], [[gonyeliYol(D === X ? [pp + ic, 0, z] : [0, pp + ic, z], D, yon, L - 2 * pp - 2 * ic, gn, gn, c, ayar)]], yr.map(t => D === X ? [0, t, 0, 0] : [t, 0, 0, 0])));
  const ax = n0(g.ax), ay = n0(g.ay), ux = n0(g.ux), uy = n0(g.uy), k = Math.max(ax, ay) / 10 + 0.5;
  izg('alt x', ax, Lx, X, pp, U, yer(Ly, n0(g.asx)), 0); izg('alt y', ay, Ly, Y, pp + ax / 10, U, yer(Lx, n0(g.asy)), 0);
  izg('üst x', ux, Lx, X, h - pp, A, yer(Ly, n0(g.usx)).map(y => Math.min(Ly - pp - 6, Math.max(pp + 6, y))), k); izg('üst y', uy, Ly, Y, h - pp - ux / 10, A, yer(Lx, n0(g.usy)).map(x => Math.min(Lx - pp - 6, Math.max(pp + 6, x))), k);
  // İlave çubuk hasırla aynı sırada, aralık eşitse iki hasır çubuğunun ortasında
  const ekX = { a: 0, u: 0 }, BL = (g.bolge || []).filter(b => /^[au][xy]$/.test(b.yer) && n0(b.c) && n0(b.s) && n0(b.boy) && n0(b.gen));
  const kon = []; // konan ilave çubuklar: [yer, dik konum, baş, son]
  for (const b of BL) {
    const al = b.yer[0] === 'a', dx = b.yer[1] === 'x', c = n0(b.c), [L, W, p, q] = dx ? [Lx, Ly, n0(b.x), n0(b.y)] : [Ly, Lx, n0(b.y), n0(b.x)], s0 = Math.max(pp, p - n0(b.boy) / 2), s1 = Math.min(L - pp, p + n0(b.boy) / 2), w0 = Math.max(pp + 6, q - n0(b.gen) / 2), w1 = Math.min(W - pp - 6, q + n0(b.gen) / 2); if (s1 - s0 < 10 || w1 < w0) continue;
    if (dx) ekX[b.yer[0]] = Math.max(ekX[b.yer[0]], c);
    const sh = n0(g[b.yer[0] + 's' + b.yer[1]]), my = yer(W, sh), ad = my[1] - my[0], yr = Math.abs(sh - n0(b.s)) < .1 ? my.map(t => t + ad / 2).filter(t => t > w0 - .1 && t < w1 + .1) : dagit(w0, w1, n0(b.s)),
      // Yan yana iki bölgenin ortak kenarına düşen çubuk bir kez konur
      yl = (yr.length ? yr : [q]).filter(t => !(Math.min(Math.abs(t - w0), Math.abs(t - w1)) < 1 && kon.some(k => k[0] === b.yer && Math.abs(k[1] - t) < 1 && k[2] < s0 + 1 && k[3] > s1 - 1))), z = al ? pp + (dx ? 0 : ax / 10) : h - pp - (dx ? 0 : ux / 10), D = dx ? X : Y;
    if (!yl.length) continue; yl.forEach(t => kon.push([b.yer, t, s0, s1]));
    T.push(takim('ilave', `${ad1(al ? 'alt' : 'üst')} ${b.yer[1]} ilave`, c, 'DUZ', [s1 - s0], [[gonyeliYol(dx ? [s0, 0, z] : [0, s0, z], D, al ? U : A, s1 - s0, 0, 0, c, ayar)]], yl.map(t => dx ? [0, t, 0, 0] : [t, 0, 0, 0])));
  }
  const govde = [{ tip: 'kutu', x: 0, y: 0, z: 0, dx: Lx, dy: Ly, dz: h }];
  (g.kolonlar || []).slice(0, 4).forEach((c, i) => { const c1 = n0(c.c1), c2 = n0(c.c2), px = c.konum === 'ic' ? Lx / 2 : c.konum === 'kenar' ? Lx / 2 : c1 / 2, py = c.konum === 'ic' ? Ly / 2 : c2 / 2; govde.push({ tip: 'kutu', komsu: true, x: px - c1 / 2, y: py - c2 / 2, z: h, dx: c1, dy: c2, dz: 80 }); });
  const kes = (ad, L, cA, sA, zA, cU, sU, zU) => { const a = []; for (let x = -45; x <= 45; x += sA || 99) a.push({ x, y: zA - h / 2, cap: cA, rol: 'boyuna' }); for (let x = -45; x <= 45; x += sU || 99) a.push({ x, y: zU - h / 2, cap: cU, rol: 'ilave' }); return { ad, b: 100, h, plak: true, cubuk: a, etriye: [], ciroz: [] }; };
  const zay = pp + ax / 10 + ay / 20, zuy = h - pp - ux / 10 - uy / 20, zax = pp + ax / 20, zux = h - pp - ux / 20;
  return { takimlar: T, govde, beton: Lx * Ly * h / 1e6, kalip: 2 * (Lx + Ly) * h / 1e4, eksen: 'x', boy: Lx, bolgeler: [], plan: { temel: true, Lx, Ly }, kesitler: [kes('x donatısı, 1 m şerit', Lx, ax, n0(g.asx), zax, ux, n0(g.usx), zux), kes('y donatısı, 1 m şerit', Ly, ay, n0(g.asy), zay, uy, n0(g.usy), zuy)], ozet: { dax: h - zax, day: h - zay, dux: zux, duy: zuy, gn, ekX, BL } };
}
export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), A = { ax: asM(n0(g.ax), n0(g.asx)), ay: asM(n0(g.ay), n0(g.asy)), ux: asM(n0(g.ux), n0(g.usx)), uy: asM(n0(g.uy), n0(g.usy)) }, ro = (a, d) => a / (1000 * d * 10) * 100, P = { satir: [], kolon: [] };
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'), enAz('TS 500 10.4.2', 'Plak kalınlığı', h, 30, 'cm'), enAz('TS 500 9.5.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 50, 'mm'));
  for (const [ad, k, d] of [['Alt', 'a', [o.dax, o.day]], ['Üst', 'u', [o.dux, o.duy]]]) {
    const rx = ro(A[k + 'x'], d[0]), ry = ro(A[k + 'y'], d[1]); L.push(enAz('TS 500 10.4.3', `${ad} donatı oranı, en küçük yön`, Math.min(rx, ry), 0.15, '%', { hesap: '11.4.5 plak kuralı' }), enAz('TS 500 10.4.3', `${ad} donatı, iki yönün toplamı`, rx + ry, 0.35, '%'));
    L.push(enCok('TS 500 10.4.3', `${ad} donatı aralığı`, Math.max(n0(g[k + 'sx']), n0(g[k + 'sy'])), Math.min(20, 1.5 * h), 'cm', { hesap: 'Kısa yön sınırı iki yöne de uygulandı' }));
  }
  for (const y of ['x', 'y']) L.push(enAz('TS 500 10.4.3', `Basınç donatısı / çekme donatısı, ${y}`, Math.min(A['a' + y], A['u' + y]) / Math.max(A['a' + y], A['u' + y]), 1 / 3, ''));
  if (n0(g.qo) && n0(g.qt)) L.push(dayanim('TBDY 16.8.3.1', 'Taban basıncı qo ≤ qt', n0(g.qo), n0(g.qt), 'kPa'));
  for (const [k, ad, a, d] of [['Max', 'Alt, x', A.ax, o.dax], ['May', 'Alt, y', A.ay, o.day], ['Mux', 'Üst, x', A.ux, o.dux], ['Muy', 'Üst, y', A.uy, o.duy]]) if (n0(g[k])) { const r = mrPlak(m, a, 1000, d * 10).Mr; P.satir.push({ ad, Md: n0(g[k]), Mr: r, As: a }); L.push(dayanim('TS 500 10.4.2', `Eğilme: ${ad}`, n0(g[k]), r, 'kNm/m', { hesap: `As = ${tr(a, 0)} mm²/m, d = ${tr(d, 1)} cm` })); }
  for (const b of o.BL) { // hasır + ilave
    const k = b.yer, ust = k[0] === 'u', y = k[1], c = n0(b.c), hc = n0(g[k]), As = A[k] + asM(c, n0(b.s)), sira = y === 'y' ? Math.max(o.ekX[k[0]], n0(g[k[0] + 'x'])) / 10 : 0, d = h - n0(g.pp) - sira - Math.max(c, hc) / 20, ad = `${b.ad || 'Bölge'} (${ust ? 'üst' : 'alt'} ${y})`;
    if (n0(b.M)) { const r = mrPlak(m, As, 1000, d * 10).Mr; P.satir.push({ ad: b.ad + ', ' + (ust ? 'üst ' : 'alt ') + y, Md: n0(b.M), Mr: r, As }); L.push(dayanim('TS 500 10.4.2', `Eğilme: ${ad}`, n0(b.M), r, 'kNm/m', { hesap: `Hasır + ilave As = ${tr(A[k], 0)} + ${tr(As - A[k], 0)} mm²/m, d = ${tr(d, 1)} cm` })); }
    else L.push(eksik('TS 500 10.4.2', `Eğilme: ${ad}`, 'Bölgenin Md değeri girilmedi; eğilme denetlenmedi'));
    const kar = (ust ? 'a' : 'u') + y, As2 = A[kar] + o.BL.filter(q => q.yer === kar && Math.abs(n0(q.x) - n0(b.x)) <= n0(y === 'x' ? q.boy : q.gen) / 2 && Math.abs(n0(q.y) - n0(b.y)) <= n0(y === 'x' ? q.gen : q.boy) / 2).reduce((t, q) => t + asM(n0(q.c), n0(q.s)), 0);
    L.push(enAz('TS 500 10.4.3', `Basınç donatısı / çekme donatısı: ${ad}`, As2 / As, 1 / 3, '', { hesap: `Karşı yüzde hasır ve aynı yerdeki ilave: ${tr(As2, 0)} mm²/m` }));
    L.push(enCok('TS 500 7.3', `Çekme donatısı oranı: ${ad}`, As / (d * 1e4) * 100, .85 * rhoB(m) * 100, '%', { hesap: 'ρ ≤ 0,85·ρb; basınç donatısı hesaba katılmadı' }));
    L.push(enAz('TS 500 9.5.2', `Çubuk net aralığı: ${ad}`, 1e4 / (1e3 / n0(g[k[0] + 's' + y]) + 1e3 / n0(b.s)) - Math.max(c, hc), Math.max(c, hc, 25, 4 / 3 * n0(ayar.agrega || 22)), 'mm', { hesap: 'Hasır ve ilave çubuklar bir arada; max(φ; 4/3·Dmax; 25 mm)' }));
    L.push(enAz('TS 500 9.1.2', `İlave çubuğun yarı boyu: ${ad}`, n0(b.boy) / 2, kenet(c, ayar, ust), 'cm', { hesap: 'Bölge ortasındaki gerilme için iki yana ℓb; çubuk, hasırın yettiği noktayı da ayrıca geçmeli' }));
  }
  // Aynı yüzde, aynı doğrultuda iki bölge üst üste gelirse çubuklar aynı yere düşer
  o.BL.forEach((b, i) => o.BL.slice(i + 1).forEach(q => { const dx = b.yer[1] === 'x', ort = (e, p) => (n0(b[p]) + n0(q[p])) / 2 - Math.abs(n0(b[e]) - n0(q[e])); if (b.yer === q.yer && ort('x', dx ? 'boy' : 'gen') > 1 && ort('y', dx ? 'gen' : 'boy') > 1) L.push(uyari('TS 500 9.5.2', `Bölgeler çakışıyor: ${b.ad || 'Bölge'} – ${q.ad || 'Bölge'} (${b.yer[0] === 'u' ? 'üst' : 'alt'} ${b.yer[1]})`, 'Çakışan yerdeki çubuklar üst üste gelir ve metraja iki kez girer. Genişlikleri bölgeler yan yana kalacak biçimde ayırın.')); }));
  // 8.1.4: etriyesiz plakta kesme
  const dv = Math.min(o.dax, o.day, o.dux, o.duy) * 10;
  if (n0(g.Vd)) L.push(dayanim('TS 500 10.4.2', 'Kesme (etriyesiz)', n0(g.Vd), .65 * m.fctd * dv, 'kN/m', { hesap: `0,65·fctd·b·d, d = ${tr(dv / 10, 1)} cm` }));
  else L.push(eksik('TS 500 10.4.2', 'Kesme (etriyesiz)', 'Kesme kuvveti girilmedi; kesme denetlenmedi'));
  if (!P.satir.length) L.push(eksik('TS 500 10.4.2', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi'));
  if (!(n0(g.qo) && n0(g.qt))) L.push(eksik('TBDY 16.8.3.1', 'Taban basıncı qo ≤ qt', 'qo ya da qt girilmedi; taban basıncı denetlenmedi'));
  const d = Math.min((o.dax + o.day) / 2, (o.dux + o.duy) / 2) * 10;
  for (const c of g.kolonlar || []) if (n0(c.N)) {
    const z = zimba(m, { c1: n0(c.c1) * 10, c2: n0(c.c2) * 10, d, N: n0(c.N), M1: n0(c.M1), M2: n0(c.M2), konum: c.konum || 'ic' }), V = n0(c.N) - n0(c.q) * z.Ap / 1e6, tau = z.tau(V); P.kolon.push({ ad: c.ad, V, Vpr: z.Vpr, tau, fctd: m.fctd });
    L.push(dayanim('TS 500 8.3.1', `Zımbalama: ${c.ad || 'kolon'}`, V, z.Vpr, 'kN', { hesap: `γ = ${tr(z.g, 2)} (e = 0,4·M/N), up = ${tr(z.up / 10, 0)} cm, d = ${tr(d / 10, 1)} cm; temelde donatı katkısı sayılmaz (TS 500 10.4.2)` }));
    if (n0(c.M1) || n0(c.M2)) L.push(dayanim('TBDY 7.11.8', `Zımbalama gerilmesi: ${c.ad || 'kolon'}`, tau * 1e3, m.fctd * 1e3, 'kPa', { hesap: `τpd = Vpd/(up·d) + Σ(1 − γf)·M·c/J = ${tr(V / (z.up * d) * 1e6, 0)} + ${tr(tau * 1e3 - V / (z.up * d) * 1e6, 0)} kPa; γf = ${tr(z.K1.gf, 2)} ve ${tr(z.K2.gf, 2)}` }));
  }
  if (!P.kolon.length) L.push(eksik('TS 500 8.3.1', 'Zımbalama', 'Kolon yükü girilmedi; zımbalama denetlenmedi'));
  const S = n0(ayar.stokBoy) || 1200; if (Math.max(n0(g.Lx), n0(g.Ly)) + 2 * o.gn > S) L.push(bilgi('TS 500 9.2.5', 'Bindirmeli ek', `Çubuk boyunu aşan donatı kesim listesinde ${tr(bindirme(Math.max(n0(g.ax), n0(g.ux)), ayar), 0)} cm bindirmeyle bölünür; ekleri şaşırtın`));
  if (h >= 100) L.push(uyari('TS 500 10.4.3', 'Kalın plak', 'Yatay döküm derzi olacaksa sürtünme kesmesi için düşey donatı gerekir'));
  L.push(bilgi('TS 500 10.4.1', 'İç kuvvetler', 'Momentler zemin-yapı çözümlemesinden girilir; program kesiti denetler'));
  return { liste: L, kapasite: P };
}
export const etiket = g => `${tr(n0(g.Lx) / 100, 2)}×${tr(n0(g.Ly) / 100, 2)} m · h ${tr(g.h, 0)}`;
