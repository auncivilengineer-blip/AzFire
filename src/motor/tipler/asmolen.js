/* Asmolen (bir doğrultuda çalışan dişli) döşeme: tek dişin tablalı kesiti.
     TS 500 7, 8.1, 11.2.2, 11.3, 13; TBDY 2018 7.11; ACI 318-19 9.8, 9.5, 9.7, 24.2; EN 1992-1-1 5.3.1(6), 6, 7.4, 8.4, 9.2; EN 1998-1 5.10
   x: dişlerin doğrultusu, sol mesnet yüzünden; y: dişlere dik; z = 0: dişin altı. Momentler ve kesme bir diş içindir. */
import { EN, ADET } from '../../dil.js';
import { ad1, takim, alan, n0, tr, yuvUst, vcr } from './ortak.js';
import { gonyeliYol, etriyeYolu, cevir, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari } from '../bicim.js';
import { asM, mrPlak, rhoB } from './plak.js';
import { kenet } from '../malzeme.js';
import { kod } from '../kural.js';
import { serit, tasarim, kqOku, YUK, qEksik } from '../serit.js';
import { sehimHesap, sehimSatir } from '../sehim.js';
import { catlakSatir, muafTr, ortamAlan } from '../catlak.js';
import { phiAci } from '../kesit.js';
import { A, PHI_V, vc, vs, vsMax, avMin, asMin as asMinAci } from '../aci/ortak.js';
import { E2, E8, asMin as asMinEc, vrdc, vrd, roWmin, sinirLd, cnom, netAra } from '../ec/ortak.js';

export const varsayilan = {
  ln: 500, nd: 6, e0: 40, bw: 12, h: 32, hf: 7, bk: 60, pp: 2, sol: 'kenar', sag: 'surekli', dol: 'blok', gam: 6, g: 2.5, q: 2, kq: '', kirik: false, ort: 'ic', fi: '', ecs: '',
  na: 2, ca: 14, nu: 2, cu: 14, et: true, ce: 8, se: 20, ch: 8, sh: 20, ne: ''
};
const KEN = [['surekli', 'Sürekli, üst donatısı burada'], ['komsu', 'Sürekli, komşu döşemede sayıldı'], ['kenar', 'Süreksiz (dış kenar)']];
export const alanlar = [
  ['Boyutlar', [
    { k: 'ln', ad: 'Dişlerin net açıklığı', b: 'cm', ip: 'Mesnet kirişlerinin yüzleri arası' }, { k: 'bk', ad: 'Mesnet kirişi genişliği', b: 'cm' }, { k: 'bw', ad: 'Diş genişliği', b: 'cm' }, { k: 'e0', ad: 'Dişler arası net', b: 'cm', ip: 'Dolgu bloğunun genişliği' },
    { k: 'h', ad: 'Toplam yükseklik', b: 'cm', ip: 'Tabla dahil' }, { k: 'hf', ad: 'Tabla kalınlığı', b: 'cm' }, { k: 'nd', ad: 'Diş sayısı', b: ADET }, { k: 'pp', ad: 'Net örtü', b: 'cm' }
  ]],
  ['Mesnetler', [{ k: 'sol', ad: 'Sol', t: 'secim', s: KEN }, { k: 'sag', ad: 'Sağ', t: 'secim', s: KEN }]],
  ['Yükler', [
    { k: 'dol', ad: 'Dişlerin arası', t: 'secim', s: [['blok', 'Kalıcı dolgu bloğu'], ['yok', 'Boş, kalıp sökülüyor']], uzun: true }, { k: 'gam', ad: 'Blok birim ağırlığı', b: 'kN/m³', ip: 'Üreticinin değeri; köpük blokta 0 yazılabilir', kosul: g => g.dol !== 'yok' },
    { k: 'g', ad: 'Kaplama, sıva, bölme', b: 'kN/m²', ip: 'Tabla, diş ve blok ağırlığı ayrıca eklenir' }, { k: 'q', ad: 'Hareketli yük', b: 'kN/m²' },
    { k: 'kq', ad: 'Hareketli yükün sürekli bölümü', b: '', yer: '0,3', ip: 'Sehim hesabında kullanılır' }, { k: 'kirik', ad: 'Sehimden zarar görecek bölme duvarı taşıyor', t: 'anahtar', uzun: true }, ortamAlan
  ]],
  ['Her dişte boyuna donatı', [{ k: 'na', ad: 'Alt çubuk', b: ADET }, { k: 'ca', ad: 'Alt çap', t: 'cap' }, { k: 'nu', ad: 'Mesnette üst çubuk', b: ADET }, { k: 'cu', ad: 'Üst çap', t: 'cap' }]],
  ['Etriye', [{ k: 'et', ad: 'Dişlerde etriye var', t: 'anahtar', uzun: true }, { k: 'ce', ad: 'Çap', t: 'cap', ince: true, kosul: g => g.et }, { k: 'se', ad: 'Aralık', b: 'cm', kosul: g => g.et }]],
  ['Tabla hasırı ve enine diş', [{ k: 'ch', ad: 'Hasır çapı', t: 'cap', ince: true, ip: 'İki doğrultuda aynı' }, { k: 'sh', ad: 'Hasır aralığı', b: 'cm' }, { k: 'ne', ad: 'Enine diş sayısı', b: ADET, yer: 'otomatik', ip: 'Boşsa yönetmeliğin istediği kadar; dişlerle aynı kesit ve donatıda' }]]
];
const sur = v => v !== 'kenar';

