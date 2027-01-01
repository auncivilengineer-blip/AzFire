/* Kazıklı temel: tek kolonun altında dikdörtgen başlık ve düşey, yuvarlak betonarme kazıklar.
     TBDY 2018 16.9, 16.10, Tablo 16.4; TS 500 7.4, 8.1, 8.3, 9.1, 10.3 (TS 500'de kazık başlığına özel kural yoktur)
     ACI 318-19 13.4.6, 18.13.5, 21.2, 22.4–22.6, 22.8, 25.4; IBC 1810
     EN 1997-1 7.6, 7.7, Ek A; EN 1992-1-1 2.3.4.2, 2.4.2.5, 6.2.2(6), 6.4, 6.5, 9.8.1, 9.8.5; EN 1998-1 5.8.4
   z = 0: başlığın altı, orta nokta. Kazık boyu Lp buradan aşağı ölçülür; kazık başı gm kadar başlığın içine girer.
   Çizim ölçüleri cm; hesapta boylar m, kuvvet kN (kazik.js). */
import { ADET } from '../../dil.js';
import { takim, malzeme, alan, kenet, ucGonye, yuvUst, n0, tr, vcr, vw } from './ortak.js';
import { ustIzgara } from './temel.js';
import { gonyeliYol, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { mrPlak, zimba } from './plak.js';
import { kod } from '../kural.js';
import { daire, kesitHazirla, cevre, ikiEksenliOran, phiAci } from '../kesit.js';
import { kazikYer, kazikYuk, tekKazik, blokGrup, yatayKazik, disPay, yanKazik, kazikCevre, kafes } from '../kazik.js';
import { A, PHI_V, ldh, lamS, catlakAra, malzemeSat, vc, vs, avMin, sargiOran } from '../aci/ortak.js';
import { serit, vcPlak } from '../aci/doseme.js';
import { vcZimba } from '../aci/temel.js';
import { E2, E8, dch, dcl, asMin, vrdc, vrd } from '../ec/ortak.js';
import { zimbaEc } from '../ec/zimba.js';
import { zimbaYaz } from '../ec/temel.js';

export const varsayilan = {
  Bx: 330, By: 330, h: 100, cx: 60, cy: 60, hKol: 80, pp: 5, pt: 7.5,
  nx: 2, ny: 2, sx: 200, sy: 200, orta: false, D: 65, Lp: 1500, gm: 5, yap: 'fore',
  cax: 20, sax: 15, cay: 20, say: 15, gon: 32, ustVar: true, cu: 14, su: 20,
  np: 12, cp: 20, la: '', cs: 10, ss: 10, Ls: 130, sn: 20, pk: 7.5,
  kap: 'tabaka', zemin: [{ ad: 'Dolgu, gevşek kum', t: 4, qs: 25 }, { ad: 'Orta sıkı kum', t: 6, qs: 45 }, { ad: 'Sıkı kum', t: 8, qs: 65 }], qb: 3500, Qks: '', Qku: '', yt: false, FS: '', yak: 'da1', ksi: 1.4, Df: 150, gz: 18,
  yat: 'nh', nh: 5000, ks: '', Mg: '', Qty: 120,
  yukler: [
    { ad: '1,4G+1,6Q', N: 4000, Mx: 60, My: 50, Vx: 30, Vy: 25, kg: 1.4, tur: '' },
    { ad: 'G+Q+E(x)', N: 3200, Mx: 450, My: 130, Vx: 220, Vy: 65, kg: 1, tur: '' },
    { ad: '0,9G−E(x)', N: 1900, Mx: 440, My: 120, Vx: 210, Vy: 60, kg: 0.9, tur: '' }
  ]
};
const ec_ = (g, a) => kod(a) === 'ec', ac_ = (g, a) => kod(a) === 'aci', tb = g => g.kap !== 'deger', dg = g => g.kap === 'deger';
export const alanlar = [
  ['Başlık', [
    { k: 'Bx', ad: 'x boyutu', b: 'cm' }, { k: 'By', ad: 'y boyutu', b: 'cm' }, { k: 'h', ad: 'Başlık yüksekliği', b: 'cm' }, { k: 'cx', ad: 'Kolon x', b: 'cm' }, { k: 'cy', ad: 'Kolon y', b: 'cm' },
    { k: 'pp', ad: 'Net örtü, yan ve üst', b: 'cm' }, { k: 'pt', ad: 'Net örtü, alt', b: 'cm', ip: 'Başlığın altından alt donatıya. Donatı kazık başlarının üstünde kalmalı' }
  ]],
  ['Kazıklar', [
    { k: 'nx', ad: 'x yönünde kazık', b: ADET }, { k: 'ny', ad: 'y yönünde kazık', b: ADET }, { k: 'sx', ad: 'x yönünde aralık', b: 'cm', ip: 'Kazık ekseninden eksenine', kosul: g => n0(g.nx) > 1 }, { k: 'sy', ad: 'y yönünde aralık', b: 'cm', ip: 'Kazık ekseninden eksenine', kosul: g => n0(g.ny) > 1 },
    { k: 'orta', ad: 'Ortada beşinci kazık', t: 'anahtar', kosul: g => n0(g.nx) === 2 && n0(g.ny) === 2 },
    { k: 'D', ad: 'Kazık çapı', b: 'cm' }, { k: 'Lp', ad: 'Kazık boyu', b: 'cm', ip: 'Başlığın altından kazık ucuna' }, { k: 'gm', ad: 'Başlığa giren kazık başı', b: 'cm', ip: 'Kırılıp temizlenmiş kazık başının başlık içinde kalan boyu' },
    { k: 'yap', ad: 'Yapım yöntemi', t: 'secim', s: [['fore', 'Fore kazık'], ['cfa', 'CFA (sürekli burgu)'], ['cakma', 'Çakma, önüretimli']], kosul: (g, a) => kod(a) !== 'tr' }
  ]],
  ['Zemin bilgileri', [
    { k: 'kap', ad: 'Kazık taşıma gücü', t: 'secim', s: [['tabaka', 'Zemin tabakalarından'], ['deger', 'Rapordaki tek kazık değeri']] },
    { k: 'zemin', t: 'yuk', ad: 'Zemin tabakaları (başlık altından aşağı)', yeni: 'Tabaka', ip: 'qs: birim çevre sürtünmesi, karakteristik. Oturan zeminde eksi yazın: negatif sürtünme kazığa yük olarak eklenir', sutun: [['ad', 'Tabaka'], ['t', 'Kalınlık', 'm'], ['qs', 'qs', 'kPa']], kosul: tb },
    { k: 'qb', ad: 'Birim uç direnci qb', b: 'kPa', ip: 'Karakteristik, kazık ucunda', kosul: tb }, { k: 'Qks', ad: 'Çevre sürtünmesi Qks', b: 'kN', ip: 'Tek kazık, karakteristik', kosul: dg }, { k: 'Qku', ad: 'Uç direnci Qku', b: 'kN', ip: 'Tek kazık, karakteristik', kosul: dg },
    { k: 'yt', ad: 'Sahada yükleme deneyi var', t: 'anahtar', ip: 'TBDY 16.9.2.2: her binada en az bir deney ve kazıkların en az %1’i', kosul: (g, a) => kod(a) !== 'ec' },
    { k: 'FS', ad: 'Güvenlik katsayısı', b: '', yer: 'otomatik', ip: 'Boş: deney yoksa 3, varsa 2', kosul: ac_ },
    { k: 'yak', ad: 'Tasarım yaklaşımı', t: 'secim', s: [['da1', 'DA1'], ['da2', 'DA2']], ip: 'EN 1997-1 2.4.7.3.4; ulusal ek belirler', kosul: ec_ }, { k: 'ksi', ad: 'ξ ya da model katsayısı', b: '', ip: 'qs ve qb bu sayıya bölünür (EN 1997-1 7.6.2.3, Tablo A.10; ulusal ek). Değerler zaten karakteristikse 1', kosul: ec_ },
    { k: 'Df', ad: 'Başlık altının derinliği', b: 'cm', ip: 'Zemin yüzeyinden' }, { k: 'gz', ad: 'Dolgu birim ağırlığı', b: 'kN/m³' }
  ]],
  ['Yatay yük', [
    { k: 'Qty', ad: 'Tek kazığın yatay dayanımı', b: 'kN', ip: 'Zemin raporundaki tasarım değeri; grup etkisi işlenmiş olmalı' },
    { k: 'yat', ad: 'Kazık başı momenti', t: 'secim', s: [['nh', 'Kum, yumuşak kil (nh)'], ['ks', 'Katı kil (sabit k)'], ['gir', 'Kendim gireceğim']], ip: 'Yatay yükten; kazık başı başlığa ankastre, kazık uzun kabul edilir' },
    { k: 'nh', ad: 'Yatak katsayısı artışı nh', b: 'kN/m³', ip: 'k = nh·z. Aralık 8D’den azsa grup etkisiyle azaltılmış değeri yazın', kosul: g => g.yat !== 'ks' && g.yat !== 'gir' }, { k: 'ks', ad: 'Yatak katsayısı k = kh·D', b: 'kN/m²', ip: 'Derinlikle sabit. Aralık 8D’den azsa grup etkisiyle azaltılmış değeri yazın', kosul: g => g.yat === 'ks' },
    { k: 'Mg', ad: 'Kazık başı momenti', b: 'kNm', ip: 'Tek kazıkta, en elverişsiz birleşimdeki değer', kosul: g => g.yat === 'gir' }
  ]],
  ['Başlık donatısı', [
    { k: 'cax', ad: 'Alt x çap', t: 'cap' }, { k: 'sax', ad: 'Alt x aralık', b: 'cm' }, { k: 'cay', ad: 'Alt y çap', t: 'cap' }, { k: 'say', ad: 'Alt y aralık', b: 'cm' }, { k: 'gon', ad: 'Uç gönyesi', b: 'cm', ip: '0: düz çubuk' },
    { k: 'ustVar', ad: 'Üst ızgara', t: 'anahtar' }, { k: 'cu', ad: 'Üst çap', t: 'cap', kosul: g => g.ustVar }, { k: 'su', ad: 'Üst aralık', b: 'cm', kosul: g => g.ustVar }
  ]],
  ['Kazık donatısı', [
    { k: 'np', ad: 'Boyuna çubuk sayısı', b: ADET }, { k: 'cp', ad: 'Boyuna çap', t: 'cap' }, { k: 'la', ad: 'Başlıkta kenetlenme', b: 'cm', yer: 'otomatik', ip: 'Kazık başından yukarı, düz çubuk' },
    { k: 'cs', ad: 'Spiral çapı', t: 'cap', ince: true }, { k: 'ss', ad: 'Spiral adımı, üst bölge', b: 'cm' }, { k: 'Ls', ad: 'Üst bölgenin boyu', b: 'cm', ip: 'Başlığın altından aşağı' }, { k: 'sn', ad: 'Spiral adımı, altta', b: 'cm' }, { k: 'pk', ad: 'Net örtü, kazıkta', b: 'cm', ip: 'Spiralin dışından' }
  ]],
  ['Tasarım etkileri', [{ k: 'yukler', t: 'yuk', ad: 'Yük birleşimleri (kolon altında)', ip: 'Başlık ve üstündeki dolgunun ağırlığı G katsayısıyla çarpılıp eklenir', sutun: [['ad', 'Birleşim'], ['N', 'N', 'kN'], ['Mx', 'M (x yönü)', 'kNm'], ['My', 'M (y yönü)', 'kNm'], ['Vx', 'Vx', 'kN'], ['Vy', 'Vy', 'kN'], ['kg', 'G katsayısı', '']] }]]
];

/* Geometri, m ve kN. X, Y: en dış kazık ekseni; ax, ay: oradan başlık kenarına; en: en yakın iki kazığın aralığı */
export function sistem(g) {
  const c = k => n0(g[k]) / 100, nx = Math.max(1, Math.round(n0(g.nx))), ny = Math.max(1, Math.round(n0(g.ny))), sx = nx > 1 ? c('sx') : 0, sy = ny > 1 ? c('sy') : 0, Bx = c('Bx'), By = c('By'), h = c('h'), cx = c('cx'), cy = c('cy');
  const yer = kazikYer({ nx, ny, sx, sy, orta: g.orta }), X = (nx - 1) / 2 * sx, Y = (ny - 1) / 2 * sy; let en = Infinity;
  yer.forEach((p, i) => yer.forEach((q, j) => { if (j > i) en = Math.min(en, Math.hypot(p[0] - q[0], p[1] - q[1])); }));
  return { Bx, By, h, cx, cy, D: c('D'), L: c('Lp'), nx, ny, sx, sy, yer, n: yer.length, X, Y, ax: Bx / 2 - X, ay: By / 2 - Y, en, wG: 25 * h * Bx * By + n0(g.gz) * Math.max(0, c('Df') - h) * (Bx * By - cx * cy) };
}

/* EN 1997-1 Tablo A.6–A.8 (önerilen değerler): uç γb, çevre basınç γs, çevre çekme γs;t */
const GR = { cakma: { R1: [1, 1, 1.25], R2: [1.1, 1.1, 1.15], R4: [1.3, 1.3, 1.6] }, fore: { R1: [1.25, 1, 1.25], R2: [1.1, 1.1, 1.15], R4: [1.6, 1.3, 1.6] }, cfa: { R1: [1.1, 1, 1.25], R2: [1.1, 1.1, 1.15], R4: [1.45, 1.3, 1.6] } };
/* Kazığın ve bloğun tasarım dayanımı, kN. Negatif sürtünme dayanımdan düşülür. al(kg): kg, satırın G katsayısı; EC'de DA1-1 ile DA1-2'yi ayırır */
export function zeminDirenci(g, ayar, s) {
  const kk = kod(ayar), deger = g.kap === 'deger', t = deger ? { Qs: n0(g.Qks), Qb: n0(g.Qku), Qn: 0, boy: Infinity } : tekKazik({ D: s.D, L: s.L, tabaka: g.zemin, qb: n0(g.qb) });
  const blk = deger || s.n < 2 ? null : blokGrup({ Bg: 2 * s.X + s.D, Lg: 2 * s.Y + s.D, L: s.L, tabaka: g.zemin, qb: n0(g.qb) });
  const kat = kg => {
    if (kk === 'tr') return g.yt ? { b: 1.5, s: 1.3, t: 1.4, n: 1, k: 1 } : { b: 2, s: 1.5, t: 1.6, n: 1, k: 1 };
    if (kk === 'aci') { const F = n0(g.FS) > 0 ? n0(g.FS) : g.yt ? 2 : 3; return { b: F, s: F, t: Math.max(F, g.yt ? 2 : 3), n: 1, k: 1 }; }
    const r = g.yak === 'da2' ? 'R2' : kg > 1.0001 ? 'R1' : 'R4', [b, ss, st] = (GR[g.yap] || GR.fore)[r]; return { ad: r, b, s: ss, t: st, n: r === 'R4' ? 1 : 1.35, k: n0(g.ksi) > 0 ? n0(g.ksi) : 1 };
  };
  const R = (q, e) => (q.Qb / e.b + q.Qs / e.s) / e.k - e.n * q.Qn;
  return { ...t, blk, al: kg => { const e = kat(kg); return { e, tek: R(t, e), blok: blk ? R(blk, e) : null, cek: t.Qs / (e.t * e.k) }; } };
}
/* Her birleşimde kazık yükleri. T: başlık ve dolgu ağırlığıyla, F: ağırlıksız (başlığın kesit etkileri), H: kazık başına yatay yük */
export const yukler = (g, s) => adli(g.yukler).filter(y => n0(y.N)).map(y => {
  const N = n0(y.N), h = s.h, Mx = Math.abs(n0(y.Mx)) + Math.abs(n0(y.Vx)) * h, My = Math.abs(n0(y.My)) + Math.abs(n0(y.Vy)) * h, W = (n0(y.kg) || 1) * s.wG, V = Math.hypot(n0(y.Vx), n0(y.Vy));
  return { ad: y.ad, kg: n0(y.kg) || 1, ze: y.tur !== 'kesit', ke: y.tur !== 'zemin', N, Mx, My, W, V, H: V / s.n, T: kazikYuk(s.yer, N + W, Mx, My), F: kazikYuk(s.yer, N, Mx, My) };
});
/* Taşıma gücünü bütün birleşimlerde sağlayan en kısa kazık, cm (50 cm adım, girilen tabakaların sonuna kadar); yoksa 0 */
export function yeterBoy(g, ayar) {
  if (g.kap === 'deger') return 0; const top = (g.zemin || []).reduce((t, k) => t + Math.max(0, n0(k.t)), 0) * 100;
  for (let Lp = Math.ceil(n0(g.Lp) / 50) * 50; Lp <= top + 1e-6; Lp += 50) { const q = { ...g, Lp }, s = sistem(q), Z = zeminDirenci(q, ayar, s); if (yukler(q, s).filter(y => y.ze).every(y => { const r = Z.al(y.kg); return y.T.max <= r.tek && -y.T.min <= r.cek && (r.blok == null || y.N + y.W <= r.blok); })) return Lp; }
  return 0;
}

/* Spiral: dış çapı A, z0 ile z1 arasında, adımı s; iki ucunda 1,5 sarım üst üste. Boyu helisin tam boyudur; çizimin kirişleri aynı boyu versin diye yarıçap binde birkaç büyütülür. cm */
export function spiral(dis, cap, s, z0, z1) {
  const f = cap / 10, r = (dis - f) / 2, H = Math.max(0, z1 - z0 - 3 * f), P = 2 * Math.PI, yol = []; let t = 0, z = z0, boy = 0;
  for (const [n, a] of [[1.5, f], [H / (s || 20), s || 20], [1.5, f]]) {
    if (n < 1e-6) continue; const k = Math.max(1, Math.ceil(n * 16)), q = P * n / k, R = r * (q / 2) / Math.sin(q / 2); boy += n * Math.hypot(P * r, a);
    for (let i = yol.length ? 1 : 0; i <= k; i++) yol.push([R * Math.cos(t + q * i), R * Math.sin(t + q * i), z + a * n * i / k]); t += P * n; z += a * n;
  }
  return { boy, yol };
}

export function uret(g, ayar) {
  const c = k => n0(g[k]), s = sistem(g), Bx = c('Bx'), By = c('By'), h = c('h'), pp = c('pp'), pt = c('pt'), cax = c('cax'), cay = c('cay'), gn = ucGonye(c('gon'), Math.max(cax, cay), h - pp - pt), T = [], X = [1, 0, 0], Y = [0, 1, 0], U = [0, 0, 1], As = [0, 0, -1];
  const xAlt = Bx >= By, z1 = pt + (xAlt ? 0 : cay / 10), z2 = pt + (xAlt ? cax / 10 : 0), dz = (L, a) => dagit(-L / 2 + pp + 4, L / 2 - pp - 4, a || 25), sek = gn > 0 ? 'U' : 'DUZ';
  const izg = (ad, cap, L, D, z, yon, yr) => T.push(takim('boyuna', ad, cap, sek, [L - 2 * pp, gn, gn], [[gonyeliYol(D === X ? [-L / 2 + pp, 0, z] : [0, -L / 2 + pp, z], D, yon, L - 2 * pp, gn, gn, cap, ayar)]], yr.map(t => D === X ? [0, t, 0, 0] : [t, 0, 0, 0])));
  izg('alt x', cax, Bx, X, z1, U, dz(By, c('sax'))); izg('alt y', cay, By, Y, z2, U, dz(Bx, c('say')));
  if (g.ustVar) { const cu = c('cu'), k = cax / 10 + 0.5; izg('üst x', cu, Bx - 2 * k, X, h - pp, As, dz(By - 2 * k - 8, c('su'))); izg('üst y', cu, By - 2 * k, Y, h - pp - cu / 10, As, dz(Bx - 2 * k - 8, c('su'))); }
  /* Kazık donatısı */
  const D = c('D'), Lp = c('Lp'), gm = c('gm'), np = Math.max(3, Math.round(c('np'))), cp = c('cp'), cs = c('cs'), dis = D - 2 * c('pk'), rb = dis / 2 - cs / 10 - cp / 20, za = -Lp + 10, lb = yuvUst(kenet(cp, ayar), 5), la = Math.max(0, Math.min(c('la') > 0 ? c('la') : lb, h - pp - gm)), Ls = Math.min(Math.max(0, c('Ls')), Lp - 10), merkez = s.yer.map(p => [100 * p[0], 100 * p[1]]), cub = Array.from({ length: np }, (_, i) => { const t = Math.PI / 2 + 2 * Math.PI * i / np; return [rb * Math.cos(t), rb * Math.sin(t)]; }), ek = { yuz: true };
  if (!(rb > 1) || !(Lp > 60)) throw new Error('Kazık donatısı kesite sığmıyor');
  T.push(takim('boyuna', 'kazık boyuna', cp, 'DUZ', [gm + la - za], [[[[0, 0, za], [0, 0, gm + la]]]], merkez.flatMap(m => cub.map(q => [m[0] + q[0], m[1] + q[1], 0, 0])), ek));
  for (const [ad, a, b, adim] of [['kazık spirali, üst bölge', -Ls, gm, c('ss')], ['kazık spirali, alt bölge', za, -Ls, c('sn')]]) if (b - a > 1 && cs) { const q = spiral(dis, cs, adim, a, b); T.push(takim('etriye', ad, cs, 'SPIRAL', [dis, adim, q.boy], [[q.yol]], merkez.map(m => [m[0], m[1], 0, 0]), ek)); }
  const cx = c('cx'), cy = c('cy'), hK = c('hKol') || 80, govde = [{ tip: 'kutu', x: -Bx / 2, y: -By / 2, z: 0, dx: Bx, dy: By, dz: h }, ...merkez.map(m => ({ tip: 'silindir', x: m[0], y: m[1], r: D / 2, z: -Lp, dz: Lp + gm })), { tip: 'kutu', komsu: true, x: -cx / 2, y: -cy / 2, z: h, dx: cx, dy: cy, dz: hK }];
  const kes = (ad, L, cap, a, z, cD, zD, k, y) => ({ ad, b: L, h, plak: true, cubuk: [...dz(L, a).map(x => ({ x, y: z + cap / 20 - h / 2, cap, rol: 'boyuna' })), ...ustIzgara(g, L, h, dz, y).cubuk], hat2: ustIzgara(g, L, h, dz, y, gn).hat, hat: { x: L / 2 - pp, y: zD + cD / 20 - h / 2, cap: cD, gn }, etriye: [], ciroz: [], ust: { b: k } });
  const xs = [...new Set(merkez.map(m => Math.round(m[0] * 10) / 10))].sort((a, b) => a - b), zd = -Lp - 25, xk = Bx / 2 + 30, xl = -Bx / 2 - 30, t1 = v => tr(v, 1), Df = c('Df');
  const olcu = [...xs.slice(1).map((x, i) => [xs[i], zd, x, zd, true, t1(x - xs[i])]), [xs.at(-1) - D / 2, zd - 40, xs.at(-1) + D / 2, zd - 40, true, 'Ø' + t1(D)], [xk, 0, xk, h, true, t1(h)], [xk, -Lp, xk, 0, true, t1(Lp)], ...(Ls > 1 ? [[xl, -Ls, xl, 0, false, `Ø${cs}/${t1(c('ss'))}, ${t1(Ls)} cm`]] : []), [xl, za, xl, -Ls, false, `Ø${cs}/${t1(c('sn'))}, ${t1(-za - Ls)} cm`]];
  return {
    takimlar: T, govde, beton: (Bx * By * h + s.n * Math.PI * D * D / 4 * Lp) / 1e6, kalip: 2 * (Bx + By) * h / 1e4, eksen: 'x', boy: Bx, bolgeler: [], plan: { temel: true, Lx: Bx, Ly: By, cx, cy }, olcu,
    zemin: Df > h ? [[[-Bx / 2 - 30, Df], [-cx / 2, Df]], [[cx / 2, Df], [Bx / 2 + 30, Df]]] : [],
    kir: Lp - Ls > 260 ? [-Ls - 60, -Lp + 90] : null, // ekrandaki boykesitte atlanan aralık
    kesitler: [kes('x kesiti', Bx, cay, c('say'), z2, cax, z1, cx, 0), kes('y kesiti', By, cax, c('sax'), z1, cay, z2, cy, 1), { ad: 'Kazık kesiti', daire: D, b: D, h: D, cubuk: cub.map(q => ({ x: q[0], y: q[1], cap: cp, rol: 'boyuna' })), etriye: [{ daire: dis, cap: cs }], ciroz: [] }],
    ozet: { dx: h - z1 - cax / 20, dy: h - z2 - cay / 20, ax: dz(By, c('sax')).length, ay: dz(Bx, c('say')).length, du: h - pp - c('cu') / 10, aux: dz(By - 2 * (cax / 10 + 0.5) - 8, c('su')).length, auy: dz(Bx - 2 * (cax / 10 + 0.5) - 8, c('su')).length, gn, la, lb, Ls, np, cub, dis, rb }
  };
}

const MD = {
  tr: { p: 'TBDY 16.9.3.1', blok: 'TBDY 16.9.3.3', cek: 'TBDY 16.9.3.1', yat: 'TBDY 16.9.4.1', ara: 'TBDY 16.9.3.3', egl: 'TS 500 10.3.2', kes: 'TS 500 10.3.2', zim: 'TS 500 8.3.1', ken: 'TS 500 9.1.3', bag: 'TS 500 10.3.2', baz: 'TBDY 16.9.4.2' },
  aci: { p: 'IBC 1810.3.3.1', blok: 'IBC 1810.2.5', cek: 'IBC 1810.3.3.1.5', yat: 'IBC 1810.3.3.2', ara: 'IBC 1810.2.5', egl: A + '13.2.7.1', kes: A + '13.4.6.3', zim: A + '13.4.6.3', ken: A + '13.2.8', bag: A + '13.4.6.4', baz: 'IBC 1810.2.4' },
  ec: { p: 'EN 1997-1 7.6.2.1', blok: 'EN 1997-1 7.6.2.1(4)', cek: 'EN 1997-1 7.6.3.1', yat: 'EN 1997-1 7.7.1', ara: 'EN 1997-1 7.6.2.1(4)', egl: E2 + '9.8.1(2)', kes: E2 + '6.2.2(6)', zim: E2 + '6.4', ken: E2 + '6.5.4(7)', bag: E2 + '9.8.1(2)', baz: 'EN 1997-1 7.7.3' }
};

/* Kazık kesiti, mm. EC: yerinde dökme kazıkta azaltılmış çap (2.3.4.2) ve kf = 1,1 (2.4.2.5) */
export function kazikKesiti(g, ayar, m, o) {
  const D = n0(g.D) * 10, yer = kod(ayar) === 'ec' && g.yap !== 'cakma', De = yer ? D < 400 ? D - 20 : D <= 1000 ? 0.95 * D : D - 50 : D, kf = yer ? 1.1 : 1, me = kf > 1 ? { ...m, fcd: m.fcd / kf, sb: m.sb / kf, fctd: m.fctd / kf, gmc: m.gmc * kf } : m;
  const k = kesitHazirla({ poly: daire(De), cubuk: o.cub.map(q => ({ x: q[0] * 10, y: q[1] * 10, cap: n0(g.cp) })), m: me, ...(kod(ayar) === 'aci' && { phi: phiAci(m) }) });
  return { D, De, kf, m: me, k, Ac: Math.PI * De * De / 4, As: o.cub.length * alan(n0(g.cp)) };
}

export function denetle(g, ayar, u) {
  const kk = kod(ayar), T = kk === 'tr', C = kk === 'aci', E = kk === 'ec', md = MD[kk], c = k => n0(g[k]), m = malzeme(ayar), s = sistem(g), o = u.ozet, L = [], Z = zeminDirenci(g, ayar, s), yk = yukler(g, s), en = {}, al = (k, oran, v) => { if (!en[k] || oran > en[k].oran) en[k] = { oran, ...v }; }, k0 = x => tr(x, 0), k2 = x => tr(x, 2);
  const { Bx, By, h, cx, cy, D, yer } = s, dx = o.dx * 10, dy = o.dy * 10, d = (dx + dy) / 2, Ax = o.ax * alan(c('cax')), Ay = o.ay * alan(c('cay')), dag = y => s.yer.map(p => Math.max(Math.abs(p[0]) - cx / 2, Math.abs(p[1]) - cy / 2))[y], bos = Math.min(...s.yer.map((_, i) => dag(i))) - D / 2, dis = Math.max(...s.yer.map((_, i) => dag(i)));
  /* Malzeme ve yerleşim */
  if (T) L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa')); else if (C) malzemeSat(L, m, ayar, false); else L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'));
  if (s.n < 2) L.push(sart(md.p, 'Kazık sayısı', false, 'Bu hesap en az iki kazıklı başlık içindir'));
  const tasma = Math.min(s.ax, s.ay) - D / 2, oran = s.en / D;
  if (C) L.push(enAz('IBC 1810.3.11', 'Kazık yüzünden başlık kenarına', tasma * 1e3, 102, 'mm'), enAz('IBC 1810.3.11', 'Kazık başının başlığa girmesi', c('gm') * 10, 76, 'mm'));
  else L.push(tasma < 0 ? sart(md.ara, 'Kazık yüzünden başlık kenarına', false, 'Kazık başlığın dışına taşıyor') : (tasma < 0.15 - 1e-9 ? uyari : bilgi)(E ? E2 + '9.8.1(1)' : md.ara, 'Kazık yüzünden başlık kenarına', `${k0(tasma * 100)} cm. Yönetmelik sayı vermez; kazıkların yerinden kaymasına ve donatının kenetlenmesine yetecek pay bırakılır (çoğunlukla en az 15 cm)`));
  if (s.n > 1) L.push(oran < 1 ? sart(md.ara, 'Kazık aralığı', false, 'Kazıklar üst üste biniyor') : (oran < 3 - 1e-6 ? uyari : bilgi)(md.ara, 'Kazık aralığı', oran < 3 - 1e-6 ? `${tr(oran, 1)}D: 3D’den sık kazıklar birbirini etkiler; grup taşıma gücü ve oturma zemin raporunda ayrıca incelenmelidir` : `${tr(oran, 1)}D. Yatay yükte grup etkisi 8D’ye kadar sürer; yatay dayanım ve yatak katsayısı buna göre azaltılmış olmalı`));
  if (c('pt') < c('gm') - 1e-6) L.push(uyari(md.ara, 'Kazık başı ve alt donatı', 'Alt donatı kazık başının içinden geçiyor; alt örtüyü kazık başının girme boyundan büyük alın'));

  /* Birleşimler */
  const wq = y => y.W / (Bx * By), mu = kazikKesiti(g, ayar, m, o), EI = m.Ec * 1e3 * Math.PI * D ** 4 / 64, kY = y => g.yat === 'gir' ? (c('Mg') > 0 && y.V ? { M: c('Mg') } : null) : yatayKazik({ H: y.H, EI, L: s.L, nh: g.yat === 'ks' ? 0 : c('nh'), ks: g.yat === 'ks' ? c('ks') : 0 });
  const rx = C ? serit(m, Ax, By * 1e3, dx) : mrPlak(m, Ax, By * 1e3, dx), ry = C ? serit(m, Ay, Bx * 1e3, dy) : mrPlak(m, Ay, Bx * 1e3, dy), du = o.du * 10, Aux = g.ustVar ? o.aux * alan(c('cu')) : 0, Auy = g.ustVar ? o.auy * alan(c('cu')) : 0, ust = (As, b) => As ? (C ? serit(m, As, b, du) : mrPlak(m, As, b, du)).Mr : 0;
  const lx = lamS(dx), ly = lamS(dy), ld = lamS(d), ro = Math.sqrt(Ax / (By * 1e3 * dx) * Ay / (Bx * 1e3 * dy)), v0 = E ? vrdc(m, 1e3, d, { Asl: ro * 1e3 * d }) / d : 0, be = (n, a, B) => a > 3 * D + 1e-9 ? Math.min(B, n * 3 * D) : B, bey = be(s.ny, s.sy, By), bex = be(s.nx, s.sx, Bx), nu = 0.6 * (1 - m.fck / 250);
  const vd = T ? [0.65 * m.fctd * By * dx, 0.65 * m.fctd * Bx * dy] : C ? [vcPlak(m, Ax, By * 1e3, dx, lx), vcPlak(m, Ay, Bx * 1e3, dy, ly)] : [vrdc(m, bey * 1e3, dx, { Asl: Ax * bey / By }), vrdc(m, bex * 1e3, dy, { Asl: Ay * bex / Bx })];
  const payEc = dd => x => x <= 1e-9 ? 0 : Math.min(1, Math.max(0.5, (x - D / 2) / dd) / 2);
  const cift = []; yer.forEach((p, i) => yer.forEach((q, j) => { if (j > i && Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1]) - s.en) < 1e-6) cift.push([i, j, Math.abs(p[1] - q[1]) < 1e-6 ? 0 : Math.abs(p[0] - q[0]) < 1e-6 ? 1 : 2]); }));
  const kc = { D: D * 1e3, ax: s.ax * 1e3, ay: s.ay * 1e3 }, u1 = kazikCevre({ ...kc, a: d / 2 }), bc = Math.max(cx, cy) / Math.min(cx, cy);
  for (const y of yk) {
    const R = y.F.R;
    if (y.ze) {
      const r = Z.al(y.kg); al('p', y.T.max / Math.max(1e-9, r.tek), { y, r }); if (r.blok != null) al('blok', (y.N + y.W) / Math.max(1e-9, r.blok), { y, r }); al('cek', -y.T.min, { y, r }); if (y.T.min < 0) al('cekR', -y.T.min / Math.max(1e-9, r.cek), { y, r });
      if (y.V) al('yat', y.H, { y });
    }
    if (y.F.bosX && y.Mx > 1 || y.F.bosY && y.My > 1) al('tek', Math.max(y.F.bosX ? y.Mx : 0, y.F.bosY ? y.My : 0), { y });
    if (!y.ke) continue;
    const bx = yanKazik(yer, R, 0, cx / 2), by = yanKazik(yer, R, 1, cy / 2), ters = (e, B, L2, k) => { const t = yanKazik(yer, R.map(v => -v), e, k).M; return t > 1e-6 ? t + wq(y) * B * (L2 / 2 - k) ** 2 / 2 : 0; };
    al('Mx', bx.M / rx.Mr, { y, M: bx.M, r: rx.Mr }); al('My', by.M / ry.Mr, { y, M: by.M, r: ry.Mr });
    for (const [k, M, As, B] of [['Ux', ters(0, By, Bx, cx / 2), Aux, By], ['Uy', ters(1, Bx, By, cy / 2), Auy, Bx]]) if (M > 0) al(k, M, { y, M, r: ust(As, B * 1e3) });
    const kf = kafes(yer, R, 0.9 * d / 1e3); al('Tx', kf.Tx, { y, F: kf.Tx, kf }); al('Ty', kf.Ty, { y, F: kf.Ty, kf });
    const Vx = T ? bx.V : C ? yanKazik(yer, R, 0, cx / 2 + dx / 1e3, v => disPay(v, D)).V : yanKazik(yer, R, 0, cx / 2, payEc(dx / 1e3)).V, Vy = T ? by.V : C ? yanKazik(yer, R, 1, cy / 2 + dy / 1e3, v => disPay(v, D)).V : yanKazik(yer, R, 1, cy / 2, payEc(dy / 1e3)).V;
    al('Vx', Vx / vd[0], { y, V: Vx, r: vd[0] }); al('Vy', Vy / vd[1], { y, V: Vy, r: vd[1] });
    if (E) { const q = [bx.V / (0.5 * bey * dx * nu * m.fcd), by.V / (0.5 * bex * dy * nu * m.fcd)], i = q[0] >= q[1] ? 0 : 1; al('Vm', q[i], { y, V: [bx.V, by.V][i], r: [bx.V, by.V][i] / (q[i] || 1) }); }
    /* Zımbalama: kolon */
    if (y.N > 0) {
      al('B', y.N, { y }); const e1 = { c1: cx * 1e3, c2: cy * 1e3, d, N: y.N, M1: y.Mx, M2: y.My };
      if (E) { const z = zimbaEc(m, { ...e1, ro, aMax: Math.max(0, bos + D / 5) * 1e3 }); if (z.en) al('Z', z.en.v / z.en.r, { y, z: z.en }); al('Z0', z.v0 / z.vMax, { y, z }); }
      else { const z = zimba(m, { ...e1, tam: C }), a1 = z.b1 / 2e3, a2 = z.b2 / 2e3; if (2 * a1 <= Bx && 2 * a2 <= By) { const V = yer.reduce((t, p, i) => t + Math.max(0, R[i]) * (C ? disPay(Math.max(Math.abs(p[0]) - a1, Math.abs(p[1]) - a2), D) : Math.abs(p[0]) <= a1 && Math.abs(p[1]) <= a2 ? 0 : 1), 0); if (V > 1e-6) { if (T) al('Z', V / z.Vpr, { y, z, V, r: z.Vpr }); else { const v = z.tau(V), r = vcZimba(m, bc, d, z.up) * ld; al('Z', v / r, { y, z, V: v * z.up * d / 1e3, r: r * z.up * d / 1e3 }); } } } }
    }
    /* Zımbalama: tek kazık ve bitişik çift */
    if (y.F.max > 0) {
      const Rm = y.F.max; al('R', Rm, { y });
      if (E) { al('P0', Rm * 1e3 / (Math.PI * D * 1e3 * d) / (0.4 * nu * m.fcd), { y, v: Rm / (Math.PI * D * d), r: 0.4 * nu * m.fcd }); for (let a = 0.5; a <= 2.001; a += 0.1) { if (a * d / 1e3 > bos + 1e-6) break; const cv = kazikCevre({ ...kc, a: a * d }), v = Rm * 1e3 / (cv * d), r = v0 * 2 / a; al('P', v / r, { y, v, r, a, cv, R: Rm }); } }
      else { const say = (cv, R1, ad) => { const tek = cv < Math.PI * (kc.D + d) - 1, r = T ? m.fctd * cv * d / 1e3 : vcZimba(m, 1, d, cv, tek ? 'kose' : 'ic') * ld * cv * d / 1e3; al('P', R1 / r, { y, V: R1, r, cv, ad }); }; say(u1, Rm, 0); if (s.en < D + d / 1e3) for (const [i, j, e] of cift) { const R2 = Math.max(0, R[i]) + Math.max(0, R[j]); if (e < 2 && R2) say(kazikCevre({ ...kc, a: d / 2, s: s.en * 1e3, yon: e }), R2, 1); } }
    }
    /* Kazık gövdesi */
    const my = y.V ? kY(y) : { M: 0 }; if (!my) { al('mEk', 1, { y }); continue; } if (my.uzun === false) al('kisa', 1, { y }); if (my.y) al('yer', my.y, { y });
    for (const N of new Set([y.T.max, y.T.min])) {
      const e0 = N > 0 ? T ? (15 + 0.03 * mu.D) / 1e3 : E ? Math.max(mu.De / 30, 20) / 1e3 : 0 : 0, M = Math.max(my.M, e0 * N);
      if (N > 0) { const Po = (0.85 * m.fck * (mu.Ac - mu.As) + m.fyk * mu.As) / 1e3, r = T ? 0.9 * m.fcd * mu.Ac / 1e3 : C ? 0.8 * Po * (M > 0.01 || y.V ? 0.65 : g.yap === 'cakma' ? 0.65 : 0.55) : 0; if (r) al('N', N / r, { y, N, r }); }
      if (M > 1e-6 || N < 0) { const q = ikiEksenliOran(mu.k, N, Math.max(M, 0.01), 0, cevre(mu.k, N, 24)); al('NM', q.oran, { y, N, M, Mr: q.Mr }); }
    }
    if (y.H) {
      const dE = 0.8 * mu.De, N = y.T.min, Asw = 2 * alan(c('cs')), a = c('ss') * 10, r = T ? 0.8 * vcr(mu.m, mu.D, dE, N, mu.Ac) + vw(m, Asw, a, dE) : C ? PHI_V * (vc(m, mu.D, dE, { N, Ag: mu.Ac, yeter: Asw / a >= avMin(m, mu.D), roW: mu.As / 2 / (mu.D * dE) }) + vs(m, Asw, a, dE)) : Math.max(vrdc(mu.m, mu.De, dE, { Asl: mu.As / 2, N, Ac: mu.Ac }), vrd(mu.m, mu.De, 0.9 * dE, Asw, a, { N: Math.max(0, N), Ac: mu.Ac, verim: Math.PI / 4 }).V);
      al('H', y.H / Math.max(1e-9, r), { y, V: y.H, r });
    }
  }

  /* Zemin */
  const nY = 'Yük birleşimi girilmedi; dayanım denetlenmedi', ng = Z.Qn > 0 ? `, negatif sürtünme −${k0(Z.Qn)}` : '', qs = e => e.ad ? `${e.ad}: γb = ${k2(e.b)}, γs = ${k2(e.s)}, ξ = ${k2(e.k)}` : C ? `güvenlik katsayısı ${k2(e.b)}` : `γRs = ${k2(e.s)}, γRu = ${k2(e.b)}`;
  if (!(Z.Qs + Z.Qb > 0)) L.push(eksik(md.p, 'En yüklü kazık', 'Kazık taşıma gücü bilgisi girilmedi; zemin denetlenmedi'));
  else if (!en.p) L.push(eksik(md.p, 'En yüklü kazık', yk.length ? 'Zemini denetleyecek birleşim yok; Denetim sütunundan en az bir satırda zemini açın' : nY));
  else {
    const q = en.p, ek = q.oran > 1 ? yeterBoy(g, ayar) : 0;
    L.push(dayanim(md.p, 'En yüklü kazık', q.y.T.max, q.r.tek, 'kN', { hesap: `${q.y.ad}: N/n + M·x/Σx², başlık ve dolgu ağırlığı (${k0(q.y.W)} kN) dahil. Çevre ${k0(Z.Qs)}, uç ${k0(Z.Qb)}${ng} kN; ${qs(q.r.e)}`, ...(q.oran > 1 && { not: ek ? `Kazık boyu ${tr(ek, 0)} cm olursa bütün birleşimler sağlanıyor` : g.kap === 'deger' ? 'Kazık sayısını, çapını ya da boyunu artırın' : 'Girilen tabakalar içinde kazığı uzatmak yetmiyor: kazık sayısını ya da çapını artırın' }) }));
    if (en.cekR) L.push(dayanim(md.cek, 'Çekme alan kazık', -en.cekR.y.T.min, en.cekR.r.cek, 'kN', { hesap: `${en.cekR.y.ad}: yalnız çevre sürtünmesi, γ = ${k2(en.cekR.r.e.t)}${en.cekR.r.e.k > 1 ? `, ξ = ${k2(en.cekR.r.e.k)}` : ''}; kazığın kendi ağırlığı sayılmadı`, not: 'Çekme alan kazık grubunun zeminle birlikte kalkması ayrıca incelenmelidir' })); else L.push(bilgi(md.cek, 'Kazıklarda çekme', `Bütün birleşimlerde kazıklar basınç altında; en az yük ${k0(-en.cek.oran)} kN (${en.cek.y.ad})`));
    if (en.blok) L.push(dayanim(md.blok, 'Kazık grubu, tek blok gibi', en.blok.y.N + en.blok.y.W, en.blok.r.blok, 'kN', { hesap: `${en.blok.y.ad}: ${k2(2 * s.X + D)} × ${k2(2 * s.Y + D)} m blok; çevresinde aynı qs, tabanında aynı qb` })); else if (g.kap === 'deger' && s.n > 1) L.push(uyari(md.blok, 'Kazık grubu, tek blok gibi', 'Tek kazık değeri girildiğinde grubun blok olarak göçmesi hesaplanamaz; zemin raporuna bakın'));
    if (g.kap !== 'deger' && Z.boy < s.L - 1e-6) L.push(uyari(md.p, 'Zemin tabakaları', `Tabakalar ${k2(Z.boy)} m’de bitiyor, kazık ${k2(s.L)} m; kalan boyda sürtünme sayılmadı`));
    if (E && g.yak !== 'da2' && !yk.some(y => y.ze && y.kg <= 1.0001)) L.push(eksik(md.p, 'DA1, ikinci birleşim', 'DA1-2 için G katsayısı 1 olan satır yok: 1,0G + 1,3Q satırını ekleyin'));
  }
  if (en.yat) L.push(c('Qty') > 0 ? dayanim(md.yat, 'Kazık başına yatay yük', en.yat.y.H, c('Qty'), 'kN', { hesap: `${en.yat.y.ad}: V/n, n = ${s.n}; başlığın önündeki zemin sayılmadı` }) : eksik(md.yat, 'Kazık başına yatay yük', 'Tek kazığın yatay dayanımı girilmedi'));
  if (en.tek) L.push(uyari(md.p, 'Tek sıra kazık', `${en.tek.y.ad}: kazık sırasına dik ${k0(en.tek.oran)} kNm moment kazık çiftiyle taşınamaz; bu momenti alacak bağ kirişleri gerekir`));

  /* Başlık: ölçü ve donatı */
  const sx = c('sax'), sy = c('say');
  if (T) {
    L.push(enAz('TS 500 10.3.2', 'Başlık yüksekliği', h * 100, 25, 'cm'), enAz('TS 500 9.5.1', 'Net beton örtüsü (zeminle temas)', Math.min(c('pp'), c('pt')) * 10, 50, 'mm'));
    L.push(enAz('TS 500 10.3.3', 'Donatı oranı, x', Ax / (By * 1e3 * dx) * 100, 0.2, '%'), enAz('TS 500 10.3.3', 'Donatı oranı, y', Ay / (Bx * 1e3 * dy) * 100, 0.2, '%'), enCok('TS 500 10.3.3', 'Donatı aralığı, x', sx, 25, 'cm'), enCok('TS 500 10.3.3', 'Donatı aralığı, y', sy, 25, 'cm'));
  } else if (C) {
    const iki = s.nx > 1 && s.ny > 1, sm = iki ? Math.min(2000 * h, 450) : Math.min(3000 * h, 450, catlakAra(m, c('pt') * 10)), hs = { hesap: iki ? 'min(2h; 450) mm' : 'min(3h; 450; 24.3.2) mm' }, ms = A + (iki ? '8.7.2.2' : '7.7.2.3');
    L.push(enAz(A + '13.4.6.1', 'Alt donatının faydalı yüksekliği', Math.min(dx, dy), 305, 'mm'), enAz(A + '20.5.1.3.1', 'Net beton örtüsü, başlık altı', c('pt') * 10, 75, 'mm', { hesap: 'Zemine doğrudan dökülen yüz' }), enAz(A + '8.6.1.1', 'Donatı oranı, x', Ax / (By * h * 1e6) * 100, 0.18, '%', { hesap: 'As/(b·h)' }), enAz(A + '8.6.1.1', 'Donatı oranı, y', Ay / (Bx * h * 1e6) * 100, 0.18, '%', { hesap: 'As/(b·h)' }), enCok(ms, 'Donatı aralığı, x', sx * 10, sm, 'mm', hs), enCok(ms, 'Donatı aralığı, y', sy * 10, sm, 'mm', hs));
  } else {
    const hm = { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }, hs = { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' }, sm = Math.min(2000 * h, 250);
    L.push(enAz(E2 + '4.4.1.3(4)', 'Net beton örtüsü (zeminle temas)', Math.min(c('pp'), c('pt')) * 10, 40, 'mm', { hesap: 'Grobeton üstüne döküm', not: 'Doğrudan zemine dökülüyorsa 75 mm' }), enAz(E2 + '9.8.1(3)', 'Donatı çapı', Math.min(c('cax'), c('cay')), 8, 'mm'), enAz(E2 + '9.2.1.1(1)', 'Donatı, x', Ax, asMin(m, By * 1e3, dx), 'mm²', hm), enAz(E2 + '9.2.1.1(1)', 'Donatı, y', Ay, asMin(m, Bx * 1e3, dy), 'mm²', hm), enCok(E2 + '9.3.1.1(3)', 'Donatı aralığı, x', sx * 10, sm, 'mm', hs), enCok(E2 + '9.3.1.1(3)', 'Donatı aralığı, y', sy * 10, sm, 'mm', hs));
  }
  if (!yk.length || !en.Mx) L.push(eksik(md.egl, 'Başlıkta eğilme, kesme, zımbalama', nY));
  else {
    if (T) L.push(bilgi('TS 500 10.3', 'Başlık hesabının dayanağı', 'TS 500 kazık başlığına özel kural vermez: temel kuralları (10.3, 8.3) kazık tepkileriyle uygulandı, sonuç çubuk–bağ modeliyle karşılaştırıldı'));
    const egl = (k, ad, n, cap, dd) => { const q = en[k]; if (q.M > 1e-6) L.push(dayanim(md.egl, ad, q.M, q.r, 'kNm', { hesap: `${q.y.ad}: kolon yüzünde, kazık tepkilerinin momenti; ${n}Ø${cap}, d = ${tr(dd, 1)} cm` })); };
    egl('Mx', 'Eğilme, x yönü', o.ax, c('cax'), o.dx); egl('My', 'Eğilme, y yönü', o.ay, c('cay'), o.dy);
    for (const [k, ad] of [['Ux', 'Üst donatı, x yönü'], ['Uy', 'Üst donatı, y yönü']]) if (en[k]) L.push(dayanim(md.egl, ad, en[k].M, en[k].r, 'kNm', { hesap: `${en[k].y.ad}: çekme alan kazıklar başlığı aşağı çeker; başlık ve dolgu ağırlığı dahil` }));
    for (const [k, ad, As] of [['Tx', 'Çubuk–bağ modeli, x bağı', Ax], ['Ty', 'Çubuk–bağ modeli, y bağı', Ay]]) { const q = en[k]; if (!(q.F > 1e-6)) continue; const r = (C ? 0.75 : 1) * As * m.fyd / 1e3, hs = `${q.y.ad}: kolon ekseninden kazıklara, z = 0,9d; en yatık çubuk ${k0(q.kf.aci)}°`; { const t = `T = ${k0(q.F)} kN, donatı ${C ? 'φ·As·fy' : 'As·fyd'} = ${k0(r)} kN`; L.push((q.F > r ? uyari : bilgi)(md.bag, ad, q.F > r ? t + '. Basit çubuk–bağ modeli daha çok donatı istiyor' : t, { hesap: hs })); } }
    const kesm = (k, ad) => { const q = en[k]; if (q.V > 1e-6) L.push(dayanim(md.kes, ad, q.V, q.r, 'kN', { hesap: `${q.y.ad}: ` + (T ? 'kolon yüzünde, dışındaki kazıkların tepkisi; Vd ≤ 0,65·fctd·b·d' : C ? `kolon yüzünden d uzakta (13.4.6.5); φ·0,66·λs·ρw^⅓·√f'c·b·d, λs = ${k2(k === 'Vx' ? lx : ly)}` : 'yakın kazıkların yükü av/2d ile azaltılır; VRd,c = CRd,c·k·(100ρl·fck)^⅓·b·d') })); else if (C && en[k === 'Vx' ? 'Mx' : 'My'].M > 1e-6) L.push(bilgi(md.kes, ad, 'Bütün kazıklar kolon yüzünden d’den yakın; bu kesitte kesme yok. Yük kazığa basınç çubuğuyla iner')); };
    kesm('Vx', 'Kesme, x yönü'); kesm('Vy', 'Kesme, y yönü');
    if (E) L.push(dayanim(E2 + '6.2.2(6)', 'Kolon yüzünde kesme üst sınırı', en.Vm.V, en.Vm.r, 'kN', { hesap: `${en.Vm.y.ad}: azaltılmamış VEd ≤ 0,5·b·d·ν·fcd` }));
    /* Zımbalama */
    if (en.Z) L.push(E ? dayanim(md.zim, 'Zımbalama, kolon', en.Z.z.v, en.Z.z.r, 'MPa', { hesap: `${en.Z.y.ad}: ${zimbaYaz(en.Z.z, d)}; vRd = vRd,c·2d/a` }) : dayanim(md.zim, 'Zımbalama, kolon', en.Z.V, en.Z.r, 'kN', { hesap: `${en.Z.y.ad}: ` + (T ? `γ = ${k2(en.Z.z.g)}, up = ${k0(en.Z.z.up / 10)} cm, d = ${tr(d / 10, 1)} cm; çevrenin içinde kalan kazıklar düşüldü` : `bo = ${k0(en.Z.z.up / 10)} cm, d = ${tr(d / 10, 1)} cm, λs = ${k2(ld)}; moment aktarımı ve 13.4.6.5 payı dahil`) })); else if (en.B) L.push(bilgi(md.zim, 'Zımbalama, kolon', 'Kazıklar kolona o kadar yakın ki zımbalama çevresi oluşmuyor; yük kazıklara doğrudan basınç çubuklarıyla iner'));
    if (E && en.Z0) L.push(dayanim(E2 + '6.4.5(3)', 'Kolon yüzünde zımbalama üst sınırı', en.Z0.z.v0, en.Z0.z.vMax, 'MPa', { hesap: `${en.Z0.y.ad}: β·VEd/(u0·d) ≤ 0,4·ν·fcd` }));
    if (en.P) L.push(E ? dayanim(md.zim, 'Zımbalama, kazık', en.P.v, en.P.r, 'MPa', { hesap: `${en.P.y.ad}: kazık yüzünden a = ${tr(en.P.a, 1)}d, çevre ${k0(en.P.cv / 10)} cm, R = ${k0(en.P.R)} kN; başlık kenarı çevreyi kısaltır` }) : dayanim(md.zim, 'Zımbalama, kazık', en.P.V, en.P.r, 'kN', { hesap: `${en.P.y.ad}: ` + (en.P.ad ? 'bitişik iki kazık birlikte' : 'tek kazık') + `, kazık yüzünden d/2 uzakta, çevre ${k0(en.P.cv / 10)} cm` })); else if (E && en.P0) L.push(bilgi(md.zim, 'Zımbalama, kazık', 'Kazık kolona 0,5d’den yakın; zımbalama çevresi oluşmaz, kazık yüzündeki sınır denetlendi'));
    if (E && en.P0) L.push(dayanim(E2 + '6.4.5(3)', 'Kazık yüzünde zımbalama üst sınırı', en.P0.v, en.P0.r, 'MPa', { hesap: `${en.P0.y.ad}: R/(π·D·d) ≤ 0,4·ν·fcd` }));
    /* Düğümler, ezilme */
    if (E) { const nn = 1 - m.fck / 250, iki = s.nx > 1 && s.ny > 1; if (en.B) L.push(dayanim(E2 + '6.5.4(4)', 'Kolon altındaki düğüm', en.B.y.N / (cx * cy) / 1e3, nn * m.fcd, 'MPa', { hesap: `${en.B.y.ad}: k1·ν′·fcd, k1 = 1,0` })); if (en.R) L.push(dayanim(E2 + '6.5.4(4)', 'Kazık üstündeki düğüm', en.R.oran / (Math.PI * D * D / 4) / 1e3, (iki ? 0.75 : 0.85) * nn * m.fcd, 'MPa', { hesap: `${en.R.y.ad}: ${iki ? 'k3·ν′·fcd, k3 = 0,75 (iki doğrultuda bağ)' : 'k2·ν′·fcd, k2 = 0,85 (bir doğrultuda bağ)'}` })); }
    if (C) {
      const px = Math.max(0, Math.min(2 * h, (Bx - cx) / 2, (By - cy) / 2)), q = Math.min(2, Math.sqrt((cx + 2 * px) * (cy + 2 * px) / (cx * cy)));
      if (en.B) L.push(dayanim(A + '22.8.3.2', 'Kolon altında ezilme', en.B.y.N, 0.65 * 0.85 * m.fck * cx * cy * q * 1e3, 'kN', { hesap: `${en.B.y.ad}: φ·0,85f'c·A1·√(A2/A1), √(A2/A1) = ${k2(q)}; kolon betonu daha yüksek dayanımlıysa kolon tarafını da denetleyin` }));
      if (en.R) L.push(dayanim(A + '22.8.3.2', 'Kazık üstünde ezilme', en.R.oran, 0.65 * 0.85 * m.fck * Math.PI * D * D / 4 * 1e3, 'kN', { hesap: `${en.R.y.ad}: φ·0,85f'c·Ap` }));
    }
    /* Alt donatının kazık üstünde kenetlenmesi */
    for (const [ad, cap, a, ar, F, As] of [['Kazık üstünde kenetlenme, x', c('cax'), s.ax, sx, en.Tx.F, Ax], ['Kazık üstünde kenetlenme, y', c('cay'), s.ay, sy, en.Ty.F, Ay]]) {
      if (!(F > 1e-6)) continue; const v = (a + D / 2) * 100 - c('pp'), g12 = o.gn >= (T ? 1.6 : 1.2) * cap, lb = kenet(cap, ayar); let ist, hs;
      if (T) { ist = lb * (g12 ? 0.75 : 1); hs = g12 ? '0,75·ℓb; 90° kanca, büküm sonrası düz uç ≥ 12φ' : 'ℓb; gönye 16φ’den kısa, standart kanca sayılmadı'; }
      else if (C) { ist = g12 ? ldh(m, cap, { dar: ar * 10 < 6 * cap }) / 10 : lb; hs = g12 ? 'ℓdh, 90° standart kanca' : 'ℓd; gönye 12db’den kısa, standart kanca sayılmadı'; }
      else { const a1 = o.gn > 0 && Math.min(ar * 5, c('pp') * 10) > 3 * cap ? 0.7 : 1, q = Math.min(1, F * 1e3 / (As * m.fyd)); ist = Math.max(a1 * lb * q, 0.3 * lb, cap, 10); hs = `σs/fyd = ${k2(q)} (çubuk–bağ modelinden), ${a1 < 1 ? 'α1 = 0,7 (gönye)' : 'α1 = 1'}`; }
      L.push(enAz(md.ken, ad, v, ist, 'cm', { hesap: 'Dış kazığın iç yüzünden; ' + hs }));
    }
  }

  /* Kazık gövdesi */
  const roK = mu.As / (Math.PI * mu.D ** 2 / 4) * 100, cs = c('cs'), ss = c('ss'), sn = c('sn'), Dc = D * 100, ros = 4 * alan(cs) / ((o.dis * 10 - cs) * ss * 10);
  if (T) {
    const dus = /^[34]/.test(ayar.dts || ''), dd = dus ? 'DTS 3, 3a, 4, 4a' : 'DTS 1, 1a, 2, 2a';
    L.push(enAz('TBDY 16.10.2.2', 'Kazık çapı', Dc, 35, 'cm'), enAz('TBDY 16.10.2.3', 'Kazıkta boyuna donatı oranı', roK, dus ? 0.8 : 1, '%', { hesap: `${dd}; üstten 1/3’te ve en az 3 m’de aranır, çubuklar boydan boya` }), enAz('TBDY 16.10.2.3', 'Spiral çapı', cs, dus ? 8 : 10, 'mm', { hesap: dd }));
    L.push(enCok('TBDY 16.10.2.3', 'Spiral adımı, üst bölge', ss, 10, 'cm'), enAz('TBDY 16.10.2.3', 'Üst bölgenin boyu', o.Ls, 2 * Dc, 'cm', { hesap: '2D' }), enCok('TBDY 16.10.2.3', 'Spiral adımı, altta', sn, 20, 'cm'));
  } else if (C) {
    const sd = ayar.sdc || ({ sinirli: 'C', normal: 'B' })[ayar.suneklik] || 'D', F = /[DEF]/.test(sd), M5 = A + '18.13.5.7';
    L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü, kazıkta', c('pk') * 10, g.yap === 'cakma' ? 40 : 75, 'mm', { hesap: g.yap === 'cakma' ? 'Önüretimli' : 'Zemine doğrudan dökülen yüz' }));
    if (F || sd === 'C') {
      const db = c('cp'), kt = { hesap: `SDC ${sd}; Tablo 18.13.5.7.1, kılıfsız yerinde dökme kazık` };
      L.push(enAz(M5, 'Kazıkta boyuna donatı oranı', roK, F ? 0.5 : 0.25, '%', kt), enAz(M5, 'Kazıkta boyuna çubuk sayısı', o.np, 4, ADET), enAz(M5, 'Spiral çapı', cs, Dc > 50.8 ? 12 : 10, 'mm', { hesap: Dc > 50.8 ? 'D > 508 mm: No. 4' : 'No. 3' }), enAz(M5, 'Üst bölgenin boyu', o.Ls, 3 * Dc, 'cm', { hesap: '3D', ...(F && { not: 'Zemin sınıfı E ya da F ise 7D' }) }));
      if (F) { const r = sargiOran(m, Math.PI * (Dc * 10) ** 2 / 4, Math.PI * (o.dis * 10) ** 2 / 4, 0, 0, true); L.push(enCok(M5, 'Spiral adımı, üst bölge', ss * 10, Math.min(Dc * 2.5, 6 * db, 150), 'mm', { hesap: 'min(D/4; 6db; 150) mm (18.7.5.3)' }), enAz(M5, 'Spiral oranı ρs, üst bölge', ros, r.a / 2, '', { hesap: '0,5 × 0,45·(Ag/Ach − 1)·f\'c/fyt (18.7.5.4(e)); zemin sınıfı A–D. E ve F’de azaltma yoktur' }), enCok(M5, 'Spiral adımı, altta', sn * 10, Math.min(12 * db, Dc * 5, 300), 'mm', { hesap: 'min(12db; D/2; 300) mm' })); }
      else L.push(enCok(M5, 'Spiral adımı, üst bölge', ss * 10, Math.min(8 * db, 150), 'mm', { hesap: 'min(8db; 150) mm' }), enCok(M5, 'Spiral adımı, altta', sn * 10, 16 * db, 'mm', { hesap: '16db' }));
      if (g.yap === 'cakma') L.push(uyari(A + '18.13.5.10', 'Çakma kazık', 'Önüretimli kazığın kendi kuralları (18.13.5.10) burada denetlenmez; yerinde dökme kazık kuralları uygulandı'));
    }
    L.push(enAz(A + '25.7.3.1', 'Spiralde net aralık', ss * 10 - cs, 25, 'mm'));
  } else {
    const Ac = Math.PI * mu.D ** 2 / 4, cb = c('cp'), ga = 2 * o.rb * 10 * Math.sin(Math.PI / o.np) - cb;
    L.push(enAz(E2 + '9.8.5(3)', 'Kazıkta boyuna donatı', mu.As, Ac <= 5e5 ? 0.005 * Ac : Ac <= 1e6 ? 2500 : 0.0025 * Ac, 'mm²', { hesap: 'Tablo 9.6N' }), enAz(E2 + '9.8.5(3)', 'Kazıkta boyuna çap', cb, 16, 'mm'), enAz(E2 + '9.8.5(3)', 'Kazıkta boyuna çubuk sayısı', o.np, 6, ADET), enCok(E2 + '9.8.5(3)', 'Kazıkta çubukların net aralığı', ga, 200, 'mm'));
    if (!dcl(ayar)) { const H = dch(ayar), b0 = o.dis * 10 - cs, M5 = E8 + '5.8.4', wd = ros * m.fywd / mu.m.fcd; L.push(enAz(M5, 'Üst bölgenin boyu', o.Ls, 2 * Dc, 'cm', { hesap: '2D; kazık başı kritik bölge gibi donatılır' }), enCok(M5, 'Spiral adımı, üst bölge', ss * 10, H ? Math.min(b0 / 3, 125, 6 * cb) : Math.min(b0 / 2, 175, 8 * cb), 'mm', { hesap: H ? 'min(b0/3; 125; 6dbL) mm' : 'min(b0/2; 175; 8dbL) mm' }), enAz(M5, 'Spiral oranı ωwd, üst bölge', wd, H ? 0.12 : 0.08, '')); }
    L.push(enCok(E2 + '9.5.3(3)', 'Spiral adımı, altta', sn * 10, Math.min(20 * cb, mu.D, 400), 'mm', { hesap: 'min(20φ; D; 400) mm' }));
  }
  if (en.mEk) L.push(eksik(md.baz, 'Kazık başı momenti', `${en.mEk.y.ad}: yatay yük var ama zeminin yatak katsayısı ya da kazık başı momenti girilmedi; kazık gövdesi denetlenmedi`));
  if (en.kisa) L.push(uyari(md.baz, 'Kazık boyu, yatay yükte', 'Kazık kısa davranıyor (L < 4T ya da βL < 2,5); baş momenti uzun kazık bağıntısıyla hesaplandı, zemin raporundan alın'));
  if (en.NM) {
    const q = en.NM, hs = `${q.y.ad}: N = ${k0(q.N)} kN` + (g.yat === 'gir' ? '; girilen baş momenti' : `; kazık başı ankastre, ${g.yat === 'ks' ? 'M = H/(2β)' : 'M = 0,93·H·T'}`) + (E && mu.kf > 1 ? `; hesap çapı ${k0(mu.De)} mm, fcd/1,1` : '');
    if (en.N) L.push(dayanim(T ? 'TS 500 7.4.1' : A + '22.4.2.1', 'Kazıkta eksenel basınç', en.N.N, en.N.r, 'kN', { hesap: `${en.N.y.ad}: ${T ? '0,9·fcd·Ac' : 'φ·0,80·Po; moment ve kesme varken φ = 0,65, yokken Tablo 13.4.3.2'}` }));
    L.push(dayanim(T ? 'TS 500 7.4' : C ? A + '22.4' : E2 + '6.1', 'Kazık başında eksenel kuvvet + eğilme', q.M, q.Mr, 'kNm', { oran: q.oran, durum: q.oran <= 1 + 1e-6 ? 'uygun' : 'uygunsuz', hesap: hs }));
  }
  if (en.H) L.push(dayanim(T ? 'TS 500 8.1' : C ? A + '22.5' : E2 + '6.2.3', 'Kazık başında kesme', en.H.V, en.H.r, 'kN', { hesap: `${en.H.y.ad}: daire kesitte d = 0,8D, spiralin iki kolu` }));
  const lb = kenet(c('cp'), ayar); L.push(enAz(T ? 'TS 500 9.1.2' : C ? A + '18.13.6.2' : E8 + '5.8.4', 'Kazık donatısının başlıkta kenetlenmesi', o.la, lb, 'cm', { hesap: T ? 'ℓb, düz çubuk' : C ? 'ℓd (çekme), düz çubuk; baş momenti donatıyı çeker' : 'lb,rqd, düz çubuk' }));

  /* Kapsam ve bilgi */
  if (T) {
    if (/^Z[DEF]$/.test(ayar.zemin || '')) L.push(uyari('TBDY 16.10.1.3', 'Kinematik etkileşim', `${ayar.zemin} zeminde deprem sırasında zeminin kazığı eğmesi ayrıca hesaplanır (Tablo 16.5, Ek 16C); bu program yalnız üstyapıdan gelen yatay yükü hesaplar`));
    if (!/^[34]/.test(ayar.dts || '')) L.push(bilgi('TBDY 16.9.3.4', 'Yükleme deneyi', 'DTS 1, 1a, 2, 2a’da sahada en az iki statik yükleme deneyiyle tasarım doğrulanır'));
    L.push(bilgi('TBDY 16.8.5', 'Bağ kirişi', 'Kazık başlıkları iki doğrultuda bağ kirişiyle ya da en az 15 cm döşemeyle bağlanır'));
  } else if (C) L.push(bilgi(A + '18.13.4', 'Bağ kirişi', 'SDC C, D, E, F’de kazık başlıkları iki doğrultuda birbirine bağlanır'));
  else { L.push(bilgi(E2 + '9.8.1(3)', 'Alt donatının yeri', 'Donatı başlığın altına eşit yayıldı; asal donatının kazıkların üstünden geçen şeritlerde toplanması önerilir')); if (!dcl(ayar)) L.push(bilgi(E8 + '5.8.2', 'Bağ kirişi', 'Kazık başlıkları iki doğrultuda bağ kirişi ya da temel döşemesiyle bağlanır'), bilgi(E8 + '5.8.4', 'Kinematik etkileşim', 'Sertliği çok farklı iki tabakanın sınırında, sınırın 2D altında ve üstünde de üst bölgenin spirali gerekir; program tabakaların sertliğini bilmez')); }
  L.push(uyari(T ? 'TBDY 16.9' : C ? 'IBC 1810.2' : 'EN 1997-1 7.6.4', 'Oturma ve sıvılaşma', 'Kazık grubunun oturması, sıvılaşma ve kazıkların burkulması hesaplanmadı; zemin raporunda incelenmelidir'));

  const sat = (l, f) => l.filter(([k]) => en[k]).map(([k, ad]) => ({ ad, ...f(en[k], k) })).filter(x => x.Md > 1e-6), P = { ad: 'Kazıklar ve başlık', genel: [], bilgi: [] };
  if (en.p) P.genel.push({ tur: 'V', birim: 'kN', satir: [{ ad: 'En yüklü kazık', Md: en.p.y.T.max, Mr: en.p.r.tek }, ...(en.cekR ? [{ ad: 'Çekme alan kazık', Md: -en.cekR.y.T.min, Mr: en.cekR.r.cek }] : []), ...(en.yat && c('Qty') > 0 ? [{ ad: 'Kazık başına yatay yük', Md: en.yat.y.H, Mr: c('Qty') }] : []), ...sat([['Vx', 'Kesme, x yönü'], ['Vy', 'Kesme, y yönü'], ['H', 'Kazık başında kesme']], q => ({ Md: q.V, Mr: q.r }))] });
  if (en.Mx) P.genel.push({ tur: 'M', birim: 'kNm', satir: [...sat([['Mx', 'Eğilme, x yönü'], ['My', 'Eğilme, y yönü'], ['Ux', 'Üst donatı, x yönü'], ['Uy', 'Üst donatı, y yönü']], q => ({ Md: q.M, Mr: q.r })), ...sat([['NM', 'Kazık başında eğilme']], q => ({ Md: q.M, Mr: q.Mr }))] });
  P.bilgi.push(['Kazık sayısı', String(s.n)], ['Kazık aralığı', s.n > 1 ? `${tr(s.en * 100, 0)} cm = ${tr(oran, 1)}D` : '–']);
  if (en.p) P.bilgi.push(['En büyük ve en küçük kazık yükü', `${k0(Math.max(...yk.map(y => y.T.max)))} / ${k0(Math.min(...yk.map(y => y.T.min)))} kN`], ['Tek kazık, karakteristik', `${k0(Z.Qs + Z.Qb)} kN`]);
  if (en.yer) P.bilgi.push(['Kazık başının yatay ötelenmesi', `${tr(en.yer.oran * 1e3, 1)} mm`]);
  P.en = en; P.satir = yk.map(y => ({ ad: y.ad, max: y.T.max, min: y.T.min }));
  return { liste: L, kapasite: P };
}
export const etiket = g => `${sistem(g).n} × Ø${tr(g.D, 0)} · ${tr(n0(g.Lp) / 100, 1)} m · h ${tr(g.h, 0)}`;
