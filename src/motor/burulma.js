/* Kirişte kesme + burulma: TS 500 8.2 · ACI 318-19 22.7, 9.5.4, 9.6.4, 9.7.5, 9.7.6.3 · EN 1992-1-1 6.3, 9.2.3.
   Yalnız gövde dikdörtgeni çalışır; burulmayı dış kapalı etriyenin tek kolu ve çevreye dağılmış boyuna donatı taşır.
   Boy mm, kuvvet kN, moment kNm. */
import { alan, enBuyukAra, n0, tr } from './tipler/ortak.js';
import { enAz, enCok, dayanim, sart, bilgi, eksik } from './bicim.js';

/* Gövde ölçüleri; tabla yalnız ACI eşik ve çatlama burulmasında hesaba girer (9.2.4.4) */
function govde(g, o) {
  const bw = n0(g.bw) * 10, h = n0(g.h) * 10, pp = n0(g.pp) * 10, ce = n0(g.ce), hf = g.tabla === 'yok' ? 0 : n0(g.hf) * 10, kat = hf ? g.tabla === 'L' ? 1 : 2 : 0;
  const c = Math.min(...[g.ca, g.cu].map(n0)), xo = bw - 2 * pp - ce, yo = h - 2 * pp - ce, xk = bw - 2 * (pp + ce) - c, yk = h - 2 * (pp + ce) - c;
  return { bw, h, pp, ce, c, hf, kat, Ao: alan(ce), n: +g.kol || 2, xo, yo, xk, yk, zg: o.zg, ngy: o.ngy, cg: n0(g.cg) };
}
/* Gereken boyuna donatı (Asl, çevre ue = 2(bk + hk)) üst, alt ve gövde yüzlerine bölünür; üst ve altta eğilmeden artan alan kullanılır */
function boyuna(L, madde, g, o, K, G, { Asl, bk, hk, hesap, ara, capMin, caphesap, araMadde = madde }) {
  const ue = 2 * (bk + hk), ust = Asl * (bk + hk / (G.ngy + 1)) / ue, gov = Asl - 2 * ust, kul = (x, M) => Math.min(1, Math.abs(n0(M)) / x.Mr) * x.As;
  const en = l => l.map(([ad, x, M]) => ({ ad, As: x.As, M: kul(x, M) })).sort((a, b) => (a.As - a.M) - (b.As - b.M))[0];
  for (const [yuz, s] of [['alt yüz', en([['açıklık', K.acP, g.Mac], ['sol mesnet', K.solP, g.Msolp], ['sağ mesnet', K.sagP, g.Msagp]])], ['üst yüz', en([['sol mesnet', K.solN, g.Msol], ['sağ mesnet', K.sagN, g.Msag], ['açıklık', K.acN, 0]])]])
    L.push(enAz(madde, `Burulma boyuna donatısı, ${yuz}`, s.As, s.M + ust, 'mm²', { hesap: `${hesap}; ${s.ad}: eğilme ${tr(s.M, 0)} + burulma payı ${tr(ust, 0)} mm²` }));
  if (G.ngy) L.push(enAz(madde, 'Burulma boyuna donatısı, gövde', 2 * G.ngy * alan(G.cg), gov, 'mm²', { hesap: 'İki yan yüzün payı' }));
  const z0 = (G.pp + G.ce + G.c / 2) / 10, dus = enBuyukAra([z0, ...G.zg, G.h / 10 - z0]) * 10, yat = Math.max(enBuyukAra(o.al.ana), enBuyukAra(o.sl.ana)) * 10;
  L.push(enCok(araMadde, 'Çevredeki boyuna çubuk aralığı', Math.max(dus, yat), ara, 'mm', { ...(dus > ara && { not: 'Gövde donatısı ekleyin ya da sayısını artırın' }) }));
  L.push(enAz(araMadde, 'Burulma için boyuna çubuk çapı', Math.min(G.c, G.ngy ? G.cg : Infinity), capMin, 'mm', caphesap ? { hesap: caphesap } : {}));
}
const TABLA = 'Yalnız gövde dikdörtgeni hesaba katıldı, tabla katkısı yok';

