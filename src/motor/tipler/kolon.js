/* Kolon: TBDY 2018 7.3 (yüksek), 7.7 (sınırlı), TS 500 7.4–7.6, 8.1 */
import { ADET } from '../../dil.js';
import { bindirme } from '../malzeme.js';
import { kod, kolonSarilma } from '../kural.js';
import { ozel } from '../aci/ortak.js';
import { takim, secAra, enBuyukAra, vcr, vw, malzeme, alan, kenet, n0, tr, cm, mm, kn, knm, yuvUst } from './ortak.js';
import { etriyeYolu, cirozYolu, cemberYolu, gonyeliYol, tasi, cevir, donZ, bolgeDagit } from '../yol.js';
import { dikdortgen, daire, kesitHazirla, etkilesim, cevre, ikiEksenliOran, enBuyukMr, mr, Npmax } from '../kesit.js';
import { enAz, enCok, dayanim, sart, uyari, bilgi, eksik, adli } from '../bicim.js';
import { altAlan, altBul, kolonSurek } from '../sureklilik.js';

const dik = g => g.kesit !== 'daire', dai = g => g.kesit === 'daire';

export const varsayilan = {
  kesit: 'dik', b: 50, h: 50, D: 50, H: 300, hk: 50, pp: 3, konum: 'ara', ht: 60, alt: '', kx: 0, ky: 0, ekTip: 'bindirme', l0: '',
  nx: 4, ny: 4, n: 10, cb: 20, ce: 10, cx: 2, cy: 2, sc: 10, so: 15, sj: 10, kisa: false,
  Ndm: 2600, onlenmis: true, k: 1, m12: 1, Rm: 0.6, VDb: '', VDh: '', fef: 1.5, gucluK: false,
  yukler: [
    { ad: '1,4G+1,6Q', N: 2350, Mb: 40, Mh: 55, Vb: 25, Vh: 32, E: false },
    { ad: 'G+Q+E(x)', N: 2500, Mb: 215, Mh: 60, Vb: 95, Vh: 40, E: true },
    { ad: 'G+Q+E(y)', N: 2600, Mb: 70, Mh: 235, Vb: 45, Vh: 105, E: true },
    { ad: '0,9G−E(y)', N: 1150, Mb: 60, Mh: 220, Vb: 40, Vh: 100, E: true }
  ]
};

export const bagli = ['alt'], katli = true;
export const alanlar = [
  ['Boyutlar', [
    { k: 'kesit', ad: 'Kesit', t: 'secim', s: [['dik', 'Dikdörtgen'], ['daire', 'Daire']] },
    { k: 'b', ad: 'b', b: 'cm', kosul: dik }, { k: 'h', ad: 'h', b: 'cm', kosul: dik }, { k: 'D', ad: 'Çap D', b: 'cm', kosul: dai },
    { k: 'H', ad: 'Kat yüksekliği', b: 'cm' }, { k: 'hk', ad: 'Üstteki kiriş yüksekliği', b: 'cm' },
    { k: 'pp', ad: 'Net örtü (etriye dışı)', b: 'cm' },
    { k: 'konum', ad: 'Kat konumu', t: 'secim', s: [['ara', 'Ara kat'], ['temel', 'Temel üstü, filizli'], ['son', 'Son kat']] },
    { k: 'ht', ad: 'Temel yüksekliği', b: 'cm', kosul: g => g.konum === 'temel' }, altAlan('kolon', 'kolon'),
    { k: 'kx', ad: 'Eksen kaçıklığı, b yönü', b: 'cm', kosul: g => g.alt && g.konum !== 'temel', ip: 'Alttaki kolonun eksenine göre' }, { k: 'ky', ad: 'Eksen kaçıklığı, h yönü', b: 'cm', kosul: g => g.alt && g.konum !== 'temel' }
  ]],
  ['Boyuna donatı', [
    { k: 'nx', ad: 'b yüzünde çubuk', b: ADET, kosul: dik, ip: 'Köşeler dahil' }, { k: 'ny', ad: 'h yüzünde çubuk', b: ADET, kosul: dik, ip: 'Köşeler dahil' },
    { k: 'n', ad: 'Çubuk sayısı', b: ADET, kosul: dai },
    { k: 'cb', ad: 'Çap', t: 'cap', en: 14 },
    { k: 'ekTip', ad: 'Ek türü', t: 'secim', s: [['bindirme', 'Bindirme, orta üçte birde'], ['manson', 'Manşon']] },
    { k: 'l0', ad: 'Bindirme boyu', b: 'cm', yer: 'otomatik', kosul: g => g.ekTip !== 'manson' }
  ]],
  ['Enine donatı', [
    { k: 'ce', ad: 'Çap', t: 'cap', ince: true },
    { k: 'cx', ad: 'b’ye paralel çiroz', b: ADET, kosul: dik }, { k: 'cy', ad: 'h’ye paralel çiroz', b: ADET, kosul: dik },
    { k: 'sc', ad: 'Sarılma bölgesi aralığı', b: 'cm' }, { k: 'so', ad: 'Orta bölge aralığı', b: 'cm' }, { k: 'sj', ad: 'Birleşim bölgesi aralığı', b: 'cm' },
    { k: 'kisa', ad: 'Kısa kolon', t: 'anahtar', ip: 'Tüm boy sarılma bölgesi sayılır' }
  ]],
  ['Tasarım etkileri', [
    { k: 'Ndm', ad: 'Ndm (G+Q+E, en büyük)', b: 'kN' },
    { k: 'VDb', ad: 'D ile artırılmış V, b yönü', b: 'kN', yer: 'yok', ip: 'Düşey yükler + D × deprem kesmesi' }, { k: 'VDh', ad: 'D ile artırılmış V, h yönü', b: 'kN', yer: 'yok' },
    { k: 'yukler', t: 'yuk', ad: 'Yük birleşimleri', sutun: [['ad', 'Birleşim'], ['N', 'N', 'kN'], ['Mb', 'M b yönü', 'kNm'], ['Mh', 'M h yönü', 'kNm'], ['Vb', 'V b yönü', 'kN'], ['Vh', 'V h yönü', 'kN'], ['E', 'Deprem']], ip: 'N basınçta artıdır. M ve V, kolonun eğildiği doğrultuya göre yazılır.' }
  ]],
  ['Narinlik', [
    { k: 'onlenmis', ad: 'Yanal öteleme önlenmiş', t: 'anahtar' },
    { k: 'k', ad: 'Etkili boy katsayısı k', b: '' }, { k: 'm12', ad: 'M1/M2', b: '', ip: 'Tek eğrilikte artı, çift eğrilikte eksi' }, { k: 'Rm', ad: 'Sünme oranı Rm', b: '' }
  ]]
];

