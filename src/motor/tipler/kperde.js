/* Kollu perde: L ve U (C) kesit, tek kesit olarak (TBDY 2018 4.5.3.5, 7.6, 7.10)
   Eksenler: x gövde boyunca, y kollar boyunca; başlangıç gövdenin sol dış köşesi. Ölçüler cm. */
import { ADET, EN, kucuk } from '../../dil.js';
import { takim, secAra, enBuyukAra, malzeme, alan, n0, tr, yuvUst } from './ortak.js';
import { bindirme, kenet } from '../malzeme.js';
import { etriyeYolu, cirozYolu, gonyeliYol, cevir } from '../yol.js';
import { kesitHazirla, cevre, tembel, ikiEksenliOran, Npmax, Npmin } from '../kesit.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { altAlan, altBul, perdeSurek } from '../sureklilik.js';
import { kod } from '../kural.js';
import { MANSON, mansonlu } from './perde.js';

export const varsayilan = {
  sekil: 'U', Lg: 260, bg: 25, Lk: 200, Lk2: '', bk: 25, H: 300, Hw: 1800, hp: 14, pp: 2.5, konum: 'ara', ht: 80, alt: '', kx: 0, ky: 0, kritik: true, bagK: false, tamam: false, k714: false,
  ek: 30, nek: 2, lu: 50, nu: 8, cu: 16, cuc: 2, ce: 8, se: 8,
  cd: 10, sd: 20, cy: 12, sy: 20, cc: 8, cm2: 15, ekTip: 'bindirme', du: '',
  Ndm: 5200, taban: '', Mdx: '', Mdy: '', VDx: '', VDy: '', ters: true,
  yukler: [{ ad: 'G+Q+Ex', N: 4800, Mx: 6800, My: 900, Vx: 540, Vy: 120, E: true }, { ad: 'G+Q+Ey', N: 4800, Mx: 1900, My: 3100, Vx: 160, Vy: 330, E: true }, { ad: '0,9G+Ex', N: 2400, Mx: 6500, My: 800, Vx: 530, Vy: 120, E: true }, { ad: '0,9G+Ey', N: 2400, Mx: 1800, My: 2900, Vx: 160, Vy: 320, E: true }]
};
export const bagli = ['taban', 'alt'], katli = true;
/* L ve U: kollar gövdenin uçlarından çıkar. T ve I: gövde, uçtaki başlığın ortasına saplanır. Kutu: iki gövde, iki kol, ortası boşluk */
const SEK = { U: 'U', L: 'L', T: 'T', I: 'I', kutu: 'Kutu' }, sekli = g => SEK[g.sekil] ? g.sekil : 'U';
const basli = g => g.sekil === 'T' || g.sekil === 'I', ikiKol = g => sekli(g) === 'U' || g.sekil === 'I', ust = g => g.konum !== 'temel' && g.alt;
export const alanlar = [
  ['Boyutlar', [
    { k: 'sekil', ad: 'Kesit', t: 'secim', s: [['U', 'U (C) kesit'], ['L', 'L kesit'], ['T', 'T kesit'], ['I', 'I kesit (iki uç başlıklı)'], ['kutu', 'Kutu kesit']] }, { k: 'H', ad: 'Kat yüksekliği', b: 'cm' },
    { k: 'Lg', ad: 'Gövde uzunluğu', b: 'cm', ip: 'Dıştan dışa' }, { k: 'bg', ad: 'Gövde kalınlığı', b: 'cm' }, { k: 'Lk', ad: 'Kol uzunluğu', b: 'cm', ip: 'Gövdenin dış yüzünden', kosul: g => !basli(g) }, { k: 'bk', ad: 'Kol kalınlığı', b: 'cm', kosul: g => !basli(g) }, { k: 'Lk2', ad: 'İkinci kol', b: 'cm', yer: 'aynı', kosul: g => sekli(g) === 'U' },
    { k: 'Lk', ad: 'Başlık uzunluğu', b: 'cm', ip: 'Gövde başlığın ortasında', kosul: basli }, { k: 'bk', ad: 'Başlık kalınlığı', b: 'cm', kosul: basli }, { k: 'Lk2', ad: 'İkinci başlık', b: 'cm', yer: 'aynı', kosul: g => g.sekil === 'I' },
    { k: 'Hw', ad: 'Toplam perde yüksekliği Hw', b: 'cm' }, { k: 'hp', ad: 'Döşeme kalınlığı', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' },
    { k: 'konum', ad: 'Kat konumu', t: 'secim', s: [['ara', 'Ara kat'], ['temel', 'Temel üstü, filizli'], ['son', 'Son kat']] }, { k: 'ht', ad: 'Temel yüksekliği', b: 'cm', kosul: g => g.konum === 'temel' }, altAlan('kperde', 'perde'),
    { k: 'kx', ad: 'Köşe kaçıklığı, x', b: 'cm', kosul: ust, ip: 'Alttaki perdenin dış köşesine göre' }, { k: 'ky', ad: 'Köşe kaçıklığı, y', b: 'cm', kosul: ust },
    { k: 'kritik', ad: 'Bu kat kritik perde yüksekliğinde', t: 'anahtar' }, { k: 'bagK', ad: 'Bağ kirişli (boşluklu)', t: 'anahtar' },
    { k: 'tamam', ad: 'Depremin tamamını perdeler taşıyor', t: 'anahtar', ip: 'βv = 1,0' }, { k: 'k714', ad: 'Denk. 7.14 sağlanıyor', t: 'anahtar', ip: 'ΣAg/ΣAp ≥ 0,002 ve Vt/ΣAg ≤ 0,5fctd' }
  ]],
  ['Köşe ve serbest uç bölgeleri', [
    { k: 'ek', ad: 'Köşeden kola uzama', b: 'cm', ip: 'Karşı perdenin iç yüzünden' }, { k: 'nek', ad: 'Uzamada çubuk sırası', b: ADET, ip: 'Köşede ayrıca 4 çubuk' }, { k: 'lu', ad: 'Serbest uç boyu ℓu', b: 'cm' }, { k: 'nu', ad: 'Serbest uçta düşey çubuk', b: ADET }, { k: 'cu', ad: 'Çap', t: 'cap', en: 14 },
    { k: 'ekTip', ad: 'Uç bölgesi çubuklarının eki', t: 'secim', s: [['bindirme', 'Kat hizasında bindirme'], ['manson', 'Manşon']], kosul: (g, ayar) => kod(ayar) !== 'tr' },
    { k: 'ce', ad: 'Etriye çapı', t: 'cap', ince: true }, { k: 'se', ad: 'Etriye aralığı', b: 'cm' }, { k: 'cuc', ad: 'Serbest uçta çiroz', b: ADET }
  ]],
  ['Gövde ızgarası', [
    { k: 'cd', ad: 'Düşey çap', t: 'cap', ince: true }, { k: 'sd', ad: 'Düşey aralık', b: 'cm' }, { k: 'cy', ad: 'Yatay çap', t: 'cap', ince: true }, { k: 'sy', ad: 'Yatay aralık', b: 'cm' },
    { k: 'cc', ad: 'Çiroz çapı', t: 'cap', ince: true }, { k: 'cm2', ad: 'Çiroz', b: 'adet/m²' }
  ]],
  ['Tasarım etkileri', [
    { k: 'Ndm', ad: 'Ndm (G+Q+E, en büyük)', b: 'kN' }, { k: 'taban', ad: 'Perdenin taban kesiti', t: 'secim', s: c => [['', 'Bu kesit tabanda'], ...(c ? c.elemanlar.filter(e => e.tip === 'kperde').map(e => [e.id, e.ad]) : [])], ip: 'Üst katlarda aynı perdenin en alt katını seçin' },
    { k: 'Mdx', ad: 'Taban momenti, x', b: 'kNm', yer: 'birleşimden', kosul: g => !g.taban }, { k: 'Mdy', ad: 'Taban momenti, y', b: 'kNm', yer: 'birleşimden', kosul: g => !g.taban }, { k: 'VDx', ad: 'D ile artırılmış Vx', b: 'kN', yer: 'yok' }, { k: 'VDy', ad: 'D ile artırılmış Vy', b: 'kN', yer: 'yok' },
    { k: 'ters', ad: 'Depremin ters yönünü de denetle', t: 'anahtar', ip: 'Mx ve My işaretleri ayrı ayrı çevrilir' },
    { k: 'yukler', t: 'yuk', ad: 'Yük birleşimleri', ip: 'Etkiler bütün kesitin ağırlık merkezinde. Mx gövde boyunca eğilme, artı işaret sağ ucu basınca zorlar; My kollar boyunca eğilme, artı işaret kol uçlarını basınca zorlar.', sutun: [['ad', 'Birleşim'], ['N', 'N', 'kN'], ['Mx', 'Mx', 'kNm'], ['My', 'My', 'kNm'], ['Vx', 'Vx', 'kN'], ['Vy', 'Vy', 'kN'], ['E', 'Deprem']] }
  ]]
];

/* Perde parçaları yerel eksende: s parça boyunca, t kalınlıkta, +t dış yüz. y: kesmeyi y yönünde taşıyan parça, es: öncekinin eşi.
   blg: parça boyunca sarılan bölgeler { tip, a, b, dug }. tip 'kose' birleşimin ucu, 'ara' başlığın ortası, 'tam' bütünü sarılan kısa başlık, 'serbest' uç */
function kollar(g) {
  const Lg = n0(g.Lg), bg = n0(g.bg), bk = n0(g.bk), Lk = n0(g.Lk), Lk2 = ikiKol(g) && n0(g.Lk2) || Lk, ek = n0(g.ek), lu = n0(g.lu), sek = sekli(g), bas = basli(g), cift = sek === 'U' || sek === 'I' || sek === 'kutu', yo = bas ? Math.max(Lk, Lk2) / 2 : bg / 2;
  const kol = (i, L) => ({
    ad: (bas ? 'başlık' : EN ? 'leg' : 'kol'), y: true, L, b: bk, kar: bg, uc: bas ? ['serbest', 'serbest'] : ['kose', sek === 'kutu' ? 'kose' : 'serbest'], dug: bas ? [i] : [i, i + 2],
    f: i ? (s, t) => [Lg - bk / 2 + t, (bas ? yo - L / 2 : 0) + s] : (s, t) => [bk / 2 - t, (bas ? yo - L / 2 : 0) + s]
  });
  const L = [{ ad: 'gövde', L: Lg, b: bg, kar: bk, uc: ['kose', cift ? 'kose' : 'serbest'], dug: [0, 1], f: (s, t) => [s, yo - t] }, kol(0, Lk), ...(cift ? [kol(1, Lk2)] : [])];
  if (cift && Lk2 !== Lk) { L[1].ad = 'sol ' + L[1].ad; L[2].ad = 'sağ ' + L[2].ad; } else if (cift) L[2].es = true;
  if (sek === 'kutu') L.push({ ad: 'gövde', es: true, L: Lg, b: bg, kar: bk, uc: ['kose', 'kose'], dug: [2, 3], f: (s, t) => [s, Lk - bg / 2 + t] });
  for (const k of L) {
    const o = k.f(0, 0), v = (s, t) => k.f(s, t).map((x, i) => x - o[i]); k.ds = v(1, 0); k.dt = v(0, 1);
    const r = k.uc.map(u => u === 'kose' ? k.kar + ek : lu); k.r = r;
    if (k.y && bas) {
      const c = k.L / 2, y = k.kar / 2 + ek;
      k.blg = c < y + lu + 10 ? [{ tip: 'tam', a: 0, b: k.L, dug: k.dug[0] }] : [{ tip: 'serbest', j: 0, a: 0, b: lu }, { tip: 'ara', a: c - y, b: c + y, dug: k.dug[0] }, { tip: 'serbest', j: 1, a: k.L - lu, b: k.L }];
    } else k.blg = k.uc.map((u, j) => ({ tip: u, j, a: j ? k.L - r[1] : 0, b: j ? k.L : r[0], dug: u === 'kose' ? k.dug[j] : undefined }));
    k.bos = k.blg.slice(1).map((z, i) => [k.blg[i].b, z.a]); k.gov = k.bos.reduce((t, [a, b]) => t + b - a, 0); k.sig = k.bos.every(([a, b]) => b - a > -1e-9) && !(k.y && bas && k.L < k.kar + 2 * n0(g.pp) + 8);
  }
  return L;
}
const cokgenYap = g => {
  const Lg = n0(g.Lg), bg = n0(g.bg), bk = n0(g.bk), Lk = n0(g.Lk), L2 = ikiKol(g) && n0(g.Lk2) || Lk, yo = Math.max(Lk, L2) / 2, a = yo - bg / 2, b = yo + bg / 2;
  switch (sekli(g)) {
    case 'L': return [[0, 0], [Lg, 0], [Lg, bg], [bk, bg], [bk, Lk], [0, Lk]];
    case 'T': return [[0, 0], [bk, 0], [bk, a], [Lg, a], [Lg, b], [bk, b], [bk, Lk], [0, Lk]];
    case 'I': return [[0, yo - Lk / 2], [bk, yo - Lk / 2], [bk, a], [Lg - bk, a], [Lg - bk, yo - L2 / 2], [Lg, yo - L2 / 2], [Lg, yo + L2 / 2], [Lg - bk, yo + L2 / 2], [Lg - bk, b], [bk, b], [bk, yo + Lk / 2], [0, yo + Lk / 2]];
    case 'kutu': return [[0, 0], [Lg, 0], [Lg, Lk], [0, Lk]];
    default: return [[0, 0], [Lg, 0], [Lg, L2], [Lg - bk, L2], [Lg - bk, bg], [bk, bg], [bk, Lk], [0, Lk]];
  }
};
const boslukYap = g => { if (sekli(g) !== 'kutu') return null; const Lg = n0(g.Lg), bg = n0(g.bg), bk = n0(g.bk), Lk = n0(g.Lk); return [[[bk, bg], [Lg - bk, bg], [Lg - bk, Lk - bg], [bk, Lk - bg]]]; };
const alanC = p => Math.abs(p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0)) / 2;
const YON = [[1, 0], [-1, 0], [0, 1], [0, -1]], yonNo = ([x, y]) => x > .5 ? 0 : x < -.5 ? 1 : y > 0 ? 2 : 3, carp = (v, k) => [v[0] * k, v[1] * k];

