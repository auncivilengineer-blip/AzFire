/* Perde: TBDY 2018 7.6 (yüksek), 7.10 (sınırlı) */
import { ADET } from '../../dil.js';
import { takim, secAra, enBuyukAra, malzeme, alan, n0, tr } from './ortak.js';
import { bindirme, kenet } from '../malzeme.js';
import { etriyeYolu, cirozYolu, gonyeliYol, cevir, dagit } from '../yol.js';
import { dikdortgen, kesitHazirla, etkilesim, mr } from '../kesit.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { altAlan, altBul, perdeSurek } from '../sureklilik.js';
import { kod } from '../kural.js';

export const varsayilan = {
  Lw: 300, bw: 25, H: 300, Hw: 1800, tutulu: 'yok', hp: 14, pp: 2.5, konum: 'ara', ht: 60, alt: '', kx: 0, kritik: true, bagK: false, tamam: false, k714: false,
  lu: 60, nu: 8, cu: 16, ce: 8, se: 8, seo: 15, cuc: 2,
  cd: 10, sd: 20, cy: 10, sy: 20, cm2: 12.5, cc: 8, ekTip: 'bindirme', du: '',
  Ndm: 3600, Md: '', VD: '', taban: '',
  yukler: [{ ad: 'G+Q+E', N: 3400, M: 4000, V: 480, E: true }, { ad: '0,9G+E', N: 1500, M: 3700, V: 460, E: true }]
};
// Kesme büyütmesindeki Mr/Md oranı perdenin tabanından alınır; üst katlar taban perdesini buradan gösterir
export const bagli = ['taban', 'alt'], katli = true;
export const alanlar = [
  ['Boyutlar', [
    { k: 'Lw', ad: 'Perde uzunluğu ℓw', b: 'cm' }, { k: 'bw', ad: 'Kalınlık bw', b: 'cm' }, { k: 'H', ad: 'Kat yüksekliği', b: 'cm' }, { k: 'Hw', ad: 'Toplam perde yüksekliği Hw', b: 'cm' },
    { k: 'hp', ad: 'Döşeme kalınlığı', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' },
    { k: 'konum', ad: 'Kat konumu', t: 'secim', s: [['ara', 'Ara kat'], ['temel', 'Temel üstü, filizli'], ['son', 'Son kat']] }, { k: 'ht', ad: 'Temel yüksekliği', b: 'cm', kosul: g => g.konum === 'temel' }, altAlan('perde', 'perde'), { k: 'kx', ad: 'Eksen kaçıklığı, boyuna', b: 'cm', kosul: g => g.alt && g.konum !== 'temel', ip: 'Alttaki perdenin ortasına göre' },
    { k: 'tutulu', ad: 'Yanal tutulma', t: 'secim', s: [['yok', 'Uçlar serbest'], ['iki', 'İki uçtan perdeyle tutulu']] },
    { k: 'kritik', ad: 'Bu kat kritik perde yüksekliğinde', t: 'anahtar' }, { k: 'bagK', ad: 'Bağ kirişli (boşluklu)', t: 'anahtar' },
    { k: 'tamam', ad: 'Depremin tamamını perdeler taşıyor', t: 'anahtar', ip: 'βv = 1,0' }, { k: 'k714', ad: 'Denk. 7.14 sağlanıyor', t: 'anahtar', ip: 'ΣAg/ΣAp ≥ 0,002 ve Vt/ΣAg ≤ 0,5fctd' }
  ]],
  ['Uç bölgesi', [
    { k: 'lu', ad: 'Uç bölgesi boyu ℓu', b: 'cm' }, { k: 'nu', ad: 'Bir uçta düşey çubuk', b: ADET, ip: 'İki yüze eşit dağıtılır' }, { k: 'cu', ad: 'Çap', t: 'cap', en: 14 },
    { k: 'ekTip', ad: 'Uç bölgesi çubuklarının eki', t: 'secim', s: [['bindirme', 'Kat hizasında bindirme'], ['manson', 'Manşon']], kosul: (g, ayar) => kod(ayar) !== 'tr' },
    { k: 'ce', ad: 'Etriye çapı', t: 'cap', ince: true }, { k: 'se', ad: 'Etriye aralığı', b: 'cm' }, { k: 'cuc', ad: 'Bir uçta çiroz', b: ADET }
  ]],
  ['Gövde', [
    { k: 'cd', ad: 'Düşey çap', t: 'cap', ince: true }, { k: 'sd', ad: 'Düşey aralık', b: 'cm' }, { k: 'cy', ad: 'Yatay çap', t: 'cap', ince: true }, { k: 'sy', ad: 'Yatay aralık', b: 'cm' },
    { k: 'cc', ad: 'Çiroz çapı', t: 'cap', ince: true }, { k: 'cm2', ad: 'Çiroz', b: 'adet/m²' }
  ]],
  ['Tasarım etkileri', [
    { k: 'Ndm', ad: 'Ndm (G+Q+E, en büyük)', b: 'kN' }, { k: 'taban', ad: 'Perdenin taban kesiti', t: 'secim', s: c => [['', 'Bu kesit tabanda'], ...(c ? c.elemanlar.filter(e => e.tip === 'perde').map(e => [e.id, e.ad]) : [])], ip: 'Üst katlarda aynı perdenin en alt katını seçin' }, { k: 'Md', ad: 'Taban momenti Md', b: 'kNm', yer: 'birleşimden', kosul: g => !g.taban }, { k: 'VD', ad: '1,2D (1,4D) ile artırılmış V', b: 'kN', yer: 'yok' },
    { k: 'yukler', t: 'yuk', ad: 'Yük birleşimleri', sutun: [['ad', 'Birleşim'], ['N', 'N', 'kN'], ['M', 'M', 'kNm'], ['V', 'V', 'kN'], ['E', 'Deprem']] }
  ]]
];

const ekAyar = (g, ayar) => {
  // Dışmerkezlik uç bölgeleri arasındaki yarı açıklıktan küçükse kesitin tamamı çekmededir: α1 = 1,8 (TS 500 9.2.5)
  const Lw = n0(g.Lw), lu = Math.min(n0(g.lu), Lw / 2), tam = kod(ayar) === 'tr' && (g.yukler || []).some(y => n0(y.N) < 0 && Math.abs(n0(y.M)) * 100 < -n0(y.N) * (Lw - lu) / 2);
  return { tam, a: tam ? { ...ayar, alfa1: Math.max(1.8, n0(ayar.alfa1)) } : ayar };
};
/* Uç bölgesi çubuğu manşonla ekleniyorsa ek yeri döşemeden MANSON cm yukarıdadır; TR kurallarında yalnız bindirme kullanılır */
export const MANSON = 60, mansonlu = (g, ayar) => kod(ayar) !== 'tr' && g.ekTip === 'manson';
const ekler = (g, ayar) => {
  const e = ekAyar(g, ayar).a, k = kod(ayar) === 'aci' && (ayar.suneklik === 'yuksek' || !ayar.suneklik) && g.kritik ? 1.25 : 1; // ACI 318 18.10.2.3(b)
  return [n0(g.cu), n0(g.cd)].map(c => k > 1 ? Math.ceil(k * bindirme(c, e) / 5 - 1e-9) * 5 : bindirme(c, e));
};

export function uret(g, ayar, ctx) {
  const Lw = n0(g.Lw), bw = n0(g.bw), H = n0(g.H), pp = n0(g.pp), lu = Math.min(n0(g.lu), Lw / 2), cu = n0(g.cu), cd = n0(g.cd), cy = n0(g.cy), ce = n0(g.ce), cc = n0(g.cc) || 8;
  const se = n0(g.se) || 10, sd = n0(g.sd) || 25, sy = n0(g.sy) || 25, T = [], fe = ce / 10, dis = Math.max(fe, cy / 10);
  const nk = Math.max(2, Math.round(n0(g.nu) / 2)), nu = nk * 2;
  // Alttan gelen çubukla bindirme (l0) ve üst kata uzayan boy (ust): çap ya da çekme durumu farklıysa büyük olan boy
  const tamCek = ekAyar(g, ayar).tam, kendi = ekler(g, ayar), altE = altBul(g, ctx, 'perde'), en = (l, i) => Math.max(kendi[i], ...l.map(e => ekler(e.g, ayar)[i])), [l0u, l0d] = [0, 1].map(i => en(altE ? [altE] : [], i)), [usu, usd] = [0, 1].map(i => en((ctx && ctx.ust) || [], i));
  const yU = bw / 2 - pp - dis - cu / 20, yD = bw / 2 - pp - cy / 10 - cd / 20, x0 = pp + dis + cu / 20, x1 = lu - fe - cu / 20;
  const kol = Array.from({ length: nk }, (_, i) => x0 + (x1 - x0) * i / (nk - 1)), uc = [];
  for (const s of [0, 1]) for (const x of kol) for (const y of [-yU, yU]) uc.push({ x: s ? Lw - x : x, y, cap: cu, rol: 'boyuna' });
  /* Ara katta çubuk bir üst kata uzar; temel üstünde filizle başlar, son katta gönyeyle biter (gönye ≥ 12φ düz uç) */
  const mA = mansonlu(g, ayar), mU = ctx && ctx.ust && ctx.ust.length ? mansonlu(ctx.ust[0].g, ayar) : mA, kon = g.konum || 'ara', ht = kon === 'temel' ? Math.max(20, n0(g.ht)) : 0, dus = (rol, ad, c, l0_, us_, yer) => {
    const m = rol === 'boyuna' && mA, zb = m ? MANSON : 0, l0 = m ? MANSON : l0_, us = rol === 'boyuna' && mU ? MANSON : us_; // zb: çubuğun başladığı kot
    const f = c / 10, kf = Math.max(16 * f, 30), ks = Math.max(16 * f, 15), yy = yer.map(([x, y]) => [x, y, 0, kon === 'temel' ? (y > 0 ? 1 : 0) : 0]);
    if (kon === 'temel') {
      T.push(takim(rol, ad, c, 'DUZ', [H + us - zb], [[[[m ? 0 : f, 0, zb], [m ? 0 : f, 0, H + us]]]], yer.map(([x, y]) => [x, y, 0, 0])));
      T.push(takim('filiz', ad.replace('düşey', 'temel filizi'), c, 'L', [ht - 5 + l0, kf], [-1, 1].map(s => [gonyeliYol([0, -s * f / 2, l0], [0, 0, -1], [0, s, 0], ht - 5 + l0, 0, kf, c, ayar)]), yy));
    } else if (kon === 'son') {
      T.push(takim(rol, ad + ' (son kat)', c, 'L', [H - pp - zb, ks], [1, -1].map(s => [gonyeliYol([(m ? 0 : f) - s * f / 2, 0, zb], [0, 0, 1], [s, 0, 0], H - pp - zb, 0, ks, c, ayar)]), yer.map(([x, y]) => [x, y, 0, x > Lw / 2 ? 1 : 0])));
      T.push(takim(rol, 'alt kat filizi', c, 'DUZ', [l0], [[[[0, 0, 0], [0, 0, l0]]]], yer.map(([x, y]) => [x, y, 0, 0]), { hayalet: true }));
    } else T.push(takim(rol, ad, c, 'DUZ', [H + us - zb], [[[[0, 0, 0], [0, 0, l0]], [[m ? 0 : f, 0, zb], [m ? 0 : f, 0, H]]]], yer.map(([x, y]) => [x, y, 0, 0])));
  };
  dus('boyuna', 'uç bölgesi düşey', cu, l0u, usu, uc.map(c => [c.x, c.y]));
  const govdeBoy = Lw - 2 * lu, gx = [];
  if (govdeBoy > 0) { const n = Math.max(0, Math.ceil(govdeBoy / sd - 1e-9) - 1); for (let i = 1; i <= n; i++) gx.push(lu + govdeBoy * i / (n + 1)); }
  if (gx.length) dus('govde', 'gövde düşey', cd, l0d, usd, gx.flatMap(x => [[x, -yD], [x, yD]]));
  const gb = Math.max(8, bw - 2 * pp - cy / 10), nY = Math.ceil(H / sy - 1e-9), yz = Array.from({ length: nY }, (_, i) => (i + 0.5) * H / nY), yY = bw / 2 - pp;
  const yat = s => [gonyeliYol([pp, s * yY, 0], [1, 0, 0], [0, -s, 0], Lw - 2 * pp, gb, gb, cy, ayar)];
  T.push(takim('yatay', 'gövde yatay', cy, 'U', [Lw - 2 * pp, gb, gb], [yat(1), yat(-1)], yz.flatMap(z => [[0, 0, z, 0], [0, 0, z + cy / 10 * 1.1, 1]])));
  const A = lu - pp, B = bw - 2 * pp, nE = Math.ceil(H / se - 1e-9), tBoy = ht ? Math.min(Math.max(bw, 30), ht - 10) : 0, nT = Math.ceil(tBoy / se - 1e-9), // temel içinde de sürer (TBDY 7.6.5.2)
    ez = [...Array.from({ length: nT }, (_, i) => -5 - i * tBoy / nT), ...Array.from({ length: nE }, (_, i) => (i + 0.5) * H / nE)], e = etriyeYolu(A, B, ce, ayar);
  T.push(takim('etriye', 'uç bölgesi etriyesi', ce, 'ETR', [A, B], [[e], [cevir(e, (x, y, z) => [-x, -y, z])]], ez.flatMap((z, i) => [[pp + A / 2, 0, z, i % 2], [Lw - pp - A / 2, 0, z, (i + 1) % 2]])));
  const cir = secAra(nk - 2, n0(g.cuc)).map(i => kol[i + 1]), cb = B + 2 * fe;
  if (cir.length) {
    const c = cevir(cirozYolu(cb, ce, ayar), (x, y, z) => [y, x, z]), k = cu / 20 + fe / 2;
    T.push(takim('ciroz', 'uç bölgesi çirozu', ce, 'CIROZ', [cb], [[c]], ez.flatMap(z => cir.flatMap(x => [[x + k, 0, z + fe * 1.2, 0], [Lw - x + k, 0, z + fe * 1.2, 0]]))));
  }
  const m2 = govdeBoy > 0 ? n0(g.cm2) : 0, nC = Math.ceil(m2 * govdeBoy * H / 1e4 - 1e-9), cg = B + 2 * cc / 10;
  if (nC > 0 && gx.length) {
    // İstenen sayıyı düşey-yatay kesişimlerine şaşırtmalı dağıtır
    const kes = yz.flatMap((z, j) => gx.map((x, i) => [x, z, (i * 7 + j * 3) % (gx.length * 2 + 1)])).sort((a, b) => a[2] - b[2]), c = cevir(cirozYolu(cg, cc, ayar), (x, y, z) => [y, x, z]), yer = [];
    for (let i = 0; i < nC; i++) { const q = kes[Math.floor(i * kes.length / nC) % kes.length], tur = Math.floor(i / kes.length); yer.push([q[0] + cd / 20 + cc / 20, 0, q[1] + cc / 10 * (1.3 + 1.2 * tur), 0]); }
    T.push(takim('ciroz', 'gövde çirozu', cc, 'CIROZ', [cg], [[c]], yer));
  }
  const govde = [{ tip: 'kutu', x: 0, y: -bw / 2, z: 0, dx: Lw, dy: bw, dz: H }], hp = n0(g.hp) || 14;
  govde.push(ht ? { tip: 'kutu', komsu: true, x: -60, y: -bw / 2 - 60, z: -ht, dx: Lw + 120, dy: 120 + bw, dz: ht } : { tip: 'kutu', komsu: true, x: 0, y: -bw / 2 - 60, z: -hp, dx: Lw, dy: 120 + bw, dz: hp }, { tip: 'kutu', komsu: true, x: 0, y: -bw / 2 - 60, z: H - hp, dx: Lw, dy: 60, dz: hp }, { tip: 'kutu', komsu: true, x: 0, y: bw / 2, z: H - hp, dx: Lw, dy: 60, dz: hp });
  const cubuk = [...uc, ...gx.flatMap(x => [-yD, yD].map(y => ({ x, y, cap: cd, rol: 'govde' })))].map(c => ({ ...c, x: c.x - Lw / 2 }));
  return {
    takimlar: T, govde, beton: Lw * bw * H / 1e6, kalip: 2 * (Lw + bw) * (H - hp) / 1e4, eksen: 'z', boy: H, bolgeler: [{ ad: g.kritik ? 'Uç etriyesi, kritik yükseklik' : 'Uç etriyesi', bas: 0, son: H, s: se }],
    kesitler: [{ ad: 'Perde kesiti', b: Lw, h: bw, cubuk, etriye: [{ a: A, b: B, x: -Lw / 2 + pp + A / 2, y: 0, cap: ce }, { a: A, b: B, x: Lw / 2 - pp - A / 2, y: 0, cap: ce }], ciroz: cir.flatMap(x => [x, Lw - x].map(q => ({ x1: q - Lw / 2, x2: q - Lw / 2, y1: -B / 2, y2: B / 2, cap: ce }))), yatay: { cap: cy, y: yY - cy / 20, x: Lw / 2 - pp } }],
    ozet: { cubuk, kol, cir, govdeBoy, gx, nu, nE, nC, A, B, lu, fe, tamCek, l0u: mA ? 0 : l0u, l0d, ht, tBoy, manson: mA }
  };
}
export const kesitYap = (g, ayar, o) => kesitHazirla({ poly: dikdortgen(n0(g.Lw) * 10, n0(g.bw) * 10), cubuk: o.cubuk.map(c => ({ x: c.x * 10, y: c.y * 10, cap: c.cap })), m: malzeme(ayar) });

// Tabandaki kesitin taşıma gücü momenti: depremli birleşimlerin en büyük ekseneliyle
const Nbuyuk = yk => Math.max(...yk.filter(y => y.E).map(y => n0(y.N)), ...(yk.some(y => y.E) ? [] : [n0(yk[0].N)]));
const mEnb = yk => Math.max(...yk.map(y => Math.abs(n0(y.M))));
function tabanKesit(t, ayar) {
  const yk = (t.g.yukler || []).filter(y => n0(y.N) || n0(y.M) || n0(y.V)); if (!yk.length) return null;
  const k = kesitYap(t.g, ayar, uret(t.g, ayar).ozet); return { ad: t.ad, Mr: mr(k, 0, Nbuyuk(yk)).Mr, Md: n0(t.g.Md) || mEnb(yk) };
}

export function denetle(g, ayar, u, ctx) {
  const o = u.ozet, m = malzeme(ayar), Y = ayar.suneklik !== 'sinirli', L = [], Lw = n0(g.Lw), bw = n0(g.bw), H = n0(g.H), Hw = n0(g.Hw) || H, Ac = Lw * bw * 100, narin = Hw / Lw > 2;
  const cu = n0(g.cu), ce = n0(g.ce), se = n0(g.se), md = s => Y ? 'TBDY ' + s : 'TBDY 7.10 → ' + s;
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'));
  L.push(sart('TBDY 7.2.5.3', 'Donatı çeliği', ayar.celik !== 'S420', ayar.celik === 'S420' ? 'S420 yalnız ek koşullarla kullanılabilir; B420C ya da B500C seçin' : ayar.celik));
  L.push(enAz(md('7.6.1.1'), 'Uzunluk / kalınlık', Lw / bw, 6, ''));
  if (n0(g.Ndm)) L.push(enAz(Y ? 'TBDY 7.6.1.1' : 'TBDY 7.10', 'Enkesit alanı Ac', Ac / 100, n0(g.Ndm) * 1e3 / (0.35 * m.fck) / 100, 'cm²', { oran: n0(g.Ndm) * 1e3 / (0.35 * m.fck) / Ac, hesap: 'Ndm / (0,35·fck)' }));
  const iki = g.tutulu === 'iki', knt = g.k714 || iki ? H / 20 : H / 16, asg = g.k714 ? 20 : 25;
  L.push(enAz(md(g.k714 ? '7.6.1.3' : '7.6.1.2'), 'Perde kalınlığı', bw, Math.max(knt, asg), 'cm', { hesap: `max(H/${g.k714 || iki ? 20 : 16} = ${tr(knt, 1)}; ${asg}) cm` }));
  if (g.tutulu !== 'iki') L.push(enAz(md('7.6.1.2'), 'Kalınlık, planda tutulmamış boya göre', bw, Lw / 30, 'cm', { hesap: 'ℓw/30' }));
  /* Uç bölgesi */
  const krit = narin && g.kritik, Hcr = Math.min(2 * Lw, Math.max(Lw, Hw / 6));
  if (narin) {
    L.push(bilgi(md('7.6.2.2'), 'Kritik perde yüksekliği Hcr', `max(ℓw; Hw/6) = ${tr(Hcr, 0)} cm (en çok 2ℓw)`));
    L.push(enAz(md('7.6.2.3'), 'Uç bölgesi boyu', o.lu, krit ? Math.max(0.2 * Lw, 2 * bw) : Math.max(0.1 * Lw, bw), 'cm', { hesap: krit ? 'max(0,20ℓw; 2bw)' : 'max(0,10ℓw; bw)' }));
  } else L.push(bilgi(md('7.6.2.1'), 'Uç bölgesi', 'Hw/ℓw ≤ 2: uç bölgesi zorunlu değil, gövde donatısı kuralı tüm kesite uygulanır'));
  const Au = o.nu * alan(cu), e5 = md('7.6.5.1');
  if (narin) {
  L.push(enAz(e5, 'Uç bölgesi düşey donatısı', Au, (krit ? 0.002 : 0.001) * Ac, 'mm²', { hesap: `${krit ? '0,002' : '0,001'}·bw·ℓw` }), enAz(e5, 'Uç bölgesi düşey donatısı (4φ14)', Au, 4 * alan(14), 'mm²'));
  L.push(enCok(e5, 'Uç bölgesi donatı oranı', Au / (o.lu * bw * 100) * 100, 3, '%'), enCok(e5, 'Bindirmede uç bölgesi donatı oranı', 2 * Au / (o.lu * bw * 100) * 100, 6, '%'));
  const e2 = md('7.6.5.2'), s1 = krit ? Math.min(15, 0.6 * cu, bw / 3) : Math.min(bw, 20);
  L.push(enAz(e2, 'Uç etriyesi çapı', ce, 8, 'mm'));
  L.push(enCok(e2, 'Uç etriyesi aralığı', se, s1, 'cm', { hesap: krit ? `min(15; 6φ = ${tr(0.6 * cu, 1)}; bw/3 = ${tr(bw / 3, 1)}) cm` : 'min(bw; 20) cm' }));
  if (krit) L.push(enAz(e2, 'Uç etriyesi aralığı', se, 5, 'cm'));
  const kx = [n0(g.pp) + o.fe / 2, ...o.cir, o.lu - o.fe / 2];
  L.push(enCok(e2, 'Uç bölgesinde kol arası', Math.max(enBuyukAra(kx), o.B - o.fe), 2.5 * ce, 'cm', { hesap: '25φ' }));
  if (krit) for (const [ad, bk, kol] of [['kalınlık doğrultusu', o.A * 10 - ce, 2 + o.cir.length], ['uzunluk doğrultusu', o.B * 10 - ce, 2]]) {
    const ger = 2 / 3 * 0.075 * se * 10 * bk * m.fck / m.fywk, v = kol * alan(ce);
    L.push(enAz(e2, `Uç sargı donatısı, ${ad}`, v, ger, 'mm²', { oran: ger / v, hesap: `2/3·0,075·s·bk·fck/fywk, bk = ${tr(bk, 0)} mm` }));
  }
  }
  if (o.ht) {
    if (narin) L.push(enAz(md('7.6.5.2'), 'Uç etriyesinin temel içindeki boyu', o.tBoy, Math.max(30, bw), 'cm', { hesap: 'max(30 cm; bw)' }));
    const cm = Math.max(cu, n0(g.cd)); L.push(enAz('TS 500 9.1.2', 'Filizin temeldeki kenetlenmesi', o.ht - 5, 0.75 * kenet(cm, ayar), 'cm', { hesap: `Ø${cm}, gönyeli: 0,75ℓb` }));
  }
  /* Gövde */
  const rmin = g.k714 ? 0.002 : 0.0025, smax = g.k714 ? 30 : 25, e3 = md(g.k714 ? '7.6.3.2' : '7.6.3.1');
  const Asd = o.gx.length * 2 * alan(n0(g.cd)), rd = narin ? (o.govdeBoy > 0 ? Asd / (o.govdeBoy * bw * 100) : 1) : (Asd + 2 * Au) / Ac, ry = 2 * alan(n0(g.cy)) / (bw * 10 * H * 10 / Math.ceil(H / (n0(g.sy) || 25) - 1e-9));
  if (o.govdeBoy > 0) {
    L.push(enAz(e3, 'Gövde düşey donatı oranı', rd * 100, rmin * 100, '%'), enCok(e3, 'Gövde düşey aralığı', n0(g.sd), smax, 'cm'));
    const cz = krit || !narin ? 10 : 4; L.push(enAz(md('7.6.3.3'), 'Gövde çirozu', n0(g.cm2) * Math.min(1, n0(g.cc) / Math.max(1, n0(g.cy))), cz, 'adet/m²', { hesap: krit || !narin ? 'Kritik yükseklikte 10, üstünde 4; ince çirozda φçiroz/φgövde oranında düşer' : 'Kritik yüksekliğin üstünde 4' }));
  }
  L.push(enAz(e3, 'Gövde yatay donatı oranı', ry * 100, rmin * 100, '%'), enCok(e3, 'Gövde yatay aralığı', n0(g.sy), smax, 'cm'));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü', n0(g.pp) * 10, 15, 'mm'));
  /* Eğilme + eksenel */
  const k = kesitYap(g, ayar, o), yk = adli(g.yukler).filter(y => n0(y.N) || n0(y.M) || n0(y.V)), P = { kesit: k, egri: { b: etkilesim(k, 0) }, noktalar: yk.map(y => ({ ad: y.ad, N: n0(y.N), Mb: Math.abs(n0(y.M)) })) };
  if (yk.length) {
    let en = null;
    for (const y of yk) { const N = n0(y.N), r = mr(k, 0, N).Mr, or = r > 0 ? Math.abs(n0(y.M)) / r : Infinity; if (!en || or > en.or) en = { or, r, y }; }
    P.enKotu = { ad: en.y.ad, N: n0(en.y.N), x: Math.abs(n0(en.y.M)), oran: en.or };
    L.push(dayanim('TS 500 7.4', 'Eksenel kuvvet + eğilme', Math.abs(n0(en.y.M)), en.r, 'kNm', { hesap: `Elverişsiz birleşim ${en.y.ad}, N = ${tr(en.y.N, 0)} kN; gövde donatısı da hesaba katıldı` }));
    const Vd = Math.max(...yk.map(y => Math.abs(n0(y.V))));
    if (Vd > 0) {
      let Ve = Vd, ac = 'Hw/ℓw ≤ 2: Ve = Vd';
      if (!Y) { Ve = n0(g.VD) || Vd; ac = n0(g.VD) ? 'Ve = D·Vd' : 'D ile artırılmış değer girilmedi, Vd kullanıldı'; }
      else if (narin) {
        const t0 = g.taban ? ((ctx && ctx.elemanlar) || []).find(e => e.id === g.taban && e.tip === 'perde') : null, t = t0 && t0.g !== g ? tabanKesit(t0, ayar) : null;
        const Mr = t ? t.Mr : mr(k, 0, Nbuyuk(yk)).Mr, Md = t ? t.Md : n0(g.Md) || mEnb(yk), bv = g.tamam ? 1 : 1.5, e6 = md('7.6.6.1');
        if (g.taban && !t && !(t0 && t0.g === g)) L.push(uyari(md('7.6.6.3'), 'Perdenin taban kesiti', 'Seçilen taban perdesi projede yok ya da yükü girilmemiş; Mr/Md bu kesitten alındı'));
        else if (!t && !g.kritik) L.push(uyari(md('7.6.6.3'), 'Perdenin taban kesiti', 'Üst kat perdesinde Mr/Md oranı tabandan alınır. Aynı perdenin en alt katını seçin; şimdi bu kesitin oranı kullanıldı'));
        if (!g.taban && g.kritik && Md > 1.005 * mEnb(yk)) L.push(uyari(e6, 'Taban momenti', `Girilen ${tr(Md, 0)} kNm, yük tablosundaki en büyük momentten (${tr(mEnb(yk), 0)} kNm) büyük: tasarım kesmesi küçük çıkar. Alanı boş bırakın ya da tabloyu düzeltin`));
        if (t && g.kritik) L.push(enAz(e6, 'Tasarım momenti, kritik yükseklik', mEnb(yk), t.Md * 0.995, 'kNm', { hesap: `Kritik yükseklik boyunca ${t.ad} taban momenti sabit alınır` }));
        else if (!g.kritik) L.push(bilgi(e6, 'Tasarım momenti', 'Kritik yüksekliğin üstünde moment, taban ve tepe momentlerini birleştiren doğruya paralel diyagramdan okunur'));
        Ve = bv * 1.25 * Mr / Md * Vd; ac = `Ve = βv·1,25Mr/Md·Vd = ${tr(bv, 1)}·1,25·${tr(Mr, 0)}/${tr(Md, 0)}·${tr(Vd, 0)} = ${tr(Ve, 0)} kN${t ? `, Mr/Md ${t.ad} kesitinden` : ''}`;
        if (n0(g.VD) > 0 && n0(g.VD) < Ve) { Ve = n0(g.VD); ac += `; artırılmış ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
        if (Vd > Ve) { Ve = Vd; ac += `; çözümlemedeki Vd = ${tr(Vd, 0)} kN daha büyük, o kullanıldı`; }
      }
      const Vr = Ac * (0.65 * m.fctd + ry * m.fywd) / 1e3, us = g.bagK ? 0.65 : 0.85;
      L.push(dayanim(md('7.6.7.1'), 'Kesme dayanımı', Ve, Vr, 'kN', { hesap: `${ac}; Vr = Ach(0,65fctd + ρsh·fywd) = ${tr(Vr, 0)} kN` }));
      L.push(dayanim(md('7.6.7.1'), `Gövde ezilmesi ${tr(us, 2)}·Ach·√fck`, Ve, us * Ac * Math.sqrt(m.fck) / 1e3, 'kN'));
      // Derzi dik çeken kuvvet kadar donatı sürtünmeye katılmaz (TS 500 8.1.7); her birleşim kendi N ve V değeriyle denetlenir
      let sur = null;
      for (const y of yk) {
        const V = Ve * Math.abs(n0(y.V)) / Vd, ck = Math.max(0, -n0(y.N)), As = Math.max(0, k.As - ck * 1e3 / m.fyd); if (!V) continue;
        const Vs = Math.min(m.fctd * Ac + 1.0 * As * Math.min(m.fyd, 500), 0.2 * m.fck * Ac, (3.3 + 0.08 * m.fck) * Ac) / 1e3; if (!sur || V / Vs > sur.V / sur.Vs) sur = { V, Vs, ck, ad: y.ad };
      }
      L.push(dayanim(md('7.6.7.2'), 'Kesme sürtünmesi, yatay derz', sur.V, sur.Vs, 'kN', { hesap: `fctd·Ac + μ·As·fyd, pürüzlendirilmiş yüzeyde μ = 1,0${sur.ck ? `; ${sur.ad} birleşimindeki ${tr(sur.ck, 0)} kN çekmeyi karşılayan donatı düşüldü (TS 500 8.1.7)` : ''}` }));
      P.Ve = Ve; P.Vr = Vr;
    } else L.push(eksik(md('7.6.7.1'), 'Kesme dayanımı', 'Kesme kuvveti girilmedi; kesme denetlenmedi'));
  } else L.push(eksik('TS 500 7.4', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; dayanım denetlenmedi'));
  if (o.tamCek) L.push(bilgi('TS 500 9.2.5', 'Düşey donatı eki', `Bir birleşimde kesitin tamamı çekmede: α1 = 1,8 ile ℓ0 = ${tr(o.l0u, 0)} cm (uç), ${tr(o.l0d, 0)} cm (gövde)`));
  const altE = altBul(g, ctx, 'perde'); L.push(...perdeSurek(g, o, ctx, { alt: altE, a: altE && uret(altE.g, ayar).ozet, md }));
  if (Lw > n0(ayar.stokBoy || 1200)) L.push(uyari(md('7.6.4'), 'Yatay donatı eki', 'Çubuk boyu yetmiyor; bindirme en az 1,5ℓb ve şaşırtmalı'));
  return { liste: L, kapasite: P };
}
export const etiket = g => tr(g.Lw, 0) + '×' + tr(g.bw, 0);