/* Yönetmeliğin istediği enine diş sayısı */
const enineGerek = (kk, ln, h) => kk === 'tr' ? ln > 700 ? 2 : ln > 400 ? 1 : 0 : kk === 'ec' ? Math.max(0, Math.ceil(ln / (10 * h)) - 1) : 0;

/* Bir dişe gelen yük ve katsayılarla momentler. M kNm, V kN (mesnet yüzünde), w kN/m */
export function etkiler(g, kk) {
  const ln = n0(g.ln), bk = n0(g.bk), bw = n0(g.bw), e0 = n0(g.e0), e = bw + e0, h = n0(g.h), hf = n0(g.hf), S = [sur(g.sol), sur(g.sag)], n = S[0] + S[1];
  const gT = 25 * hf / 100, gD = 25 * bw * (h - hf) / e / 100, gB = g.dol === 'yok' ? 0 : n0(g.gam) * e0 * (h - hf) / e / 100, G = gT + gD + gB + n0(g.g), Q = n0(g.q), W = e / 100, p = tasarim(kk, G, Q) * W;
  const L = (kk === 'aci' ? ln : ln + (kk === 'ec' ? Math.min(h, bk) : bk)) / 100, P = p * L * L;
  const [a, b, c] = kk === 'tr' ? [[1 / 8, 1 / 11, 1 / 15][n], n === 2 ? 1 / 10 : 1 / 8, 1 / 24] : kk === 'aci' ? [[1 / 8, 1 / 14, 1 / 16][n], n === 2 ? 1 / 11 : 1 / 9, 1 / 24] : [[1 / 8, 0.086, 0.063][n], n === 2 ? 0.063 : 1 / 8, [1 / 8, 0.086, 0.063][n] / 4];
  const mes = S.map(s => P * (s ? b : c)), l = ln / 100, dM = (mes[0] - mes[1]) / L;
  // Mesnet yüzünde kesme: TS 500 ve EC’de uç momentleriyle denge, ACI 318 6.5.4’te 1,15
  const V = kk === 'aci' ? S.map(s => p * l / 2 * (s && n === 1 ? 1.15 : 1)) : [p * l / 2 + dM, p * l / 2 - dM];
  // TS 500 11.3.2: ΔM = V·a/3, a ≤ 2h; V mesnet ekseninde
  const ma = Math.min(bk, 2 * h) / 100, az = kk === 'tr' ? [0, 1].map(i => (p * L / 2 + (i ? -dM : dM)) * ma / 3) : [0, 0];
  return { kk, e, S, n, G, Q, gT, gD, gB, W, p, L, P, al: a, an: b, dis: c, ac: P * a, mesE: mes, mes: mes.map((m, i) => Math.max(0, m - az[i])), az, V, l };
}
/* Üst çekme bölgesinin mesnet yüzünden boyu (cm): M(x) = M − V·x + w·x²/2 = 0 */
const sifir = (M, V, w) => { const D = V * V - 2 * w * M; return (D > 0 ? (V - Math.sqrt(D)) / w : V / w) * 100; };

const X = [1, 0, 0], Y = [0, 1, 0], YU = [0, 0, 1], ASA = [0, 0, -1];

