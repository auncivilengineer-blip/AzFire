/* Merdiven kolu ve sahanlıkları: iki ucu mesnetli, tek doğrultuda çalışan kırık plak.
     TS 500 6.3.5, 7, 8.1.3, 9.1, 11.2, 13.2; ACI 318-19 7, 24, 25.4; EN 1992-1-1 5.3.2.2, 6, 7.4, 8.4, 9.3
   x: yatay, sol mesnet yüzünden; y: genişlik; z = 0: alt kot (alt sahanlığın ya da döşemenin üstü).
   Yatay izdüşümde yüklenen basit kiriş; eğik kolda boy 1/cosα kadar uzundur. */
import { ADET } from '../../dil.js';
import { takim, prizma, cokgenAlan, n0, tr, yuvUst } from './ortak.js';
import { gonyeliYol, kolSig, yuvarlat, dagit } from '../yol.js';
import { enAz, bilgi } from '../bicim.js';
import { asM } from './plak.js';
import { serit, tasarim, kqOku, YUK, qEksik } from '../serit.js';
import { sehimHesap, sehimSatir } from '../sehim.js';
import { ortamAlan } from '../catlak.js';
import { A } from '../aci/ortak.js';
import { E2 } from '../ec/ortak.js';

export const varsayilan = {
  nb: 9, rh: 16.7, bs: 28, h: 15, La: '', Lu: 130, hs: 15, B: 120, bk: 25, pp: 2, kap: 1.5, q: 3.5, kq: '', kirik: false, ort: 'ic', fi: '', ecs: '',
  ca: 12, sa: 12.5, cu: 10, su: 15, cd: 8, sd: 20
};
export const alanlar = [
  ['Basamaklar', [{ k: 'nb', ad: 'Rıht sayısı', b: ADET }, { k: 'rh', ad: 'Rıht yüksekliği', b: 'cm' }, { k: 'bs', ad: 'Basamak genişliği', b: 'cm' }, { k: 'B', ad: 'Kol genişliği', b: 'cm' }]],
  ['Plak', [
    { k: 'h', ad: 'Kol plağı kalınlığı', b: 'cm', ip: 'Basamağın altında, plağa dik' }, { k: 'hs', ad: 'Sahanlık kalınlığı', b: 'cm' }, { k: 'La', ad: 'Alt sahanlık boyu', b: 'cm', yer: 'yok', ip: 'Kolun doğrultusunda, mesnet yüzüne kadar. Kol doğrudan kirişe ya da temele oturuyorsa boş bırakın' }, { k: 'Lu', ad: 'Üst sahanlık boyu', b: 'cm', yer: 'yok' },
    { k: 'bk', ad: 'Mesnet genişliği', b: 'cm', ip: 'Sahanlığın ya da kolun oturduğu kiriş, perde' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }
  ]],
  ['Yükler', [
    { k: 'kap', ad: 'Kaplama, sıva, korkuluk', b: 'kN/m²', ip: 'Yatay izdüşümün m²’sine. Plağın ve basamakların öz ağırlığı ayrıca eklenir' }, { k: 'q', ad: 'Hareketli yük', b: 'kN/m²' },
    { k: 'kq', ad: 'Hareketli yükün sürekli bölümü', b: '', yer: '0,3', ip: 'Sehim hesabında kullanılır' }, { k: 'kirik', ad: 'Sehimden zarar görecek bölme duvarı taşıyor', t: 'anahtar', uzun: true }, ortamAlan
  ]],
  ['Alt donatı', [{ k: 'ca', ad: 'Asal çap', t: 'cap', ince: true }, { k: 'sa', ad: 'Asal aralık', b: 'cm' }, { k: 'cd', ad: 'Dağıtma çapı', t: 'cap', ince: true }, { k: 'sd', ad: 'Dağıtma aralığı', b: 'cm' }]],
  ['Mesnette üst donatı', [{ k: 'cu', ad: 'Çap', t: 'cap', ince: true }, { k: 'su', ad: 'Aralık', b: 'cm' }]]
];

