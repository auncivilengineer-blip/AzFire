/* Tekil temel: TS 500 10.3, 8.3; TBDY 2018 16.8 */
import { takim, malzeme, alan, ucGonye, n0, tr } from './ortak.js';
import { kenet } from '../malzeme.js';
import { gonyeliYol, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { mrPlak, zimba, tabanBasinci, konsol } from './plak.js';

export const varsayilan = {
  Bx: 260, By: 260, h: 60, cx: 50, cy: 50, hKol: 80, pp: 5, cax: 16, sax: 15, cay: 16, say: 15, gon: 26, ustVar: false, cu: 12, su: 20,
  qt: 420, Df: 150, gz: 18, tan: 0.45,
  yukler: [
    { ad: '1,4G+1,6Q', N: 1750, Mx: 25, My: 20, Vx: 15, Vy: 12, kg: 1.4, tur: '' },
    { ad: 'G+Q+E(x)', N: 1450, Mx: 165, My: 40, Vx: 85, Vy: 25, kg: 1 },
    { ad: '0,9G−E(x)', N: 780, Mx: 160, My: 35, Vx: 80, Vy: 22, kg: 0.9 }
  ]
};
export const alanlar = [
  ['Boyutlar', [
    { k: 'Bx', ad: 'x boyutu', b: 'cm' }, { k: 'By', ad: 'y boyutu', b: 'cm' }, { k: 'h', ad: 'Kalınlık', b: 'cm' }, { k: 'cx', ad: 'Kolon x', b: 'cm' }, { k: 'cy', ad: 'Kolon y', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }
  ]],
  ['Donatı', [
    { k: 'cax', ad: 'Alt x çap', t: 'cap' }, { k: 'sax', ad: 'Alt x aralık', b: 'cm' }, { k: 'cay', ad: 'Alt y çap', t: 'cap' }, { k: 'say', ad: 'Alt y aralık', b: 'cm' },
    { k: 'gon', ad: 'Uç gönyesi', b: 'cm', ip: '0: düz çubuk' }, { k: 'ustVar', ad: 'Üst ızgara', t: 'anahtar' }, { k: 'cu', ad: 'Üst çap', t: 'cap', kosul: g => g.ustVar }, { k: 'su', ad: 'Üst aralık', b: 'cm', kosul: g => g.ustVar }
  ]],
  ['Zemin bilgileri', [
    { k: 'qt', ad: 'Tasarım dayanımı qt', b: 'kPa', ip: 'Zemin raporundaki qk / 1,4 (Tablo 16.2)' }, { k: 'Df', ad: 'Temel derinliği', b: 'cm' }, { k: 'gz', ad: 'Dolgu birim ağırlığı', b: 'kN/m³' }, { k: 'tan', ad: 'tan δ', b: '', ip: 'Yerinde dökme betonda en çok 0,6 (Tablo 16.3)' }
  ]],
  ['Tasarım etkileri', [{ k: 'yukler', t: 'yuk', ad: 'Yük birleşimleri (kolon altında)', sutun: [['ad', 'Birleşim'], ['N', 'N', 'kN'], ['Mx', 'M (x yönü)', 'kNm'], ['My', 'M (y yönü)', 'kNm'], ['Vx', 'Vx', 'kN'], ['Vy', 'Vy', 'kN'], ['kg', 'G katsayısı', '']] }]]
];

/* Üst ızgaranın kesitteki yeri: y 0 x kesiti (kesilen çubuklar üst y), 1 y kesiti (üst x). L: kesitin boyu */
export function ustIzgara(g, L, h, yer, y, gn = 0) {
  if (!g.ustVar) return { cubuk: [], hat: null };
  const pp = n0(g.pp), cu = n0(g.cu), k = n0(g.cax) / 10 + 0.5, z = s => h / 2 - pp - cu / 20 - s * cu / 10;
  return { cubuk: yer(L - 2 * k - 8, n0(g.su)).map(x => ({ x, y: z(y ? 0 : 1), cap: cu, rol: 'boyuna' })), hat: { x: L / 2 - k - pp, y: z(y ? 1 : 0), cap: cu, gn: -gn } };
}

export function uret(g, ayar) {
  const Bx = n0(g.Bx), By = n0(g.By), h = n0(g.h), pp = n0(g.pp), cax = n0(g.cax), cay = n0(g.cay), gn = ucGonye(n0(g.gon), Math.max(cax, cay), h - 2 * pp), T = [], X = [1, 0, 0], Y = [0, 1, 0], U = [0, 0, 1], A = [0, 0, -1];
  const xAlt = Bx >= By, z1 = pp + (xAlt ? 0 : cay / 10), z2 = pp + (xAlt ? cax / 10 : 0), yer = (L, s) => dagit(-L / 2 + pp + 4, L / 2 - pp - 4, s || 25), sek = gn > 0 ? 'U' : 'DUZ';
  const izg = (ad, c, L, D, z, yon, yr, G) => T.push(takim('boyuna', ad, c, sek, [L - 2 * pp, gn, gn], [[gonyeliYol(D === X ? [-L / 2 + pp, 0, z] : [0, -L / 2 + pp, z], D, yon, L - 2 * pp, G, G, c, ayar)]], yr.map(t => D === X ? [0, t, 0, 0] : [t, 0, 0, 0])));
  izg('alt x', cax, Bx, X, z1, U, yer(By, n0(g.sax)), gn); izg('alt y', cay, By, Y, z2, U, yer(Bx, n0(g.say)), gn);
  if (g.ustVar) { const c = n0(g.cu), k = cax / 10 + 0.5; const G2 = gn; const y2 = yer(By - 2 * k - 8, n0(g.su)), x2 = yer(Bx - 2 * k - 8, n0(g.su)); izg('üst x', c, Bx - 2 * k, X, h - pp, A, y2, G2); izg('üst y', c, By - 2 * k, Y, h - pp - c / 10, A, x2, G2); }
  const cx = n0(g.cx), cy = n0(g.cy), govde = [{ tip: 'kutu', x: -Bx / 2, y: -By / 2, z: 0, dx: Bx, dy: By, dz: h }, { tip: 'kutu', komsu: true, x: -cx / 2, y: -cy / 2, z: h, dx: cx, dy: cy, dz: n0(g.hKol) || 80 }];
  const kes = (ad, L, c, s, z, cD, zD, y) => ({ ad, b: L, h, plak: true, cubuk: [...yer(L, s).map(x => ({ x, y: z + c / 20 - h / 2, cap: c, rol: 'boyuna' })), ...ustIzgara(g, L, h, yer, y).cubuk], hat2: ustIzgara(g, L, h, yer, y, gn).hat, hat: { x: L / 2 - pp, y: zD + cD / 20 - h / 2, cap: cD, gn }, etriye: [], ciroz: [], ust: { b: 0 } });
  return {
    takimlar: T, govde, beton: Bx * By * h / 1e6, kalip: 2 * (Bx + By) * h / 1e4, eksen: 'x', boy: Bx, bolgeler: [], plan: { temel: true, Lx: Bx, Ly: By, cx, cy },
    kesitler: [{ ...kes('x kesiti', Bx, cay, n0(g.say), z2, cax, z1, 0), ust: { b: cx } }, { ...kes('y kesiti', By, cax, n0(g.sax), z1, cay, z2, 1), ust: { b: cy } }],
    ozet: { dx: h - z1 - cax / 20, dy: h - z2 - cay / 20, nx: yer(By, n0(g.sax)).length, ny: yer(Bx, n0(g.say)).length, gn }
  };
}
export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], Bx = n0(g.Bx) / 100, By = n0(g.By) / 100, h = n0(g.h), cx = n0(g.cx) / 100, cy = n0(g.cy) / 100, lx = (Bx - cx) / 2, ly = (By - cy) / 2, dx = o.dx * 10, dy = o.dy * 10, d = (dx + dy) / 2;
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'));
  L.push(enAz('TS 500 10.3.2', 'En küçük plan boyutu', Math.min(Bx, By) * 100, 70, 'cm'), enAz('TS 500 10.3.2', 'Taban alanı', Bx * By, 1, 'm²'));
  L.push(enAz('TS 500 10.3.2', 'Kalınlık', h, Math.max(25, 100 * Math.max(lx, ly) / 4), 'cm', { hesap: `max(25; konsol/4 = ${tr(100 * Math.max(lx, ly) / 4, 1)})` }));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 50, 'mm'));
  const Ax = o.nx * alan(n0(g.cax)), Ay = o.ny * alan(n0(g.cay));
  L.push(enAz('TS 500 10.3.3', 'Donatı oranı, x', Ax / (By * 1e3 * dx) * 100, 0.2, '%'), enAz('TS 500 10.3.3', 'Donatı oranı, y', Ay / (Bx * 1e3 * dy) * 100, 0.2, '%'));
  L.push(enCok('TS 500 10.3.3', 'Donatı aralığı, x', n0(g.sax), 25, 'cm'), enCok('TS 500 10.3.3', 'Donatı aralığı, y', n0(g.say), 25, 'cm'));
  for (const [y, c, l] of [['x', n0(g.cax), lx], ['y', n0(g.cay), ly]]) { const lb = kenet(c, ayar) * (o.gn >= 1.6 * c ? 0.75 : 1), v = l * 100 - n0(g.pp); L.push(enAz('TS 500 9.1.3', `Kolon yüzünden kenetlenme, ${y}`, v, lb, 'cm', { hesap: o.gn >= 1.6 * c ? '0,75·ℓb; 90° kanca, büküm sonrası düz uç ≥ 12φ' : 'ℓb; gönye 16φ’den kısa, standart kanca sayılmadı' })); }
  const yk = adli(g.yukler).filter(y => n0(y.N) > 0), P = { satir: [] }, wG = 25 * h / 100 * Bx * By + n0(g.gz) * Math.max(0, n0(g.Df) - h) / 100 * (Bx * By - cx * cy);
  let dev = null; const en = {};
  const al = (k, oran, v) => { if (!en[k] || oran > en[k].oran) en[k] = { oran, ...v }; };
  for (const y of yk) {
    const kg = n0(y.kg) || 1, W = kg * wG, N = n0(y.N), Mx = Math.abs(n0(y.Mx)) + Math.abs(n0(y.Vx)) * h / 100, My = Math.abs(n0(y.My)) + Math.abs(n0(y.Vy)) * h / 100, t = tabanBasinci(Bx, By, N + W, Mx, My);
    if (t.devrilme) { dev = y.ad; continue; }
    const w = W / (Bx * By); P.satir.push({ ad: y.ad, qmax: t.qmax, qmin: t.qmin, temas: t.temas, kose: t.kose });
    al('q', t.qmax / (n0(g.qt) || 1e-9), { ad: y.ad, t, W });
    const kx = konsol(t, Bx, By, 'x', cx / 2, w), ky = konsol(t, Bx, By, 'y', cy / 2, w), rx = mrPlak(m, Ax, By * 1e3, dx).Mr, ry = mrPlak(m, Ay, Bx * 1e3, dy).Mr;
    al('Mx', kx.M / rx, { ad: y.ad, M: kx.M, r: rx }); al('My', ky.M / ry, { ad: y.ad, M: ky.M, r: ry });
    const vx = 0.65 * m.fctd * By * 1e3 * dx / 1e3, vy = 0.65 * m.fctd * Bx * 1e3 * dy / 1e3; al('Vx', kx.V / vx, { ad: y.ad, V: kx.V, r: vx }); al('Vy', ky.V / vy, { ad: y.ad, V: ky.V, r: vy });
    const z = zimba(m, { c1: cx * 1e3, c2: cy * 1e3, d, N, M1: Mx, M2: My }), ic = t.ortada(z.b1 / 1e3, z.b2 / 1e3) - w * z.Ap / 1e6, Vpd = N - Math.max(0, ic);
    al('Z', Vpd / z.Vpr, { ad: y.ad, V: Vpd, r: z.Vpr, z });
    const Vt = Math.hypot(n0(y.Vx), n0(y.Vy)), R = (N + W) * Math.min(0.6, n0(g.tan)) / 1.1; if (Vt) al('K', Vt / R, { ad: y.ad, V: Vt, r: R });
    al('e', 1 - t.temas, { ad: y.ad, t });
  }
  if (dev) L.push(sart('TBDY 16.8.3.1', 'Devrilme', false, `${dev}: bileşke kuvvet temel tabanının dışına çıkıyor`));
  if (en.q) {
    P.enKotu = en;
    if (!n0(g.qt)) L.push(eksik('TBDY 16.8.3.1', 'Taban basıncı qo ≤ qt', 'Zemin dayanımı qt girilmedi; taban basıncı denetlenmedi'));
    if (n0(g.qt)) L.push(dayanim('TBDY 16.8.3.1', 'Taban basıncı qo ≤ qt', en.q.t.qmax, n0(g.qt), 'kPa', { hesap: `${en.q.ad}: köşedeki en büyük basınç, temel ve dolgu ağırlığı (${tr(en.q.W, 0)} kN) dahil, doğrusal dağılım (TS 500 10.3.1)` })); else L.push(uyari('TBDY 16.8.3.1', 'Taban basıncı', 'qt girilmedi'));
    L.push(en.e.oran > 0.001 ? uyari('TS 500 10.3.1', 'Taban teması', `${en.e.ad}: tabanın %${tr((1 - en.e.oran) * 100, 0)}’ı zemine basıyor; basınç dağılımı çekmesiz çözüldü`) : bilgi('TS 500 10.3.1', 'Taban teması', 'Bütün birleşimlerde tabanın tamamı basınç altında'));
    L.push(dayanim('TS 500 10.3.2', 'Eğilme, x yönü', en.Mx.M, en.Mx.r, 'kNm', { hesap: `${en.Mx.ad}: kolon yüzünde; ${o.nx}Ø${g.cax}, d = ${tr(o.dx, 1)} cm` }), dayanim('TS 500 10.3.2', 'Eğilme, y yönü', en.My.M, en.My.r, 'kNm', { hesap: `${en.My.ad}: kolon yüzünde; ${o.ny}Ø${g.cay}, d = ${tr(o.dy, 1)} cm` }));
    L.push(dayanim('TS 500 10.3.2', 'Kesme, x yönü', en.Vx.V, en.Vx.r, 'kN', { hesap: `${en.Vx.ad}: kolon yüzünde Vd ≤ 0,65·fctd·b·d` }), dayanim('TS 500 10.3.2', 'Kesme, y yönü', en.Vy.V, en.Vy.r, 'kN', { hesap: `${en.Vy.ad}: kolon yüzünde Vd ≤ 0,65·fctd·b·d` }));
    L.push(dayanim('TS 500 8.3.1', 'Zımbalama', en.Z.V, en.Z.r, 'kN', { hesap: `${en.Z.ad}: γ = ${tr(en.Z.z.g, 2)} (e = 0,4·M/N), up = ${tr(en.Z.z.up / 10, 0)} cm, d = ${tr(d / 10, 1)} cm; donatı katkısı yok` }));
    if (en.K) L.push(dayanim('TBDY 16.8.4.1', 'Yatay kayma', en.K.V, en.K.r, 'kN', { hesap: `${en.K.ad}: Rth = Ptv·tanδ/1,1; pasif direnç (0,3·Rpt) güvenli tarafta kalmak için sayılmadı` }));
  } else if (!dev) L.push(eksik('TS 500 10.3.2', 'Taban basıncı, eğilme, kesme, zımbalama', 'Yük birleşimi girilmedi; dayanım denetlenmedi'));
  if (n0(g.tan) > 0.6) L.push(sart('TBDY 16.8.4.3', 'Sürtünme katsayısı', false, 'tan δ en çok 0,6; hesapta 0,6 kullanıldı'));
  L.push(bilgi('TBDY 16.8.5', 'Bağ kirişi', 'Tekil temeller iki doğrultuda bağ kirişiyle ya da en az 15 cm döşemeyle bağlanır (ZA zeminde yapılmayabilir)'));
  return { liste: L, kapasite: P };
}
export const etiket = g => `${tr(g.Bx, 0)}×${tr(g.By, 0)} · h ${tr(g.h, 0)}`;
