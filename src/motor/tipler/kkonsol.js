/* Kısa konsol. TS 500 8.4 ve 8.1.7; ACI 318-19 16.5; EN 1992-1-1 6.5 ve J.3.
   x: kolon yüzünden konsol ucuna, y: konsol genişliği, z: 0 alt, h üst. Üç yönetmeliğin denetimi bu dosyadadır. */
import { ADET } from '../../dil.js';
import { ad1, takim, prizma, cokgenAlan, malzeme, alan, n0, tr } from './ortak.js';
import { kenet, GAMMA_MS } from '../malzeme.js';
import { kod } from '../kural.js';
import { gonyeliYol, etriyeYolu, cevir, yuvarlat, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik } from '../bicim.js';
import { A, ldh, malzemeSat as malzAci } from '../aci/ortak.js';
import { E2, vrdc, cnom, netAra, asMin as asMinEc } from '../ec/ortak.js';

export const varsayilan = { bw: 40, h: 50, h1: 30, lk: 35, bk: 40, hk: 50, pp: 3, Vd: 280, Hd: '', onlem: false, Vs: '', av: 18, lp: 15, bp: 30, mu: '1.4', uc: 'kaynak', n1: 6, c1: 12, sira: '1', ne: 4, ce: 10, cm: 12, nv: 0, cv: 8 };
export const alanlar = [
  ['Boyutlar', [{ k: 'bw', ad: 'Konsol genişliği', b: 'cm' }, { k: 'h', ad: 'Kolon yüzündeki yükseklik', b: 'cm' }, { k: 'h1', ad: 'Uçtaki yükseklik', b: 'cm' }, { k: 'lk', ad: 'Çıkma boyu', b: 'cm' }, { k: 'bk', ad: 'Kolon genişliği', b: 'cm' }, { k: 'hk', ad: 'Kolon derinliği (konsol yönünde)', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }]],
  ['Yük', [{ k: 'Vd', ad: 'Düşey yük', b: 'kN', ip: 'Yük katsayılı. Konsolun öz ağırlığını da ekleyin' }, { k: 'Hd', ad: 'Yatay çekme', b: 'kN', ip: 'Yük katsayılı; rötre, sıcaklık ve fren kuvveti' }, { k: 'onlem', ad: 'Yatay kuvveti önleyen özel önlem var', t: 'anahtar', uzun: true }, { k: 'av', ad: 'Yükün kolon yüzüne uzaklığı', b: 'cm' }, { k: 'lp', ad: 'Yük plakası, çıkma yönünde', b: 'cm' }, { k: 'bp', ad: 'Yük plakası, genişlik yönünde', b: 'cm' }, { k: 'mu', ad: 'Kolonla birleşim yüzeyi', t: 'secim', s: [['1.4', 'Birlikte dökülüyor'], ['1', 'Sonradan, pürüzlü yüzey'], ['0.6', 'Sonradan, düz yüzey']] }]],
  ['Ana çekme donatısı', [{ k: 'uc', ad: 'Uçtaki kenetlenme', t: 'secim', s: [['kaynak', 'Kaynaklı ankraj çubuğu'], ['firkete', 'Yatay firkete (U)']] }, { k: 'n1', ad: 'Çubuk (kol) sayısı', b: ADET }, { k: 'c1', ad: 'Çap', t: 'cap' }, { k: 'sira', ad: 'Sıra', t: 'secim', s: [['1', '1'], ['2', '2']] }]],
  ['Etriye ve montaj', [{ k: 'ne', ad: 'Yatay kapalı etriye', b: ADET }, { k: 'ce', ad: 'Yatay etriye çapı', t: 'cap', ince: true }, { k: 'nv', ad: 'Düşey etriye', b: ADET }, { k: 'cv', ad: 'Düşey etriye çapı', t: 'cap', ince: true }, { k: 'cm', ad: 'Montaj çubuğu çapı', t: 'cap' }]]
];

