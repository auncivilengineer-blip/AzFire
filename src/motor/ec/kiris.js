/* Kiriş: EN 1992-1-1 6.1, 6.2, 7.4, 8, 9.2 ve EN 1998-1 5.4.1.2.1, 5.4.2.2, 5.4.3.1, 5.5.1.2.1, 5.5.2.1, 5.5.3.1, 5.6 */
import { ADET } from '../../dil.js';
import { enBuyukAra, alan, kenet, malzeme, n0, tr } from '../tipler/ortak.js';
import { kapasite, ustEk, PK } from '../tipler/kiris.js';
import { enAz, enCok, dayanim, sart, uyari, bilgi, eksik } from '../bicim.js';
import { kirisSehim, kirisEksik, kirisYeter } from '../sehim.js';
import { burulmaEc, burulmaEksik } from '../burulma.js';
import { E2, E8, dch, dcm, dcl, nu1, vrdc, vrd, roWmin, asMin, muFi, malzemeSat, cnom, netAra, sinirLd } from './ortak.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), H = dch(ayar), M = dcm(ayar), Lw = dcl(ayar), L = [], K = kapasite(g, ayar, u), md = (h, m_, l) => H ? E8 + h : M ? E8 + m_ : E2 + l;
  const bw = n0(g.bw), h = n0(g.h), ln = o.ln, ce = n0(g.ce), sc = n0(g.sc), so = n0(g.so), pp = n0(g.pp), Ac = bw * h * 100, bwm = bw * 10, hm = h * 10, ms = n0(g.ms), mdr = n0(g.md), N = n0(g.Nd), gR = H ? 1.2 : 1;
  malzemeSat(L, m, ayar);
  if (H) L.push(enAz(E8 + '5.5.1.2.1', 'Gövde genişliği', bwm, 200, 'mm'), enCok(E8 + '5.5.1.2.1', 'Gövde yüksekliği / genişliği', h / bw, 3.5, '', { hesap: 'EN 1992-1-1 5.40b' }));
  if (!Lw && n0(g.bkol)) L.push(enCok(E8 + '5.4.1.2.1', 'Gövde genişliği', bw, Math.min(n0(g.bkol) + h, 2 * n0(g.bkol)), 'cm', { hesap: 'min(bc + hw; 2bc)' }));
  if (!Lw && N) L.push(dayanim(E8 + '5.1.2', 'Eksenel basınç', N, 0.1 * Ac * m.fcd / 1e3, 'kN', { hesap: '0,1·Ac·fcd', not: 'Aşılırsa eleman kolon olarak donatılır' }));
  if (ln < 3 * h) L.push(uyari(E2 + '5.3.1', 'Derin kiriş', 'Açıklık < 3h: derin kiriş kuralları (çubuk modeli) gerekir, burada denetlenmiyor'));
  if (h >= 100) { const Ag = 2 * o.ngy * alan(n0(g.cg)); L.push(enAz(E2 + '7.3.3', 'Gövde donatısı alanı', Ag, 0.4 * 0.5 * m.fctm * bwm * hm / 2 / m.fyk, 'mm²', { hesap: 'h ≥ 1000 mm: 7.3.2(2), k = 0,5, σs = fyk' })); }
  /* Boyuna donatı */
  const ca = n0(g.ca), caps = [g.ca, g.cu, ...(n0(g.nis) + n0(g.nid) ? [g.ci] : []), ...(n0(g.nia) ? [g.cia] : [])].map(n0), fmin = Math.min(...caps), Asl = l => l.reduce((t, c) => t + alan(c.cap), 0), altS = Asl(o.cub.alt), ustS = Asl(o.cub.ust), rT = 0.5 * m.fctm / m.fyk;
  if (H) {
    L.push(enAz(E8 + '5.5.3.1.3', 'Altta sürekli çubuk, φ ≥ 14', ca >= 14 ? Math.round(n0(g.na)) : 0, 2, ADET), enAz(E8 + '5.5.3.1.3', 'Üstte sürekli çubuk, φ ≥ 14', n0(g.cu) >= 14 ? Math.round(n0(g.nu)) : 0, 2, ADET));
    L.push(enAz(E8 + '5.5.3.1.3', 'Sürekli üst donatı', ustS, Math.max(K.solN.As, K.sagN.As) / 4, 'mm²', { hesap: 'büyük mesnet üst donatısının 1/4’ü' }));
  }
  for (const [ad, x, mes] of [['Sol mesnet', K.solN, 1], ['Açıklık', K.acP, 0], ['Sağ mesnet', K.sagN, 1]]) {
    const ro = x.As / (bwm * x.d), bf = (mes ? bw : o.bT) * 10;
    L.push(enAz(E2 + '9.2.1.1', ad + ' çekme donatısı', x.As, asMin(m, bwm, x.d), 'mm²', { hesap: 'max(0,26·fctm/fyk; 0,0013)·bt·d' }), enCok(E2 + '9.2.1.1', ad + ' çekme donatısı oranı', x.As / Ac * 100, 4, '%'));
    if (!Lw) {
      L.push(enAz(E8 + '5.4.3.1.2', ad + ' en az donatı oranı ρmin', ro * 100, rT * 100, '%', { hesap: '0,5·fctm/fyk' }));
      if (mes) {
        const mu = muFi(ayar, m), r1 = x.As / (bf * x.d), r2 = x.Asb / (bf * x.d), rm = r2 + 0.0018 / (mu * m.fyd / m.Es) * m.fcd / m.fyd;
        L.push(enAz(md('5.5.3.1.3', '5.4.3.1.2'), ad + ' alt/üst donatı', x.Asb / x.As, 0.5, '', { hesap: 'Basınç bölgesinde çekme donatısının en az yarısı' }));
        L.push(enCok(md('5.5.3.1.3', '5.4.3.1.2'), ad + ' en çok donatı oranı ρmax', r1 * 100, rm * 100, '%', { hesap: `ρ′ + 0,0018·fcd/(μφ·εsy,d·fyd); μφ = ${tr(mu, 1)}${+ayar.q0 ? '' : ' (q0 deprem sayfasından gelmedi, çerçeve değeri alındı)'}, ρ′ = %${tr(r2 * 100, 2)}`, not: 'Çekme bölgesindeki döşeme donatısı varsa elle eklenmeli' }));
      }
    }
  }
  if (!Lw) L.push(enAz(E8 + '5.4.3.1.2', 'Her kesitte sürekli donatı oranı', Math.min(altS, ustS) / (bwm * K.acP.d) * 100, rT * 100, '%', { hesap: '0,5·fctm/fyk, kiriş boyunca altta ve üstte' }));
  // Kenetlenme
  const ic = c => H ? 0.5 * c : 0;
  const kd = (ad, c, mes, ust, kir, uc) => {
    const lb = kenet(c, ayar, ust && o.ust) + (kir ? 0 : ic(c)), a = mes - (kir ? pp + ce / 10 : PK);
    if (a >= Math.max(lb, 0.5 * c)) L.push(sart(E2 + '8.4', ad + ' kenetlenmesi', true, `Mesnet içinde ${tr(a, 0)} cm, düz kenetlenme yeterli (ℓbd = ${tr(lb, 0)} cm)`));
    else L.push(enAz(E2 + '8.4', ad + ' kenetlenmesi, a + b', a + uc.kanca, lb, 'cm', { hesap: `ℓbd = ${tr(lb, 1)} cm (α = 1)${H && !kir ? '; DCH: kolon yüzünden 5dbL içeriden ölçülür (5.6.1)' : ''}; a = ${tr(a, 0)} cm yatay, b = ${tr(uc.kanca, 0)} cm gönye` }));
  };
  const sUst = Math.max(n0(g.cu), n0(g.nis) ? n0(g.ci) : 0), dUst = Math.max(n0(g.cu), n0(g.nid) ? n0(g.ci) : 0);
  const kU = (c, mes, kir) => { const lb = kenet(c, ayar, o.ust) + (kir ? 0 : ic(c)), a = mes - (kir ? pp + ce / 10 : PK); return { kanca: Math.ceil(Math.max(1.2 * c, lb - a) - 1e-9) }; };
  if (o.solK) { kd('Sol üst donatı', sUst, ms, true, o.solB, kU(sUst, ms, o.solB)); kd('Sol alt donatı', ca, ms, false, o.solB, o.aS); }
  if (o.sagK) { kd('Sağ üst donatı', dUst, mdr, true, o.sagB, kU(dUst, mdr, o.sagB)); kd('Sağ alt donatı', ca, mdr, false, o.sagB, o.aD); }
  if (!Lw) for (const [ad, k, kir, mes, c, x] of [['Sol', o.solK, o.solB, ms, Math.max(sUst, ca), K.solN], ['Sağ', o.sagK, o.sagB, mdr, Math.max(dUst, ca), K.sagN]]) if (!kir) {
    // 5.6.2.2: kolonun νd'si bilinmediğinden 0 alınır (güvenli taraf)
    const mu = muFi(ayar, m), r2 = x.Asb / (bwm * x.d), rm = r2 + 0.0018 / (mu * m.fyd / m.Es) * m.fcd / m.fyd, t = 7.5 * m.fctm / (gR * m.fyd) / (k ? 1 : 1 + 0.75 * (H ? 1 : 2 / 3) * r2 / rm), sn = t * mes * 10, e = { hesap: `hc·7,5·fctm/(γRd·fyd)${k ? '' : '/(1 + 0,75kD·ρ′/ρmax)'}, hc = ${tr(mes, 0)} cm, kolonda νd = 0 alındı` };
    L.push(k && c > sn ? uyari(E8 + '5.6.2.2', ad + ' düğümde çubuk çapı', `Ø${c} > ${tr(sn, 1)} mm; gönyenin içine sıkı enine donatı konmalı ve gönye 10dbL’den kısa olmamalı`, e) : enCok(E8 + '5.6.2.2', ad + ' düğümde çubuk çapı', c, sn, 'mm', e));
  }
  for (const [ad, kir, x] of [['Sol', o.solB, K.solN], ['Sağ', o.sagB, K.sagN]]) if (kir && n0(g.Mac)) L.push(enAz(E2 + '9.2.1.2', ad + ' uçta en az mesnet momenti dayanımı', x.Mr, 0.15 * Math.abs(n0(g.Mac)), 'kNm', { hesap: '0,15·MEd,açıklık' }));
  // Yüzdeki tam gerilme için ℓbd + kaydırma boyu al = z·cotθ/2
  const dn = Math.min(K.solN.d, K.sagN.d), dm = Math.min(dn, K.acP.d), Asw = (+g.kol || 2) * alan(ce), sS = Lw ? so : sc, R1 = vrd(m, bwm, 0.9 * dm, Asw, sS * 10, { cot: H ? 1 : undefined, N, Ac }), R2 = vrd(m, bwm, 0.9 * dm, Asw, so * 10, { N, Ac });
  if (n0(g.nis) + n0(g.nid)) { const lbU = kenet(n0(g.ci), ayar, o.ust), al = 0.45 * dm * R2.cot / 10; L.push(enAz(E2 + '9.2.1.3', 'Mesnet ilavesinin açıklıktaki boyu', o.uz, lbU + al, 'cm', { hesap: `Yüzde tam gerilme için ℓbd ${tr(lbU, 0)} + aℓ ${tr(al, 0)} cm (z·cotθ/2)` })); }
  const sar = Lw ? 0 : o.ls, ekB = ustEk(L, g, o, { madde: E2 + '8.7', l0y: `ℓ0 = 1,5·ℓb = ${tr(o.l0u, 0)} cm`, sar, ad: 'ℓcr', iki: Lw ? '0' : '2ℓcr' });
  if (ekB && !Lw) L.push(enCok(E8 + '5.6.3', 'Bindirme boyunca etriye aralığı', so * 10, Math.min(Math.min(bwm, hm) / 4, 100), 'mm', { hesap: 'min(en küçük boyut/4; 100) mm; ek orta bölgede', not: 'Bindirme boyunca etriyeyi sıklaştırın ya da çubuğu eksiz geçirin' }));
  const net = Math.min(o.al.ara, o.sl.ara, o.sg.ara), enc = Math.max(...caps);
  if (isFinite(net)) L.push(enAz(E2 + '8.2', 'Çubuk net aralığı', net, netAra(enc, ayar), 'mm', { hesap: 'max(φ; Dmax + 5; 20 mm)' }));
  L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü', pp * 10, cnom(ce), 'mm', { not: 'XC1, S4, Δcdev = 10 mm; ağır çevre sınıfında artar' }), enAz(E2 + '4.4.1.2', 'Boyuna çubuğun net örtüsü', pp * 10 + ce, enc + 10, 'mm', { hesap: 'cmin,b + Δcdev = φ + 10 mm' }));
  L.push(bilgi(E2 + '7.3', 'Çatlak genişliği', 'Kullanma sınır durumunda çatlak genişliği hesaplanmıyor; çubuk çapı ve aralığını Tablo 7.2N ve 7.3N ile karşılaştırın'));
  /* Enine donatı */
  const kollar = [-o.A / 2 + ce / 20, ...o.kolY, o.A / 2 - ce / 20], e1 = md('5.5.3.1.3', '5.4.3.1.2', '9.2.2');
  if (!Lw) {
    const s1 = H ? Math.min(hm / 4, 24 * ce, 175, 6 * fmin) : Math.min(hm / 4, 24 * ce, 225, 8 * fmin);
    L.push(enAz(e1, 'Etriye çapı', ce, 6, 'mm'), enCok(e1, 'Sarılma bölgesi aralığı', sc * 10, s1, 'mm', { hesap: `min(hw/4 = ${tr(hm / 4, 0)}; 24dbw = ${24 * ce}; ${H ? 175 : 225}; ${H ? 6 : 8}dbL = ${(H ? 6 : 8) * fmin}) mm` }));
  }
  L.push(enCok(E2 + '9.2.2', Lw ? 'Etriye aralığı' : 'Orta bölge aralığı', so * 10, 0.75 * dm, 'mm', { hesap: '0,75d' }), enCok(E2 + '9.2.2', 'Etriye kolları arası', enBuyukAra(kollar) * 10, Math.min(0.75 * dm, 600), 'mm', { hesap: 'min(0,75d; 600) mm' }));
  L.push(enAz(E2 + '9.2.2', 'En az kesme donatısı ρw', Asw / (so * 10 * bwm) * 100, roWmin(m) * 100, '%', { hesap: '0,08·√fck/fyk' }));
  /* Eğilme */
  const mm_ = [['Msol', 'Sol mesnet M (−)', K.solN], ['Msolp', 'Sol mesnet M (+)', K.solP], ['Mac', 'Açıklık M (+)', K.acP], ['Msag', 'Sağ mesnet M (−)', K.sagN], ['Msagp', 'Sağ mesnet M (+)', K.sagP]];
  if (mm_.some(([k]) => n0(g[k]))) { for (const [k, ad, x] of mm_) if (n0(g[k])) L.push(dayanim(E2 + '6.1', ad, Math.abs(n0(g[k])), x.Mr, 'kNm', { hesap: `As = ${tr(x.As, 0)} mm², d = ${tr(x.d, 0)} mm, x = ${tr(x.c, 0)} mm` })); }
  else L.push(eksik(E2 + '6.1', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi'));
  /* Kesme */
  const w = n0(g.pd), lm = ln / 100, Vg = w * lm / 2, S1 = (K.solN.Mr + K.sagP.Mr) / lm, S2 = (K.sagN.Mr + K.solP.Mr) / lm, Vd = n0(g.Vd), a1 = Lw ? E2 + '6.2' : E8 + (H ? '5.5.2.1' : '5.4.2.2');
  let Ve = Vd, acik = `VEd = ${tr(Vd, 0)} kN`;
  if (!Lw) { const V = Vg + gR * Math.max(S1, S2); acik = `VEd = g+ψ2q payı ${tr(Vg, 0)} + γRd·ΣMRb/ℓcl ${tr(gR * Math.max(S1, S2), 0)} = ${tr(V, 0)} kN`; if (Vd > V) acik += `; çözümlemedeki VEd = ${tr(Vd, 0)} kN daha büyük, o kullanıldı`; else Ve = V; }
  if (Ve > 0) {
    const Vc = vrdc(m, bwm, dm, { Asl: Math.min(K.solN.As, K.sagN.As), N, Ac }), yaz = (R, v) => `VRd,s = ${tr(R.s, 0)}, VRd,max = ${tr(R.max, 0)} kN, cotθ = ${tr(R.cot, 2)}${v ? `; donatısız VRd,c = ${tr(Vc, 0)} kN` : ''}`;
    L.push(dayanim(a1, Lw ? 'Kesme' : 'Kesme, sarılma bölgesi', Ve, H ? R1.V : Math.max(R1.V, Lw ? 0 : Vc), 'kN', { hesap: `${acik}; ${yaz(R1, M)}${H ? ' (DCH kritik bölge: θ = 45°)' : ''}` }));
    if (!Lw && o.bol.length > 1) { const Vo = Math.max(0, Ve - w * o.ls / 100); L.push(dayanim(a1, 'Kesme, orta bölge', Vo, R2.V, 'kN', { hesap: `Yüzden ℓcr uzakta V = ${tr(Vo, 0)} kN; ${yaz(R2)}` })); }
    burulmaEc(L, g, o, K, m, { V: Ve, d: dm, z: 0.9 * dm, VRdc: Vc, N, nu: nu1(m), B: [{ ad: Lw ? '' : ', sarılma bölgesi', V: Ve, s: sS * 10, cot: H ? 1 : 0 }, ...(!Lw && o.bol.length > 1 ? [{ ad: ', orta bölge', V: Math.max(0, Ve - w * o.ls / 100), s: so * 10 }] : [])] });
    if (H) {
      const ust = Vg + gR * Math.max(S1, S2), alt = Vg - gR * Math.max(S1, S2), ze = ust > 0 ? alt / ust : 0, fctd = m.fctd;
      if (ze >= -0.5) L.push(bilgi(E8 + '5.5.3.1.2', 'Yön değiştiren kesme', `ζ = ${tr(ze, 2)} ≥ −0,5: düşey etriye yeterli`));
      else L.push(dayanim(E8 + '5.5.3.1.2', 'Yön değiştiren kesme', Ve, (2 + ze) * fctd * bwm * dm / 1e3, 'kN', { hesap: `ζ = VEd,min/VEd,max = ${tr(ze, 2)} < −0,5; (2 + ζ)·fctd·bw·d`, not: 'Aşılırsa kesmenin yarısı ±45° çapraz donatıyla karşılanmalı; AzFire bu donatıyı çizmez' }));
    }
  } else { L.push(eksik(a1, 'Kesme', 'Kesme etkisi girilmedi; kesme denetlenmedi')); burulmaEksik(L, 'EN 1992-1-1 6.3', g); }
  /* Sehim: 7.4.2 açıklık/faydalı yükseklik */
  const d = K.acP.d, kK = o.solK && o.sagK ? 1 : o.solK || o.sagK ? 1.3 : 1.5, kul = n0(g.Mac) ? Math.min(1, Math.abs(n0(g.Mac)) / K.acP.Mr) : 1, r = Math.max(1e-4, kul * K.acP.As / (o.bT * 10 * d)), r0 = Math.sqrt(m.fck) * 1e-3;
  const sn = Math.min(99, sinirLd(m, kK, r, kul)) * (o.bT > 3 * bw ? 0.8 : 1) * (o.l > 700 ? 700 / o.l : 1);
  const od = o.l * 10 / d, eh = { hesap: `7.16: K = ${tr(kK, 1)}, ρ = %${tr(r * 100, 2)}, ρ0 = %${tr(r0 * 100, 2)}` };
  const sS_ = kirisSehim(g, ayar, u, K); if (od <= sn) L.push(kirisYeter(E2 + '7.4.2', `ℓ/d = ${tr(od, 1)} ≤ ${tr(sn, 1)}`, sS_, eh));
  if (sS_) L.push(...sS_.satir); else if (od > sn) L.push(kirisEksik(E2 + '7.4.3', `ℓ/d = ${tr(od, 1)} > ${tr(sn, 1)}`, eh));
  return { liste: L, kapasite: { ...K, Ve, tablaB: o.bT } };
}