export const burulmaEksik = (L, madde, g) => { if (n0(g.Td)) L.push(eksik(madde, 'Burulma', 'Burulma kesmeyle birlikte denetlenir; kesme kuvvetini de girin')); };

/* B: [{ad, V, Vc, s (mm)}] kesme bölgeleri; V, d: kesit sınırı için kesme ve faydalı yükseklik; Vcr: kesme çatlama dayanımı */
export function burulmaTr(L, g, o, K, m, { B, V, d, Vcr }) {
  const Tg = Math.abs(n0(g.Td)); if (!Tg) return; const G = govde(g, o), x = Math.min(G.bw, G.h), y = Math.max(G.bw, G.h), S = x * x * y / 3, Tcr = 1.35 * m.fctd * S / 1e6, Ti = 0.65 * m.fctd * S / 1e6, uyg = g.bur === 'uygunluk', T = uyg ? Tcr : Tg;
  const es = { hesap: `Tcr = 1,35·fctd·S, S = x²y/3 = ${tr(S / 1e6, 2)}·10⁶ mm³`, not: TABLA };
  if (Tg <= Ti) { L.push(sart('TS 500 8.2.3', 'Burulma', true, `Td = ${tr(Tg, 1)} ≤ 0,65·fctd·S = ${tr(Ti, 1)} kNm, burulma etkisi göz önüne alınmaz`, es)); return; }
  const Ae = G.xk * G.yk, ue = 2 * (G.xk + G.yk), etk = (V / Vcr) ** 2 + (T / Tcr) ** 2, Aos = T * 1e6 / (2 * m.fywd * Ae), sb = Math.max(...B.map(b => b.s));
  L.push(bilgi('TS 500 8.2.3', 'Burulma momenti', uyg ? `Uygunluk burulması: Td = Tcr = ${tr(Tcr, 1)} kNm alındı, en az burulma donatısı yeterli` : `Denge burulması: Td = ${tr(T, 1)} kNm, Tcr = ${tr(Tcr, 1)} kNm`, es));
  L.push(dayanim('TS 500 8.2.5', 'Kesme + burulma, gövde ezilmesi', T * 1e6 / S + V * 1e3 / (G.bw * d), 0.22 * m.fcd, 'MPa', { hesap: 'Td/S + Vd/(bw·d) ≤ 0,22·fcd' }));
  if (!uyg && etk <= 1) L.push(sart('TS 500 8.2.4', 'Eğik çatlama', true, `(Vd/Vcr)² + (Td/Tcr)² = ${tr(etk, 2)} ≤ 1: en az donatı yeterli`));
  // Ao, Aot: tek kol; kesme payı n kola bölünür
  if (!uyg && etk > 1) for (const b of B) { const vk = Math.max(0, b.V - b.Vc) * 1e3 / (G.n * m.fywd * d); L.push(enAz('TS 500 8.2.4', `Etriyenin bir kolu, kesme + burulma${b.ad}`, G.Ao / b.s, Aos + vk, 'mm²/mm', { hesap: `Aot/s = Td/(2·Ae·fywd) = ${tr(Aos, 3)}, Ae = ${tr(Ae / 100, 0)} cm²; kesme payı ${tr(vk, 3)}` })); }
  const or = Math.min(1, V > 0 ? T * 1e6 / (V * 1e3 * G.bw) : 1);
  L.push(enAz('TS 500 8.2.5', 'En az etriye, bir kol', G.Ao / sb, 0.15 * m.fctd / m.fywd * (2 / G.n + 1.3 * or) * G.bw, 'mm²/mm', { hesap: `0,15·fctd/fywd·(${G.n === 2 ? '1' : '2/n'} + 1,3·Td/(Vd·bw))·bw, Td/(Vd·bw) = ${tr(or, 2)}` }));
  L.push(enCok('TS 500 8.2.6', 'Burulmada etriye aralığı', sb, Math.min(d / 2, ue / 8, 300), 'mm', { hesap: 'min(d/2; ue/8; 300) mm' }));
  const Asl = Aos * ue * m.fywd / m.fyd; boyuna(L, 'TS 500 8.2.5', g, o, K, G, { Asl, bk: G.xk, hk: G.yk, hesap: `Asℓ = Td·ue/(2·fyd·Ae) = ${tr(Asl, 0)} mm²`, ara: 300, capMin: 12, araMadde: 'TS 500 8.2.6' });
}