// Çekme bütün kesite yayılıyorsa (N çekme ve dışmerkezlik küçük) bindirmede α1 = 1,8 (TS 500 9.2.5)
const ekAyar = (g, ayar) => { const tam = kod(ayar) === 'tr' && (g.yukler || []).some(y => n0(y.N) < 0 && Math.abs(n0(y.Mx)) * 100 < -n0(y.N) * (n0(g.Lg) - n0(g.bk)) / 2 && Math.abs(n0(y.My)) * 100 < -n0(y.N) * (n0(g.Lk) - n0(g.bg)) / 2); return { tam, a: tam ? { ...ayar, alfa1: Math.max(1.8, n0(ayar.alfa1)) } : ayar }; };
const ekler = (g, ayar) => {
  const e = ekAyar(g, ayar).a, k = kod(ayar) === 'aci' && (ayar.suneklik === 'yuksek' || !ayar.suneklik) && g.kritik ? 1.25 : 1; // ACI 318 18.10.2.3(b)
  return [n0(g.cu), n0(g.cd)].map(c => k > 1 ? Math.ceil(k * bindirme(c, e) / 5 - 1e-9) * 5 : bindirme(c, e));
};

export function uret(g, ayar, ctx) {
  const K = kollar(g), P = cokgenYap(g), bosluk = boslukYap(g), bas = basli(g), H = n0(g.H), pp = n0(g.pp), hp = n0(g.hp) || 14, cu = n0(g.cu), cd = n0(g.cd), cy = n0(g.cy), ce = n0(g.ce), cc = n0(g.cc) || 8, ek = n0(g.ek), lu = n0(g.lu), T = [];
  if (K.some(k => !(k.b > 2 * pp + 6) || !k.sig) || !(H > 0) || ek < 0) throw new Error('Köşe ve uç bölgeleri kola sığmıyor');
  const se = n0(g.se) || 10, sd = n0(g.sd) || 25, sy = n0(g.sy) || 25, fe = ce / 10, dis = Math.max(fe, cy / 10), o = pp + dis + cu / 20, nk = Math.max(2, Math.round(n0(g.nu) / 2)), nek = Math.max(1, Math.round(n0(g.nek)));
  const tamCek = ekAyar(g, ayar).tam, kendi = ekler(g, ayar), altE = altBul(g, ctx, 'kperde'), en = (l, i) => Math.max(kendi[i], ...l.map(e => ekler(e.g, ayar)[i])), [l0u, l0d] = [0, 1].map(i => en(altE ? [altE] : [], i)), [usu, usd] = [0, 1].map(i => en((ctx && ctx.ust) || [], i));
  /* Çubuklar: kay, bindirilen çubuğun yana kaydığı yön; dis, filiz gönyesinin yönü; ic, son kat gönyesinin yönü */
  const cub = [], koy = (k, i, rol, cap, s, t, yon, dug) => { const [x, y] = k.f(s, t); cub.push({ x, y, cap, rol, kol: i, dug, kay: carp(k.ds, yon), dis: carp(k.dt, Math.sign(t)), ic: carp(k.ds, s > k.L / 2 ? -1 : 1) }); };
  K.forEach((k, i) => {
    const yU = k.b / 2 - o, yD = k.b / 2 - pp - (cy + cd / 2) / 10;
    k.gx = [];
    for (const z of k.blg) {
      const S = s => z.j ? k.L - s : s, y = z.j ? -1 : 1;
      if (z.tip === 'kose') {
        if (!k.y) for (const s of [o, k.kar - o]) for (const t of [-yU, yU]) koy(k, i, 'boyuna', cu, S(s), t, s === o ? y : -y, z.dug); // birleşim bloğundaki dört çubuk gövdeye yazılır
        const s0 = k.kar - o, s1 = k.kar + ek - fe - cu / 20, r = Array.from({ length: nek }, (_, n) => s0 + (s1 - s0) * (n + 1) / nek);
        for (const s of r) for (const t of [-yU, yU]) koy(k, i, 'boyuna', cu, S(s), t, -y, z.dug); z.sira = r.map(S);
      } else if (z.tip === 'serbest') {
        const s1 = lu - fe - cu / 20, r = Array.from({ length: nk }, (_, n) => o + (s1 - o) * n / (nk - 1)); for (const s of r) for (const t of [-yU, yU]) koy(k, i, 'boyuna', cu, S(s), t, y); z.sira = r.map(S);
      } else {
        const n = z.tip === 'tam' ? nek + nk - 1 : nek, s0 = k.kar / 2 - o, s1 = z.tip === 'tam' ? k.L / 2 - o : k.kar / 2 + ek - fe - cu / 20, r = Array.from({ length: n }, (_, q) => s0 + (s1 - s0) * (q + 1) / n);
        for (const s of r) for (const w of [-1, 1]) for (const t of [-yU, yU]) koy(k, i, 'boyuna', cu, k.L / 2 + w * s, t, -w, z.dug); z.sira = r.flatMap(s => [k.L / 2 - s, k.L / 2 + s]);
      }
    }
    for (const [a, b] of k.bos) { const n = Math.max(0, Math.ceil((b - a) / sd - 1e-9) - 1); for (let q = 1; q <= n; q++) k.gx.push(a + (b - a) * q / (n + 1)); }
    for (const s of k.gx) for (const t of [-yD, yD]) koy(k, i, 'govde', cd, s, t, 1);
  });
  const mA = mansonlu(g, ayar), mU = ctx && ctx.ust && ctx.ust.length ? mansonlu(ctx.ust[0].g, ayar) : mA, kon = g.konum || 'ara', ht = kon === 'temel' ? Math.max(20, n0(g.ht)) : 0, dus = (rol, ad, c, l0_, us_) => {
    const m = rol === 'boyuna' && mA, zb = m ? MANSON : 0, l0 = m ? MANSON : l0_, us = rol === 'boyuna' && mU ? MANSON : us_;
    const l = cub.filter(q => q.rol === rol), f = c / 10, kf = Math.max(16 * f, 30), ks = Math.max(16 * f, 15), yer = d => l.map(q => [q.x, q.y, 0, yonNo(q[d])]); if (!l.length) return;
    const fk = m ? 0 : f, duz = (v, a, b) => [[v[0] * fk, v[1] * fk, a], [v[0] * fk, v[1] * fk, b]];
    if (kon === 'temel') {
      T.push(takim(rol, ad, c, 'DUZ', [H + us - zb], YON.map(v => [duz(v, zb, H + us)]), yer('kay')));
      T.push(takim('filiz', ad.replace('düşey', 'temel filizi'), c, 'L', [ht - 5 + l0, kf], YON.map(v => [gonyeliYol([-v[0] * f / 2, -v[1] * f / 2, l0], [0, 0, -1], [...v, 0], ht - 5 + l0, 0, kf, c, ayar)]), yer('dis')));
    } else if (kon === 'son') {
      T.push(takim(rol, ad + ' (son kat)', c, 'L', [H - pp - zb, ks], YON.map(v => [gonyeliYol([v[0] * f / 2, v[1] * f / 2, zb], [0, 0, 1], [...v, 0], H - pp - zb, 0, ks, c, ayar)]), yer('ic')));
      T.push(takim(rol, 'alt kat filizi', c, 'DUZ', [l0], [[[[0, 0, 0], [0, 0, l0]]]], l.map(q => [q.x, q.y, 0, 0]), { hayalet: true }));
    } else T.push(takim(rol, ad, c, 'DUZ', [H + us - zb], YON.map(v => [[[0, 0, 0], [0, 0, l0]], duz(v, zb, H)]), yer('kay')));
  };
  dus('boyuna', 'köşe ve uç düşey', cu, l0u, usu); dus('govde', 'gövde düşey', cd, l0d, usd);
  /* Yatay donatı: dış yüz çubuğu köşeyi döner ve kolun dış yüz çubuğuyla bindirir */
  const nY = Math.ceil(H / sy - 1e-9), yz = Array.from({ length: nY }, (_, i) => (i + 0.5) * H / nY), fy = cy / 10 * 1.1, l0y = bindirme(cy, ayar), gb = k => Math.max(8, k.b - 2 * pp - cy / 10), yd = [];
  const yatay = (ad, sekil, olcu, k, t, s0, v, a, l1, l2, kat) => { const p = k.f(s0, t), yol = gonyeliYol([p[0], p[1], 0], [...k.ds, 0], [...v, 0], a, l1, l2, cy, ayar); T.push(takim('yatay', ad, cy, sekil, olcu, [[yol]], yz.map(z => [0, 0, z + kat * fy, 0]))); yd.push(yol.map(q => [q[0], q[1]])); };
  let koseBoy = Infinity, basKan = null;
  K.forEach((k, i) => {
    const ty = k.b / 2 - pp, a = k.L - 2 * pp, ice = carp(k.dt, -1), b = gb(k), kt = k.y ? 2 : 0;
    if (!k.y && bas) { // gövde donatısı başlığın dış yüzüne kadar gider, gönyeyle biter: başlık içindeki toplam boy ℓb
      const bsl = K[1], ser = k.uc[1] === 'serbest', lk = Math.min(Math.max(Math.ceil(1.2 * cy), yuvUst(kenet(cy, ayar) - (bsl.b - pp) + (ser ? b : 0), 1)), Math.min(...K.slice(1).map(q => q.L)) / 2 - pp + (ser ? ty : -ty));
      basKan = { boy: bsl.b - pp + lk - (ser ? b : 0), lk };
      yatay('yatay', 'U', [a, lk, ser ? b : lk], k, ty, pp, ser ? ice : k.dt, a, lk, ser ? b : lk, 0); yatay('yatay', 'U', [a, lk, ser ? b : lk], k, -ty, pp, ser ? k.dt : ice, a, lk, ser ? b : lk, ser ? 1 : 0); return;
    }
    if (!k.y) { const l = k.uc.map((u, j) => { if (u !== 'kose') return b; const x = Math.min(l0y, K[j + 1].L - 2 * pp); koseBoy = Math.min(koseBoy, x); return x; }); yatay('yatay, dış yüz', 'U', [a, ...l], k, ty, pp, ice, a, l[0], l[1], 0); }
    else if (bas) yatay('yatay, dış yüz', 'U', [a, b, b], k, ty, pp, ice, a, b, b, kt);
    else if (k.uc[1] === 'kose') yatay('yatay, dış yüz', 'DUZ', [a], k, ty, pp, ice, a, 0, 0, kt);
    else yatay('yatay, dış yüz', 'L', [a, b], k, ty, pp, ice, a, 0, b, kt);
    yatay('yatay, iç yüz', 'U', [a, b, b], k, -ty, pp, k.dt, a, b, b, kt + 1);
  });
  /* Kapalı etriyeler: köşede iki kola uzanan iki etriye iç içe geçer */
  const nE = Math.ceil(H / se - 1e-9), tBoy = ht ? Math.min(Math.max(30, ...K.map(k => k.b)), ht - 10) : 0, nT = Math.ceil(tBoy / se - 1e-9), ez = [...Array.from({ length: nT }, (_, i) => -5 - i * tBoy / nT), ...Array.from({ length: nE }, (_, i) => (i + 0.5) * H / nE)], et = [], ci = [];
  K.forEach(k => k.blg.forEach(z => {
    const bir = z.tip !== 'serbest', A = z.tip === 'ara' ? z.b - z.a : z.tip === 'tam' ? k.L - 2 * pp : z.b - z.a - pp, B = k.b - 2 * pp, sm = z.tip === 'ara' || z.tip === 'tam' ? k.L / 2 : z.j ? k.L - pp - A / 2 : pp + A / 2, m = k.f(sm, 0), yol = y => cevir(etriyeYolu(A, B, ce, ayar), (x, t, z) => { const q = k.f(sm + y * x, y * t); return [q[0] - m[0], q[1] - m[1], z]; });
    T.push(takim('etriye', bir ? bas ? 'birleşim etriyesi' : 'köşe etriyesi' : 'uç bölgesi etriyesi', ce, 'ETR', [A, B], [[yol(1)], [yol(-1)]], ez.map((h, n) => [m[0], m[1], h + (k.y && bir ? 2.15 * fe : 0), n % 2])));
    et.push({ a: Math.abs(k.ds[0]) > .5 ? A : B, b: Math.abs(k.ds[0]) > .5 ? B : A, x: m[0], y: m[1], cap: ce });
    const ara = z.tip === 'serbest' ? secAra(nk - 2, n0(g.cuc)).map(n => z.sira[n + 1]) : z.sira.slice(0, z.tip === 'kose' ? -1 : -2), cb = B + 2 * fe; z.cir = ara; z.A = A;
    if (ara.length) { const y = cevir(cirozYolu(cb, ce, ayar), (x, t, z) => { const q = k.f(t, x), c = k.f(0, 0); return [q[0] - c[0], q[1] - c[1], z]; }); T.push(takim('ciroz', bir ? bas ? 'birleşim çirozu' : 'köşe çirozu' : 'uç bölgesi çirozu', ce, 'CIROZ', [cb], [[y]], ez.flatMap(h => ara.map(s => [...k.f(s + cu / 20 + fe / 2, 0), h + fe * (bir ? 3.3 : 1.2), 0])))); }
    for (const s of ara) { const p = k.f(s, -B / 2), q = k.f(s, B / 2); ci.push({ x1: Math.min(p[0], q[0]), x2: Math.max(p[0], q[0]), y1: Math.min(p[1], q[1]), y2: Math.max(p[1], q[1]), cap: ce }); }
  }));
  K.forEach(k => {
    const nC = k.gov > 0 && k.gx.length ? Math.ceil(n0(g.cm2) * k.gov * H / 1e4 - 1e-9) : 0; if (!(nC > 0)) return;
    const cg = k.b - 2 * pp + 2 * cc / 10, kes = yz.flatMap((z, j) => k.gx.map((s, i) => [s, z, (i * 7 + j * 3) % (k.gx.length * 2 + 1)])).sort((a, b) => a[2] - b[2]), c0 = k.f(0, 0), yer = [], c = cevir(cirozYolu(cg, cc, ayar), (x, t, z) => { const q = k.f(t, x); return [q[0] - c0[0], q[1] - c0[1], z]; });
    for (let i = 0; i < nC; i++) { const q = kes[Math.floor(i * kes.length / nC) % kes.length], tur = Math.floor(i / kes.length); yer.push([...k.f(q[0] + cd / 20 + cc / 20, 0), q[1] + cc / 10 * (1.3 + 1.2 * tur) + 3 * fy, 0]); }
    T.push(takim('ciroz', 'gövde çirozu', cc, 'CIROZ', [cg], [[c]], yer));
  });
  const Lg = K[0].L, bg = K[0].b, bk = K[1].b, Ky = K.filter(k => k.y), hY = Math.max(...Ky.map(k => k.L)), yo = K[0].f(0, 0)[1], kutu = (x, y, z, dx, dy, dz, ek) => ({ tip: 'kutu', x, y, z, dx, dy, dz, ...ek }), km = { komsu: true }, son = K[0].uc[1] === 'kose';
  const govde = bas ? [...Ky.map((k, i) => kutu(i ? Lg - bk : 0, yo - k.L / 2, 0, bk, k.L, H)), kutu(bk, yo - bg / 2, 0, Lg - bk * Ky.length, bg, H)]
    : [kutu(0, 0, 0, Lg, bg, H), ...Ky.map((k, i) => kutu(i ? Lg - bk : 0, bg, 0, bk, k.L - bg * (bosluk ? 2 : 1), H)), ...(bosluk ? [kutu(0, hY - bg, 0, Lg, bg, H)] : [])];
  const doseme = z => bas ? [kutu(-60, -60, z, 60, hY + 120, hp, km), kutu(0, -60, z, Lg + 60, 60, hp, km), kutu(0, hY, z, Lg + 60, 60, hp, km), ...[0, yo + bg / 2].map(y => kutu(bk, y, z, Lg - bk * Ky.length, yo - bg / 2, hp, km)), kutu(Lg, 0, z, 60, hY, hp, km)]
    : [kutu(-60, -60, z, Lg + (son ? 120 : 60), 60, hp, km), ...(z > 0 ? [kutu(-60, 0, z, 60, hY, hp, km), ...(son ? [kutu(Lg, 0, z, 60, hY, hp, km)] : []), ...(bosluk ? [kutu(-60, hY, z, Lg + 120, 60, hp, km)] : [])] : [])];
  govde.push(...(ht ? [kutu(-50, -50, -ht, Lg + 100, hY + 100, ht, km)] : doseme(-hp)), ...doseme(H - hp));
  const Ac = alanC(P) - (bosluk ? alanC(bosluk[0]) : 0), cevre_ = P => P.reduce((t, p, i) => t + Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]), 0), cev = cevre_(P) + (bosluk ? cevre_(bosluk[0]) : 0), X = Lg / 2, Y = hY / 2, ot = l => l.map(([x, y]) => [x - X, y - Y]);
  return {
    takimlar: T, govde, beton: Ac * H / 1e6, kalip: cev * (H - hp) / 1e4, eksen: 'z', boy: H, bolgeler: [{ ad: 'Köşe ve uç etriyesi', bas: 0, son: H, s: se }],
    kesitler: [{ ad: 'Perde kesiti', b: Lg, h: hY, poly: ot(P), ...(bosluk ? { bosluk: bosluk.map(ot) } : {}), kalin: [[...ot([[Lg * .5, yo - bg / 2]])[0], ...ot([[Lg * .5, yo + bg / 2]])[0], bg], [...ot([[0, hY * (bas ? .82 : .62)]])[0], ...ot([[bk, hY * (bas ? .82 : .62)]])[0], bk]], cubuk: cub.map(c => ({ x: c.x - X, y: c.y - Y, cap: c.cap, rol: c.rol })), etriye: et.map(e => ({ ...e, x: e.x - X, y: e.y - Y })), ciroz: ci.map(c => ({ ...c, x1: c.x1 - X, x2: c.x2 - X, y1: c.y1 - Y, y2: c.y2 - Y })), yatayYol: { cap: cy, yol: yd.map(ot) } }],
    ozet: { K, P, bosluk, bas, basKan, Ac, cubuk: cub, lu, ek, nu: nk * 2, fe, tamCek, l0u: mA ? 0 : l0u, l0d, l0y, koseBoy, ht, tBoy, nY, manson: mA }
  };
}
export const kesitYap = (g, ayar, o) => kesitHazirla({ poly: o.P.map(p => p.map(x => x * 10)), ...(o.bosluk ? { bosluk: o.bosluk.map(b => b.map(p => p.map(x => x * 10))) } : {}), cubuk: o.cubuk.map(c => ({ x: c.x * 10, y: c.y * 10, cap: c.cap })), m: malzeme(ayar) });

