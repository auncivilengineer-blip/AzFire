/* Perde, EN 1992-1-1 (9.6, 6.1, 6.2) ve EN 1998-1 (DCM 5.4.3.4, DCH 5.5.3.4). Düz, L, U, T, I ve kutu kesit. */
import { malzeme, alan, kenet } from '../malzeme.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, n0, tr } from '../bicim.js';
import { altBul, perdeSurek } from '../sureklilik.js';
import { uret as uretDuz } from '../tipler/perde.js';
import { uret as uretKollu } from '../tipler/kperde.js';
import { duvar, tabani, mdUyari, mrYon, cYon, mEnb, nEnb, egilme } from '../tipler/duvar.js';
import { E2, E8, dch, dcm, dcl, nu1, vrdc, vrd, muFi, malzemeSat, cnom, sargiAlfa, duzlemDisi } from './ortak.js';

export function denetle(g, ayar, u, ctx) {
  const D = duvar(g, ayar, u), { o, cok, tek, yon, yk, k: kn, H: Hk, Hw } = D, m = malzeme(ayar), H = dch(ayar), M = dcm(ayar), Lo = dcl(ayar), L = [], cu = n0(g.cu), ce = n0(g.ce), cy = n0(g.cy), cd = n0(g.cd), se = n0(g.se) * 10, hs = D.hs, md = (h, x, l) => H ? E8 + h : M ? E8 + x : E2 + l;
  const N = nEnb(D, g), nud = N * 1e3 / (D.Ac * m.fcd), kr = !Lo && g.kritik, q0 = +ayar.q0 || (H ? 5.85 : 3.9), q = +ayar.q || q0;
  malzemeSat(L, m, ayar);
  for (const k of tek) {
    if (Lo) L.push(enAz(E2 + '9.6.1', 'Uzunluk / kalınlık' + k.ek, k.L / k.b, 4, ''));
    else L.push(enAz(E8 + '5.4.1.2.3', 'Perde kalınlığı' + k.ek, k.b * 10, Math.max(150, hs * 10 / 20), 'mm', { hesap: `max(150; hs/20 = ${tr(hs / 2, 0)}) mm` }), enAz(E8 + '5.1.2', 'Uzunluk / kalınlık' + k.ek, k.L / k.b, 4, ''));
  }
  if (!Lo) {
    const s = H ? 0.35 : 0.4;
    if (N > 0) L.push(enCok(md('5.5.3.4.1', '5.4.3.4.1'), 'Boyutsuz eksenel kuvvet νd', nud, s, '', { kim: 'N', lim: s * D.Ac * m.fcd / 1e3, hesap: `NEd/(Ac·fcd) = ${tr(N, 0)}·10³ / (${tr(D.Ac / 100, 0)}·10²·${tr(m.fcd, 1)})` }));
    else if (!yk.length) L.push(eksik(md('5.5.3.4.1', '5.4.3.4.1'), 'Boyutsuz eksenel kuvvet νd', 'Deprem birleşimindeki eksenel kuvvet girilmedi; νd denetlenmedi'));
    const uz = Math.max(...D.P.map(k => k.L)), n = Math.max(1, Math.round(Hw / Hk)), hcr = Math.min(Math.max(uz, Hw / 6), 2 * uz, n <= 6 ? hs : 2 * hs);
    L.push(bilgi(md('5.5.3.4.5', '5.4.3.4.2'), 'Kritik bölge yüksekliği hcr', `min(max(ℓw; hw/6); 2ℓw; ${n <= 6 ? 'hs' : '2hs'}) = ${tr(hcr, 0)} cm`));
  }
  /* Uç ve köşe bölgeleri */
  const TB = tabani(g, ayar, ctx, D, d => d.k), mrT = {}, oranT = q_ => { const e = q_.e; if (mrT[e]) return mrT[e]; const Md = TB.Md(e); return mrT[e] = Md > 0 ? { Md, Mr: Math.max(...mrYon(TB.D, TB.k, e, TB.N)) } : { Md: 0, Mr: 0 }; };
  const e1 = md('5.5.3.4.5', '5.4.3.4.2', '9.6.4'), gev = M && (nud <= 0.15 || nud <= 0.2 && +ayar.q > 0 && +ayar.q <= 0.85 * (+ayar.qEnb || 0)), bak = new Set();
  if (kr) for (const q_ of yon) for (const i of cok ? [0, 1] : [0]) {
    const z = q_.uc[i], k = z.k, ad = cok ? `, ${z.ad}` : '', bc = k.b * 10, b0 = z.B * 10 - ce, h0 = z.A * 10 - ce, lw = q_.Lw * 10, f = z.tip !== 'serbest', R = oranT(q_), anah = z.ad + q_.e + (f ? '' : Math.round(k.L)); if (bak.has(anah)) continue; bak.add(anah);
    if (f) { // 5.4.3.4.2(7): yeterli başlığın üzerinde sargılı uç bölgesi aranmaz. DCH'de bu muafiyet yok
      const B = q_.e === 'x' ? D.P.find(p => p.y && p.b === k.kar) || D.P.find(p => p.y) : D.P.find(p => !p.y), yeter = B.b >= hs / 15 && B.L >= hs / 5;
      if (yeter && !H) { L.push(bilgi(E8 + '5.4.3.4.2', 'Sargılı uç bölgesi' + ad, `Uçtaki dik perde bf = ${tr(B.b, 0)} cm ≥ hs/15 ve ℓf = ${tr(B.L, 0)} cm ≥ hs/5: bu uçta sargılı bölge aranmaz`)); continue; }
    }
    const wv = k.roD * m.fyd / m.fcd, hac = (z.kon.length * alan(ce) * b0 + 2 * alan(ce) * h0) / (se * b0 * h0), om = hac * m.fywd / m.fcd, al = sargiAlfa([...z.dizi, ...z.dizi, z.en, z.en], b0, h0, se), ecc = 0.0035 + 0.1 * al * om;
    // 5.4.3.4.2(5): kollu perdenin serbest ucunda νd, basınç bölgesinin genişliğine (gövde) göre; çekme başlığı ekseni derinleştirirse o
    const cN = cok ? Math.min(cYon(kn, q_.e, i, N), lw) : 0, nuu = f || !cok ? nud : Math.max(nud, N * 1e3 / (lw * q_.P.reduce((t, p) => t + p.b * 10, 0) * m.fcd)), nw = Math.max(Math.max(0, nuu) + wv, f ? 0 : cN / lw);
    const xu = f ? cN * bc / b0 : Math.min(nw * lw * bc / b0, lw), lcS = xu * (1 - 0.0035 / ecc), lc = Math.max(lcS, 0.15 * lw, 1.5 * bc);
    L.push(enAz(e1, 'Uç bölgesi boyu' + ad, z.boy * 10, lc, 'mm', { hesap: `max(xu(1 − εcu2/εcu2,c) = ${tr(lcS, 0)}; 0,15ℓw; 1,5bw) mm, xu = ${tr(xu, 0)} mm` }));
    const dar = Math.min(z.boy, lc / 10) <= Math.max(2 * k.b, 0.2 * q_.Lw); L.push(enAz(E8 + '5.4.3.4.2', 'Uç bölgesi kalınlığı' + ad, bc, Math.max(200, hs * 10 / (dar ? 15 : 10)), 'mm', { hesap: `max(200; hs/${dar ? 15 : 10}) mm${dar ? '' : '; lc > max(2bw; 0,2ℓw)'}` }));
    L.push(enAz(e1, 'Uç bölgesi donatı oranı' + ad, z.ro * 100, 0.5, '%'), enCok(E2 + '9.6.2', 'Uç bölgesi donatı oranı' + ad, z.ro * 100, 4, '%'));
    if (gev) { L.push(bilgi(E8 + '5.4.3.4.2', 'Sargı donatısı' + ad, `νd = ${tr(nud, 2)}: uç etriyesi yalnız EN 1992-1-1’e göre belirlenebilir`)); continue; }
    const s1 = H ? Math.min(b0 / 3, 125, 6 * cu) : Math.min(b0 / 2, 175, 8 * cu), R1 = R.Mr > 0 ? Math.min(1, R.Md / R.Mr) : 1, mu = muFi(ayar, m, R1), ger = 30 * mu * nw * (m.fyd / m.Es) * bc / b0 - 0.035;
    L.push(enCok(e1, 'Etriye aralığı' + ad, se, s1, 'mm', { hesap: H ? `min(b0/3 = ${tr(b0 / 3, 0)}; 125; 6dbL = ${6 * cu}) mm` : `min(b0/2 = ${tr(b0 / 2, 0)}; 175; 8dbL = ${8 * cu}) mm` }));
    L.push(enCok(e1, 'Tutulan çubuk aralığı' + ad, z.ara, H ? 150 : 200, 'mm'));
    L.push(enAz(e1, 'Mekanik sargı oranı ωwd' + ad, om, H ? 0.12 : 0.08, '', { hesap: `Etriye hacmi / çekirdek hacmi·fywd/fcd = ${tr(hac, 4)}·${tr(m.fywd, 0)}/${tr(m.fcd, 1)}` }));
    L.push(enAz(e1, 'Sargı etkinliği α·ωwd' + ad, al * om, Math.max(0, ger), '', { oran: al * om > 0 ? Math.max(0, ger) / (al * om) : Infinity, hesap: `30·μφ(νd + ωv)·εsy,d·bc/b0 − 0,035; μφ = ${tr(mu, 1)} (q0·MEd/MRd, MEd/MRd = ${tr(R1, 2)})${+ayar.q0 ? '' : ', q0 deprem sayfasından gelmedi, çerçeve değeri alındı'}, νd = ${tr(nuu, 2)}, ωv = ${tr(wv, 2)}${nw > Math.max(0, nuu) + wv + 1e-6 ? `, tarafsız eksenden νd + ωv = ${tr(nw, 2)}` : ''}, α = ${tr(al, 2)}` }));
  } else {
    if (H) L.push(bilgi(E8 + '5.5.3.4.5', 'Uç bölgesi', 'Kritik bölgenin üstündeki ilk katta sargı donatısının en az yarısı sürer'));
    for (const k of tek) for (const z of k.blg.filter((p, n) => k.blg.findIndex(r => r.tip === p.tip) === n)) {
      const ad = cok ? ', ' + z.ad : ''; L.push(enCok(E2 + '9.6.2', 'Uç bölgesi donatı oranı' + ad, z.ro * 100, 4, '%'));
      if (!Lo && z.ro < 0.005) L.push(uyari(E8 + '5.4.3.4.2', 'Uç bölgesi donatı oranı' + ad, `%${tr(z.ro * 100, 2)}: depremli durumda beton kısalmasının 0,002’yi geçtiği yerlerde en az %0,5 düşey donatı gerekir`));
      if (z.ro > 0.02) L.push(enCok(E2 + '9.6.4', 'Etriye aralığı' + ad, se, Math.min(20 * cu, k.b * 10, 400), 'mm', { hesap: 'ρ > %2: kolon etriyesi gibi, min(20φ; b; 400) mm' }));
    }
  }
  L.push(enAz(H ? E8 + '5.5.3.4.5' : E2 + '9.5.3', 'Etriye çapı', ce, Math.max(6, cu / 4, H ? 0.4 * cu * Math.sqrt(m.fyd / m.fywd) : 0), 'mm', { hesap: H ? 'max(6; 0,4·dbL·√(fydL/fydw)) mm' : 'max(6; φ/4) mm' }));
  if (!o.manson) L.push(enAz(E2 + '8.7.3', 'Bindirme boyu, uç bölgesi', o.l0u, Math.max(1.5 * kenet(cu, ayar), 1.5 * cu, 20), 'cm', { hesap: `α6·ℓb,rqd = 1,5·${tr(kenet(cu, ayar) * 10, 0)} mm` }), enCok(E2 + '9.6.2', 'Bindirmede uç bölgesi donatı oranı', 2 * Math.max(...tek.flatMap(k => k.blg.map(z => z.ro))) * 100, 8, '%'));
  else L.push(bilgi(E8 + '5.6.3', 'Manşonlu ek', 'Manşon, seçilen süneklik sınıfına uygun deneylerle belgelenmiş olmalı'));
  if (kr && !o.manson) L.push(enCok(E8 + '5.6.3', 'Bindirme boyunca etriye aralığı', se, Math.min(...tek.map(k => k.b * 10 / 4), 100), 'mm', { hesap: 'min(h/4; 100) mm' }), enAz(E8 + '5.6.3', 'Bindirmede etriye kolu alanı', alan(ce), se * cu / 50 * m.fyd / m.fywd, 'mm²', { hesap: 'Ast = s·(dbL/50)·fyld/fywd' }));
  if (tek.some(k => k.gx.length)) L.push(enAz(E2 + '8.7.3', 'Bindirme boyu, gövde', o.l0d, Math.max(1.5 * kenet(cd, ayar), 1.5 * cd, 20), 'cm', { hesap: `α6·ℓb,rqd = 1,5·${tr(kenet(cd, ayar) * 10, 0)} mm` }));
  if (o.ht) { const cm = Math.max(cu, cd), lb = kenet(cm, ayar); L.push(enAz(E2 + '8.4', 'Filizin temeldeki kenetlenmesi', o.ht - 5 + Math.max(1.6 * cm, 30), lb, 'cm', { hesap: `Ø${cm}, ℓb,rqd = ${tr(lb * 10, 0)} mm, gönye dahil` })); }
  const altE = altBul(g, ctx, cok ? 'kperde' : 'perde'), uret = cok ? uretKollu : uretDuz;
  L.push(...perdeSurek(g, o, ctx, { alt: altE, a: altE && uret(altE.g, ayar).ozet, parca: cok, kur: { ek: E2 + '8.7.2', don: E8 + '5.4.2.4', boy: E8 + '5.1.2', taban: E8 + '5.5.2.4.1', ara: (l0, c) => Math.min(0.4 * c, 5), araYaz: 'min(4φ; 50 mm)' } }));
  /* Gövde */
  for (const k of tek) {
    const rT = k.As / (k.L * k.b * 100), rd = k.roD || rT, mv = H ? E8 + '5.5.3.4.5' : E2 + '9.6.2', mh = H ? E8 + '5.5.3.4.5' : E2 + '9.6.3', b = k.b * 10;
    L.push(enAz(mv, 'Gövde düşey donatı oranı' + k.ek, (H ? rd : rT) * 100, 0.2, '%', { hesap: H ? '' : 'As,v ≥ 0,002Ac, bütün parça' }), enCok(mv, 'Gövde düşey aralığı' + k.ek, n0(g.sd) * 10, H ? Math.min(250, 25 * cd) : Math.min(3 * b, 400), 'mm', { hesap: H ? 'min(250; 25φ) mm' : 'min(3b; 400) mm' }));
    L.push(enAz(mh, 'Gövde yatay donatı oranı' + k.ek, k.roY * 100, (H ? 0.002 : Math.max(0.25 * rd, 0.001)) * 100, '%', { hesap: H ? '' : 'max(0,25As,v; 0,001Ac)' }), enCok(mh, 'Gövde yatay aralığı' + k.ek, n0(g.sy) * 10, H ? Math.min(250, 25 * cy) : 400, 'mm', { hesap: H ? 'min(250; 25φ) mm' : '' }));
    if (H) L.push(enAz(mv, 'Gövde çubuğu çapı' + k.ek, Math.min(cd, cy), 8, 'mm'), enCok(mv, 'Gövde çubuğu çapı' + k.ek, Math.max(cd, cy), b / 8, 'mm', { hesap: 'bwo/8' }));
  }
  if (H && tek.some(k => k.gx.length)) L.push(enAz(E8 + '5.5.3.4.5', 'Gövde çirozu', n0(g.cm2), 4, 'adet/m²', { hesap: 'İki yüzdeki hasır yaklaşık 50 cm arayla bağlanır' }));
  const lbY = kenet(cy, ayar);
  if (cok && o.bas) L.push(enAz(E2 + '8.4', 'Yatay donatının başlıkta kenetlenmesi', o.basKan.boy, lbY, 'cm', { hesap: `Başlık içinde ${tr(o.K[1].b - n0(g.pp), 1)} cm düz, kalanı gönye; ℓb,rqd` }));
  else if (cok) L.push(enAz(E2 + '8.7.3', 'Köşede yatay donatı bindirmesi', o.koseBoy, o.l0y, 'cm', { hesap: 'Dış yüz çubuğu köşeyi döner; α6·ℓb,rqd' }));
  L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü', n0(g.pp) * 10, cnom(Math.max(ce, cy)), 'mm', { not: 'XC1, S4, Δcdev = 10 mm; ağır çevre sınıfında artar' }));
  if (cok) for (const q_ of yon) {
    const dig = yon.find(x => x !== q_), ara = q_.P.length > 1 ? (q_.e === 'x' ? n0(g.Lk) - 2 * n0(g.bg) : n0(g.Lg) - 2 * n0(g.bk)) / 2 : Infinity, sinir = Math.min(ara, 0.25 * Hw), en = Math.max(...dig.P.map(k => { const b = o.bas && k.y ? (k.L - k.kar) / 2 : k.L - k.kar; return k.uc.every(t => t === 'kose') ? b / 2 : b; }));
    if (en > sinir + 0.05) L.push(uyari(Lo ? E2 + '5.3.2.1' : E8 + '5.4.3.4.1', 'Etkili başlık genişliği' + q_.ad, `Başlık çıkıntısı ${tr(en, 0)} cm > min(komşu gövdeye uzaklığın yarısı; 0,25hw) = ${tr(sinir, 0)} cm. Hesapta bütün kesit kullanıldı; başlık ucundaki donatı eğilmeye tam katılmayabilir`));
  }
  if (!yk.length) { L.push(eksik(E2 + '6.1', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; dayanım denetlenmedi')); return { liste: L, kapasite: { kesit: kn, egri: {}, noktalar: [] } }; }
  /* Eğilme + eksenel */
  const { P, en } = egilme(D, kn);
  if (!Lo && !g.kritik) L.push(bilgi(E8 + '5.4.2.4', 'Tasarım momenti', 'İnce uzun perdede moment, çözüm diyagramının çekme kayması kadar ötelenmiş doğrusal zarfından okunur'));
  L.push(dayanim(E2 + '6.1', cok ? 'Eksenel kuvvet + iki eksenli eğilme' : 'Eksenel kuvvet + eğilme', en.M, en.Mr, 'kNm', { hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN${cok ? `, Mx = ${tr(en.Mx, 0)}, My = ${tr(en.My, 0)} kNm` : ''}; gövde donatısı da hesaba katıldı` }));
  /* Düzlem dışı ikinci mertebe */
  const Nb = Math.max(0, n0(g.Ndm), ...yk.map(y => y.N));
  if (Nb > 0) for (const k of tek) {
    const bas = o.bas && k.y, ns = k.uc.filter(t => t === 'kose').length, r = duzlemDisi(m, { b: k.b * 10, L: (bas ? (k.L - k.kar) / 2 : k.L - ns * k.kar) * 10, hs: hs * 10, As: (k.roD || k.As / (k.L * k.b * 100)) * k.b * 1e4, dp: n0(g.pp) * 10 + cy + cd / 2, N: Nb * k.b * 1e4 / D.Ac, kenar: bas ? 1 : ns });
    const e = `ℓ0 = β·hs = ${tr(r.be, 2)}·${tr(hs, 0)} cm, n = ${tr(r.n, 2)}, φef = 1,5`, not = 'Eksenel kuvvet kesite düzgün yayılmış alındı; düzlem dışı birinci mertebe momenti varsa ayrıca değerlendirin';
    if (r.lam <= r.lim) L.push(enCok(E2 + '5.8.3.1', 'Düzlem dışı narinlik λ' + k.ek, r.lam, Math.min(r.lim, 999), '', { hesap: 'λlim = 20·A·B·C/√n; ' + e, not }));
    else L.push(dayanim(E2 + '5.8.8', 'Düzlem dışı ikinci mertebe' + k.ek, r.M, r.Mr, 'kNm/m', { hesap: `λ = ${tr(r.lam, 1)} > λlim = ${tr(r.lim, 1)}; ${e}; N = ${tr(Nb * k.b * 1e4 / D.Ac, 0)} kN/m, ei + e2 = ${tr(r.ei, 0)} + ${tr(r.e2, 0)} mm`, not }));
  }
  /* Kesme */
  if (H && TB.yok) L.push(uyari(E8 + '5.5.2.4.1', 'Perdenin taban kesiti', 'Seçilen taban perdesi projede yok ya da yükü girilmemiş; MRd/MEd bu kesitten alındı'));
  else if (H && TB.kendi && !g.kritik) L.push(uyari(E8 + '5.5.2.4.1', 'Perdenin taban kesiti', 'Üst kat perdesinde MRd/MEd oranı tabandan alınır. Aynı perdenin en alt katını seçin; şimdi bu kesitin oranı kullanıldı'));
  const kesme = [], sy = Hk * 10 / Math.ceil(Hk / (n0(g.sy) || 25) - 1e-9), Asw = 2 * alan(cy);
  for (const q_ of yon) {
    const V = Math.max(...yk.map(y => Math.abs(y['V' + q_.e]))); if (!(V > 0)) { L.push(eksik(E2 + '6.2', 'Kesme dayanımı' + q_.ad, 'Kesme kuvveti girilmedi; kesme denetlenmedi')); continue; }
    let VE = V, ac = `VEd = ${tr(V, 0)} kN`; const lw = q_.Lw * 10, Mx = mEnb(yk, q_.e), dusN = Math.min(...(D.E.length ? D.E : yk).map(y => y.N)), cek = dusN < 0;
    if (M) { VE = 1.5 * V; ac = `VEd = 1,5·${tr(V, 0)} = ${tr(VE, 0)} kN (5.4.2.4)`; }
    else if (H) {
      mdUyari(L, E8 + '5.5.2.4.1', g, D, TB, q_); const R = oranT(q_), c = R.Md > 0 ? 1.2 * R.Mr / R.Md : 1.2;
      if (q_.narin) { const T1 = +ayar.T1 || 0, TC = +ayar.TC || 0, se_ = +ayar.seO || (T1 && TC && T1 > TC ? T1 / TC : 1), ep = Math.min(q, Math.max(1.5, q * Math.sqrt(Math.pow(c / q, 2) + 0.1 * se_ * se_))); VE = ep * V; ac = `VEd = ε·V = ${tr(ep, 2)}·${tr(V, 0)} = ${tr(VE, 0)} kN; γRd·MRd/MEd = ${tr(c, 2)}, q = ${tr(q, 2)}${T1 && TC ? '' : ' (T1 ve TC deprem sayfasından gelmedi)'}`; }
      else { VE = Math.min(c, q) * V; VE = Math.max(VE, V); ac = `hw/ℓw ≤ 2: VEd = min(γRd·MRd/MEd; q)·V = ${tr(VE, 0)} kN (5.5.2.4.2)`; }
    }
    // Aynı yöndeki parçaların dayanımı toplanır; z = 0,8ℓw (EN 1998-1 5.5.3.4.2)
    const Ncr = Math.max(0, dusN), tani = q_.P.map(k => { const z = 0.8 * k.L * 10; return { k, z, r: vrd(m, k.b * 10, z, Asw, sy, { cot: H ? 1 : undefined, N: Nb, Ac: D.Ac, tavan: 1 }) }; }), as = Mx / (V * lw / 1e3);
    let Vr, yaz, ust;
    if (H) {
      ust = tani.reduce((t, x) => t + x.r.ust, 0) * (g.kritik ? 0.4 : 1);
      if (as >= 2) { Vr = tani.reduce((t, x) => t + x.r.s, 0); yaz = `αs = ${tr(as, 2)} ≥ 2: VRd,s = ρh·bwo·z·fywd, θ = 45°`; }
      else { Vr = tani.reduce((t, x) => t + (g.kritik && cek ? 0 : vrdc(m, x.k.b * 10, x.z, { Asl: x.k.As / 2, N: Ncr * x.k.L * x.k.b * 100 / D.Ac, Ac: x.k.L * x.k.b * 100 })) + 0.75 * x.k.roY * m.fywd * x.k.b * 10 * Math.max(as, 0) * x.k.L * 10 / 1e3, 0); yaz = `αs = ${tr(as, 2)} < 2: VRd,c + 0,75ρh·fyd,h·bwo·αs·ℓw`; }
      const md_ = E8 + '5.5.3.4.3', rvT = q_.P.reduce((t, k) => t + (k.roD || k.As / (k.L * k.b * 100)) * m.fyd * k.b * 10 * 0.8 * k.L * 10, 0) / 1e3, rhT = tani.reduce((t, x) => t + x.k.roY * m.fywd * x.k.b * 10 * x.z, 0) / 1e3;
      L.push(dayanim(md_, 'Kesme dayanımı' + q_.ad, VE, Vr, 'kN', { hesap: `${ac}; ${yaz}` }), dayanim(E8 + '5.5.3.4.2', 'Gövde ezilmesi VRd,max' + q_.ad, VE, ust, 'kN', { hesap: `z = 0,8ℓw, tanθ = 1${g.kritik ? '; kritik bölgede %40’ı' : ''}` }));
      if (as < 2) L.push(enCok(md_, 'Yatay donatı ≤ düşey donatı + eksenel' + q_.ad, rhT, rvT + Math.max(0, dusN) * q_.Acv / D.Ac, 'kN', { hesap: 'ρh·fyd,h·bwo·z ≤ ρv·fyd,v·bwo·z + min NEd' }));
    } else {
      Vr = tani.reduce((t, x) => t + x.r.V, 0); ust = tani.reduce((t, x) => t + x.r.ust, 0);
      L.push(dayanim(E2 + '6.2.3', 'Kesme dayanımı' + q_.ad, VE, Vr, 'kN', { hesap: `${ac}; min(VRd,s; VRd,max), z = 0,8ℓw, cotθ = ${tr(tani[0].r.cot, 2)}` }), dayanim(E2 + '6.2.3', 'Gövde ezilmesi VRd,max' + q_.ad, VE, ust, 'kN', { hesap: 'θ = 45° üst sınırı' }));
    }
    /* Yatay derz */
    const As0 = q_.P.reduce((t, k) => t + (H && g.kritik ? k.gx.length * 2 * alan(cd) : k.As), 0), bz = q_.P.reduce((t, k) => t + k.b * 10 * 0.8 * k.L * 10, 0); let sur = null;
    for (const y of yk) {
      const v = VE * Math.abs(y['V' + q_.e]) / V; if (!v) continue; let Vs;
      if (H && g.kritik) { // 5.5.3.4.4
        const Nq = y.N * q_.Acv / D.Ac, Me = Math.abs(y['M' + q_.e]), lwT = q_.Acv / (q_.ana.b * 10), x = Math.min(1, Math.max(0, cYon(kn, q_.e, 0, y.N)) / lw), eta = nu1(m), Vdd = Math.min(1.3 * As0 * Math.sqrt(m.fcd * m.fyd), 0.25 * m.fyd * As0) / 1e3, Vfd = Math.max(0, Math.min(0.7 * ((As0 * m.fyd / 1e3 + Nq) * x + Me * 1e3 / (0.8 * lw)), 0.5 * eta * m.fcd * x * lwT * q_.ana.b * 10 / 1e3)); Vs = Vdd + Vfd;
      } else Vs = Math.max(0, Math.min((y.N < 0 ? 0 : 0.2 * m.fctd) + 0.7 * y.N * 1e3 / D.Ac + 0.7 * As0 / q_.Acv * m.fyd, 0.5 * nu1(m) * m.fcd)) * bz / 1e3;
      if (!sur || v / Vs > sur.v / sur.Vs) sur = { v, Vs, ad: y.ad };
    }
    L.push(dayanim(H && g.kritik ? E8 + '5.5.3.4.4' : E2 + '6.2.5', 'Kesme sürtünmesi, yatay derz' + q_.ad, sur.v, sur.Vs, 'kN', { hesap: `${H && g.kritik ? 'Vdd + Vfd, μf = 0,7; yalnız gövdenin düşey çubukları sayıldı, çapraz donatı yok' : '(c·fctd + μσn + ρμfyd)·b·z, pürüzlü yüzey: c = 0,40/2, μ = 0,7'}; ${sur.ad}` }));
    if (H && Hw / q_.Lw <= 2) L.push(n0(g.Hw) ? sart(E8 + '5.5.3.4.4', 'Bodur perdede çapraz donatı' + q_.ad, false, `hw/ℓw = ${tr(Hw / q_.Lw, 2)} ≤ 2: kayma kuvvetinin ${g.kritik ? 'yarısını' : 'dörtte birini'} çapraz donatı karşılamalı. AzFire çapraz donatı çizmez; perdeyi ayrıca tasarlayın ya da DCM seçin`) : eksik(E8 + '5.5.3.4.4', 'Bodur perdede çapraz donatı' + q_.ad, 'Perdenin toplam yüksekliği girilmedi; hw/ℓw ≤ 2 ise çapraz donatı gerekir'));
    kesme.push({ yon: q_.e, Ve: VE, Vr: Math.min(Vr, ust) });
  }
  if (H) { // 5.5.3.4.5(16)
    const sN = Math.min(...(D.E.length ? D.E : yk).map(y => y.N)) * 1e3 / D.Ac, r = Math.max(0.0025, (1.3 * m.fctd - sN) / (m.fyd * (1 + 1.5 * Math.sqrt(m.fcd / m.fyd))));
    L.push(enAz(E8 + '5.5.3.4.5', 'Derzden geçen düşey donatı oranı', kn.As / D.Ac * 100, r * 100, '%', { hesap: 'max((1,3fctd − NEd/Aw)/(fyd(1 + 1,5√(fcd/fyd))); 0,0025)' }));
  }
  if (cok) { P.kesme = kesme; L.push(bilgi(E8 + '5.4.3.4.1', 'Burulma ve parçaların kesme payı', `Burulma momenti denetlenmez${yon[1].P.length > 1 ? '; aynı yöndeki parçalara kesme alanlarıyla orantılı dağıtılır. Bir parçanın payı çözümde daha büyükse V değerini ona göre artırın' : ''}`)); }
  else if (kesme.length) { P.Ve = kesme[0].Ve; P.Vr = kesme[0].Vr; }
  if (!Lo && yon.some(q => q.narin)) L.push(bilgi(E8 + '5.4.2.4(8)', 'Perde–çerçeve sisteminde kesme zarfı', 'İkili sistemdeki narin perdede üst katların kesmesi Şekil 5.4’teki zarftan küçük alınmaz; V değerlerini bu zarfa göre girin'));
  if (g.bagK) L.push(bilgi(E8 + '5.5.3.5', 'Bağ kirişleri', 'Boşluklu perdenin bağ kirişleri bu programda denetlenmez'));
  if (Math.max(...D.P.map(k => k.L)) > n0(ayar.stokBoy || 1200)) L.push(uyari(E2 + '8.7.2', 'Yatay donatı eki', 'Çubuk boyu yetmiyor; bindirme α6·ℓb,rqd ve şaşırtmalı'));
  return { liste: L, kapasite: P };
}
