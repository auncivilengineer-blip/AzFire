/* Konsol plak (balkon, saçak): TS 500 7, 8.1.3, 9.1, 11.2, 13.2; ACI 318-19 7, 24.2; EN 1992-1-1 6, 7.4, 8.4, 9.3
   x: mesnet yüzünden (0) serbest uca (ln); y: genişlik; z = h: üst yüz */
import { takim, malzeme, n0, tr, yuvUst } from './ortak.js';
import { gonyeliYol, kolSig, dagit } from '../yol.js';
import { enAz, bilgi, uyari } from '../bicim.js';
import { asM } from './plak.js';
import { kod } from '../kural.js';
import { serit, tasarim, kqOku, YUK, qEksik } from '../serit.js';
import { sehimHesap, sehimSatir } from '../sehim.js';
import { ortamAlan } from '../catlak.js';
import { A } from '../aci/ortak.js';
import { E2 } from '../ec/ortak.js';

export const varsayilan = {
  ln: 150, B: 400, h: 15, pp: 2.5, dis: true, mes: 'doseme', bk: 30, hic: 15, Lic: 400, li: '',
  g: 2, q: 5, P: 2, Hk: 0.5, hr: 110, cu: 12, su: 12.5, cd: 8, sd: 20, alt: true, ca: 8, sa: 20, kq: '', kirik: false, ort: 'nem', fi: '', ecs: ''
};
export const alanlar = [
  ['Boyutlar', [
    { k: 'ln', ad: 'Konsol boyu', b: 'cm', ip: 'Mesnet yüzünden serbest uca' }, { k: 'B', ad: 'Genişlik', b: 'cm' }, { k: 'h', ad: 'Kalınlık', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' },
    { k: 'dis', ad: 'Hava koşullarına açık', t: 'anahtar' }
  ]],
  ['Mesnet', [
    { k: 'mes', ad: 'Moment nereye aktarılıyor', t: 'secim', s: [['doseme', 'İç döşemeye'], ['kiris', 'Yalnız kirişe']], uzun: true, ip: 'Arkada aynı kotta döşeme yoksa moment kirişe burulma olarak geçer' },
    { k: 'bk', ad: 'Kiriş genişliği', b: 'cm' }, { k: 'hic', ad: 'İç döşeme kalınlığı', b: 'cm', kosul: g => g.mes !== 'kiris' }, { k: 'Lic', ad: 'İç döşeme açıklığı', b: 'cm', ip: 'Balkonun uzandığı doğrultuda, mesnet eksenleri arası; üst donatının içeride ne kadar süreceği bundan bulunur', kosul: g => g.mes !== 'kiris' },
    { k: 'li', ad: 'Üst donatının iç boyu', b: 'cm', yer: 'otomatik', ip: 'Mesnetin balkon yüzünden içeri doğru. Boşsa program belirler', kosul: g => g.mes !== 'kiris' }
  ]],
  ['Yükler', [
    { k: 'g', ad: 'Kaplama, sıva', b: 'kN/m²', ip: 'Plağın öz ağırlığı ayrıca eklenir' }, { k: 'q', ad: 'Hareketli yük', b: 'kN/m²' }, { k: 'P', ad: 'Uçtaki korkuluk, parapet', b: 'kN/m', ip: 'Serbest uçta çizgisel kalıcı yük' },
    { k: 'Hk', ad: 'Korkuluğa yatay yük', b: 'kN/m', ip: 'Hareketli yük sayılır' }, { k: 'hr', ad: 'Korkuluk yüksekliği', b: 'cm' },
    { k: 'kq', ad: 'Hareketli yükün sürekli bölümü', b: '', yer: '0,3', ip: 'Sehim hesabında kullanılır' }, { k: 'kirik', ad: 'Sehimden zarar görecek bölme duvarı taşıyor', t: 'anahtar', uzun: true }, ortamAlan
  ]],
  ['Üst donatı', [{ k: 'cu', ad: 'Asal çap', t: 'cap', ince: true }, { k: 'su', ad: 'Asal aralık', b: 'cm' }, { k: 'cd', ad: 'Dağıtma çapı', t: 'cap', ince: true }, { k: 'sd', ad: 'Dağıtma aralığı', b: 'cm' }]],
  ['Alt donatı', [{ k: 'alt', ad: 'Alt yüze hasır koy', t: 'anahtar' }, { k: 'ca', ad: 'Çap', t: 'cap', ince: true, kosul: g => g.alt }, { k: 'sa', ad: 'Aralık', b: 'cm', kosul: g => g.alt }]]
];

const X = [1, 0, 0], Y = [0, 1, 0], YU = [0, 0, 1], ASA = [0, 0, -1];

/* Katsayısız etkiler, mesnet yüzünde 1 m için. Ms: kalıcı, hareketli moment; V: d uzakta */
function etkiler(g) {
  const L = n0(g.ln) / 100, G = 25 * n0(g.h) / 100 + n0(g.g), Q = n0(g.q), P = n0(g.P), H = n0(g.Hk), kol = (n0(g.hr) + n0(g.h) / 2) / 100;
  return { L, G, Q, P, H, kol, MG: G * L * L / 2 + P * L, MQ: Q * L * L / 2 + H * kol, V: d => [G * (L - d) + P, Q * (L - d)] };
}
/* Üst donatının içeride gereken boyu (mesnetin balkon yüzünden): iç açıklığın yalnız kendi ağırlığı varken moment sıfır noktası */
function icBoy(g, ayar, Md, d, S) {
  const w = (S.kk === 'ec' ? 1 : 0.9) * (25 * n0(g.hic) / 100 + n0(g.g)), L = n0(g.Lic) / 100, x0 = L > 0 && w > 0 ? Math.min(L, 2 * Md / (w * L)) * 100 : 0, uz = Math.max(d, 1.2 * n0(g.cu)), lb = S.gerek(n0(g.cu), true, n0(g.h));
  return { x0, uz, lb, w, tum: L > 0 && x0 >= L * 100 - 1e-6, ger: Math.max(lb, n0(g.bk) + x0 + uz) };
}

export function uret(g, ayar) {
  const ln = n0(g.ln), B = n0(g.B), h = n0(g.h), pp = n0(g.pp), bk = n0(g.bk), cu = n0(g.cu), cd = n0(g.cd), ca = n0(g.ca), su = n0(g.su), sd = n0(g.sd), sa = n0(g.sa), kir = g.mes === 'kiris', T = [];
  const d = h - pp - cu / 20, E = etkiler(g), kk = kod(ayar), S = serit(ayar, []), Md = tasarim(kk, E.MG, E.MQ), ic = icBoy(g, ayar, Md, d, S), tam = n0(g.Lic) + bk - pp;
  // Kirişte çubuk etriyenin içinde kalır, aşağı kıvrılır
  const li = kir ? bk - pp - 1 : n0(g.li) > 0 ? n0(g.li) : Math.min(ic.tum ? tam : 1e9, yuvUst(Math.max(ic.ger, 1.5 * ln), 5)), gn = kolSig(h - 2 * pp, cu, ayar), gk = kir ? Math.max(yuvUst(1.6 * cu, 1), 20) : 0;
  const yr = s => dagit(pp + cu / 20 + 2, B - pp - cu / 20 - 2, s), L = li + ln - pp;
  if (cu && su) T.push(kir ? takim('boyuna', 'üst asal', cu, gn ? 'U' : 'L', gn ? [gk, L, gn] : [L, gk], [[gonyeliYol([-li, 0, h - pp], X, ASA, L, gk, gn, cu, ayar)]], yr(su).map(y => [0, y, 0, 0]))
    : takim('boyuna', 'üst asal', cu, gn ? 'L' : 'DUZ', [L, gn], [[gonyeliYol([-li, 0, h - pp], X, ASA, L, 0, gn, cu, ayar)]], yr(su).map(y => [0, y, 0, 0])));
  const zd = h - pp - cu / 10, gd = kolSig(zd - pp - (g.alt ? ca / 10 : 0), cd, ayar);
  if (cd && sd) {
    // Yan kenarlarda aşağı kıvrılır, serbest kenarı kapatır
    const yol = gonyeliYol([0, pp, zd], Y, ASA, B - 2 * pp, gd, gd, cd, ayar);
    T.push(takim('yatay', 'üst dağıtma', cd, gd ? 'U' : 'DUZ', gd ? [gd, B - 2 * pp, gd] : [B - 2 * pp], [[yol]], dagit(5, ln - pp - cu / 10 - cd / 20 - 1, sd).map(x => [x, 0, 0, 0])));
    if (!kir) T.push(takim('montaj', 'üst montaj', cd, 'DUZ', [B - 2 * pp], [[gonyeliYol([0, pp, zd], Y, ASA, B - 2 * pp, 0, 0, cd, ayar)]], dagit(-li + 5, -Math.min(bk + 5, li - 6), Math.max(sd, 25)).map(x => [x, 0, 0, 0])));
  }
  if (g.alt && ca && sa) {
    const a = bk - pp - 1 + ln - pp - cu / 10;
    T.push(takim('ilave', 'alt x', ca, 'DUZ', [a], [[gonyeliYol([-(bk - pp - 1), 0, pp], X, YU, a, 0, 0, ca, ayar)]], yr(sa).map(y => [0, y + cu / 20 + ca / 20, 0, 0])));
    T.push(takim('ilave', 'alt y', ca, 'DUZ', [B - 2 * pp], [[gonyeliYol([0, pp, pp + ca / 10], Y, YU, B - 2 * pp, 0, 0, ca, ayar)]], dagit(5, ln - pp - cu / 10 - ca / 20 - 1, sa).map(x => [x, 0, 0, 0])));
  }
  const hk = Math.max(50, h + 30), icL = kir ? 0 : Math.max(0, li - bk) + 25, govde = [{ tip: 'kutu', x: 0, y: 0, z: 0, dx: ln, dy: B, dz: h }, { tip: 'kutu', komsu: true, x: -bk, y: -20, z: h - hk, dx: bk, dy: B + 40, dz: hk }];
  if (!kir) govde.push({ tip: 'kutu', komsu: true, x: -bk - icL, y: -20, z: h - n0(g.hic), dx: icL, dy: B + 40, dz: n0(g.hic) });
  const cb = []; for (let x = -45; x <= 45; x += su || 99) cb.push({ x, y: h / 2 - pp - cu / 20, cap: cu, rol: 'boyuna' }); if (g.alt) for (let x = -45; x <= 45; x += sa || 99) cb.push({ x, y: -h / 2 + pp + ca / 20, cap: ca, rol: 'ilave' });
  return {
    takimlar: T, govde, beton: ln * B * h / 1e6, kalip: (ln * B + h * (B + 2 * ln)) / 1e4, eksen: 'x', boy: ln, bolgeler: [], nokta: true,
    plan: { Lx: li + ln, Ly: B, ek: 25, x0: -li, zx: [-li, 0, ln] }, kesitler: [{ ad: 'Mesnet yüzü, 1 m şerit', b: 100, h, plak: true, cubuk: cb, etriye: [], ciroz: [] }],
    olcu: [[0, h + 4, ln, h + 4], [-li, h + 4, 0, h + 4], [ln + 4, 0, ln + 4, h, 1]], ozet: { d, da: h - pp - ca / 20, li, gk, gn, ic, E, Md, kir, tam }
  };
}

export function denetle(g, ayar, u) {
  const o = u.ozet, L = [], S = serit(ayar, L), { m, kk } = S, T = kk === 'tr', C = kk === 'aci', h = n0(g.h), ln = n0(g.ln), cu = n0(g.cu), su = n0(g.su), E = o.E, d = o.d, As = asM(cu, su), Aa = g.alt ? asM(n0(g.ca), n0(g.sa)) : 0, B = n0(g.B) / 100, Md = o.Md;
  S.beton(); qEksik(L, kk, g);
  L.push(bilgi(T ? 'TS 500 6.2.6' : C ? A + '5.3.1' : 'EN 1990 6.10', 'Tasarım yükü', `G = ${tr(E.G, 2)} kN/m²${E.P ? ` ve uçta ${tr(E.P, 2)} kN/m` : ''}, Q = ${tr(E.Q, 2)} kN/m²${E.H ? ` ve korkulukta ${tr(E.H, 2)} kN/m` : ''}; ${YUK[kk]}`));
  /* Kalınlık */
  const kf = 0.4 + m.fyk / 700; let hesapla = !!g.kirik || E.P > 0;
  if (T) { L.push(enAz('TS 500 11.2.2', 'Kalınlık', h, Math.max(8, ln / 12), 'cm', { hesap: 'max(8; ℓn/12), konsol' })); if (h / ln < 0.1) hesapla = true; }
  else if (C) { const hm = ln / 10 * kf; if (h >= hm - 1e-6) L.push(enAz(A + '7.3.1.1', 'Kalınlık', h * 10, hm * 10, 'mm', { hesap: 'ℓ/10, konsol' + (m.fyk === 420 ? '' : `·(0,4 + fy/700 = ${tr(kf, 2)})`) })); else { hesapla = true; L.push(bilgi(A + '7.3.2.1', 'Kalınlık', `h = ${tr(h * 10, 0)} mm < ${tr(hm * 10, 0)} mm; sehim hesaplandı`, { hesap: 'ℓ/10, konsol' })); } }
  S.ortu(n0(g.pp), Math.max(cu, n0(g.cd)), !!g.dis);
  /* Donatı */
  S.asal(As, su, h, d, n0(g.pp)); S.dagitma(asM(n0(g.cd), n0(g.sd)), n0(g.sd), As, h);
  const hs = `Md = ${YUK[kk]}: MG = ${tr(E.MG, 2)}, MQ = ${tr(E.MQ, 2)} kNm/m`, r = S.egilme('Mesnet yüzü, üst', Md, As, d, hs);
  // ASCE 7-16 12.4.4: SDC D, E, F’de yatay konsol 0,2·D net yukarı kuvvete göre de boyutlanır
  if (C && /[DEF]/.test(ayar.sdc || (ayar.suneklik === 'yuksek' ? 'D' : ''))) S.egilme('Mesnet yüzü, alt (deprem)', 0.2 * E.MG, Aa, o.da, '0,2·D net yukarı kuvvet (ASCE 7 12.4.4)');
  S.sunek();
  const [VG, VQ] = E.V(d / 100); S.kesme(tasarim(kk, VG, VQ), As, d, T || C ? 'Mesnet yüzünden d uzakta' : 'VEd mesnet yüzünden d uzakta');
  /* Kenetlenme */
  const kul = Md / r.Mr;
  if (o.kir) S.kenetle('Kirişte kancalı kenetlenme', o.li, cu, { ust: true, h, kanca: true, oran: kul, s: su, ek: 'kiriş genişliği − örtü − etriye' });
  else {
    S.kenetle('Üst donatı, içeride kenetlenme', o.li, cu, { ust: true, h, oran: kul });
    if (n0(g.Lic) > 0) { const q = o.ic; L.push(enAz(T ? 'TS 500 9.1.2' : C ? A + '7.7.3.3' : E2 + '9.2.1.3', 'Üst donatının iç boyu', o.li, q.tum ? o.tam : n0(g.bk) + q.x0 + q.uz, 'cm', { hesap: q.tum ? 'Konsol momenti iç açıklığın bütününde çekmeyi üstte tutuyor; çubuk karşı mesnede kadar sürer' : `Kiriş ${tr(n0(g.bk), 0)} + moment sıfır noktası ${tr(q.x0, 0)} (2Md/(w·ℓ), iç döşemede yalnız kalıcı yük: w = ${tr(q.w, 2)} kN/m²) + max(d; 12φ) ${tr(q.uz, 0)}` })); }
    if (n0(g.hic) < h) L.push(uyari(T ? 'TS 500 11.2.2' : C ? A + '7.5.2' : E2 + '6.1', 'İç döşeme kalınlığı', `İç döşeme (${tr(n0(g.hic), 0)} cm) balkondan (${tr(h, 0)} cm) ince: mesnetin iç yüzünü döşeme elemanında −${tr(Md, 1)} kNm/m ile denetleyin`));
  }
  /* Kirişe ve iç açıklığa etkiler */
  const Rd = tasarim(kk, E.G * E.L + E.P, E.Q * E.L);
  L.push(o.kir ? uyari(T ? 'TS 500 8.2' : C ? A + '22.7' : E2 + '6.3', 'Kirişte burulma', `Kirişe ${tr(Md + Rd * n0(g.bk) / 200, 1)} kNm/m burulma ve ${tr(Rd, 1)} kN/m yük geçer. İki ucu tutulu kirişte uç burulması ${tr((Md + Rd * n0(g.bk) / 200) * B / 2, 1)} kNm: kiriş elemanındaki burulma alanına girin`, { hesap: '(Md + Rd·bk/2)·B/2' })
    : bilgi(T ? 'TS 500 11.2.2' : C ? A + '7.4.1' : E2 + '5.3.2.2', 'Mesnede aktarılan', `${tr(Rd, 1)} kN/m yük ve ${tr(Md, 1)} kNm/m moment; iç açıklığı bu momentle denetleyin`));
  /* Sehim */
  const od = ln / d, ekN = 'Mesnet dönmesi katılmadı: iç açıklık ya da kiriş dönerse uç sehimi artar', sh = () => {
    const l = ln * 10, kq = kqOku(g), a = { b: 1000, h: h * 10, d: d * 10, As, ...(Aa && { d2: (h - o.da) * 10, As2: Aa }) };
    const e = { L: l, kq, m: a, uc: [], ro2: Aa / (1e4 * d), fi: n0(g.fi) || 2.5, ecs: g.ecs === '' || g.ecs == null ? 0.4 : n0(g.ecs), kr: 0.5, etki: (p, q) => ({ M: p * E.MG + q * E.MQ, Mu: [] }), sehimI: (EI, p, q) => ((p * E.G + q * E.Q) * l ** 4 / 8 + p * E.P * 1e3 * l ** 3 / 3 + q * E.H * E.kol * 1e6 * l * l / 2) / EI };
    L.push(...sehimSatir(ayar, sehimHesap(ayar, e), { L: l, kirik: !!g.kirik, kq, not: ekN }));
  };
  if (T && !hesapla) L.push(enAz('TS 500 13.2', 'Sehim hesabı gerekmez: h/ℓn', h / ln * 100, 10, '%', { hesap: 'Çizelge 13.1: 1/10, konsol' }));
  else if (kk === 'ec') { if (!S.ldYeter(ln, d, As, 0.4, kul) || E.P > 0 || g.kirik) sh(); } else if (hesapla) sh();
  S.catlak([{ ad: 'mesnet', G: E.MG, Q: E.MQ, As, d, cap: cu, ara: su, cc: h - d - cu / 20 }], { h, ort: g.ort || 'nem', kq: kqOku(g), fi: n0(g.fi) || 2.5 });
  if (ln >= 500) L.push(uyari(T ? 'TBDY 4.4.3' : C ? 'ASCE 7 12.4.2' : 'EN 1998-1 4.3.3.5.2', 'Düşey deprem', 'Açıklığı 5 m ve daha büyük konsolda düşey deprem için ayrı hesap gerekir'));
  if (!g.alt) L.push(bilgi(T ? 'TS 500 11.2.3' : C ? A + '24.4' : E2 + '9.3.1.4', 'Alt donatı', 'Alt yüzde donatı yok: rötre, sıcaklık ve yukarı doğru etkiler için hafif bir hasır önerilir'));
  return { liste: L, kapasite: S.kapasite([['Tasarım yükü', tr(tasarim(kk, E.G, E.Q), 1) + ' kN/m²'], ['Üst donatının iç boyu', tr(o.li, 0) + ' cm']]) };
}
export const etiket = g => `${tr(n0(g.ln) / 100, 2)}×${tr(n0(g.B) / 100, 2)} m · h ${tr(g.h, 0)}`;