/* Bir eksende taşıma gücü: öteki eksende moment yokken, iki işaretin büyüğü (kesme büyütmesi) ve küçüğü (eğri) */
const EKS = { x: [1, 0], y: [0, 1] };
const isin = (k, N, cv, e) => [1, -1].map(s => ikiEksenliOran(k, N, EKS[e][0] * s, EKS[e][1] * s, cv).Mr);
const dolu = g => adli(g.yukler).filter(y => ['N', 'Mx', 'My', 'Vx', 'Vy'].some(k => n0(y[k])));
const Nbuyuk = yk => { const d = yk.filter(y => y.E); return Math.max(...(d.length ? d : yk).map(y => n0(y.N))); }, mEnb = (yk, e) => Math.max(...yk.map(y => Math.abs(n0(y['M' + e])))), Mtaban = (g, yk, e) => n0(g['Md' + e]) || mEnb(yk, e);
const Mrust = (k, yk, e) => { const N = Nbuyuk(yk); return Math.max(...isin(k, N, cevre(k, N), e)); };
function tabanKesit(t, ayar, e) { const yk = dolu(t.g); if (!yk.length) return null; return { ad: t.ad, Mr: Mrust(kesitYap(t.g, ayar, uret(t.g, ayar).ozet), yk, e), Md: Mtaban(t.g, yk, e) }; }