// Boyuna çubuk merkezleri (cm, kesit merkezine göre)
function cubuklar(g) {
  const cb = n0(g.cb) / 10, ce = n0(g.ce) / 10, k = n0(g.pp) + ce + cb / 2;
  if (g.kesit === 'daire') {
    const n = Math.max(3, Math.round(n0(g.n))), r = n0(g.D) / 2 - k;
    return Array.from({ length: n }, (_, i) => { const t = Math.PI / 2 + 2 * Math.PI * i / n; return { x: r * Math.cos(t), y: r * Math.sin(t), aci: t, kose: false }; });
  }
  const nx = Math.max(2, Math.round(n0(g.nx))), ny = Math.max(2, Math.round(n0(g.ny))), X = n0(g.b) / 2 - k, Y = n0(g.h) / 2 - k, r = [];
  for (let i = 0; i < nx; i++) for (const s of [-1, 1]) r.push({ x: -X + 2 * X * i / (nx - 1), y: s * Y, aci: s > 0 ? Math.PI / 2 : -Math.PI / 2, kose: i === 0 || i === nx - 1 });
  for (let j = 1; j < ny - 1; j++) for (const s of [-1, 1]) r.push({ x: s * X, y: -Y + 2 * Y * j / (ny - 1), aci: s > 0 ? 0 : Math.PI, kose: false });
  return r;
}

// Bu kattaki bindirme boyu ve başladığı kot; üst üste gelen çaplarda büyük olanın boyu kullanılır
const ekBoy = (g, ayar) => g.ekTip === 'manson' ? 0 : n0(g.l0) || (kod(ayar) === 'tr' ? Math.max(30, yuvUst(kenet(n0(g.cb), ayar))) : bindirme(n0(g.cb), ayar));
const ekKot = (g, l0) => { const ln = Math.max(1, n0(g.H) - n0(g.hk)); return g.ekTip === 'manson' ? ln / 2 : Math.max(5, (ln - l0) / 2); };
const ortakEk = (g, alt, ayar) => g.ekTip === 'manson' ? 0 : Math.max(ekBoy(g, ayar), alt && alt.g.ekTip !== 'manson' ? ekBoy(alt.g, ayar) : 0);