export function uret(g, ayar) {
  const kk = kod(ayar), E = etkiler(g, kk), ln = n0(g.ln), nd = Math.max(1, Math.round(n0(g.nd))), bw = n0(g.bw), e = E.e, h = n0(g.h), hf = n0(g.hf), bk = n0(g.bk), pp = n0(g.pp), B = nd * e, T = [];
  const na = Math.max(0, Math.round(n0(g.na))), ca = n0(g.ca), nu = Math.max(0, Math.round(n0(g.nu))), cu = n0(g.cu), ce = g.et ? n0(g.ce) : 0, se = n0(g.se), ch = n0(g.ch), sh = n0(g.sh), fa = ca / 10, fu = cu / 10, fe = ce / 10, fh = ch / 10, ne = g.ne === '' || g.ne == null ? enineGerek(kk, ln, h) : Math.max(0, Math.round(n0(g.ne)));
  const yd = Array.from({ length: nd }, (_, i) => (i + 0.5) * e), dz = (n, f) => { const y = bw / 2 - pp - fe - f / 2; return n === 1 ? [0] : Array.from({ length: n }, (_, i) => -y + 2 * y * i / (n - 1)); };
  const za = pp + fe, zu = h - pp - fe, d = h - za - fa / 2, du = zu - fu / 2, ya = yd.flatMap(y => dz(na, fa).map(q => y + q)), yu = yd.flatMap(y => dz(nu, fu).map(q => y + q));
  /* Alt donatı: dış kenarda kirişin sonuna, sürekli mesnette kiriş eksenine kadar */
  const uc = E.S.map(s => s ? Math.max(15, bk / 2) : bk - pp), La = ln + uc[0] + uc[1];
  if (na && ca) T.push(takim('boyuna', 'alt x', ca, 'DUZ', [La], [[gonyeliYol([-uc[0], 0, za], X, YU, La, 0, 0, ca, ayar)]], ya.map(y => [0, y, 0, 0])));
  /* Mesnet üst donatısı: ters moment bölgesinden d ya da 12Ø ötesi, en az 0,3ℓn */
  const uz = E.S.map((s, i) => yuvUst(Math.max((s ? 0.3 : 0.2) * ln, sifir(E.mesE[i], E.V[i], E.p) + Math.max(d, 1.2 * cu)), 5)), gn = Math.max(6, zu - pp - fe - (na ? fa : 0) - 1);
  [g.sol, g.sag].forEach((t, i) => {
    if (!nu || !cu) return; const ad = i ? 'sağ' : ad1('sol');
    if (t === 'kenar') { const a = bk - pp + uz[i], x0 = i ? ln + bk - pp - a : pp - bk; T.push(takim('ilave', ad + ' kenar üst', cu, 'L', [a, gn], [[gonyeliYol([x0, 0, zu], X, ASA, a, i ? 0 : gn, i ? gn : 0, cu, ayar)]], yu.map(y => [0, y, 0, 0]))); }
    else { const a = bk + 2 * uz[i], x0 = (i ? ln + bk / 2 : -bk / 2) - a / 2; T.push(takim('ilave', ad + ' mesnet üst', cu, 'DUZ', [a], [[gonyeliYol([x0, 0, zu], X, ASA, a, 0, 0, cu, ayar)]], yu.map(y => [0, y, 0, 0]), t === 'komsu' ? { hayalet: true } : {})); }
  });
  /* Etriyeler ve aradaki montaj çubukları */
  const be = bw, xe = Array.from({ length: ne }, (_, i) => ln * (i + 1) / (ne + 1)), eA = bw - 2 * pp, eB = h - 2 * pp;
  if (ce && se && eA > 2) {
    const yl = etriyeYolu(eA, eB, ce, ayar), dn = s => cevir(yl, (x, y, z) => [z, s * x, y]), xs = dagit(5, ln - 5, se);
    T.push(takim('etriye', EN ? 'stirrup' : 'etriye', ce, 'ETR', [eA, eB], [[dn(1)], [dn(-1)]], yd.flatMap(y => xs.map((x, i) => [x, y, h / 2, i % 2]))));
    const x0 = uz[0] - 20, Lm = ln - uz[0] - uz[1] + 40; if (Lm > 40) T.push(takim('montaj', 'montaj', 8, 'DUZ', [Lm], [[gonyeliYol([x0, 0, zu], X, ASA, Lm, 0, 0, 8, ayar)]], yd.flatMap(y => dz(2, 0.8).map(q => [0, y + q, 0, 0]))));
  }
  /* Enine dişler şeridin bütün eninde sürer; kenar dişlerin dışında kalan yarım boşluklar da içindedir */
  const bosluk = [0, ...yd.map(y => y + bw / 2)].map((a, i) => [a, i < nd ? yd[i] - bw / 2 : B]).filter(([a, b]) => b > a);
  if (ne && na && ca) {
    const Lb = B - 2 * pp, cz = z => [[gonyeliYol([0, pp, z], Y, YU, Lb, 0, 0, ca, ayar)]], yx = xe.flatMap(x => dz(na, fa).map(q => [x + q, 0, 0, 0]));
    T.push(takim('boyuna', 'alt y, enine diş', ca, 'DUZ', [Lb], cz(za + fa + 0.1), yx), takim('boyuna', 'üst y, enine diş', ca, 'DUZ', [Lb], cz(zu - fu - fa - 0.1), yx));
    if (ce && se && eA > 2 && E.e > bw + 4) {
      const Be = eB - fe * 2, yl = etriyeYolu(eA, Be, ce, ayar), ara = bosluk.flatMap(([a, b]) => b - a > 10 ? dagit(Math.max(a + 4, pp + 2), Math.min(b - 4, B - pp - 2), se) : []);
      if (ara.length) T.push(takim('etriye', 'enine diş etriyesi', ce, 'ETR', [eA, Be], [[cevir(yl, (x, y, z) => [x, z, y])]], xe.flatMap(x => ara.map(y => [x, y, h / 2, 0]))));
    }
  }
  /* Tabla hasırı */
  if (ch && sh) {
    const zh = Math.max(h - hf + 1.5, zu - Math.max(fu, 0.8) - 2 * fh), Lx = ln + 2 * 15, By = B - 2 * pp;
    T.push(takim('yatay', 'hasır y', ch, 'DUZ', [By], [[gonyeliYol([0, pp, zh], Y, YU, By, 0, 0, ch, ayar)]], dagit(5, ln - 5, sh).map(x => [x, 0, 0, 0])));
    T.push(takim('yatay', 'hasır x', ch, 'DUZ', [Lx], [[gonyeliYol([-15, 0, zh + fh], X, YU, Lx, 0, 0, ch, ayar)]], dagit(pp + 2, B - pp - 2, sh).map(y => [0, y, 0, 0])));
  }
  const hd = h - hf, govde = [{ tip: 'kutu', x: 0, y: 0, z: hd, dx: ln, dy: B, dz: hf }, ...yd.map(y => ({ tip: 'kutu', x: 0, y: y - bw / 2, z: 0, dx: ln, dy: bw, dz: hd })), ...xe.flatMap(x => bosluk.map(([a, b]) => ({ tip: 'kutu', x: x - be / 2, y: a, z: 0, dx: be, dy: b - a, dz: hd })))];
  for (const x of [-bk, ln]) govde.push({ tip: 'kutu', komsu: true, x, y: -10, z: 0, dx: bk, dy: B + 20, dz: h });
  const poly = [[-e / 2, h / 2], [e / 2, h / 2], [e / 2, h / 2 - hf], [bw / 2, h / 2 - hf], [bw / 2, -h / 2], [-bw / 2, -h / 2], [-bw / 2, h / 2 - hf], [-e / 2, h / 2 - hf]];
  const cub = (n, c, z, rol) => dz(n, c / 10).map(x => ({ x, y: z - h / 2, cap: c, rol })), altC = cub(na, ca, za + fa / 2, 'boyuna'), etr = ce ? [{ a: eA, b: eB, x: 0, y: 0, cap: ce }] : [], kes = (ad, c) => ({ ad, b: e, h, poly, kalin: [[-e / 2 + 4, h / 2, -e / 2 + 4, h / 2 - hf, hf], [-bw / 2, -h / 2 + 4, bw / 2, -h / 2 + 4, bw]], cubuk: c, etriye: etr, ciroz: [] });
  const Vd = hd * bw * ln * nd + xe.length * be * hd * (e - bw) * nd, hat = yd.flatMap(y => [y - bw / 2, y + bw / 2].map(q => [0, q, ln, q]));
  return {
    takimlar: T, govde, beton: (B * hf * ln + Vd) / 1e6, kalip: (ln * B + (g.dol === 'yok' ? 2 * hd * (ln * nd + xe.length * (e - bw) * nd) : 0)) / 1e4, eksen: 'x', boy: ln, bolgeler: ce ? [{ ad: 'Etriye', bas: 5, son: ln - 5, s: se }] : [],
    plan: { Lx: ln, Ly: B, ek: bk, hat, zx: [-bk, 0, ln, ln + bk] }, kesitler: [kes('Açıklık, tek diş', [...altC, ...(ce ? cub(2, 8, zu - 0.4, 'montaj') : [])]), kes('Mesnet, tek diş', [...altC, ...cub(nu, cu, zu - fu / 2, 'ilave')])],
    ozet: { E, d, du, ne, uz, e, B, fe, ic: bk - pp, net: [na > 1 ? (bw - 2 * pp - 2 * fe - na * fa) / (na - 1) : null, nu > 1 ? (bw - 2 * pp - 2 * fe - nu * fu) / (nu - 1) : null] }
  };
}