export function burulmaAci(L, g, o, K, m, { B, V, d, phi, avMin, N }) {
  const Tg = Math.abs(n0(g.Td)); if (!Tg) return; const A = 'ACI 318 ', G = govde(g, o), cik = Math.min(G.h - G.hf, 4 * G.hf), A1 = G.bw * G.h, p1 = 2 * (G.bw + G.h), A2 = A1 + G.kat * cik * G.hf, p2 = p1 + 2 * G.kat * cik, kul = A2 * A2 / p2 > A1 * A1 / p1, Acp = kul ? A2 : A1, pcp = kul ? p2 : p1;
  const nk = Math.sqrt(1 + Math.max(0, N) * 1e3 / (0.33 * A1 * m.kfc)), Tth = phi * 0.083 * m.kfc * Acp * Acp / pcp * nk / 1e6, Tcr = phi * 0.33 * m.kfc * Acp * Acp / pcp * nk / 1e6, uyg = g.bur === 'uygunluk', T = uyg ? Math.min(Tg, Tcr) : Tg;
  const es = { hesap: `φTth = ${tr(Tth, 1)}, φTcr = ${tr(Tcr, 1)} kNm; Acp²/pcp = ${tr(Acp * Acp / pcp / 1e6, 1)}·10⁶ mm³` };
  if (T < Tth) { L.push(sart(A + '22.7.1.1', 'Burulma', true, `Tu = ${tr(T, 1)} < φTth = ${tr(Tth, 1)} kNm, burulma etkisi göz önüne alınmaz`, es)); return; }
  L.push(bilgi(A + (uyg ? '22.7.3.2' : '22.7.3.1'), 'Burulma momenti', uyg ? `Uygunluk burulması: Tu = min(${tr(Tg, 1)}; φTcr = ${tr(Tcr, 1)}) = ${tr(T, 1)} kNm` : `Denge burulması: Tu = ${tr(T, 1)} kNm`, es));
  const Aoh = G.xo * G.yo, ph = 2 * (G.xo + G.yo), Ao = 0.85 * Aoh, v = V * 1e3 / (G.bw * d), t = T * 1e6 * ph / (1.7 * Aoh * Aoh), Vc = Math.min(...B.map(b => b.Vc)), fy = Math.min(m.fyk, 420), fyt = Math.min(m.fywd, 420);
  L.push(dayanim(A + '22.7.7.1', 'Kesme + burulma, kesit sınırı', Math.hypot(v, t), phi * (Vc * 1e3 / (G.bw * d) + 0.66 * m.kfc), 'MPa', { hesap: `√[(Vu/bw·d)² + (Tu·ph/1,7Aoh²)²], Aoh = ${tr(Aoh / 100, 0)} cm², ph = ${tr(ph, 0)} mm` }));
  const At = T * 1e6 / (phi * 2 * Ao * fyt);
  for (const b of B) { const vk = Math.max(0, b.V / phi - b.Vc) * 1e3 / (G.n * m.fywd * d); L.push(enAz(A + '9.5.4.3', `Etriyenin bir kolu, kesme + burulma${b.ad}`, G.Ao / b.s, At + vk, 'mm²/mm', { hesap: `At/s = Tu/(φ·2Ao·fyt) = ${tr(At, 3)}, θ = 45°; kesme payı ${tr(vk, 3)}` })); }
  const sb = Math.max(...B.map(b => b.s)); L.push(enAz(A + '9.6.4.2', 'En az etriye (Av + 2At)/s', G.n * G.Ao / sb, avMin, 'mm²/mm', { hesap: 'max(0,062√f\'c; 0,35)·bw/fyt' }), enCok(A + '9.7.6.3.3', 'Burulmada etriye aralığı', sb, Math.min(ph / 8, 300), 'mm', { hesap: 'min(ph/8; 300) mm' }));
  const Al = At * ph * fyt / fy, alt = 0.42 * m.kfc * Acp / fy, enA = Math.max(0, Math.min(alt - At * ph * fyt / fy, alt - 0.175 * G.bw / fyt * ph * fyt / fy)), q = Math.max(Al, enA);
  boyuna(L, A + '9.5.4.3', g, o, K, G, { Asl: q, bk: G.xo, hk: G.yo, hesap: `Aℓ = max(${tr(Al, 0)}; en az ${tr(enA, 0)}) mm²`, ara: 300, capMin: Math.max(0.042 * sb, 9.5), caphesap: 'max(0,042s; No. 10)', araMadde: A + '9.7.5' });
}