/* Kolun yatay izdüşümü, eğimi, açıklığı ve yükleri */
export function olcut(g, kk) {
  const nb = Math.max(2, Math.round(n0(g.nb))), rh = n0(g.rh), bs = n0(g.bs), h = n0(g.h), hs = n0(g.hs) || h, La = Math.max(0, n0(g.La)), Lu = Math.max(0, n0(g.Lu)), bk = n0(g.bk), t = rh / bs, co = 1 / Math.hypot(1, t), Lk = (nb - 1) * bs, ln = La + Lk + Lu;
  const L = ln + (kk === 'ec' ? Math.min(Math.max(h, hs), bk) : bk), e = (L - ln) / 2, gk = 25 * (h / co + rh / 2) / 100 + n0(g.kap), gs = 25 * hs / 100 + n0(g.kap), q = n0(g.q);
  const par = [La > 0 && [0, e + La, gs], [La > 0 ? e + La : 0, Lu > 0 ? e + La + Lk : L, gk, 1], Lu > 0 && [e + La + Lk, L, gs]].filter(Boolean);
  return { nb, rh, bs, h, hs, La, Lu, bk, t, co, si: t * co, Lk, ln, L, e, gk, gs, q, par, H: nb * rh };
}
/* Parçalı düzgün yayılı yüklü basit kiriş. p: [[x0, x1, w]…] cm ve kN/m²; M kNm/m, V kN/m */
export function kiris(p, L) {
  const S = p.reduce((a, [x, y, w]) => a + w * (y - x) / 100, 0), RB = p.reduce((a, [x, y, w]) => a + w * (y - x) / 100 * (x + y) / 2 / L, 0), RA = S - RB;
  const V = x => RA - p.reduce((a, [u, v, w]) => a + w * Math.max(0, Math.min(x, v) - u) / 100, 0), M = x => RA * x / 100 - p.reduce((a, [u, v, w]) => { const c = Math.min(x, v); return c > u ? a + w * (c - u) * (x - (c + u) / 2) / 1e4 : a; }, 0);
  let a = 0, b = L; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; V(c) > 0 ? a = c : b = c; } return { RA, RB, V, M, x0: (a + b) / 2, Mm: M((a + b) / 2) };
}
const etki = (o, kk) => { const G = kiris(o.par.map(([a, b, w]) => [a, b, w]), o.L), Q = kiris(o.par.map(([a, b]) => [a, b, o.q]), o.L), D = kiris(o.par.map(([a, b, w]) => [a, b, tasarim(kk, w, o.q)]), o.L); return { G, Q, D }; };

const X = [1, 0, 0], Y = [0, 1, 0], YU = [0, 0, 1], ASA = [0, 0, -1];