/* Tek donatılı tablalı kesit, mm ve kNm */
export function mrT(m, As, b, bw, hf, d) {
  const r = mrPlak(m, As, b, d); let q = r; if (r.a > hf) { const Cf = m.sb * (b - bw) * hf, F = As * m.fyd, a = (F - Cf) / (m.sb * bw); q = { a, x: a / m.k1, Mr: (Cf * (d - hf / 2) + (F - Cf) * (d - a / 2)) / 1e6 }; }
  if (m.kod !== 'aci') return q; const et = q.x > 0 ? m.ecu * (d - q.x) / q.x : 0.1, phi = phiAci(m)(et); return { ...q, et, phi, Mr: phi * q.Mr };
}

/* Dar dişte 135° kancanın ucu dişin yan yüzünü aşar; etriye yolundan okunur */
const kancaTas = (u, bw) => { const t = u.takimlar.find(x => x.rol === 'etriye'); return t ? Math.max(...t.varyant[0].flat().map(p => Math.abs(p[1]))) + t.cap / 20 - bw / 2 : 0; };

export function denetle(g, ayar, u) {
  const o = u.ozet, E = o.E, L = [], S = serit(ayar, L), { m, kk } = S, T = kk === 'tr', C = kk === 'aci', ln = n0(g.ln), e0 = n0(g.e0), bw = n0(g.bw), h = n0(g.h), hf = n0(g.hf), pp = n0(g.pp), { d, du, e } = o, blok = g.dol !== 'yok';
  const ca = n0(g.ca), cu = n0(g.cu), ce = g.et ? n0(g.ce) : 0, se = n0(g.se), As = n0(g.na) * alan(ca), Au = n0(g.nu) * alan(cu), D = d * 10, Du = du * 10, bwm = bw * 10, em = e * 10, Mk = [], Vk = [];
  S.beton(); qEksik(L, kk, g);
  L.push(bilgi(T ? 'TS 500 6.2.6' : C ? A + '5.3.1' : 'EN 1990 6.10', 'Tasarım yükü', `G = ${tr(E.G, 2)}, Q = ${tr(E.Q, 2)} kN/m²; ${YUK[kk]}; bir dişe ${tr(E.p, 2)} kN/m (diş aralığı ${tr(e, 0)} cm)`, { hesap: `G: tabla ${tr(E.gT, 2)} + diş ${tr(E.gD, 2)}${blok ? ` + blok ${tr(E.gB, 2)}` : ''} + kaplama ${tr(n0(g.g), 2)}` }));
  if (kancaTas(u, bw) > 0) L.push(uyari(T ? 'TS 500 9.3.2' : C ? A + '25.3.2' : E2 + '8.5', 'Etriye kancası', `${tr(bw, 0)} cm dişe Ø${ce} etriyenin kancası sığmıyor; diş genişletilir ya da üstü açık (U) etriye kullanılır`));
  /* Boyut kuralları */
  if (T) {
    const k = E.n ? 25 : 20;
    L.push(enCok('TS 500 11.3.2', 'Dişler arası net', e0, 70, 'cm'), enAz('TS 500 11.3.2', 'Diş genişliği', bw, 10, 'cm'), enAz('TS 500 11.3.2', 'Tabla kalınlığı', hf, Math.max(e0 / 10, 5), 'cm', { hesap: 'max(net aralık/10; 5)' }));
    L.push(enAz('TBDY 7.11.2', 'Tabla kalınlığı', hf, 7, 'cm', { not: 'Tabla ile dişin birlikte çalışması için kesme aktarımı ayrıca gösterilir; tek seferde dökülen döşemede kesit süreklidir' }));
    L.push(enAz('TS 500 11.3.2', 'Toplam yükseklik', h, ln / k, 'cm', { hesap: `ℓn/${k}` }), enAz('TS 500 11.3.2', 'Enine diş sayısı', o.ne, enineGerek('tr', ln, h), ADET, { hesap: 'Açıklık 4 m’ye kadar 0, 7 m’ye kadar 1, üstünde 2' }));
    L.push(bilgi('TBDY 4.3.4.3', 'Taşıyıcı sistem', 'Perdesiz, bir doğrultulu dişli döşemeli çerçeve süneklik düzeyi sınırlı sayılır; yalnız DTS = 3 ve DTS = 4 için kullanılabilir'));
  } else if (C) {
    L.push(enAz(A + '9.8.1.2', 'Diş genişliği', bwm, 100, 'mm'), enCok(A + '9.8.1.3', 'Toplam yükseklik/diş genişliği', h / bw, 3.5, ''), enCok(A + '9.8.1.4', 'Dişler arası net', e0 * 10, 750, 'mm'));
    L.push(enAz(A + (blok ? '9.8.2.1.1' : '9.8.3.1'), 'Tabla kalınlığı', hf * 10, Math.max(e0 * 10 / 12, blok ? 40 : 50), 'mm', { hesap: `max(net aralık/12; ${blok ? 40 : 50})` }));
  } else {
    L.push(enCok(E2 + '5.3.1(6)', 'Diş aralığı', em, 1500, 'mm'), enCok(E2 + '5.3.1(6)', 'Tabla altındaki diş yüksekliği', (h - hf) * 10, 4 * bwm, 'mm', { hesap: '4 × diş genişliği' }), enAz(E2 + '5.3.1(6)', 'Tabla kalınlığı', hf * 10, Math.max(e0, blok ? 40 : 50), 'mm', { hesap: `max(net aralık/10; ${blok ? 40 : 50})` }));
    L.push(enCok(E2 + '5.3.1(6)', 'Enine dişler arası net', (ln - o.ne * bw) / (o.ne + 1), 10 * h, 'cm', { hesap: '10 × toplam yükseklik' }));
    L.push((hf >= 7 ? bilgi : uyari)(E8 + '5.10(1)', 'Diyafram', hf >= 7 ? 'Tabla en az 70 mm ve iki doğrultuda donatılı: döşeme diyafram sayılabilir' : 'Tabla 70 mm’den ince: deprem hesabında döşeme rijit diyafram sayılamaz'));
  }
  /* Örtü ve çubuk aralığı */
  if (T) L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü', pp * 10, 15, 'mm')); else if (C) L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', pp * 10, 20, 'mm', { not: 'İç ortam' }));
  else L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü', pp * 10, Math.max(cnom(ce || ca, 10), cnom(ca, 10) - ce), 'mm', { hesap: 'cnom = max(φ; cmin,dur; 10) + 10; XC1, plak (S3)' }));
  const dm = +ayar.agrega || 22; o.net.forEach((n, i) => { if (n != null) L.push(enAz(T ? 'TS 500 9.5.2' : C ? A + '25.2.1' : E2 + '8.2', i ? 'Üst çubuk net aralığı' : 'Alt çubuk net aralığı', n * 10, i || !T && !C ? T ? Math.max(cu, 4 / 3 * dm, 25) : C ? Math.max(cu, 4 / 3 * dm, 25) : netAra(i ? cu : ca, ayar) : Math.max(ca, 4 / 3 * dm, 25), 'mm', { hesap: kk === 'ec' ? 'max(φ; dg + 5; 20)' : 'max(φ; 4/3·Dmax; 25)' })); });
  /* Eğilme: açıklıkta tablalı, mesnette dikdörtgen kesit */
  const egil = (ad, Md, A1, dd, b, hs) => { const r = mrT(m, A1, b, bwm, hf * 10, dd); Mk.push({ ad, Md, Mr: r.Mr, As: A1 }); L.push(dayanim(T ? 'TS 500 7.1' : C ? A + '9.5.2' : E2 + '6.1', ad, Md, r.Mr, 'kNm', { hesap: `${hs}; As = ${tr(A1, 0)} mm², b = ${tr(b / 10, 0)}, d = ${tr(dd / 10, 1)} cm` + (C ? `, φ = ${tr(r.phi, 2)}` : '') })); return r; };
  const kat = c => T ? 'pd·ℓ²/' + tr(1 / c, 0) : C ? 'wu·ℓn²/' + tr(1 / c, 0) : tr(c, 3) + '·pd·ℓ²', r1 = egil('Açıklık, alt', E.ac, As, D, em, `${kat(E.al)}, ℓ = ${tr(E.L, 2)} m; tabla genişliği = diş aralığı`);
  const mr2 = [0, 1].map(i => egil(`${i ? 'Sağ' : 'Sol'} ${E.S[i] ? 'mesnet' : 'dış kenar'}, üst`, E.mes[i], Au, Du, bwm, kat(E.S[i] ? E.an : E.dis) + (E.az[i] ? ` − V·a/3 (${tr(E.az[i], 1)})` : '') + '; basınç dişte'));
  const am = T ? 0.8 * m.fctd / m.fyd : 0, mn = dd => T ? am * bwm * dd : C ? asMinAci(m, bwm, dd) : asMinEc(m, bwm, dd), mm = T ? 'TS 500 7.3' : C ? A + '9.6.1.2' : E2 + '9.2.1.1(1)', hm = T ? '0,8·fctd/fyd·bw·d' : C ? 'max(0,25√f’c; 1,4)/fy·bw·d' : 'max(0,26·fctm/fyk; 0,0013)·bw·d';
  L.push(enAz(mm, 'En az alt donatı', As, mn(D), 'mm²', { hesap: hm }), enAz(mm, 'En az üst donatı', Au, mn(Du), 'mm²', { hesap: hm }));
  if (T && E.n < 2) L.push(enAz('TS 500 11.3.2', 'Dış kenar üst donatısı', Au, As / 2, 'mm²', { hesap: 'Açıklık donatısının en az yarısı' }));
  if (T) L.push(enCok('TS 500 7.3', 'En büyük donatı oranı', Math.max(Au / (bwm * Du), As / (em * D)) * 100, 0.85 * rhoB(m) * 100, '%', { hesap: '0,85·ρb; basınç donatısı sayılmadı' }));
  else if (C) L.push(enAz(A + '9.3.3.1', 'Çekme donatısı birim uzaması εt', Math.min(r1.et, ...mr2.map(r => r.et)) * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003; en elverişsiz kesit' }));
  else L.push(enCok(E2 + '9.2.1.1(3)', 'En büyük donatı oranı', Math.max(As, Au) / (bwm * h * 10 + (em - bwm) * hf * 10) * 100, 4, '%'));
  /* Kesme, yüzden d uzakta; iki uçtan elverişsiz olanı */
  const iv = E.V[1] > E.V[0] ? 1 : 0, Vd = Math.max(0, E.V[iv] - E.p * Du / 1e3), Asl = E.S[iv] ? Au : As, Asw = ce ? 2 * alan(ce) : 0, s = se * 10, sw = Asw / (s || 1e9), yer = 'Mesnet yüzünden d uzakta', vk = (ad, Mr) => Vk.push({ ad, Md: Vd, Mr });
  const V0 = T ? vcr(m, bwm, Du) : C ? PHI_V * 1.1 * vc(m, bwm, Du, { yeter: false, roW: Asl / (bwm * Du) }) : vrdc(m, bwm, Du, { Asl }), m0 = T ? 'TS 500 11.3.2' : C ? A + '9.8.1.5' : E2 + '6.2.2', h0 = T ? 'Vcr = 0,65·fctd·bw·d' : C ? 'φ·1,1·Vc = 0,75·1,1·0,66·λs·ρw^⅓·√f’c·bw·d' : 'VRd,c = CRd,c·k·(100ρl·fck)^⅓·bw·d ≥ vmin·bw·d';
  if (Vd <= V0 || !ce) {
    vk('Kesme (etriyesiz)', V0); L.push(dayanim(m0, 'Kesme (etriyesiz)', Vd, V0, 'kN', { hesap: `${yer}; ${h0}` }));
    if (Vd <= V0 && T) L.push(ce ? enCok('TS 500 11.3.3', 'Etriye aralığı', se, 25, 'cm', { not: 'Vd ≤ Vcr: en az etriye koşulu aranmaz, açık etriye de kullanılabilir' }) : bilgi('TS 500 11.3.3', 'Etriye', 'Vd ≤ Vcr: en az etriye koşulu aranmaz; üst çubukları tutmak için etriye önerilir'));
    else if (Vd <= V0) L.push(bilgi(C ? A + '9.6.3.1' : E2 + '6.2.1(4)', 'Etriye', C ? '9.8’e uyan dişli döşemede Vu ≤ φVc iken en az etriye aranmaz' : 'Yükü yana dağıtabilen dişli döşemede en az kesme donatısı aranmaz'));
  } else if (T) {
    const Vw = sw * m.fywd * Du / 1e3, Vr = 0.8 * V0 + Vw; vk('Kesme', Vr); L.push(dayanim('TS 500 8.1.4', 'Kesme', Vd, Vr, 'kN', { hesap: `${yer}; Vd > Vcr = ${tr(V0, 1)} kN; 0,8·Vcr + Asw/s·fywd·d = ${tr(0.8 * V0, 1)} + ${tr(Vw, 1)}` }));
    L.push(dayanim('TS 500 8.1.5', 'Gövde ezilmesi 0,22·fcd·bw·d', Vd, 0.22 * m.fcd * bwm * Du / 1e3, 'kN'), enAz('TS 500 8.1.5', 'En az kesme donatısı Asw/s', sw, 0.3 * m.fctd / m.fywd * bwm, 'mm²/mm'), enCok('TS 500 8.1.6', 'Etriye aralığı', se, Vd > 3 * V0 ? du / 4 : du / 2, 'cm', { hesap: Vd > 3 * V0 ? 'd/4' : 'd/2' }));
  } else if (C) {
    const Vc = 1.1 * vc(m, bwm, Du), Vs = vs(m, Asw, s, Du), Vr = PHI_V * (Vc + Vs), buyuk = Vs > 0.33 * m.kfc * bwm * Du / 1e3; vk('Kesme', Vr); L.push(dayanim(A + '9.5.3', 'Kesme', Vd, Vr, 'kN', { hesap: `${yer}; Vu > ${tr(V0, 1)} kN (etriyesiz); φ(1,1·Vc + Vs) = 0,75·(${tr(Vc, 1)} + ${tr(Vs, 1)})` }));
    L.push(enCok(A + '22.5.1.2', 'Vs üst sınırı', Vs, vsMax(m, bwm, Du), 'kN'), enAz(A + '9.6.3.4', 'En az kesme donatısı Av/s', sw, avMin(m, bwm), 'mm²/mm'), enCok(A + '9.7.6.2.2', 'Etriye aralığı', s, Math.min(Du / (buyuk ? 4 : 2), buyuk ? 300 : 600), 'mm', { hesap: buyuk ? 'min(d/4; 300)' : 'min(d/2; 600)' }));
  } else {
    const r = vrd(m, bwm, 0.9 * Du, Asw, s); vk('Kesme', r.V); L.push(dayanim(E2 + '6.2.3', 'Kesme', Vd, r.V, 'kN', { hesap: `${yer}; VEd > VRd,c = ${tr(V0, 1)} kN; min(VRd,s = ${tr(r.s, 1)}; VRd,max = ${tr(r.max, 1)}), cot θ = ${tr(r.cot, 2)}` }));
    L.push(enAz(E2 + '9.2.2(5)', 'En az kesme donatısı Asw/s', sw, roWmin(m) * bwm, 'mm²/mm'), enCok(E2 + '9.2.2(6)', 'Etriye aralığı', s, 0.75 * Du, 'mm', { hesap: '0,75d' }));
  }
  /* Dış kenarda kenetlenme */
  if (E.n < 2) {
    const i = E.S[0] ? 1 : 0, kul = E.mes[i] / mr2[i].Mr, Vf = E.V[i];
    S.kenetle('Dış kenarda üst donatı', o.ic, cu, { ust: true, h, kanca: true, oran: C ? 1 : kul, s: bw });
    if (T) { L.push(enAz('TS 500 11.2.1', 'Dış kenarda alt donatı', o.ic * 10, 150, 'mm', { hesap: 'Kiriş genişliği − örtü' })); L.push(bilgi('TS 500 11.3.2', 'Dış kenar kirişi', 'Burulma rijitliği sayılmadı: kirişte 8.2.5’teki en az burulma donatısı bulunmalı')); }
    else if (C) L.push(enAz(A + '9.8.1.6', 'Dış kenarda alt donatı', o.ic, kenet(ca, ayar), 'cm', { hesap: `Bütünlük: dişte en az bir alt çubuk mesnet yüzünde fy’ye ulaşmalı; ℓd, Ø${ca}` }));
    else S.kenetle('Dış kenarda alt donatı', o.ic, ca, { h, oran: Vf * 1e3 / (0.9 * As * m.fyd), ek: 'çekilecek kuvvet VEd·d/z' });
  }
  /* Tabla hasırı */
  const Ah = asM(n0(g.ch), n0(g.sh)), sh = n0(g.sh);
  if (T) L.push(enAz('TS 500 11.3.3', 'Tabla hasırı, her yönde', Ah, 15 * hf, 'mm²/m', { hesap: '0,0015·tabla kesiti' }), enCok('TS 500 11.3.3', 'Hasır aralığı', sh, 25, 'cm'));
  else if (C) L.push(enAz(A + '24.4.3.2', 'Tabla hasırı, her yönde', Ah, 18 * hf, 'mm²/m', { hesap: '0,0018·Ag' }), enCok(A + '24.4.3.3', 'Hasır aralığı', sh * 10, Math.min(50 * hf, 450), 'mm', { hesap: 'min(5h; 450) mm' }));
  else L.push(enAz(E2 + '9.3.1.1(1)', 'Tabla hasırı, her yönde', Ah, asMinEc(m, 1e3, Math.max(hf / 2, hf - pp - n0(g.ch) / 20) * 10), 'mm²/m', { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }), enCok(E2 + '9.3.1.1(3)', 'Hasır aralığı', sh * 10, Math.min(30 * hf, 400), 'mm', { hesap: 'min(3h; 400) mm' }));
  /* Sehim */
  const sh1 = () => {
    const l = (T ? ln : E.L * 100) * 10, kq = kqOku(g), w = [E.G * E.W, E.Q * E.W], c1 = [5 / 384, 1 / 185, 1 / 384][E.n], uck = E.S.flatMap(x => x ? [{ b: bwm, h: h * 10, d: Du, As: Au, d2: h * 10 - D, As2: As }] : []), mu = E.mesE.filter((_, i) => E.S[i]), LL = E.L * 1e3;
    const r = sehimHesap(ayar, { L: l, kq, m: { b: em, bw: bwm, hf: hf * 10, h: h * 10, d: D, As }, uc: uck, ro2: 0, fi: n0(g.fi) || 2.5, ecs: g.ecs === '' || g.ecs == null ? 0.4 : n0(g.ecs), kr: [0.125, 0.086, 0.063][E.n],
      etki: (a, b) => { const q = (a * w[0] + b * w[1]) / E.p; return { M: E.ac * q, Mu: mu.map(x => x * q) }; }, sehimI: (EI, a, b) => (c1 * (a * w[0] + b * w[1] / 2) + 5 / 384 * b * w[1] / 2) * LL ** 4 / EI });
    L.push(...sehimSatir(ayar, r, { L: l, kirik: !!g.kirik, kq, not: E.n ? 'Sürekli kenar ankastre, hareketli yükün yarısında mafsallı' : '' }));
  };
  const bag = ['basit mesnet', 'kenar açıklık', 'iç açıklık'][E.n];
  if (T) { const k = [15, 18, 20][E.n]; if (h / ln >= 1 / k && !g.kirik) L.push(enAz('TS 500 13.2', 'Sehim hesabı gerekmez: h/ℓn', h / ln * 100, 100 / k, '%', { hesap: `Çizelge 13.1, dişli döşeme: 1/${k}, ${bag}` })); else sh1(); }
  else if (C) { const k = [16, 18.5, 21][E.n], lc = ln + n0(g.bk), ger = lc / k * (0.4 + m.fyk / 700); if (h >= ger && !g.kirik) L.push(enAz(A + '9.3.1.1', 'Toplam yükseklik', h * 10, ger * 10, 'mm', { hesap: `ℓ/${tr(k, 1)}, ${bag}` + (m.fyk === 420 ? '' : `·(0,4 + fy/700)`) })); else { L.push(bilgi(A + '9.3.2.1', 'Toplam yükseklik', `h = ${tr(h * 10, 0)} mm < ${tr(ger * 10, 0)} mm ya da bölme duvarı var; sehim hesaplandı`, { hesap: `ℓ/${tr(k, 1)}, ${bag}` })); sh1(); } }
  else {
    const K = [1, 1.3, 1.5][E.n], kul = Math.min(1, E.ac / r1.Mr), ro = kul * As / (em * D), fl = em / bwm > 3 ? 0.8 : 1, le = E.L * 1e3, q = Math.min(99, sinirLd(m, K, ro, kul) * fl * (le > 7000 ? 7000 / le : 1)), od = le / D, eh = { hesap: `7.16: K = ${tr(K, 1)}, gereken ρ = %${tr(ro * 100, 2)}${fl < 1 ? '; b/bw > 3: 0,8' : ''}${le > 7000 ? '; ℓ > 7 m: 7/ℓ' : ''}` };
    if (od <= q) L.push(sart(E2 + '7.4.2', 'Sehim', true, `ℓ/d = ${tr(od, 1)} ≤ ${tr(q, 1)}, sehim hesabı gerekmez`, eh)); else L.push(bilgi(E2 + '7.4.2', 'Açıklık/faydalı yükseklik', `ℓ/d = ${tr(od, 1)} > ${tr(q, 1)}; sehim hesaplandı`, eh));
    if (od > q || g.kirik) sh1();
  }
  /* Çatlak: bir diş, tablalı kesit */
  { const w = [E.G * E.W / E.p, E.Q * E.W / E.p], ort = g.ort || 'ic', kes = (n, c, dd, A1, T_) => ({ b: T_ ? em : bwm, bw: bwm, hf: T_ ? hf * 10 : 0, h: h * 10, d: dd, As: A1, cap: c, fi: c, ara: n > 1 ? (bwm - 20 * pp - 2 * ce - c) / (n - 1) : e * 10, cc: h * 10 - dd - c / 2 }), im = E.mes.reduce((a, x, i) => E.S[i] && (a < 0 || x > E.mes[a]) ? i : a, -1);
    L.push(...catlakSatir(ayar, [{ ad: 'açıklık', s: kes(n0(g.na), ca, D, As, true), G: E.ac * w[0], Q: E.ac * w[1] }, ...(im >= 0 && Au ? [{ ad: 'mesnet', s: kes(n0(g.nu), cu, Du, Au, false), G: E.mes[im] * w[0], Q: E.mes[im] * w[1] }] : [])], { ort, kq: kqOku(g), fi: n0(g.fi) || 2.5, muaf: T ? muafTr(ort) : null })); }
  if (T && E.n && E.Q > 2 * E.G || C && E.Q > 3 * E.G) L.push(uyari(T ? 'TS 500 11.3.2' : A + '6.5.1', 'Katsayı yöntemi', T ? 'Hareketli yük kalıcı yükün 2 katını aşıyor; yaklaşık katsayılar geçerli değil' : 'Hareketli yük kalıcı yükün 3 katını aşıyor; yaklaşık katsayılar geçerli değil'));
  return { liste: L, kapasite: { ad: 'Dayanım, bir diş', genel: [{ tur: 'M', birim: 'kNm', satir: Mk }, { tur: 'V', birim: 'kN', satir: Vk }], bilgi: [['Mesnet kirişine gelen yük', `${tr(E.V[0] / E.W, 1)} ve ${tr(E.V[1] / E.W, 1)} kN/m`], ['Üst donatının mesnet yüzünden boyu', `${tr(o.uz[0], 0)} ve ${tr(o.uz[1], 0)} cm`], ['Enine diş', tr(o.ne, 0)]] } };
}
export const etiket = g => `${tr(n0(g.ln) / 100, 2)} m · ${tr(g.bw, 0)}/${tr(g.h, 0)} + ${tr(g.hf, 0)} cm`;