export function uret(g, ayar) {
  const bw = n0(g.bw), h = n0(g.h), h1 = Math.min(h, n0(g.h1) || h), lk = n0(g.lk), bk = n0(g.bk), hk = n0(g.hk), pp = n0(g.pp), c1 = n0(g.c1), ce = n0(g.ce), cm = n0(g.cm), nv = Math.max(0, Math.round(n0(g.nv))), cv = nv ? n0(g.cv) : 0, fir = g.uc === 'firkete', sr = g.sira === '2' ? 2 : 1, T = [];
  const f = c1 / 10, fe = ce / 10, X = [1, 0, 0], ppk = pp + 3; // kolonun arka yüzünde etriye ve boyuna çubuk payı
  let nk = Math.max(1, Math.ceil(Math.max(2, n0(g.n1)) / sr)); if (fir && nk % 2) nk++;
  const Y = bw / 2 - pp - cv / 10 - f / 2, ys = Array.from({ length: nk }, (_, i) => nk > 1 ? -Y + 2 * Y * i / (nk - 1) : 0), zk = Array.from({ length: sr }, (_, i) => h - pp - cv / 10 - f / 2 - i * (f + Math.max(2.5, f))), xu = lk - pp, xa = -hk + ppk, ic = hk - ppk;
  const d = zk.reduce((a, b) => a + b, 0) / sr, ny = nk > 1 ? 2 * Y / (nk - 1) * 10 - c1 : Infinity;
  if (fir) for (let i = 0; i < nk / 2; i++) { // iç içe firketeler: içteki, dıştakinin bükümüne girmesin diye bir buçuk çap geride biter
    const W = 2 * ys[nk - 1 - i] + f, x = xu - i * 1.5 * f, a = x - xa;
    T.push(takim('boyuna', 'ana çekme firketesi', c1, 'U', [W, a, a], [[gonyeliYol([x, -W / 2, 0], [0, 1, 0], [-1, 0, 0], W, a, a, c1, ayar)]], zk.map(z => [0, 0, z, 0])));
  } else {
    const a = xu - xa, gn = Math.ceil((12 + (+ayar.icCapBoyuna || 6) / 2 + 1) * f);
    T.push(takim('boyuna', 'ana çekme', c1, 'L', [a, gn], [[gonyeliYol([xa, 0, f / 2], X, [0, 0, -1], a, gn, 0, c1, ayar)]], zk.flatMap(z => ys.map(y => [0, y, z, 0]))));
    T.push(takim('ilave', 'ankraj çubuğu (kaynaklı)', c1, 'DUZ', [bw - 2 * pp], [[gonyeliYol([0, -bw / 2 + pp, 0], [0, 1, 0], X, bw - 2 * pp, 0, 0, c1, ayar)]], zk.map(z => [xu - f, 0, z - f, 0])));
  }
  /* Yatay kapalı etriyeler: ana donatının altından 2d/3 derinliğe eşit dağılır, kolonun içine arka yüze kadar girer */
  const zAlt = x => (h - h1) * Math.min(1, Math.max(0, x / lk)), xOn = z => z >= h - h1 - 1e-9 ? lk : lk * Math.max(0, z) / (h - h1), ne = Math.max(0, Math.round(n0(g.ne))), z0 = zk[sr - 1], B = bw - 2 * pp - cv / 5, zE = Array.from({ length: ne }, (_, i) => z0 - 2 * d / 3 * (i + 1) / ne), grup = new Map();
  for (const z of zE) { const xf = xOn(z - fe / 2) - pp, AA = Math.round((xf + hk - pp) * 2) / 2; if (!grup.has(AA)) grup.set(AA, []); grup.get(AA).push(z); }
  for (const [a, l] of grup) T.push(takim('etriye', 'yatay etriye', ce, 'ETR', [a, B], [[cevir(etriyeYolu(a, B, ce, ayar), (x, y, z) => [-hk + pp + a / 2 + x, y, z - fe / 2])]], l.map(z => [0, 0, z, 0])));
  if (nv) {
    const xs = dagit(pp + cv / 20 + 1, lk - pp - f * (fir ? 1 : 2.2) - cv / 20, (lk - 2 * pp - 3 * f) / Math.max(1, nv - 1) + 1e-6).slice(0, nv), gv = new Map();
    for (const x of xs) { const b = Math.round((h - 2 * pp - zAlt(x + cv / 20)) * 2) / 2; if (!gv.has(b)) gv.set(b, []); gv.get(b).push(x); }
    for (const [b, l] of gv) T.push(takim('etriye', 'düşey etriye', cv, 'ETR', [bw - 2 * pp, b], [[cevir(etriyeYolu(bw - 2 * pp, b, cv, ayar), (y, z, x) => [x, y, z])]], l.map(x => [x, 0, h - pp - b / 2, 0])));
  }
  /* Montaj çubuğu: ön yüzden iner, alt yüzü izleyerek kolona girer */
  const fm = cm / 10, c = pp + fe + fm / 2, xv = lk - c, ym = bw / 2 - pp - cv / 10 - fe - fm / 2, zt = z0 - f * 1.5, aci = Math.atan2(h - h1, lk), co = Math.cos(aci), si = Math.sin(aci);
  if (h1 >= h - .5) {
    const a = zt - c + fm / 2, b = Math.min(xv + fm / 2 + ic, xv + fm / 2 + Math.ceil(kenet(cm, ayar)));
    T.push(takim('montaj', 'montaj', cm, 'L', [a, b], [[gonyeliYol([xv + fm / 2, 0, c - fm / 2], [0, 0, 1], [-1, 0, 0], a, b, 0, cm, ayar)]], [-ym, ym].map(y => [0, y, 0, 0])));
  } else {
    const t = (xv + c * si) / co, zc = c * co + t * si, geri = Math.min(kenet(cm, ayar), (ic - c * si) / co), b = Math.round((t + geri) * 10) / 10, a = Math.round((zt - zc) * 10) / 10, R = ((+ayar.icCapBoyuna || 6) * cm / 2 + cm / 2) / 10;
    T.push(takim('montaj', 'montaj', cm, 'KIRIK', [a, b, 0, Math.round(b * co * 10) / 10], [[yuvarlat([[xv, 0, zc + a], [xv, 0, zc], [xv - b * co, 0, zc - b * si]], R)]], [-ym, ym].map(y => [0, y, 0, 0])));
  }
  const poly = h1 >= h - .5 ? [[0, 0], [lk, 0], [lk, h], [0, h]] : [[0, 0], [lk, h - h1], [lk, h], [0, h]], Ay = cokgenAlan(poly), av = n0(g.av), lp = n0(g.lp), bp = n0(g.bp);
  const govde = [prizma(poly, -bw / 2, bw), { tip: 'kutu', komsu: true, x: -hk, y: -bk / 2, z: -40, dx: hk, dy: bk, dz: h + 80 }]; if (lp && bp) govde.push({ tip: 'kutu', komsu: true, x: av - lp / 2, y: -bp / 2, z: h, dx: lp, dy: bp, dz: 2 });
  const cub = zk.flatMap(z => ys.map(y => ({ x: y, y: z - h / 2, cap: c1, rol: 'boyuna' }))).concat([-ym, ym].map(y => ({ x: y, y: c * 1.1 - h / 2 + 1, cap: cm, rol: 'montaj' })));
  return {
    takimlar: T, govde, beton: Ay * bw / 1e6, kalip: (2 * Ay + (h1 >= h - .5 ? lk : Math.hypot(lk, h - h1)) * bw + h1 * bw) / 1e4, eksen: 'x', boy: lk, bolgeler: [],
    olcu: [[0, h + 46, lk, h + 46], [lk + 8, h - h1, lk + 8, h, 1], ...(av > 0 ? [[0, h + 14, av, h + 14]] : []), [-hk, -48, 0, -48, 1], [-hk - 8, 0, -hk - 8, h]],
    kesitler: [{ ad: 'Kolon yüzünde kesit', b: bw, h, cubuk: cub, etriye: nv ? [{ a: bw - 2 * pp, b: h - 2 * pp, x: 0, y: 0, cap: cv }] : [], ciroz: [], yatayYol: ne ? { cap: ce, yol: zE.map(z => [[-B / 2 + fe / 2, z - h / 2], [B / 2 - fe / 2, z - h / 2]]) } : undefined }],
    ozet: { d, zk, ny, ic, xu, f, fir, nk, sr, n: nk * sr, As: nk * sr * alan(c1), Asv: 2 * ne * alan(ce), Asw: 2 * nv * alan(cv), zE, h1, W: fir ? 2 * ys[nk / 2] + f : 0 }
  };
}