export function uret(g, ayar) {
  const S = serit(ayar, []), o = olcut(g, S.kk), { nb, rh, bs, h, hs, La, Lu, bk, t, co, si, ln, H } = o, B = n0(g.B), pp = n0(g.pp), ca = n0(g.ca), cu = n0(g.cu), cd = n0(g.cd), sa = n0(g.sa), su = n0(g.su), sd = n0(g.sd), f = ca / 10, fu = cu / 10, fd = cd / 10, T = [], R = ((+ayar.icCapBoyuna || 6) / 2 + 0.5);
  const ic = bk - pp, xs = ln + ic, xOn = (z, k) => La + (z + k / co) / t, zOn = (x, k) => (x - La) * t - k / co; // k: basamak dibi çizgisinden plağa dik derinlik
  /* Gövde */
  const ust = [[0, 0]]; for (let i = 0; i < nb; i++) ust.push([La + i * bs, i * rh], [La + i * bs, (i + 1) * rh]); if (Lu > 0) ust.push([ln, H]);
  const xA = La > 0 ? Math.max(0, xOn(-hs, h)) : 0, xU = Lu > 0 ? Math.min(ln, xOn(H - hs, h)) : ln, alt = [[ln, Lu > 0 ? H - hs : zOn(ln, h)], ...(Lu > 0 && xU < ln - 0.1 ? [[xU, H - hs]] : []), ...(La > 0 ? [[xA, -hs], [0, -hs]] : [[0, zOn(0, h)]])];
  const poly = [...ust, ...alt].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.01), al = cokgenAlan(poly), hk = Math.max(40, h + 25), hka = La > 0 ? hk : Math.max(hk, Math.ceil(ic * t + h / co + 5));
  const govde = [prizma(poly, 0, B), { tip: 'kutu', komsu: true, x: -bk, y: -15, z: -hka, dx: bk, dy: B + 30, dz: hka }, { tip: 'kutu', komsu: true, x: ln, y: -15, z: H - hk, dx: bk, dy: B + 30, dz: hk }];
  const yr = (s, k, cap) => dagit(pp + cap / 20 + 1, B - pp - cap / 20 - 3.5, s).map(y => y + k), yol = (p, cap) => yuvarlat(p.map(([x, z]) => [x, 0, z]), R * cap / 10), ekle = (rol, ad, cap, p, s, k) => {
    const d = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), egik = p.slice(1).map((q, i) => Math.abs(q[1] - p[i][1]) > 0.01), yer = yr(s, k, cap).map(y => [0, y, 0, 0]);
    if (d.length === 1) return T.push(takim(rol, ad, cap, 'DUZ', [d[0]], [[yol(p, cap)]], yer)); const i = egik.indexOf(true);
    T.push(takim(rol, ad, cap, 'KIRIK', [d[i - 1] || 0, d[i], d[i + 1] || 0, Math.abs(p[i + 1][1] - p[i][1])], [[yol(p, cap)]], yer));
  };
  /* Kol doğrudan üst kirişe oturuyorsa çubuk, kirişin üst yüzüne varınca yataya döner */
  const kirisUcu = (z, k) => { const x = xOn(z, k); return x >= xs ? [[xs, zOn(xs, k)]] : xs - x > 5 ? [[x, z], [xs, z]] : [[x, z]]; };
  /* Alt donatı. Alt dönüşte çubuk kesintisiz kırılır (çekme onu betona bastırır); üst dönüşte çekme çubuğu betondan dışarı iter:
     kol çubuğu sahanlığın üstüne, sahanlık çubuğu kolun üstüne çıkar ve kesişmeden sonra kenetlenir. */
  const kd = h - pp - f / 2, za = -hs + pp + f / 2, zs = H - hs + pp + f / 2, zt = H - pp - f / 2, lb = S.gerek(ca, true, h), p = [], uc = {};
  if (La > 0) p.push([-ic, za], [xOn(za, kd), za]); else p.push([-ic, zOn(-ic, kd)]);
  if (Lu > 0) {
    const xc = xOn(zs, kd), x2 = xOn(zt, kd), k0 = (zt - zs) / si, sig = xs - x2;
    if (sig > 15) { const c = Math.min(sig, Math.max(20, yuvUst(lb - k0, 5))); p.push([x2, zt], [x2 + c, zt]); uc.kol = k0 + c; } else { p.push([xs, zOn(xs, kd)]); uc.kol = (xs - xc) / co; }
    const x3 = xOn(zs, pp + f / 2), b = Math.min(Math.max(20, yuvUst(lb - (xc - x3), 5)), Math.max(0, x3 - pp) / co); uc.sah = xc - x3 + b; uc.xc = xc;
    if (ca && sa) ekle('ilave', 'alt x, sahanlık', ca, [[x3 - b * co, zs - b * si], [x3, zs], [xs, zs]], sa, f * 1.1);
  } else p.push(...kirisUcu(zt, kd));
  if (ca && sa) ekle('boyuna', 'alt x', ca, p, sa, 0);
  /* Dağıtma: asal çubukların üstünde; kol boyunca eğik aralıkla */
  const kdD = kd - f / 2 - fd / 2, xk1 = La > 0 ? xOn(za + (f + fd) / 2, kdD) : 3, xk2 = Lu > 0 ? xOn(zs, kdD) : ln - 3, yD = [], kol = B - 2 * pp;
  if (cd && sd) {
    for (const x of dagit(xk1, xk2, sd * co)) yD.push([x, 0, zOn(x, kdD)]);
    if (La > 0) for (const x of dagit(5, xk1, sd).slice(0, -1)) yD.push([x, 0, za + (f + fd) / 2]);
    if (Lu > 0) for (const x of dagit(Math.min(xk2 + sd, ln - 5), ln - 5, sd)) yD.push([x, 0, zs + (f + fd) / 2]);
    T.push(takim('yatay', 'alt y', cd, 'DUZ', [kol], [[gonyeliYol([0, pp, -fd / 2], Y, YU, kol, 0, 0, cd, ayar)]], yD.map(q => [...q, 0])));
  }
  /* Mesnet üst donatısı: serbest açıklığın dörtte biri kadar; sahanlıktan uzunsa kola döner */
  const lu = yuvUst(0.25 * ln, 5), yU = [], ku = pp + fu / 2, zA = -ku, zB = H - ku, kdU = ku + fu / 2 + fd / 2;
  if (cu && su) {
    const gn = kolSig(hs - 2 * pp, cu, ayar), duz = (x0, yon) => T.push(takim('ilave', 'üst x', cu, gn ? 'L' : 'DUZ', [lu + ic, gn], [[gonyeliYol([x0, 0, (yon > 0 ? 0 : H) - pp], yon > 0 ? X : [-1, 0, 0], ASA, lu + ic, gn, 0, cu, ayar)]], yr(su, 2.3 * f, cu).map(y => [0, y, 0, 0])));
    if (La > 0) { const xb = xOn(zA, h - pp - f - fd - fu / 2); if (lu > xb + 5) ekle('ilave', 'üst x', cu, [[-ic, zA], [xb, zA], [lu, zA + (lu - xb) * t]], su, 2.3 * f); else duz(-ic, 1); for (const x of dagit(5, Math.min(lu, La) - 2, 25)) yU.push([x, 0, zA - (fu + fd) / 2]); }
    else { ekle('ilave', 'üst x', cu, [[-ic, zOn(-ic, ku)], [lu, zOn(lu, ku)]], su, 2.3 * f); for (const x of dagit(5, lu - 2, 25)) yU.push([x, 0, zOn(x, kdU)]); }
    if (Lu > 0) { const xb = xOn(zB, ku), x0 = ln - lu; if (x0 < xb - 5) ekle('ilave', 'üst x', cu, [[x0, zOn(x0, ku)], [xb, zB], [xs, zB]], su, 2.3 * f); else duz(xs, -1); for (const x of dagit(Math.max(x0, xb) + 2, ln - 5, 25)) yU.push([x, 0, zB - (fu + fd) / 2]); if (x0 < xb - 15) for (const x of dagit(x0 + 2, xb - 12, 25)) yU.push([x, 0, zOn(x, kdU)]); }
    else { ekle('ilave', 'üst x', cu, [[ln - lu, zOn(ln - lu, ku)], ...kirisUcu(zB, ku)], su, 2.3 * f); for (const x of dagit(ln - lu + 2, ln - 5, 25)) yU.push([x, 0, zOn(x, kdU)]); }
    if (cd) T.push(takim('montaj', 'üst y', cd, 'DUZ', [kol], [[gonyeliYol([0, pp, -fd / 2], Y, YU, kol, 0, 0, cd, ayar)]], yU.map(q => [...q, 0])));
  }
  const alt2 = [[xA, La > 0 ? -hs : zOn(0, h)], [xU, Lu > 0 ? H - hs : zOn(ln, h)]], sof = xA + Math.hypot(alt2[1][0] - alt2[0][0], alt2[1][1] - alt2[0][1]) + (ln - xU), orta = La + Math.round(nb / 2) * bs, cb = y => ({ x: y - B / 2, y: -h / 2 + pp + f / 2, cap: ca, rol: 'boyuna' });
  const hat = Array.from({ length: nb }, (_, i) => [La + i * bs, 0, La + i * bs, B]), zz = Math.min(...poly.map(q => q[1])), ol = (a, b) => b - a > 1 ? [[a, zz - 10, b, zz - 10, 1]] : [];
  return {
    takimlar: T, govde, beton: al * B / 1e6, kalip: ((sof + H) * B + 2 * al) / 1e4, eksen: 'x', boy: ln, bolgeler: [], nokta: true, acilim: true,
    plan: { Lx: ln + 2 * ic, Ly: B, ek: 20, x0: -ic, duz: true, hat, zx: [-ic, 0, La, La + o.Lk, ln, xs].filter((x, i, l) => !i || x - l[i - 1] > 0.5) },
    kesitler: [{ ad: 'Kol plağı, kola dik', b: B, h, plak: true, cubuk: sa ? yr(sa, 0, ca).map(cb) : [], etriye: [], ciroz: [] }],
    olcu: [...ol(0, La), ...ol(La, La + o.Lk), ...ol(La + o.Lk, ln), [ln + 6, 0, ln + 6, H, 1], [orta, zOn(orta, 0), orta + h * si, zOn(orta, 0) - h * co, 1, 'h ' + tr(h, 1)]],
    ozet: { ...o, d: h - pp - f / 2, ds: hs - pp - f / 2, du: Math.min(h, hs) - ku, uc, lu, ic }
  };
}