export function uret(g, ayar, ctx) {
  const D = dai(g), b = D ? n0(g.D) : n0(g.b), h = D ? b : n0(g.h), H = n0(g.H), hk = n0(g.hk), pp = n0(g.pp), ln = Math.max(1, H - hk);
  const cb = n0(g.cb), ce = n0(g.ce), fe = ce / 10, fb = cb / 10, sc = n0(g.sc) || 10, so = n0(g.so) || 20, sj = n0(g.sj) || sc;
  const cub = cubuklar(g), n = cub.length, bmin = Math.min(b, h), kk = kod(ayar);
  const lb = kenet(cb, ayar), manson = g.ekTip === 'manson';
  const alt = altBul(g, ctx, 'kolon'), l0 = ortakEk(g, alt, ayar);
  // EN 1998-1 5.5.3.2.2(13): DCH'de en alttaki iki katta sıkı etriye, kritik bölge boyunun yarısı kadar daha sürer
  const lc0 = kolonSarilma(ayar, b * 10, h * 10, ln * 10) / 10, lc = lc0 * (kk === 'ec' && ayar.suneklik === 'yuksek' && (g.konum === 'temel' || alt && alt.g.konum === 'temel') ? 1.5 : 1), zs = ekKot(g, l0);
  // Çubuk, üst kattaki bindirmenin sonuna kadar uzar; üst katın boyu ve çapı farklıysa oradaki yere göre kesilir
  const ust = (ctx && ctx.ust) || [], tepe = ust.length ? Math.max(...ust.map(e => { const l = ortakEk(e.g, { g }, ayar); return ekKot(e.g, l) + l; })) : zs + l0;
  const slSinir = kk === 'tr' ? Math.min(bmin / 3, 15) : kk === 'aci' ? (ayar.suneklik === 'normal' || ayar.suneklik === 'sinirli' ? so : sc) : ayar.suneklik === 'normal' ? 0.6 * Math.min(2 * cb, bmin, 40) : Math.min(bmin / 4, 10), sl = manson ? so : Math.min(so, Math.floor(slSinir * 10) / 10);
  const T = [], sonA = n0(g.hk) - pp, sonKanca = Math.ceil(kk === 'aci' ? Math.max(16 * fb, 15) : kk === 'ec' ? Math.max(12 * fb, 15, lb - sonA) : Math.max(12 * fb, 15, 1.5 * lb - sonA, 40 * fb - sonA)), filKanca = Math.max(16 * fb, 30); // TBDY Şekil 7.2: a + b ≥ 1,5ℓb ve 40φ, b ≥ 12φ

  /* Boyuna donatı */
  const ic = c => { const u = Math.hypot(c.x, c.y) || 1; return D ? [-Math.sin(c.aci), Math.cos(c.aci)] : Math.abs(c.x) > Math.abs(c.y) - 1e-6 && !c.kose && Math.abs(Math.cos(c.aci)) > 0.5 ? [0, -Math.sign(c.y || 1)] : [-Math.sign(c.x || 1), 0]; };
  const yanyana = c => { const [ux, uy] = ic(c), t = manson ? 0 : fb; return [c.x + ux * t, c.y + uy * t]; };
  const varHay = [], vAna = [], vFil = [];
  const hx = b / 2 - pp - fe, hy = h / 2 - pp - fe;
  cub.forEach((c, i) => {
    const [ox, oy] = yanyana(c), dis = [Math.cos(c.aci), Math.sin(c.aci)], kanca = sonKanca;
    if (g.konum === 'son') {
      vAna.push([gonyeliYol([ox - dis[0] * fb / 2, oy - dis[1] * fb / 2, zs], [0, 0, 1], dis, H - pp - zs, 0, kanca, cb, ayar).map(q => q)]);
      varHay.push([[[c.x, c.y, 0], [c.x, c.y, zs + l0]]]);
    } else if (g.konum === 'temel') {
      vAna.push([[[ox, oy, zs], [ox, oy, H + tepe]]]);
      const ht = n0(g.ht), a = ht - 5 + zs + l0, fy = kk === 'aci' && ozel(ayar) ? dis.map(v => -v) : dis; // ACI 318 18.13.2.3: kanca kolon merkezine
      vFil.push([gonyeliYol([c.x - fy[0] * fb / 2, c.y - fy[1] * fb / 2, zs + l0], [0, 0, -1], fy, a, 0, filKanca, cb, ayar)]);
    } else vAna.push([[[c.x, c.y, 0], [c.x, c.y, zs + l0]], [[ox, oy, zs], [ox, oy, H]]]);
  });
  const sira = cub.map((_, i) => [0, 0, 0, i]), kancaBoy = sonKanca;
  if (g.konum === 'son') {
    T.push(takim('boyuna', 'boyuna (son kat)', cb, 'L', [H - pp - zs, kancaBoy], vAna, sira));
    T.push(takim('boyuna', 'alt kat filizi', cb, 'DUZ', [zs + l0], varHay, sira, { hayalet: true }));
  } else T.push(takim('boyuna', 'boyuna', cb, 'DUZ', [H - zs + tepe], vAna, sira));
  if (g.konum === 'temel') T.push(takim('filiz', 'temel filizi', cb, 'L', [n0(g.ht) - 5 + zs + l0, filKanca], vFil, sira));

  /* Enine donatı seviyeleri */
  let bol;
  if (g.kisa || ln - 2 * lc < 1) bol = [{ ad: 'Sarılma bölgesi', bas: 5, son: ln - 5, s: sc }];
  else {
    bol = [{ ad: 'Alt sarılma bölgesi', bas: 5, son: lc, s: sc }];
    if (!manson && sl < so && zs > lc && zs + l0 < ln - lc) bol.push({ ad: 'Orta bölge', bas: lc, son: zs, s: so }, { ad: 'Bindirme bölgesi', bas: zs, son: zs + l0, s: sl }, { ad: 'Orta bölge', bas: zs + l0, son: ln - lc, s: so });
    else bol.push({ ad: manson || sl >= so ? 'Orta bölge' : 'Bindirme bölgesi', bas: lc, son: ln - lc, s: manson ? so : sl });
    bol.push({ ad: 'Üst sarılma bölgesi', bas: ln - lc, son: ln - 5, s: sc });
  }
  const zler = bolgeDagit(bol), nKat = zler.length;
  const birl = bolgeDagit([{ bas: ln - 5, son: H + 5, s: sj }]).slice(1, -1);
  const temelZ = [];
  if (g.konum === 'temel') { const ht = n0(g.ht), boy = Math.min(Math.max(bmin, 30), ht - 10), k = Math.ceil(boy / sc); for (let i = 0; i < k; i++) temelZ.push(-5 - i * boy / k); }
  const tum = [...temelZ, ...zler, ...birl];
  const A = b - 2 * pp, B = h - 2 * pp;
  let kolX = [], kolY = [];
  if (D) T.push(takim('etriye', 'çember etriye', ce, 'CEMBER', [A], [[cemberYolu(A, ce, ayar)], [donZ(cemberYolu(A, ce, ayar), Math.PI * 2 / 3)]], tum.map((z, i) => [0, 0, z, i % 2])));
  else {
    const e = etriyeYolu(A, B, ce, ayar);
    T.push(takim('etriye', 'etriye', ce, 'ETR', [A, B], [[e], [donZ(e, Math.PI)]], tum.map((z, i) => [0, 0, z, i % 2])));
    const nx = Math.max(2, Math.round(n0(g.nx))), ny = Math.max(2, Math.round(n0(g.ny))), X = b / 2 - pp - fe - fb / 2, Y = h / 2 - pp - fe - fb / 2;
    const ice = (k, s) => k > 1 ? 0 : k < -1 ? 1 : s % 2; // kanca ucu kesitin ortasına döner
    const iy = secAra(ny - 2, n0(g.cx)), ix = secAra(nx - 2, n0(g.cy)), kay = fb / 2 + fe / 2;
    kolY = iy.map(j => -Y + 2 * Y * (j + 1) / (ny - 1)); kolX = ix.map(i => -X + 2 * X * (i + 1) / (nx - 1));
    if (iy.length) {
      const c = cirozYolu(A + 2 * fe, ce, ayar);
      T.push(takim('ciroz', 'çiroz, b yönü', ce, 'CIROZ', [A + 2 * fe], [[c], [cevir(c, (x, y, z) => [-x, -y, z])]], tum.flatMap((z, i) => kolY.map((y, j) => { const v = ice(y, i + j); return [0, y + (v ? -kay : kay), z + fe * 1.2, v]; }))));
    }
    if (ix.length) {
      const c = cevir(cirozYolu(B + 2 * fe, ce, ayar), (x, y, z) => [y, x, z]);
      T.push(takim('ciroz', 'çiroz, h yönü', ce, 'CIROZ', [B + 2 * fe], [[c], [cevir(c, (x, y, z) => [-x, -y, z])]], tum.flatMap((z, i) => kolX.map((x, j) => { const v = ice(x, i + j); return [x + (v ? -kay : kay), 0, z - fe * 1.2, v]; }))));
    }
  }

  const Ac = D ? Math.PI * b * b / 4 : b * h, cevreU = D ? Math.PI * b : 2 * (b + h);
  const govde = [D ? { tip: 'silindir', r: b / 2, z: 0, dz: H } : { tip: 'kutu', x: -b / 2, y: -h / 2, z: 0, dx: b, dy: h, dz: H }];
  const c0 = Math.max(b, h) * 0.75;
  govde.push({ tip: 'kutu', komsu: true, x: -b / 2 - c0, y: -Math.min(h, 30) / 2, z: ln, dx: b + 2 * c0, dy: Math.min(h, 30), dz: hk }, { tip: 'kutu', komsu: true, x: -Math.min(b, 30) / 2, y: -h / 2 - c0, z: ln, dx: Math.min(b, 30), dy: h + 2 * c0, dz: hk });
  if (g.konum === 'temel') govde.push({ tip: 'kutu', komsu: true, x: -b / 2 - c0, y: -h / 2 - c0, z: -n0(g.ht), dx: b + 2 * c0, dy: h + 2 * c0, dz: n0(g.ht) });

  return {
    takimlar: T, govde, beton: Ac * H / 1e6, kalip: cevreU * ln / 1e4, eksen: 'z', boy: H, bolgeler: [...bol, { ad: 'Birleşim bölgesi', bas: ln, son: H, s: sj }],
    kesitler: [{
      ad: 'Kolon kesiti', daire: D, b, h, cubuk: cub.map(c => ({ x: c.x, y: c.y, cap: cb, rol: 'boyuna' })), etriye: [D ? { daire: A, cap: ce } : { a: A, b: B, x: 0, y: 0, cap: ce }],
      ciroz: [...kolY.map(y => ({ x1: -A / 2, x2: A / 2, y1: y, y2: y, cap: ce })), ...kolX.map(x => ({ x1: x, x2: x, y1: -B / 2, y2: B / 2, cap: ce }))]
    }],
    ozet: { n, cub, lc, lc0, l0, lb, zs, tepe, ln, bmin, b, h, Ac, nKat, nBirl: birl.length, nTemel: temelZ.length, sonA, sonKanca, kolX, kolY, A, B, sl, D, bol }
  };
}