/* Plakanın konsol ucunda kalabileceği en uzak nokta (kolon yüzünden, cm). duz: çubuğun düz bölümü; yoksa ankraj çubuğunun iç yüzü */
const plakaSinir = (o, ayar, duz) => o.xu - (o.fir ? duz ? (+ayar.icCapBoyuna || 6) / 2 * o.f + o.f : o.f : o.f * 1.5);

const Ast = (madde, ad, var_, ger, hesap, ek) => enAz(madde, ad, var_, ger, 'mm²', { oran: ger / (var_ || 1e-9), hesap, ...ek });

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), kk = kod(ayar), L = [], K = [], bw = n0(g.bw) * 10, h = n0(g.h) * 10, d = o.d * 10, V = n0(g.Vd), av = n0(g.av) * 10, pl = n0(g.lp) * n0(g.bp) * 100, c1 = n0(g.c1), ust = kk === 'tr' || o.zk[o.sr - 1] > (kk === 'ec' ? 25 : 30), kay = (ad, Md, Mr, birim) => K.push({ ad, Md, Mr, birim });
  if (!V || !av) L.push(eksik({ tr: 'TS 500 8.4', aci: A + '16.5.1', ec: E2 + '6.5' }[kk], 'Düşey yük', 'Düşey yük ve yükün kolon yüzüne uzaklığı girilmedi; dayanım denetlenmedi'));
  (kk === 'aci' ? denetleAci : kk === 'ec' ? denetleEc : denetleTr)();
  /* Ortak ayrıntılar */
  const uk = plakaSinir(o, ayar, kk !== 'tr') * 10, mu_ = { tr: 'TS 500 8.4', aci: A + '16.5.2.3', ec: E2 + '8.4' }[kk], pu = av + n0(g.lp) * 5;
  if (n0(g.bw) > n0(g.bk)) L.push(enCok(mu_, 'Konsol genişliği', n0(g.bw), n0(g.bk), 'cm', { hesap: 'Kolondan geniş konsolda kenardaki çubuklar kolona girmez' }));
  if (n0(g.lp)) L.push(enCok(mu_, 'Yük plakasının dış kenarı', pu, uk, 'mm', { hesap: o.fir ? 'Firketenin kapalı ucu plakanın ötesinde kalır' : 'Ankraj çubuğu plakanın ötesinde kalır' }));
  L.push(o.fir ? bilgi(mu_, 'Uçta kenetlenme', 'Ana donatı yatay firkete (U) olarak döner') : ayar.celik === 'S420' ? uyari(mu_, 'Uçta kenetlenme', `Ankraj çubuğu Ø${c1}, ana çubuklara kaynaklı. S420 çeliği kaynağa uygun olmayabilir; B420C ya da B500C kullanın veya firkete seçin`) : bilgi(mu_, 'Uçta kenetlenme', `Ankraj çubuğu Ø${c1}, ana çubuklara akma dayanımını aktaracak biçimde kaynaklanır`));
  if (o.fir) L.push(enAz({ tr: 'TS 500 9.1.2', aci: A + '25.3.1', ec: E2 + '8.3' }[kk], 'En içteki firketenin dış genişliği', o.W * 10, ((+ayar.icCapBoyuna || 6) + 2) * c1, 'mm', { hesap: 'Büküm iç çapı + 2φ' }));
  L.push(bilgi('', 'Kolona etkisi', `Konsol, kolon eksenine ${tr(o.Mk, 0)} kNm moment aktarır; bunu kolonun yüklerine ekleyin`));
  return { liste: L.map(x => x.madde ? x : { ...x, madde: mu_ }), kapasite: { ad: 'Konsol dayanımı', genel: [{ tur: 'V', birim: 'kN', satir: K.filter(k => k.birim === 'kN') }, { tur: 'A', birim: 'mm²', satir: K.filter(k => k.birim === 'mm²') }], bilgi: o.bilgi } };

  function denetleTr() {
    const r = 'TS 500 8.4', H = g.onlem ? n0(g.Hd) : Math.max(n0(g.Hd), 0.2 * V), mu = +g.mu || 1.4, Vr = 0.22 * m.fcd * bw * d / 1e3, As = (V * av + H * (h - d)) * 1e3 / (0.8 * m.fyd * d), An = H * 1e3 / m.fyd, Awf = V * 1e3 / (m.fyd * mu), mn = 0.05 * m.fcd / m.fyd * bw * d, ast = Math.max(As + An, 2 / 3 * Awf + An, mn), Asv = 0.5 * (ast - An);
    o.Mk = V * (av / 1e3 + n0(g.hk) / 200) + H * (h - d) / 1e3; o.ara = { H, As, An, Awf }; o.bilgi = [['Hd', `${tr(H, 0)} kN`], ['As / An / Awf', `${tr(As, 0)} / ${tr(An, 0)} / ${tr(Awf, 0)} mm²`]];
    L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'), enAz('TS 500 9.5.1', 'Net beton örtüsü', n0(g.pp) * 10, 20, 'mm', { not: 'Dışa açık elemanda 25 mm' }), enCok(r, 'Kısa konsol koşulu av/d', av / d, 1), enAz(r, 'Uçtaki yükseklik', o.h1 * 10, d / 2, 'mm', { hesap: 'd/2' }));
    L.push(bilgi(r, 'Yatay kuvvet', g.onlem ? `Hd = ${tr(H, 0)} kN; özel önlem alındığı için 0,2·Vd alt sınırı uygulanmadı` : `Hd = max(girilen; 0,2·Vd) = ${tr(H, 0)} kN, çekme`));
    L.push(dayanim(r, 'Kesme üst sınırı', V, Vr, 'kN', { hesap: `Denk. 8.26: 0,22·fcd·bw·d, d = ${tr(d, 0)} mm` })); kay('Kesme üst sınırı', V, Vr, 'kN');
    const Vs = 0.2 * Math.min(m.fcd, 25) * bw * d / 1e3; L.push(dayanim('TS 500 8.1.7', 'Sürtünme kesmesi üst sınırı', V, Vs, 'kN', { hesap: '0,2·fcd·bw·d, fcd ≤ 25 MPa' })); kay('Sürtünme kesmesi', V, Vs, 'kN');
    L.push(Ast(r, 'Ana çekme donatısı Ast', o.As, ast, `max(As + An = ${tr(As + An, 0)}; ⅔Awf + An = ${tr(2 / 3 * Awf + An, 0)}; 0,05(fcd/fyd)·bw·d = ${tr(mn, 0)}) mm²`, { not: `As = [Vd·av + Hd·(h − d)]/(0,8·fyd·d) = ${tr(As, 0)}, An = Hd/fyd = ${tr(An, 0)}, Awf = Vd/(fyd·μ) = ${tr(Awf, 0)} mm², μ = ${tr(mu, 1)}` })); kay('Ana çekme donatısı', ast, o.As, 'mm²');
    L.push(Ast(r, 'Yatay etriye Asv', o.Asv, Asv, `Denk. 8.30: 0,5·(Ast − An); üstteki 2d/3 = ${tr(2 * d / 3, 0)} mm içinde`)); kay('Yatay etriye', Asv, o.Asv, 'mm²');
    L.push(enAz('TS 500 9.5.2', 'Çubuk net aralığı', o.ny, Math.max(c1, 4 / 3 * n0(ayar.agrega || 22), 25), 'mm', { hesap: 'max(φ; 4/3·Dmax; 25 mm)' }));
    const lb = kenet(c1, ayar) * 10, oran = Math.min(1, ast / o.As), ger = Math.max(oran, 0.5) * lb * (ust ? 1.4 : 1); L.push(enAz('TS 500 9.1.2', o.fir ? 'Kolon içinde düz kenetlenme' : 'Kolon içinde kancalı kenetlenme', o.ic * 10, Math.max(ger * (o.fir ? 1 : 0.75), 20 * c1 * (o.fir ? 1 : 0.75)), 'mm', { hesap: `${o.fir ? '' : '¾·'}ℓb${ust ? '·1,4 (Konum I)' : ''}·Ast,gerekli/Ast,mevcut; ℓb = ${tr(lb, 0)} mm` }));
  }
  function denetleAci() {
    const r = A + '16.5.', Vs = n0(g.Vs), al = Vs ? 0.32 * Vs : 0.32 / 1.2 * V, H = Math.max(n0(g.Hd), al), mu = +g.mu || 1.4, s = Math.min(0.2 * m.fck, 3.3 + 0.08 * m.fck, 11), Vn = 0.75 * s * bw * d / 1e3, Mu = (V * av + H * (h - d)) / 1e3, Avf = V * 1e3 / (0.75 * m.fyk * mu), An = H * 1e3 / (0.75 * m.fyk), R = 0.85 * m.fck * bw, x = Mu * 1e6 / 0.75, a = d - Math.sqrt(Math.max(0, d * d - 2 * x / R)), Af = x / (m.fyk * (d - a / 2)), mn = 0.04 * m.fck / m.fyk * bw * d, asc = Math.max(Af + An, 2 / 3 * Avf + An, mn), Ah = 0.5 * (asc - An);
    o.Mk = V * (av / 1e3 + n0(g.hk) / 200) + H * (h - d) / 1e3; o.ara = { Mu, Af, An, Avf }; o.bilgi = [['Nuc', `${tr(H, 0)} kN`], ['Af / An / Avf', `${tr(Af, 0)} / ${tr(An, 0)} / ${tr(Avf, 0)} mm²`]];
    malzAci(L, m, ayar, false);
    L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', n0(g.pp) * 10, 40, 'mm', { not: 'İç ortam; kolon ve kiriş gibi alındı' }), enCok(r + '1.1', 'Kısa konsol koşulu av/d', av / d, 1), enCok(r + '1.1', 'Nuc/Vu', V ? H / V : 0, 1), enAz(r + '2.2', 'Uçtaki yükseklik', o.h1 * 10, d / 2, 'mm', { hesap: '0,5d' }));
    if (n0(g.Hd) >= al) L.push(bilgi(A + '16.2.2', 'Yatay kuvvet', `Nuc = ${tr(H, 0)} kN (girilen), çekme`));
    else L.push(Vs ? bilgi(A + '16.2.2.3', 'Yatay kuvvet', `Nuc = 1,6·0,2·kalıcı düşey yük = ${tr(H, 0)} kN; elastomer mesnette geçerli`) : bilgi(A + '16.2.2.3', 'Yatay kuvvet', `Nuc = ${tr(H, 0)} kN. Kalıcı yük girilmediği için en büyük olası değeri (Vu/1,2) alındı; elastomer mesnette geçerli`));
    L.push(dayanim(r + '2.4', 'Kesme üst sınırı', V, Vn, 'kN', { hesap: `φVn = 0,75·min(0,2f'c; 3,3 + 0,08f'c; 11)·bw·d, d = ${tr(d, 0)} mm` })); kay('Kesme üst sınırı', V, Vn, 'kN');
    L.push(Ast(r + '5.1', 'Ana çekme donatısı Asc', o.As, asc, `max(Af + An = ${tr(Af + An, 0)}; ⅔Avf + An = ${tr(2 / 3 * Avf + An, 0)}; 0,04(f'c/fy)·bw·d = ${tr(mn, 0)}) mm²`, { not: `Mu = Vu·av + Nuc·(h − d) = ${tr(Mu, 1)} kNm; Af = ${tr(Af, 0)}, An = Nuc/(φfy) = ${tr(An, 0)}, Avf = Vu/(φfy·μ) = ${tr(Avf, 0)} mm², φ = 0,75, μ = ${tr(mu, 1)}` })); kay('Ana çekme donatısı', asc, o.As, 'mm²');
    L.push(Ast(r + '5.2', 'Yatay etriye Ah', o.Asv, Ah, `0,5·(Asc − An); üstteki 2d/3 = ${tr(2 * d / 3, 0)} mm içinde`)); kay('Yatay etriye', Ah, o.Asv, 'mm²');
    if (pl) { const B = 0.65 * 0.85 * m.fck * pl / 1e3; L.push(dayanim(A + '22.8.3.2', 'Plaka altında ezilme', V, B, 'kN', { hesap: 'φBn = 0,65·0,85·f\'c·A1' })); kay('Plaka altında ezilme', V, B, 'kN'); } else L.push(eksik(A + '22.8.3.2', 'Plaka altında ezilme', 'Yük plakasının boyutları girilince denetlenir'));
    L.push(enAz(A + '25.2.1', 'Çubuk net aralığı', o.ny, Math.max(c1, 4 / 3 * n0(ayar.agrega || 22), 25), 'mm', { hesap: 'max(db; 4/3·dagg; 25 mm)' }));
    if (o.fir) L.push(enAz(A + '25.4.2', 'Kolon içinde düz kenetlenme', o.ic * 10, kenet(c1, ayar, ust) * 10, 'mm', { hesap: 'ℓd' + (ust ? ', ψt = 1,3' : '') })); else L.push(enAz(A + '25.4.3.1', 'Kolon içinde kancalı kenetlenme', o.ic * 10, ldh(m, c1, { dar: o.ny + c1 < 6 * c1 }), 'mm', { hesap: 'ℓdh' + (o.ny + c1 < 6 * c1 ? ', ψr = 1,6' : '') }));
  }
  function denetleEc() {
    /* Çubuk modeli: 1 kolon yüzünün dibindeki basınç düğümü, 2 plakanın altındaki düğüm. z = 0,8d alınır, düğüm 1 gerilmesiyle doğrulanır */
    const nu = 1 - m.fck / 250, s1 = nu * m.fcd, s2 = 0.85 * nu * m.fcd, H = n0(g.Hd), x1 = V * 1e3 / (s1 * bw), a = av + x1 / 2, z = 0.8 * d, tg = z / a, Fv = V * Math.max(a / z, 1 / 2.5), Fh = H * (h - d + z) / z, F = Fv + Fh, As = F * 1e3 / m.fyd, n1 = F * 1e3 / (bw * 2 * (d - z)), hc = h, kisa = av <= 0.5 * hc, VR = vrdc(m, bw, d, { Asl: o.As });
    o.Mk = V * (av / 1e3 + n0(g.hk) / 200) + H * (h - d) / 1e3; o.ara = { x1, a, z, F, n1, tg }; o.bilgi = [['tanθ', tr(tg, 2)], ['Çubuk modelinde a / z', `${tr(a, 0)} / ${tr(z, 0)} mm`], ['Eğik basınç çubuğu', `${tr(Math.hypot(V, Fv), 0)} kN`]];
    const cb = Math.max(n0(g.ce), g.nv > 0 ? n0(g.cv) : 0, c1); L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'), enAz(E2 + '4.4.1', 'Net beton örtüsü', n0(g.pp) * 10, cnom(cb), 'mm', { not: 'XC1, S4, Δcdev = 10 mm; ağır çevre sınıfında artar' }));
    L.push(enAz(E2 + 'J.3(1)', 'Basınç çubuğunun eğimi tanθ', tg, 1, '', { hesap: `z/a; z = 0,8d = ${tr(z, 0)} mm, a = ac + x1/2 = ${tr(a, 0)} mm${tg > 2.5 ? '; tanθ > 2,5 olduğu için çekme kuvveti 2,5 ile bulundu' : ''}` }));
    L.push(H > 0 ? bilgi(E2 + '6.5', 'Yatay kuvvet', `HEd = ${tr(H, 0)} kN çekme donatısına eklendi`) : uyari(E2 + '6.5', 'Yatay kuvvet', 'HEd girilmedi. Rötre, sıcaklık ve mesnet sürtünmesi için FEd’in yaklaşık %20’si kadar yatay çekme hesaba katılması önerilir'));
    L.push(dayanim(E2 + '6.5.4(4)a', 'Kolon yüzündeki basınç düğümü', n1, s1, 'MPa', { hesap: `Fc/(b·0,4d) ≤ 1,0·ν′·fcd; Fc = ${tr(F, 0)} kN, ν′ = ${tr(nu, 2)}` }));
    if (pl) { const r2 = s2 * pl / 1e3; L.push(dayanim(E2 + '6.5.4(4)b', 'Yük plakası altındaki düğüm', V, r2, 'kN', { hesap: `0,85·ν′·fcd·plaka alanı; gerilme ${tr(V * 1e3 / pl, 1)} ≤ ${tr(s2, 1)} MPa` })); kay('Plaka altındaki düğüm', V, r2, 'kN'); } else L.push(eksik(E2 + '6.5.4(4)b', 'Yük plakası altındaki düğüm', 'Yük plakasının boyutları girilince denetlenir'));
    const r1 = s1 * bw * 2 * (d - z) / 1e3; kay('Kolon yüzündeki düğüm', F, r1, 'kN');
    const mn = asMinEc(m, bw, d), ger = Math.max(As, mn); L.push(Ast(E2 + '6.5.3', 'Ana çekme donatısı As,main', o.As, ger, `max(Ft/fyd = ${tr(As, 0)}; 9.2.1.1 en az ${tr(mn, 0)}) mm²`, { not: `Ft = FEd·a/z${H ? ' + HEd·(h − d + z)/z' : ''} = ${tr(F, 0)} kN` })); kay('Ana çekme donatısı', ger, o.As, 'mm²');
    if (kisa) { const q = 0.25 * o.As; L.push(Ast(E2 + 'J.3(2)', 'Yatay kapalı etriye As,lnk', o.Asv, q, `ac ≤ 0,5hc: 0,25·As,main`)); kay('Yatay etriye', q, o.Asv, 'mm²'); }
    else if (V > VR) { const q = 0.5 * V * 1e3 / m.fyd; L.push(Ast(E2 + 'J.3(3)', 'Düşey kapalı etriye As,lnk', o.Asw, q, `ac > 0,5hc ve FEd > VRd,c = ${tr(VR, 0)} kN: 0,5·FEd/fyd`)); kay('Düşey etriye', q, o.Asw, 'mm²'); }
    else L.push(bilgi(E2 + 'J.3(3)', 'Düşey etriye', `FEd ≤ VRd,c = ${tr(VR, 0)} kN; ek etriye gerekmez`));
    L.push(enAz(E2 + '8.2', 'Çubuk net aralığı', o.ny, netAra(c1, ayar), 'mm', { hesap: 'max(φ; Dmax + 5; 20 mm)' }));
    const fb = 2.25 * (ust ? 0.7 : 1) * (c1 > 32 ? (132 - c1) / 100 : 1) * m.fctd, lq = c1 / 4 * (m.fyk / GAMMA_MS) * Math.min(1, ger / o.As) / fb, lt = c1 / 4 * (m.fyk / GAMMA_MS) / fb, lbd = Math.max((o.fir ? 1 : 0.7) * lq, 0.3 * lt, 10 * c1, 100); L.push(enAz(E2 + '8.4.4', o.fir ? 'Kolon içinde düz kenetlenme' : 'Kolon içinde kancalı kenetlenme', o.ic * 10, lbd, 'mm', { hesap: `ℓbd = ${o.fir ? '' : '0,7·'}ℓb,rqd${ust ? ', η1 = 0,7' : ''}; σsd = fyd·As,gerekli/As,mevcut` }));
  }
}
export const etiket = g => `${tr(g.bw, 0)}×${tr(g.h, 0)} · ${n0(g.n1)}Ø${g.c1}`;
export { ad1 };