/* Birim rijitlikte sehim eğrisi: eğik kolda 1/cosα; ∫M·m ds. w: [[x0, x1, w]…], sonuç mm·(EI: N·mm²) */
function sehimEgrisi(o, w) {
  const k = kiris(w, o.L), n = 120, dx = o.L * 10 / n, M = [], x = []; for (let i = 0; i < n; i++) { const c = (i + 0.5) * o.L / n, eg = o.par.some(([a, b, , s]) => s && c >= a && c <= b); x.push(c * 10); M.push(k.M(c) * 1e6 * (eg ? 1 / o.co : 1)); }
  const L = o.L * 10; return c => M.reduce((t, m, i) => t + m * (x[i] < c ? x[i] * (L - c) : c * (L - x[i])) / L * dx, 0);
}

export function denetle(g, ayar, u) {
  const o = u.ozet, L = [], S = serit(ayar, L), { m, kk } = S, T = kk === 'tr', C = kk === 'aci', { h, hs, d, ds, ln, La, Lu } = o, ca = n0(g.ca), sa = n0(g.sa), cu = n0(g.cu), su = n0(g.su), As = asM(ca, sa), Au = asM(cu, su), pp = n0(g.pp), E = etki(o, kk), Md = E.D.Mm, ex = o.e;
  S.beton(); qEksik(L, kk, g);
  L.push(bilgi(T ? 'TS 500 6.3.5' : C ? A + '5.3.1' : E2 + '5.3.2.2', 'Tasarım yükü', `Kol G = ${tr(o.gk, 2)}${La + Lu > 0 ? `, sahanlık G = ${tr(o.gs, 2)}` : ''}, Q = ${tr(o.q, 2)} kN/m² (yatay izdüşümde); ${YUK[kk]}; ℓ = ${tr(o.L, 0)} cm, iki uçta basit mesnet`, { hesap: kk === 'ec' ? 'ℓ = ℓn + min(h; mesnet genişliği)' : 'ℓ: mesnet eksenleri arası', not: 'Betonarme merdiven depremde kat arasında çapraz gibi çalışır: çevresindeki kiriş ve kolonları bina çözümünde merdivenle birlikte inceleyin' }));
  /* Kalınlık */
  const hm = Math.min(h, hs), kf = 0.4 + m.fyk / 700; let hesapla = !!g.kirik;
  if (T) { L.push(enAz('TS 500 11.2.2', 'Kalınlık', hm, Math.max(8, ln / 25), 'cm', { hesap: 'max(8; ℓn/25), tek açıklık' })); if (hm / ln < 0.05) hesapla = true; }
  else if (C) { const s = o.L / 20 * kf, ek = 'ℓ/20, basit mesnet' + (m.fyk === 420 ? '' : `·(0,4 + fy/700 = ${tr(kf, 2)})`); if (hm >= s - 1e-6) L.push(enAz(A + '7.3.1.1', 'Kalınlık', hm * 10, s * 10, 'mm', { hesap: ek })); else { hesapla = true; L.push(bilgi(A + '7.3.2.1', 'Kalınlık', `h = ${tr(hm * 10, 0)} mm < ${tr(s * 10, 0)} mm; sehim hesaplandı`, { hesap: ek })); } }
  S.ortu(pp, Math.max(ca, n0(g.cd)), false);
  S.asal(As, sa, Math.max(h, hs), Math.max(d, ds), pp); S.dagitma(asM(n0(g.cd), n0(g.sd)), n0(g.sd), As, Math.max(h, hs));
  /* Eğilme: en büyük moment nerede ise o kesitle; ayrıca sahanlıkların dönüşlerinde */
  const x0 = E.D.x0 - ex, sah = x0 < La || x0 > La + o.Lk, r = S.egilme('Açıklık, alt', Md, As, sah ? ds : d, `Md, mesnet ekseninden ${tr(E.D.x0 / 100, 2)} m’de: MG = ${tr(E.G.M(E.D.x0), 2)}, MQ = ${tr(E.Q.M(E.D.x0), 2)} kNm/m`);
  const dn = [La > 0 && E.D.M(ex + La), Lu > 0 && E.D.M(ex + Math.min(ln, o.uc.xc ?? ln))].filter(x => x !== false), Ms = Math.max(0, ...dn); if (dn.length) S.egilme('Sahanlık, alt', Ms, As, ds, 'Dönüşteki moment');
  S.sunek();
  const dk = Math.min(d, ds), V = Math.max(E.D.V(ex + dk), -E.D.V(o.L - ex - dk)); S.kesme(V, As, dk, T || C ? 'Mesnet yüzünden d uzakta' : 'VEd mesnet yüzünden d uzakta');
  /* Mesnetler */
  if (T) L.push(enAz('TS 500 11.2.1', 'Mesnette kenetlenme boyu', o.ic * 10, 150, 'mm', { hesap: 'Mesnet genişliği − örtü; alt ve üst donatı' }));
  else if (C) { const Mn = r.Mr / r.phi, Vu = Math.max(E.D.RA, E.D.RB), la = n0(g.bk) / 2 - pp; L.push(enAz(A + '7.7.3.8.3', 'Basit mesnette alt donatı: 1,3Mn/Vu + ℓa', 130 * Mn / Vu + la, S.gerek(ca, false, h), 'cm', { hesap: `≥ ℓd; Mn = ${tr(Mn, 1)} kNm/m, Vu = ${tr(Vu, 1)} kN/m, ℓa = ${tr(la, 1)} cm` })); }
  else S.kenetle('Mesnette alt donatı', o.ic, ca, { h, oran: Math.max(E.D.RA, E.D.RB) * 1e3 / (0.9 * As * m.fyd), ek: 'çekilecek kuvvet VEd·d/z' });
  if (T) L.push(enAz('TS 500 11.2.2', 'Mesnet üst donatısı', Au, As / 2, 'mm²/m', { hesap: 'Açıklık donatısının en az yarısı' }));
  else if (kk === 'ec') S.egilme('Mesnet, üst', 0.25 * Md, Au, o.du, '9.3.1.2(2): açıklık momentinin %25’i');
  else L.push(bilgi(A + '7.7.3', 'Mesnet üst donatısı', `Ø${cu}/${tr(su, 1)} (${tr(Au, 0)} mm²/m): hesapta basit mesnet alındı, üst donatı yalnız çatlakları sınırlar`));
  if (Lu > 0) {
    const ky = 'Kesişmeden sonraki boy', kul = Ms / S.satir.find(s => s.ad === 'Sahanlık, alt').Mr;
    S.kenetle('Üst dönüşte kol donatısı', o.uc.kol, ca, { ust: true, h, oran: T || C ? 1 : kul, s: sa, ek: ky }); S.kenetle('Üst dönüşte sahanlık donatısı', o.uc.sah, ca, { ust: true, h, oran: T || C ? 1 : kul, s: sa, ek: ky });
  }
  /* Sehim */
  const sh = () => {
    const l = (T ? ln : o.L) * 10, kq = kqOku(g), f = (w, c) => { const s = sehimEgrisi(o, w); return c.map(s); }, c = Array.from({ length: 21 }, (_, i) => (0.3 + 0.02 * i) * o.L * 10), dG = f(o.par.map(([a, b, w]) => [a, b, w]), c), dQ = f(o.par.map(([a, b]) => [a, b, o.q]), c);
    const e = { L: l, kq, m: { b: 1000, h: h * 10, d: d * 10, As }, uc: [], ro2: 0, fi: n0(g.fi) || 2.5, ecs: g.ecs === '' || g.ecs == null ? 0.4 : n0(g.ecs), kr: 0.125, etki: (p, q) => ({ M: p * E.G.M(E.D.x0) + q * E.Q.M(E.D.x0), Mu: [] }), sehimI: (EI, p, q) => Math.max(...c.map((_, i) => p * dG[i] + q * dQ[i])) / EI };
    L.push(...sehimSatir(ayar, sehimHesap(ayar, e), { L: l, kirik: !!g.kirik, kq, not: 'Eğik kolun boyu hesaba katıldı; basamakların katkısı sayılmadı' }));
  };
  if (T && !hesapla) L.push(enAz('TS 500 13.2', 'Sehim hesabı gerekmez: h/ℓn', hm / ln * 100, 5, '%', { hesap: 'Çizelge 13.1: 1/20, basit mesnet' }));
  else if (kk === 'ec') { if (!S.ldYeter(o.L, d, As, 1, Md / r.Mr) || g.kirik) sh(); } else if (hesapla) sh();
  S.catlak([{ ad: 'açıklık', G: E.G.M(E.D.x0), Q: E.Q.M(E.D.x0), As, d, cap: ca, ara: sa, cc: h - d - ca / 20 }], { h, ort: g.ort, kq: kqOku(g), fi: n0(g.fi) || 2.5 });
  return { liste: L, kapasite: S.kapasite([['Mesnet tepkileri', `${tr(E.D.RA, 1)} ve ${tr(E.D.RB, 1)} kN/m`], ['Eğim', tr(Math.atan(o.t) * 180 / Math.PI, 0) + '°'], ['2 × rıht + basamak', tr(2 * o.rh + o.bs, 1) + ' cm'], ['Kat yüksekliği payı', tr(o.H, 1) + ' cm']]) };
}
export const etiket = g => `${tr(n0(g.nb), 0)} × ${tr(g.rh, 1)}/${tr(g.bs, 0)} · h ${tr(g.h, 0)}`;