export function kesitYap(g, ayar, o) {
  const m = malzeme(ayar);
  return kesitHazirla({ poly: o.D ? daire(o.b * 10) : dikdortgen(o.b * 10, o.h * 10), cubuk: o.cub.map(c => ({ x: c.x * 10, y: c.y * 10, cap: n0(g.cb) })), m });
}
const satirlar = g => adli(g.yukler).filter(y => [y.N, y.Mb, y.Mh, y.Vb, y.Vh].some(v => n0(v) !== 0));

export function denetle(g, ayar, u, ctx) {
  const o = u.ozet, m = malzeme(ayar), Y = ayar.suneklik !== 'sinirli', L = [], P = { kesit: null };
  const cb = n0(g.cb), ce = n0(g.ce), sc = n0(g.sc), so = n0(g.so), pp = n0(g.pp), Ac = o.Ac * 100, As = o.n * alan(cb), ro = As / Ac * 100;
  const md = (y, s) => 'TBDY ' + (Y ? y : s), yk = satirlar(g), k = kesitYap(g, ayar, o);
  const fe = ce / 10, bk = [o.b, o.h];

  /* Malzeme ve enkesit */
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa', { not: 'C25–C80' }));
  L.push(sart('TBDY 7.2.5.3', 'Donatı çeliği', ayar.celik !== 'S420', ayar.celik === 'S420' ? 'S420 yalnız akma/kopma ve uzama ek koşullarıyla kullanılabilir; B420C ya da B500C seçin' : ayar.celik));
  if (o.D) L.push(enAz(md('7.3.1.1', '7.7.1'), 'Kolon çapı', o.b * 10, 350, 'mm'));
  else L.push(enAz(md('7.3.1.1', '7.7.1'), 'En küçük kesit boyutu', o.bmin * 10, 300, 'mm'));
  if (n0(g.Ndm)) L.push(enAz(md('7.3.1.2', '7.7.1'), 'Brüt alan Ac', Ac / 1e2, n0(g.Ndm) * 1e3 / (0.40 * m.fck) / 1e2, 'cm²', { oran: n0(g.Ndm) * 1e3 / (0.40 * m.fck) / Ac, hesap: `Ndm / (0,40·fck) = ${tr(g.Ndm, 0)}·10³ / (0,40·${m.fck}) = ${tr(n0(g.Ndm) * 1e3 / (0.4 * m.fck) / 100, 0)} cm²` }));
  else L.push(eksik(md('7.3.1.2', '7.7.1'), 'Brüt alan Ac', 'Ndm girilmedi; en küçük alan koşulu denetlenmedi'));

  /* Boyuna donatı */
  const b1 = md('7.3.2.1', '7.7.2');
  L.push(enAz(b1, 'Boyuna donatı oranı', ro, 1, '%', { hesap: `ρ = ${o.n}·${tr(alan(cb), 0)} / ${tr(Ac, 0)} = %${tr(ro, 2)}` }), enCok(b1, 'Boyuna donatı oranı', ro, 4, '%'));
  L.push(enAz(b1, 'Boyuna donatı çapı', cb, 14, 'mm'));
  if (o.D) L.push(enAz(b1, 'Çubuk sayısı', o.n, 6, ADET));
  const alt = altBul(g, ctx, 'kolon');
  if (g.ekTip !== 'manson') {
    if (!alt) L.push(enCok(md('7.3.2.2', '7.7.2'), 'Bindirmeli kesitte donatı oranı', 2 * ro, 6, '%', { not: 'Bütün çubuklar aynı kesitte ekli' }));
    L.push(enAz(md('7.3.3.1', '7.7.3'), 'Bindirme boyu', o.l0, o.lb, 'cm', { hesap: `ℓb = 0,12·fyd/fctd·φ = 0,12·${tr(m.fyd, 1)}/${tr(m.fctd, 3)}·${cb} = ${tr(o.lb * 10, 0)} mm` }));
    L.push(enCok(md('7.3.3.1', '7.7.3'), 'Bindirme orta üçte birde', o.l0, o.ln / 3, 'cm', { not: 'Sığmıyorsa manşonlu ek ya da daha ince çubuk' }));
    if (cb > 30) L.push(sart('TS 500 9.2.6', 'Bindirmeli ek', false, 'φ30’dan kalın çubuk bindirmeyle eklenemez'));
    L.push(enCok(md('7.3.3.1', '7.7.3'), 'Bindirme boyunca etriye aralığı', o.sl, Math.min(o.bmin / 3, 15), 'cm', { not: 'Etriye sayımı bu aralıkla yapılır' }));
  } else L.push(bilgi(md('7.3.3.3', '7.7.3'), 'Manşonlu ek', 'Komşu iki manşon arası en az 600 mm bırakılır'));
  L.push(...kolonSurek(g, o, ctx, { alt, a: alt && uret(alt.g, ayar).ozet, lb: alt && kenet(n0(alt.g.cb), ayar), madde: md('7.3.3.2', '7.7.3'), oran: md('7.3.2.2', '7.7.2') }));
  if (g.konum === 'son') L.push(enAz(md('7.3.3.2', '7.7.3'), 'Son katta kenetlenme, a + b', o.sonA + o.sonKanca, Math.max(1.5 * o.lb, 4 * cb), 'cm', { hesap: `max(1,5ℓb; 40φ); a = ${tr(o.sonA, 1)} cm kiriş içinde, b = ${tr(o.sonKanca, 1)} cm gönye`, not: 'Gönye karşı kirişe döner; kiriş yoksa karşı yüzde aşağı kıvrılır' }));
  if (g.konum === 'temel') L.push(enAz('TS 500 9.1.2', 'Filizin temeldeki kenetlenmesi', n0(g.ht) - 5, 0.75 * o.lb, 'cm', { hesap: 'Gönyeli: 0,75ℓb' }));
  // Çubuk net aralığı
  let net = Infinity;
  if (o.D) net = 2 * (o.b / 2 - pp - fe - cb / 20) * Math.sin(Math.PI / o.n) * 10 - cb;
  else { const X = (o.b - 2 * pp - 2 * fe - cb / 10) * 10, Yy = (o.h - 2 * pp - 2 * fe - cb / 10) * 10; net = Math.min(X / (Math.max(2, g.nx) - 1), Yy / (Math.max(2, g.ny) - 1)) - cb; }
  L.push(enAz('TS 500 9.5.2', 'Boyuna çubuk net aralığı', net, Math.max(1.5 * cb, 4 / 3 * n0(ayar.agrega || 22), 40), 'mm', { hesap: 'max(1,5φ; 4/3·Dmax; 40 mm)' }));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü (çiroz dışı)', pp * 10 - (o.kolX.length || o.kolY.length ? ce : 0), 20, 'mm', { not: 'Dışa açık kolonda 25 mm' }));

  /* Enine donatı: sarılma bölgesi */
  const e1 = md('7.3.4.1', '7.7.4.1'), kat = Y ? 6 : 8;
  const sinirS = Math.min(o.bmin / 3, 15, kat * cb / 10);
  L.push(enAz(e1, 'Etriye çapı', ce, 8, 'mm'), enAz('TS 500 7.4.1', 'Etriye çapı', ce, cb / 3, 'mm'));
  L.push(bilgi(e1, 'Sarılma bölgesi boyu', `max(1,5·${tr(Math.max(o.b, o.h), 0)}; ${tr(o.ln, 0)}/6; 50) = ${tr(o.lc, 1)} cm`));
  L.push(enCok(e1, 'Sarılma bölgesi aralığı', sc, sinirS, 'cm', { hesap: `min(${tr(o.bmin, 0)}/3; ${kat}φ = ${tr(kat * cb / 10, 1)}; 15) cm` }));
  if (Y) L.push(enAz(e1, 'Sarılma bölgesi aralığı', sc, 5, 'cm'));
  const kX = o.D ? [] : [-o.A / 2 + fe / 2, ...o.kolX, o.A / 2 - fe / 2], kY = o.D ? [] : [-o.B / 2 + fe / 2, ...o.kolY, o.B / 2 - fe / 2];
  if (!o.D) {
    L.push(enCok(e1, 'Etriye kolu / çiroz arası, b yüzü', enBuyukAra(kX), 2.5 * ce, 'cm', { hesap: `25φ = 25·${ce} mm` }));
    L.push(enCok(e1, 'Etriye kolu / çiroz arası, h yüzü', enBuyukAra(kY), 2.5 * ce, 'cm'));
  }
  // Sargı donatısı alanı
  const N20 = 0.20 * Ac * m.fck / 1e3, kucukN = n0(g.Ndm) > 0 && n0(g.Ndm) <= N20, kb = kucukN ? 2 / 3 : 1, ks = Y ? 1 : 0.5, mAsh = md('7.3.4.1', '7.7.4.1');
  const azalt = (kucukN ? '·2/3 (Nd ≤ 0,20Acfck)' : '') + (Y ? '' : '·1/2 (süneklik sınırlı)');
  if (o.D) {
    const Dc = o.A * 10, Ack = Math.PI * Dc * Dc / 4, ros = 4 * alan(ce) / ((Dc - ce) * sc * 10);
    const g1 = 0.45 * (Ac / Ack - 1) * m.fck / m.fywk, g2 = 0.12 * m.fck / m.fywk, ger = Math.max(g1, g2) * kb * ks;
    L.push(enAz(mAsh, 'Hacimsel sargı oranı ρs', ros * 100, ger * 100, '%', { oran: ger / ros, hesap: `max[0,45(Ac/Ack−1); 0,12]·fck/fywk${azalt} = %${tr(ger * 100, 2)}` }));
  } else {
    const Ack = o.A * o.B * 100;
    for (const [ad, bkc, kol] of [['b yönündeki kollar', o.B * 10 - ce, 2 + o.kolY.length], ['h yönündeki kollar', o.A * 10 - ce, 2 + o.kolX.length]]) {
      const Ash = kol * alan(ce), q1 = 0.30 * sc * 10 * bkc * (Ac / Ack - 1) * m.fck / m.fywk, q2 = 0.075 * sc * 10 * bkc * m.fck / m.fywk, ger = Math.max(q1, q2) * kb * ks;
      L.push(enAz(mAsh, `Sargı donatısı Ash, ${ad}`, Ash, ger, 'mm²', { oran: ger / Ash, hesap: `max[0,30·s·bk(Ac/Ack−1); 0,075·s·bk]·fck/fywk${azalt}; s = ${tr(sc * 10, 0)}, bk = ${tr(bkc, 0)} mm → ${tr(ger, 0)} mm²` }));
    }
  }
  /* Orta bölge */
  const e2 = md('7.3.4.2', '7.7.4.2');
  if (!g.kisa) L.push(enCok(e2, 'Orta bölge aralığı', so, Math.min(o.bmin / 2, 20), 'cm', { hesap: `min(${tr(o.bmin, 0)}/2; 20) cm` }));
  L.push(enCok('TS 500 7.4.1', 'Etriye aralığı', Math.max(so, sc), Math.min(1.2 * cb, 20), 'cm', { hesap: 'min(12φ; 20 cm)' }));
  L.push(enCok('TBDY 7.5.2.3', 'Birleşim bölgesi aralığı', n0(g.sj) || sc, 10, 'cm', { not: 'Kuşatılmamış birleşim; dört yandan kuşatılmışta 15 cm' }));

  /* Eksenel kuvvet ve eğilme */
  P.kesit = k;
  P.egri = { b: etkilesim(k, 0), h: etkilesim(k, Math.PI / 2) };
  P.noktalar = [];
  if (yk.length) {
    const Nmx = Math.max(...yk.map(y => n0(y.N))), Nmn = Math.min(...yk.map(y => n0(y.N)));
    L.push(dayanim('TS 500 7.4.1', 'Eksenel kuvvet sınırı', Nmx, 0.9 * m.fcd * Ac / 1e3, 'kN', { hesap: `0,9·fcd·Ac = 0,9·${tr(m.fcd, 1)}·${tr(Ac / 100, 0)} cm²` }));
    // Narinlik (TS 500 7.6)
    const lk = Math.max(0.1, n0(g.k)) * o.ln * 10, bet = [1, 1], lim = g.onlenmis ? Math.min(40, 34 - 12 * n0(g.m12)) : 22;
    bk.forEach((d, i) => {
      const r = (o.D ? 0.25 : 0.30) * d * 10, lam = lk / r, yon = o.D ? '' : i ? ', h yönü' : ', b yönü';
      if (o.D && i) { bet[1] = bet[0]; return; }
      if (lam <= lim) L.push(enCok('TS 500 7.6.2.3', 'Narinlik ℓk/i' + yon, lam, lim, '', { not: 'İkinci mertebe etkisi ihmal edilir' }));
      else if (lam > 100) L.push(sart('TS 500 7.6.1', 'Narinlik ℓk/i' + yon, false, `${tr(lam, 1)} > 100; ikinci mertebe çözümlemesi gerekir`));
      else {
        const Ic = o.D ? Math.PI * Math.pow(d * 10, 4) / 64 : (i ? o.b : o.h) * 10 * Math.pow(d * 10, 3) / 12, EI = 0.4 * m.Ec * Ic / (1 + n0(g.Rm)), Nk = Math.PI ** 2 * EI / (lk * lk) / 1e3;
        const Cm = g.onlenmis ? Math.max(0.4, 0.6 + 0.4 * n0(g.m12)) : 1, pay = 1 - 1.3 * Nmx / Nk;
        bet[i] = pay > 0 ? Math.max(1, Cm / pay) : Infinity;
        L.push(pay > 0 ? uyari('TS 500 7.6.2.5', 'Narinlik ℓk/i' + yon, `${tr(lam, 1)} > ${tr(lim, 1)}; momentler β = ${tr(bet[i], 2)} ile büyütüldü`, { hesap: `Nk = π²EI/ℓk² = ${tr(Nk, 0)} kN` }) : sart('TS 500 7.6.2.5', 'Burkulma yükü' + yon, false, `1,3·Nd > Nk = ${tr(Nk, 0)} kN`));
      }
    });
    let en = { oran: -1 };
    for (const y of yk) {
      const N = n0(y.N), emin = d => (15 + 0.03 * d * 10) / 1000 * Math.max(0, N), Mb = Math.abs(n0(y.Mb)), Mh = Math.abs(n0(y.Mh)), cv = isFinite(bet[0] * bet[1]) ? cevre(k, N, o.D ? 24 : 72) : null;
      for (const [x, z] of [[Math.max(Mb, emin(bk[0])) * bet[0], Mh * bet[1]], [Mb * bet[0], Math.max(Mh, emin(bk[1])) * bet[1]]]) {
        const r = cv ? ikiEksenliOran(k, N, x, z, cv) : { oran: Infinity, Mr: 0 };
        if (r.oran > en.oran) en = { oran: r.oran, Mr: r.Mr, N, x, z, ad: y.ad, cv };
      }
      P.noktalar.push({ ad: y.ad, N, Mb: Mb * bet[0], Mh: Mh * bet[1] });
    }
    P.enKotu = en;
    L.push(dayanim('TS 500 7.4', 'Eksenel kuvvet + iki eksenli eğilme', Math.hypot(en.x, en.z), en.Mr, 'kNm', { oran: en.oran, durum: en.oran <= 1 ? 'uygun' : 'uygunsuz', hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN, Mb = ${tr(en.x, 0)}, Mh = ${tr(en.z, 0)} kNm; en küçük dışmerkezlik 15 + 0,03h mm` }));

    /* Kesme */
    const E = yk.filter(y => y.E), Ne = (E.length ? E : yk).map(y => n0(y.N)), nMn = Math.min(...Ne), nMx = Math.max(...Ne);
    P.kesme = [];
    [['b', 0, o.b, o.h, 'Vb', g.VDb, 2 + o.kolY.length], ['h', Math.PI / 2, o.h, o.b, 'Vh', g.VDh, 2 + o.kolX.length]].forEach(([yon, teta, d0, bw0, V, VD, kol], i) => {
      if (o.D && i) return;
      const d = (d0 - pp) * 10 - ce - cb / 2, dE = o.D ? 0.8 * d0 * 10 : d, bw = bw0 * 10, etk = o.D ? '' : `, ${yon} yönü`;
      const Vd = Math.max(...yk.map(y => o.D ? Math.hypot(n0(y.Vb), n0(y.Vh)) : Math.abs(n0(y[V]))));
      const mp = enBuyukMr(k, teta, nMn, nMx); let Ve, kay;
      if (Y) {
        Ve = 2 * 1.4 * mp.Mr / (o.ln / 100); kay = `Ve = (1,4·${tr(mp.Mr, 0)} + 1,4·${tr(mp.Mr, 0)}) / ${tr(o.ln / 100, 2)} = ${tr(Ve, 0)} kN`;
        if (n0(VD) > 0 && n0(VD) < Ve && !g.kisa) { Ve = n0(VD); kay += `; D ile artırılmış ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
        if (Vd > Ve) { Ve = Vd; kay += `; çözümlemedeki Vd = ${tr(Vd, 0)} kN daha büyük, o kullanıldı`; }
      } else { Ve = n0(VD) || Vd; kay = n0(VD) ? 'D ile artırılmış Vd' : 'D ile artırılmış değer girilmedi, tablodaki Vd kullanıldı'; }
      const VcT = 0.8 * vcr(m, bw, dE, nMn, Ac), sifir = Y && nMn * 1e3 <= 0.05 * Ac * m.fck, Vc = sifir ? 0 : VcT;
      const Asw = (o.D ? 2 : kol) * alan(ce), Vws = vw(m, Asw, sc * 10, dE), Vwo = vw(m, Asw, (g.kisa ? sc : Math.max(so, o.sl)) * 10, dE), a1 = Y ? 'TBDY 7.3.7.5' : 'TBDY 7.7.5';
      L.push(dayanim(a1, 'Kesme, sarılma bölgesi' + etk, Ve, Vc + Vws, 'kN', { hesap: `${kay}; Vr = Vc ${tr(Vc, 0)} + Vw ${tr(Vws, 0)}${sifir ? ' (Nd ≤ 0,05Acfck, Vc = 0)' : ''}` }));
      if (!g.kisa) L.push(dayanim(a1, 'Kesme, orta bölge' + etk, Ve, VcT + Vwo, 'kN', { hesap: `Vr = Vc ${tr(VcT, 0)} + Vw ${tr(Vwo, 0)}` }));
      L.push(dayanim(Y ? 'TBDY 7.3.7.5' : 'TBDY 7.7.5.2', 'Gövde ezilmesi 0,85·Aw·√fck' + etk, Ve, 0.85 * bw * dE * Math.sqrt(m.fck) / 1e3, 'kN'));
      L.push(enAz('TS 500 8.1.5', 'En az kesme donatısı Asw/s' + etk, Asw / ((g.kisa ? sc : so) * 10), 0.3 * m.fctd / m.fywd * bw, 'mm²/mm'));
      P.kesme.push({ yon, Ve, Vr: Vc + Vws, Mr: mp.Mr, N: mp.N });
    });
  } else L.push(eksik('TS 500 7.4', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; yalnız kesit ve donatı kuralları denetlendi'));
  P.Npmax = Npmax(k); P.ro = ro;
  return { liste: L, kapasite: P };
}
export const mrKolon = (g, ayar, u, yon, N) => mr(kesitYap(g, ayar, u.ozet), yon === 'b' ? 0 : Math.PI / 2, N).Mr;
export const etiket = g => (g.kesit === 'daire' ? 'Ø' + tr(g.D, 0) : tr(g.b, 0) + '×' + tr(g.h, 0)) + ' · ' + (g.kesit === 'daire' ? n0(g.n) : 2 * (n0(g.nx) + n0(g.ny)) - 4) + 'Ø' + g.cb;