/* z: kesmenin iç kuvvet kolu; VRdc: donatısız kesme dayanımı; b.cot: sabit cotθ (DCH kritik bölge) */
export function burulmaEc(L, g, o, K, m, { B, V, d, z, VRdc, N, nu }) {
  const Tg = Math.abs(n0(g.Td)); if (!Tg) return; const E = 'EN 1992-1-1 ', G = govde(g, o), A = G.bw * G.h, u = 2 * (G.bw + G.h);
  if (g.bur === 'uygunluk') { L.push(bilgi(E + '6.3.1(2)', 'Burulma', `Uygunluk burulması (TEd = ${tr(Tg, 1)} kNm): taşıma gücünde hesaplanmaz; en az donatı ve aralık koşulları aranır`)); }
  const tef = Math.max(A / u, 2 * (G.pp + G.ce + G.c / 2)), bk = G.bw - tef, hk = G.h - tef, Ak = bk * hk, uk = 2 * (bk + hk), sb = Math.max(...B.map(b => b.s));
  if (g.bur !== 'uygunluk') {
    const Tc = 2 * Ak * tef * m.fctd / 1e6, et = Tg / Tc + V / VRdc, gerek = et > 1, sc = Math.max(0, N * 1e3 / A) / m.fcd, ac = sc <= 0.25 ? 1 + sc : sc <= 0.5 ? 1.25 : Math.max(0, 2.5 * (1 - sc));
    L.push(bilgi(E + '6.3.2(5)', 'Eğik çatlama', `TEd/TRd,c + VEd/VRd,c = ${tr(et, 2)} ${gerek ? '> 1: burulma donatısı hesaplandı' : '≤ 1: en az donatı yeterli'}`, { hesap: `TRd,c = 2Ak·tef·fctd = ${tr(Tc, 1)} kNm; tef = ${tr(tef, 0)} mm, Ak = ${tr(Ak / 100, 0)} cm²`, not: TABLA }));
    let Asl = 0, ec = 1;
    if (gerek) { for (const b of B) {
      const t1 = Tg * 1e6 / (2 * Ak * m.fywd), v1 = b.V * 1e3 / (G.n * z * m.fywd), c = b.cot || Math.min(2.5, Math.max(1, (t1 + v1) * b.s / G.Ao)), k = c + 1 / c, q = (Tg * 1e6 / (2 * nu * ac * m.fcd * Ak * tef) + b.V * 1e3 / (ac * G.bw * z * nu * m.fcd)) * k;
      L.push(enAz(E + '6.3.2', `Etriyenin bir kolu, kesme + burulma${b.ad}`, G.Ao / b.s, (t1 + v1) / c, 'mm²/mm', { hesap: `cotθ = ${tr(c, 2)}; burulma TEd/(2Ak·fywd·cotθ) = ${tr(t1 / c, 3)}, kesme payı ${tr(v1 / c, 3)}` }), dayanim(E + '6.3.2(4)', `Beton basınç çubuğu${b.ad}`, q, 1, '', { hesap: 'TEd/TRd,max + VEd/VRd,max ≤ 1' }));
      const a = Tg * 1e6 * uk * c / (2 * Ak * m.fyd); if (a > Asl) { Asl = a; ec = c; }
    } boyuna(L, E + '6.3.2(3)', g, o, K, G, { Asl, bk, hk, hesap: `ΣAsℓ = TEd·uk·cotθ/(2Ak·fyd) = ${tr(Asl, 0)} mm², cotθ = ${tr(ec, 2)}`, ara: 350, capMin: 8, araMadde: E + '9.2.3(4)' }); }
  }
  L.push(enCok(E + '9.2.3(3)', 'Burulmada etriye aralığı', sb, Math.min(u / 8, 0.75 * d, G.bw, G.h), 'mm', { hesap: 'min(u/8; 0,75d; en küçük kesit boyutu)' }));
}