export function denetle(g, ayar, u, ctx) {
  const o = u.ozet, K = o.K, Kt = K.filter(k => !k.es), m = malzeme(ayar), Y = ayar.suneklik !== 'sinirli', L = [], H = n0(g.H), Hw = n0(g.Hw) || H, cu = n0(g.cu), ce = n0(g.ce), se = n0(g.se), Ac = o.Ac * 100, md = s => Y ? 'TBDY ' + s : 'TBDY 7.10 → ' + s;
  const narin = k => Hw / k.L > 2, krit = k => narin(k) && g.kritik, Kx = K.filter(k => !k.y), yatayLar = K.filter(k => k.y), enUzun = yatayLar.reduce((a, b) => b.L > a.L ? b : a);
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'));
  L.push(sart('TBDY 7.2.5.3', 'Donatı çeliği', ayar.celik !== 'S420', ayar.celik === 'S420' ? 'S420 yalnız ek koşullarla kullanılabilir; B420C ya da B500C seçin' : ayar.celik));
  for (const [e, k] of [['x', K[0]], ['y', enUzun]]) L.push(enAz('TBDY 4.5.3.3', `Uzunluk / kalınlık, ${e} yönü`, k.L / k.b, 6, '', { hesap: `En uzun perde parçası: ${tr(k.L, 0)} / ${tr(k.b, 1)} cm` }));
  if (n0(g.Ndm)) { const ger = n0(g.Ndm) * 1e3 / (0.35 * m.fck); L.push(enAz(Y ? 'TBDY 7.6.1.1' : 'TBDY 7.10', 'Enkesit alanı Ac', Ac / 100, ger / 100, 'cm²', { oran: ger / Ac, hesap: 'Bütün kesit; Ndm / (0,35·fck)' })); }
  /* Kalınlık: U kesitte gövdeyi iki ucundan kollar tutar; kolun bir ucu serbesttir */
  const asg = g.k714 ? 20 : 25;
  for (const k of Kt) {
    const iki = k.uc.every(x => x === 'kose'), knt = g.k714 || iki ? H / 20 : H / 16, bos = o.bas && k.y ? (k.L - k.kar) / 2 : k.L - k.kar;
    L.push(enAz(md(g.k714 ? '7.6.1.3' : '7.6.1.2'), `Kalınlık, ${k.ad}`, k.b, Math.max(knt, asg), 'cm', { hesap: `max(H/${g.k714 || iki ? 20 : 16} = ${tr(knt, 1)}; ${asg}) cm${iki ? (o.bas ? '; iki ucundan başlıklarla tutulu' : '; iki ucundan kollarla tutulu') : ''}` }));
    if (!iki) L.push(enAz(md('7.6.1.2'), `Kalınlık, tutulmamış boya göre, ${k.ad}`, k.b, bos / 30, 'cm', { hesap: `${tr(bos, 0)} cm / 30` }));
  }
  /* Köşe bölgeleri */
  const uzun = Math.max(...K.map(k => k.L)), Hcr = Math.min(2 * uzun, Math.max(uzun, Hw / 6)), nar = K.filter(narin), luG = k => krit(k) ? Math.max(0.2 * k.L, 2 * k.b) : narin(k) ? Math.max(0.1 * k.L, k.b) : 0;
  if (nar.length) L.push(bilgi(md('7.6.2.2'), 'Kritik perde yüksekliği Hcr', `max(ℓw; Hw/6) = ${tr(Hcr, 0)} cm (en çok 2ℓw), en uzun perde parçasına göre`)); else L.push(bilgi(md('7.6.2.1'), 'Uç bölgesi', 'Hw/ℓw ≤ 2: uç bölgesi zorunlu değil, gövde donatısı kuralı tüm kesite uygulanır'));
  const roM = k => krit(k) ? 0.002 : 0.001, e5 = md('7.6.5.1'), e2 = md('7.6.5.2'), toplam = l => l.reduce((t, c) => t + alan(c.cap), 0);
  const BL = o.bas ? 'Kol birleşimi' : 'Köşe', bl = kucuk(BL);
  for (const k of yatayLar) {
    if (k.es) continue; const cift = [K[0], k].filter(narin); if (!cift.length) continue;
    const d = k.dug[0], ort = k.blg.find(z => z.tip === 'ara' || z.tip === 'tam'), ek = K[2] && !K[2].es ? (d ? ', sağ ' : ', sol ') + bl : '', bo = ort ? ort.tip === 'tam' ? k.L * k.b + o.ek * K[0].b : K[0].b * k.b + o.ek * (K[0].b + 2 * k.b) : K[0].b * k.b + o.ek * (K[0].b + k.b), gA = Math.max(...cift.map(q => luG(q) * q.b)), As = toplam(o.cubuk.filter(c => c.dug === d)), gS = Math.max(...cift.map(q => roM(q) * q.L * q.b * 100));
    L.push(enAz(md('7.6.2.4'), `${BL} bölgesinin kollara uzaması` + ek, o.ek, Math.max(30, K[0].b, k.b), 'cm', { hesap: 'max(30 cm; perde kalınlığı)' }));
    L.push(enAz(md('7.6.2.4'), `${BL} bölgesi alanı` + ek, bo, gA, 'cm²', { hesap: 'Dikdörtgen perdede istenen ℓu·bw, elverişsiz kol' }));
    L.push(enAz(e5, `${BL} düşey donatısı` + ek, As, gS, 'mm²', { hesap: `${cift.some(krit) ? '0,002' : '0,001'}·bw·ℓw, elverişsiz kol` }), enAz(e5, `${BL} düşey donatısı (4φ14)` + ek, As, 4 * alan(14), 'mm²'));
    L.push(enCok(e5, `${BL} donatı oranı` + ek, As / bo, 3, '%'), enCok(e5, `Bindirmede ${bl} donatı oranı` + ek, 2 * As / bo, 6, '%'));
  }
  /* Serbest uçlar */
  const Au = o.nu * alan(cu);
  for (const k of Kt) {
    if (!k.blg.some(z => z.tip === 'serbest') || !narin(k)) continue; const r = luG(k);
    L.push(enAz(md('7.6.2.3'), `Serbest uç boyu, ${k.ad}`, o.lu, r, 'cm', { hesap: krit(k) ? 'max(0,20ℓw; 2bw)' : 'max(0,10ℓw; bw)' }));
    L.push(enAz(e5, `Serbest uç düşey donatısı, ${k.ad}`, Au, Math.max(roM(k) * k.L * k.b * 100, 4 * alan(14)), 'mm²', { hesap: `max(${krit(k) ? '0,002' : '0,001'}·bw·ℓw; 4φ14)` }));
    L.push(enCok(e5, `Serbest uç donatı oranı, ${k.ad}`, Au / (o.lu * k.b), 3, '%'), enCok(e5, `Bindirmede uç donatı oranı, ${k.ad}`, 2 * Au / (o.lu * k.b), 6, '%'));
  }
  if (nar.length) {
    const kr = nar.some(krit), b0 = Math.min(...nar.map(k => k.b)), s1 = kr ? Math.min(15, 0.6 * cu, b0 / 3) : Math.min(b0, 20);
    L.push(enAz(e2, 'Etriye çapı', ce, 8, 'mm'), enCok(e2, 'Etriye aralığı', se, s1, 'cm', { hesap: kr ? `min(15; 6φ = ${tr(0.6 * cu, 1)}; bw/3 = ${tr(b0 / 3, 1)}) cm` : 'min(bw; 20) cm' })); if (kr) L.push(enAz(e2, 'Etriye aralığı', se, 5, 'cm'));
    // Her bölge: kolları kalınlık doğrultusunda (boy boyunca dizili) ve uzunluk doğrultusunda. Köşede öteki etriyenin iç kolu da sayılır.
    const bol = []; for (const k of Kt) k.blg.forEach((z, n) => {
      if (!narin(k) || k.blg.findIndex(q => q.tip === z.tip) < n) return; const pp = n0(g.pp), bas = pp + o.fe / 2, yari = z.tip === 'ara' || z.tip === 'tam', uc0 = z.tip === 'ara' ? z.a + o.fe / 2 : bas, S = s => z.j ? k.L - s : s;
      bol.push({ ad: `${z.tip === 'serbest' ? 'serbest uç' : bl}, ${k.ad}`, k, A: z.A, B: k.b - 2 * pp, kon: [uc0, ...(yari ? [k.L / 2 - k.kar / 2 + bas, k.L / 2 + k.kar / 2 - bas] : z.tip === 'kose' ? [k.kar - bas] : []), ...z.cir.map(S), z.tip === 'ara' ? z.b - o.fe / 2 : z.tip === 'tam' ? k.L - bas : z.b - z.a - o.fe / 2] });
    });
    for (const b of bol) {
      L.push(enCok(e2, `Kol arası, ${b.ad}`, Math.max(enBuyukAra(b.kon), b.B - o.fe), 2.5 * ce, 'cm', { hesap: '25φ' }));
      if (krit(b.k)) { const s = [[b.A * 10 - ce, b.kon.length], [b.B * 10 - ce, 2]].map(([bk, n]) => ({ v: n * alan(ce), ger: 2 / 3 * 0.075 * se * 10 * bk * m.fck / m.fywk, bk })).sort((p, q) => q.ger / q.v - p.ger / p.v)[0]; L.push(enAz(e2, `Sargı donatısı, ${b.ad}`, s.v, s.ger, 'mm²', { oran: s.ger / s.v, hesap: `2/3·0,075·s·bk·fck/fywk, elverişsiz doğrultu, bk = ${tr(s.bk, 0)} mm` })); }
    }
  }
  if (o.ht) {
    const bm = Math.max(...K.map(k => k.b)), cm = Math.max(cu, n0(g.cd)); if (nar.length) L.push(enAz(e2, 'Etriyenin temel içindeki boyu', o.tBoy, Math.max(30, bm), 'cm', { hesap: 'max(30 cm; bw)' }));
    L.push(enAz('TS 500 9.1.2', 'Filizin temeldeki kenetlenmesi', o.ht - 5, 0.75 * kenet(cm, ayar), 'cm', { hesap: `Ø${cm}, gönyeli: 0,75ℓb` }));
  }
  /* Gövde donatısı */
  const rmin = g.k714 ? 0.002 : 0.0025, smax = g.k714 ? 30 : 25, e3 = md(g.k714 ? '7.6.3.2' : '7.6.3.1'), rY = k => 2 * alan(n0(g.cy)) / (k.b * 10 * H * 10 / o.nY);
  const icinde = (k, c) => { const [x, y] = k.f(0, 0), s = (c.x - x) * k.ds[0] + (c.y - y) * k.ds[1], t = (c.x - x) * k.dt[0] + (c.y - y) * k.dt[1]; return s > 0 && s < k.L && Math.abs(t) < k.b / 2; }; let czG = 0;
  for (const k of Kt) {
    const dar = !narin(k); if (k.gov > 0 && (krit(k) || dar)) czG = 10; else if (k.gov > 0) czG = Math.max(czG, 4);
    if (k.gx.length || k.gov > n0(g.sd) || dar) L.push(enAz(e3, `Düşey donatı oranı, ${k.ad}`, (dar ? toplam(o.cubuk.filter(c => icinde(k, c))) / (k.L * k.b) : k.gx.length * 2 * alan(n0(g.cd)) / (k.gov * k.b)), rmin * 100, '%', { hesap: dar ? 'Hw/ℓw ≤ 2: bütün parça' : 'Uç bölgeleri arasında' }));
    L.push(enAz(e3, `Yatay donatı oranı, ${k.ad}`, rY(k) * 100, rmin * 100, '%'));
  }
  L.push(enCok(e3, 'Gövde düşey aralığı', n0(g.sd), smax, 'cm'), enCok(e3, 'Gövde yatay aralığı', n0(g.sy), smax, 'cm'));
  if (czG) L.push(enAz(md('7.6.3.3'), 'Gövde çirozu', n0(g.cm2) * Math.min(1, n0(g.cc) / Math.max(1, n0(g.cy))), czG, 'adet/m²', { hesap: 'Kritik yükseklikte 10, üstünde 4; ince çirozda φçiroz/φgövde oranında düşer' }));
  if (o.bas) L.push(enAz('TS 500 9.1.2', 'Yatay donatının başlıkta kenetlenmesi', o.basKan.boy, kenet(n0(g.cy), ayar), 'cm', { hesap: `Başlık içinde ${tr(K[1].b - n0(g.pp), 1)} cm düz, kalanı gönye; ℓb` }));
  else L.push(enAz(md('7.6.4'), 'Köşede yatay donatı bindirmesi', o.koseBoy, o.l0y, 'cm', { hesap: 'Dış yüz çubuğu köşeyi döner; 1,5ℓb' }));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü', n0(g.pp) * 10, 15, 'mm'));
  /* İki eksenli eğilme: kesit tek parça, N brüt ağırlık merkezinde */
  const k = kesitYap(g, ayar, o), yk = dolu(g), P = { kesit: k, ro: k.As / k.Ac * 100, noktalar: yk.map(y => ({ ad: y.ad, N: n0(y.N), Mb: Math.abs(n0(y.Mx)), Mh: Math.abs(n0(y.My)) })), yonler: ['x yönü', 'y yönü'] };
  const n1 = Npmax(k), n2 = Npmin(k); tembel(P, 'egri', () => { const Nl = Array.from({ length: 21 }, (_, i) => n1 + (n2 - n1) * i / 20), cl = Nl.map((N, i) => i % 20 ? cevre(k, N, 36) : null), eg = e => Nl.map((N, i) => ({ N, M: cl[i] ? Math.min(...isin(k, N, cl[i], e)) : 0 })); return { b: eg('x'), h: eg('y') }; });
  if (yk.length) {
    let en = null; const cv = new Map();
    for (const y of yk) {
      const N = n0(y.N), ic = N < n1 && N > n2; if (ic && !cv.has(N)) cv.set(N, cevre(k, N));
      for (const a of y.E && g.ters ? [1, -1] : [1]) for (const b of y.E && g.ters ? [1, -1] : [1]) { const Mx = a * n0(y.Mx), My = b * n0(y.My), r = ic ? ikiEksenliOran(k, N, Mx, My, cv.get(N)) : { oran: Infinity, Mr: 0 }; if (!en || r.oran > en.oran) en = { ...r, N, Mx, My, ad: y.ad, x: Math.abs(Mx), z: Math.abs(My) }; }
    }
    P.enKotu = { ad: en.ad, N: en.N, x: en.x, z: en.z, oran: en.oran };
    L.push(dayanim('TS 500 7.4', 'Eksenel kuvvet + iki eksenli eğilme', Math.hypot(en.Mx, en.My), en.Mr, 'kNm', { hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN, Mx = ${tr(en.Mx, 0)}, My = ${tr(en.My, 0)} kNm; bütün çubuklar hesapta` }));
    P.kesme = [];
    for (const [e, parca] of [['x', Kx], ['y', yatayLar]]) {
      const Vd = Math.max(...yk.map(y => Math.abs(n0(y['V' + e])))), yn = `, ${e} yönü`, kisa = Math.max(...parca.map(p => p.L)), nr = Hw / kisa > 2; if (!(Vd > 0)) { L.push(eksik(md('7.6.7.1'), 'Kesme dayanımı' + yn, `${e} yönünde kesme kuvveti girilmedi; kesme denetlenmedi`)); continue; }
      let Ve = Vd, ac = 'Hw/ℓw ≤ 2: Ve = Vd'; const VD = n0(g['VD' + e]);
      if (!Y) { Ve = VD || Vd; ac = VD ? 'Ve = D·Vd' : 'D ile artırılmış değer girilmedi, Vd kullanıldı'; }
      else if (nr) {
        const t0 = g.taban ? ((ctx && ctx.elemanlar) || []).find(q => q.id === g.taban && q.tip === 'kperde') : null, t = t0 && t0.g !== g ? tabanKesit(t0, ayar, e) : null, Mr = t ? t.Mr : Mrust(k, yk, e), Md = t ? t.Md : Mtaban(g, yk, e), bv = g.tamam ? 1 : 1.5, e6 = md('7.6.6.1');
        if (e === 'x') { if (g.taban && !t && !(t0 && t0.g === g)) L.push(uyari(md('7.6.6.3'), 'Perdenin taban kesiti', 'Seçilen taban perdesi projede yok ya da yükü girilmemiş; Mr/Md bu kesitten alındı')); else if (!t && !g.kritik) L.push(uyari(md('7.6.6.3'), 'Perdenin taban kesiti', 'Üst kat perdesinde Mr/Md oranı tabandan alınır. Aynı perdenin en alt katını seçin; şimdi bu kesitin oranı kullanıldı')); }
        if (!g.taban && g.kritik && Md > 1.005 * mEnb(yk, e) && mEnb(yk, e) > 0) L.push(uyari(e6, 'Taban momenti' + yn, `Girilen ${tr(Md, 0)} kNm, yük tablosundaki en büyük momentten (${tr(mEnb(yk, e), 0)} kNm) büyük: tasarım kesmesi küçük çıkar. Alanı boş bırakın ya da tabloyu düzeltin`));
        if (t && g.kritik) L.push(enAz(e6, 'Tasarım momenti, kritik yükseklik' + yn, mEnb(yk, e), t.Md * 0.995, 'kNm', { hesap: `Kritik yükseklik boyunca ${t.ad} taban momenti sabit alınır` }));
        else if (!g.kritik && e === 'x') L.push(bilgi(e6, 'Tasarım momenti', 'Kritik yüksekliğin üstünde moment, taban ve tepe momentlerini birleştiren doğruya paralel diyagramdan okunur'));
        if (Md > 0) { Ve = bv * 1.25 * Mr / Md * Vd; ac = `Ve = βv·1,25Mr/Md·Vd = ${tr(bv, 1)}·1,25·${tr(Mr, 0)}/${tr(Md, 0)}·${tr(Vd, 0)} = ${tr(Ve, 0)} kN${t ? `, Mr/Md ${t.ad} kesitinden` : ''}`; } else ac = 'Moment girilmedi; Ve = Vd';
        if (VD > 0 && VD < Ve) { Ve = VD; ac += `; artırılmış ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
        if (Vd > Ve) { Ve = Vd; ac += `; çözümlemedeki Vd = ${tr(Vd, 0)} kN daha büyük, o kullanıldı`; }
      }
      const Ach = parca.reduce((t, p) => t + p.L * p.b * 100, 0), Vr = parca.reduce((t, p) => t + p.L * p.b * 100 * (0.65 * m.fctd + rY(p) * m.fywd), 0) / 1e3, us = g.bagK ? 0.65 : 0.85;
      L.push(dayanim(md('7.6.7.1'), 'Kesme dayanımı' + yn, Ve, Vr, 'kN', { hesap: `${ac}; Ach = ${parca.length > 1 ? e === 'x' ? 'iki gövde' : o.bas ? 'iki başlık' : 'iki kol' : e === 'x' ? 'gövde' : o.bas ? 'başlık' : 'tek kol'} ${tr(Ach / 100, 0)} cm², Vr = Ach(0,65fctd + ρsh·fywd)` }), dayanim(md('7.6.7.1'), `Gövde ezilmesi ${tr(us, 2)}·Ach·√fck` + yn, Ve, us * Ach * Math.sqrt(m.fck) / 1e3, 'kN'));
      const As0 = toplam(o.cubuk.filter(c => parca.some(p => icinde(p, c)))); let sur = null;
      for (const y of yk) { const V = Ve * Math.abs(n0(y['V' + e])) / Vd, ck = Math.max(0, -n0(y.N)); if (!V) continue; const As = As0 * Math.max(0, 1 - ck * 1e3 / m.fyd / k.As), Vs = Math.min(m.fctd * Ach + As * Math.min(m.fyd, 500), 0.2 * m.fck * Ach, (3.3 + 0.08 * m.fck) * Ach) / 1e3; if (!sur || V / Vs > sur.V / sur.Vs) sur = { V, Vs, ck, ad: y.ad }; }
      if (sur) L.push(dayanim(md('7.6.7.2'), 'Kesme sürtünmesi, yatay derz' + yn, sur.V, sur.Vs, 'kN', { hesap: `fctd·Ac + μ·As·fyd, yalnız bu yöndeki perde parçaları, μ = 1,0${sur.ck ? `; ${sur.ad} birleşimindeki çekmeyi karşılayan donatı düşüldü (TS 500 8.1.7)` : ''}` }));
      P.kesme.push({ yon: e, Ve, Vr });
    }
    L.push(bilgi('TBDY 4.5.3.7', 'Burulma ve parçaların kesme payı', `Burulma momenti denetlenmez${yatayLar.length > 1 ? '; y yönündeki kesme iki parçaya alanlarıyla orantılı dağıtılır. Bir parçanın payı çözümde daha büyükse Vy değerini ona göre artırın' : ''}`));
  } else L.push(eksik('TS 500 7.4', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; dayanım denetlenmedi'));
  if (o.tamCek) L.push(bilgi('TS 500 9.2.5', 'Düşey donatı eki', `Bir birleşimde kesitin tamamı çekmede: α1 = 1,8 ile ℓ0 = ${tr(o.l0u, 0)} cm (köşe ve uç), ${tr(o.l0d, 0)} cm (gövde)`));
  const altE = altBul(g, ctx, 'kperde'); L.push(...perdeSurek(g, o, ctx, { alt: altE, a: altE && uret(altE.g, ayar).ozet, md, parca: true }));
  if (altE && !g.kritik) for (const [ad, a, b] of [['Gövde boyu', K[0].L, n0(altE.g.Lg)], ['Kol boyu', n0(g.Lk), n0(altE.g.Lk)]]) if (a > b + 0.05) L.push(uyari(md('7.6.2.2'), `${ad} yukarıda artıyor`, `${altE.ad}: ${tr(b, 0)} cm, bu kat: ${tr(a, 0)} cm; taşan kısmın altında perde yok`)); else if (a < 0.8 * b) L.push(uyari(md('7.6.2.2'), 'Kritik perde yüksekliği', `${ad} ${altE.ad} perdesine göre %${tr((1 - a / b) * 100, 0)} kısa (> %20): kritik yükseklik bu kattan yeniden başlar`));
  if (Math.max(...K.map(q => q.L)) + o.l0y > n0(ayar.stokBoy || 1200)) L.push(uyari(md('7.6.4'), 'Yatay donatı eki', 'Çubuk boyu yetmiyor; bindirme en az 1,5ℓb ve şaşırtmalı'));
  return { liste: L, kapasite: P };
}
export const etiket = g => `${SEK[sekli(g)]} ${tr(g.Lg, 0)}×${tr(g.Lk, 0)}×${tr(Math.max(n0(g.bg), n0(g.bk)), 0)}`;
