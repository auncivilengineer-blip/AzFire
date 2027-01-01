/* Kiriş: ACI 318-19 Bölüm 9, 18.3.2, 18.4.2, 18.6, 18.8, 22.5, 24, 25 */
import { ADET } from '../../dil.js';
import { enBuyukAra, alan, kenet, malzeme, n0, tr } from '../tipler/ortak.js';
import { kapasite, ustEk, PK } from '../tipler/kiris.js';
import { phiAci } from '../kesit.js';
import { enAz, enCok, dayanim, sart, uyari, bilgi, eksik } from '../bicim.js';
import { yuzTut, kolCubuk } from '../tutulma.js';
import { kirisSehim, kirisEksik, kirisYeter } from '../sehim.js';
import { kirisCatlak, kirisFs } from '../catlak.js';
import { burulmaAci, burulmaEksik } from '../burulma.js';
import { A, PHI_V, ozel, orta, vc, vs, vsMax, avMin, ldh, ldhD, ldc, asMin, catlakAra, malzemeSat, catKat, ktrSat } from './ortak.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), S = ozel(ayar), I = orta(ayar), L = [], K = kapasite(g, ayar, u, { phi: phiAci(m) }), Kn = S || I ? kapasite(g, ayar, u, S ? { kat: 1.25 } : {}) : K;
  const bw = n0(g.bw), h = n0(g.h), ln = o.ln, ce = n0(g.ce), sc = n0(g.sc), so = n0(g.so), pp = n0(g.pp), Ag = bw * h * 100, bwm = bw * 10, kat = catKat(m), g550 = m.fyk > 500;
  const dn = Math.min(K.solN.d, K.sagN.d), dm = Math.min(dn, K.acP.d), ms = n0(g.ms), mdr = n0(g.md), Nu = n0(g.Nd);
  malzemeSat(L, m, ayar);
  if (S) {
    L.push(enAz(A + '18.6.2.1', 'Net açıklık / faydalı yükseklik', ln * 10 / dm, 4, '', { hesap: 'ℓn ≥ 4d' }));
    L.push(enAz(A + '18.6.2.1', 'Gövde genişliği', bwm, Math.min(0.3 * h * 10, 250), 'mm', { hesap: 'min(0,3h; 250 mm)' }));
    if (n0(g.bkol)) { const c2 = n0(g.bkol), c1 = Math.min(ms || Infinity, mdr || Infinity), t = Math.min(c2, 0.75 * (isFinite(c1) ? c1 : c2)); L.push(enCok(A + '18.6.2.1', 'Gövde genişliği', bw, c2 + 2 * t, 'cm', { hesap: 'kolon genişliği + 2·min(c2; 0,75c1)' })); }
  } else if (ln <= 4 * h) L.push(uyari(A + '9.9', 'Derin kiriş', 'ℓn ≤ 4h: derin kiriş kuralları (çubuk modeli) gerekir, burada denetlenmiyor'));
  if (Nu) L.push(dayanim(A + (S ? '18.6.4.7' : '9.3.3.1'), 'Eksenel basınç', Nu, 0.10 * Ag * m.fck / 1e3, 'kN', { hesap: '0,10·Ag·f\'c', not: S ? 'Aşılırsa kiriş boyunca kolon sargısı gerekir' : 'Aşılırsa eleman kolon olarak donatılır' }));
  /* Gövde donatısı */
  if (h > 90) {
    const cc = (pp + ce / 10) * 10, gAra = enBuyukAra([pp, ...o.zg, h - pp]) * 10;
    L.push(o.ngy ? enCok(A + '9.7.2.3', 'Gövde donatısı aralığı', gAra, catlakAra(m, cc), 'mm', { hesap: 'h > 900 mm; 24.3.2, fs = 2/3·fy' }) : sart(A + '9.7.2.3', 'Gövde donatısı', false, 'h > 900 mm: iki yüze gövde donatısı gerekir'));
  }
  /* Boyuna donatı */
  const b1 = A + (S ? '18.6.3.1' : I ? '18.4.2.1' : '18.3.2'), M = { solN: n0(g.Msol), solP: n0(g.Msolp), acP: n0(g.Mac), sagN: n0(g.Msag), sagP: n0(g.Msagp) };
  L.push(enAz(b1, 'Altta sürekli çubuk', Math.round(n0(g.na)), 2, ADET), enAz(b1, 'Üstte sürekli çubuk', Math.round(n0(g.nu)), 2, ADET));
  for (const [ad, x, k] of [['Sol mesnet', K.solN, 'solN'], ['Açıklık', K.acP, 'acP'], ['Sağ mesnet', K.sagN, 'sagN']]) {
    const am = asMin(m, bwm, x.d), fazla = !S && Math.abs(M[k]) > 0 && x.Mr >= 4 / 3 * Math.abs(M[k]);
    L.push(fazla && x.As < am ? bilgi(A + '9.6.1.3', ad + ' çekme donatısı', 'Hesapla gerekenin en az 4/3’ü konmuş; en az donatı aranmaz') : enAz(A + '9.6.1.2', ad + ' çekme donatısı', x.As, am, 'mm²', { hesap: `max(0,25√f'c; 1,4)·bw·d/fy, d = ${tr(x.d, 0)} mm` }));
    if (S) L.push(enCok(A + '18.6.3.1', ad + ' çekme donatısı oranı', x.As / (bwm * x.d) * 100, g550 ? 2 : 2.5, '%'));
    L.push(enAz(A + '9.3.3.1', ad + ' çekme donatısı birim uzaması εt', x.epsS * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003' }));
  }
  if (S) for (const [ad, x] of [['sürekli üst', K.solN], ['sürekli alt', K.acP]]) { const A1 = ad === 'sürekli üst' ? o.cub.ust : o.cub.alt, As = A1.reduce((t, c) => t + alan(c.cap), 0); L.push(enAz(A + '18.6.3.1', `Her kesitte ${ad} donatı`, As, asMin(m, bwm, x.d), 'mm²', { hesap: '9.6.1.2, kiriş boyunca' })); }
  // Mesnette ve boy boyunca moment dayanımı
  if (S || I) {
    const [a, b] = S ? [1 / 2, 1 / 4] : [1 / 3, 1 / 5], yz = S ? '1/2' : '1/3', yb = S ? '1/4' : '1/5', e = A + (S ? '18.6.3.2' : '18.4.2.2'), enb = Math.max(K.solN.Mr, K.solP.Mr, K.sagN.Mr, K.sagP.Mr);
    L.push(enAz(e, 'Sol mesnet M⁺/M⁻ dayanımı', K.solP.Mr, a * K.solN.Mr, 'kNm', { hesap: `${yz}·φMn⁻` }), enAz(e, 'Sağ mesnet M⁺/M⁻ dayanımı', K.sagP.Mr, a * K.sagN.Mr, 'kNm', { hesap: `${yz}·φMn⁻` }));
    L.push(enAz(e, 'Açıklık boyunca en küçük dayanım', Math.min(K.acN.Mr, K.acP.Mr), b * enb, 'kNm', { hesap: `Mesnetlerdeki en büyük dayanımın ${yb}’i` }));
  }
  if (!S) { const alt = o.cub.alt.reduce((t, c) => t + alan(c.cap), 0); L.push(enAz(A + (I ? '18.4.2.1' : '18.3.2'), 'Sürekli alt donatı', alt, K.acP.As / 4, 'mm²', { hesap: 'açıklıktaki en büyük alt donatının 1/4’ü' })); }
  // Kenetlenme
  const yan = ((n0(g.bkol) || bw) - bw) / 2 * 10 + pp * 10 + ce;
  const kd = (ad, c, mes, ust, x, kir) => {
    const lb = kenet(c, ayar, ust && o.ust), a = mes - (kir ? pp + ce / 10 : PK), yer = x.ara + c;
    if (a >= Math.max(lb, 5 * c / 10)) { L.push(sart(A + '25.4.2', ad + ' kenetlenmesi', true, `Mesnet içinde ${tr(a, 0)} cm, düz kenetlenme yeterli (ℓd = ${tr(lb, 0)} cm)`)); return; }
    const cek = (S || I) && !kir, l = cek ? ldhD(m, c) : ldh(m, c, { dar: yer < 6 * c, kenar: !kir && yan < Math.min(65, 6 * c) });
    if (cek) { const lc = ldc(m, c) / 10, dz = a - 0.4 * c; if (dz < lc) L.push(uyari(A + '25.4.9.1', ad + ' basınçta kenetlenmesi', `Büküm dışındaki düz boy ${tr(dz, 0)} cm < ℓdc = ${tr(lc, 0)} cm. Çubuk bu düğümde basınçta akmaya ulaşıyorsa daha ince çubuk ya da daha derin kolon gerekir`)); }
    L.push(enAz(A + (cek ? S ? '18.8.5.1' : '18.4.4.3' : '25.4.3.1'), ad + ' kancalı kenetlenmesi ℓdh', a, l / 10, 'cm', { hesap: cek ? `fy·db/(5,4√f'c) = ${tr(l, 0)} mm; kanca kolon çekirdeğinde` : `ℓdh = ${tr(l, 0)} mm, ${yer < 6 * c ? 'ψr = 1,6 (aralık < 6db)' : 'ψr = 1,0'}` }));
  };
  const sUst = Math.max(n0(g.cu), n0(g.nis) ? n0(g.ci) : 0), dUst = Math.max(n0(g.cu), n0(g.nid) ? n0(g.ci) : 0), ca = n0(g.ca);
  if (o.solK) { kd('Sol üst donatı', sUst, ms, true, o.sl, o.solB); kd('Sol alt donatı', ca, ms, false, o.al, o.solB); }
  if (o.sagK) { kd('Sağ üst donatı', dUst, mdr, true, o.sg, o.sagB); kd('Sağ alt donatı', ca, mdr, false, o.al, o.sagB); }
  if (S) for (const [ad, k, mes, c] of [['Sol', o.solK, ms, Math.max(sUst, ca)], ['Sağ', o.sagK, mdr, Math.max(dUst, ca)]]) if (!k) L.push(enAz(A + '18.8.2.3', ad + ' düğümün derinliği', mes * 10, Math.max((g550 ? 26 : 20) * c, h * 5), 'mm', { hesap: `max(${g550 ? 26 : 20}db; h/2), Ø${c}` }));
  const ldU = kenet(n0(g.ci), ayar, o.ust);
  if (n0(g.nis) + n0(g.nid)) L.push(enAz(A + '9.7.3.4', 'Mesnet ilavesinin açıklıktaki boyu', o.uz, ldU, 'cm', { hesap: 'Yüzde tam gerilme için ℓd; moment diyagramına göre d ya da 12db eklenir' }));
  const ekB = ustEk(L, g, o, { madde: A + (S ? '18.6.3.3' : '25.5.2.1'), l0y: `1,3ℓd = ${tr(o.l0u, 0)} cm`, sar: S || I ? 2 * h : 0, ad: '2h', iki: S || I ? '4h' : '0' });
  if (S && ekB) L.push(enCok(A + '18.6.3.3', 'Bindirme boyunca etriye aralığı', so, Math.min(dm / 4, 100) / 10, 'cm', { hesap: 'min(d/4; 100) mm; ek orta bölgede', not: 'Bindirme boyunca etriyeyi sıklaştırın ya da çubuğu eksiz geçirin' }));
  const net = Math.min(o.al.ara, o.sl.ara, o.sg.ara);
  if (isFinite(net)) L.push(enAz(A + '25.2.1', 'Çubuk net aralığı', net, o.al.net, 'mm', { hesap: 'max(db; 4/3·dagg; 25 mm)' }));
  for (const [ad, x, c] of [[', alt donatı', o.al, n0(g.ca)], [', sol üst donatı', o.sl, sUst], [', sağ üst donatı', o.sg, dUst]]) ktrSat(L, m, A + '9.7.1.4', ad, c, (+g.kol || 2) * alan(ce), so * 10, Math.max(1, x.ana.length + x.r1.length));
  const fs_ = kirisFs(g, ayar, u, K), merkez = x => enBuyukAra([...x.ana, ...x.r1]) * 10, enM = Math.max(merkez(o.al), merkez(o.sl), merkez(o.sg));
  L.push(enCok(A + '24.3.2', 'Çekme donatısı aralığı (çatlak)', enM, catlakAra(m, (pp + ce / 10) * 10, fs_ || undefined), 'mm', { hesap: `min(380·280/fs − 2,5cc; 300·280/fs), fs = ${fs_ ? tr(fs_, 0) + ' MPa, katsayısız yüklerden (en çok 2/3·fy)' : '2/3·fy'}` }));
  L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', pp * 10, 40, 'mm', { not: 'İç ortam; hava koşullarına açıkta No. 19 ve üstü çubukta 50 mm' }));
  /* Enine donatı */
  const caps = [g.ca, g.cu, ...(n0(g.nis) + n0(g.nid) ? [g.ci] : []), ...(n0(g.nia) ? [g.cia] : [])].map(n0), fmin = Math.min(...caps), e1 = A + (S ? '18.6.4.4' : I ? '18.4.2.4' : '9.7.6.2.2');
  const kollar = [-o.A / 2 + ce / 20, ...o.kolY, o.A / 2 - ce / 20];
  if (S || I) L.push(enAz(A + '25.7.2.2', 'Etriye çapı', ce, 9.5, 'mm', { hesap: 'No. 10' }));
  if (S) {
    const s1 = Math.min(dn / 4, kat * fmin, 150); L.push(enCok(e1, 'Sarılma bölgesi aralığı', sc * 10, s1, 'mm', { hesap: `min(d/4 = ${tr(dn / 4, 0)}; ${kat}db = ${kat * fmin}; 150) mm` }));
    let ara = 0, acik = 0, yanyana = false; for (const x of [o.al, o.sl, o.sg]) { const p = [...x.ana, ...x.r1], t = yuzTut(p, kolCubuk(p, o.kolY), fmin); ara = Math.max(ara, t.ara); acik = Math.max(acik, t.acik); yanyana = yanyana || t.yan; }
    L.push(enCok(A + '18.6.4.2', 'Tutulan çubuk aralığı', ara, 350, 'mm'));
    L.push(sart(A + '18.6.4.2', 'Çubukların tutulması', !yanyana && acik <= 150 + 1e-6, yanyana ? 'Yan yana iki çubuk tutulmuyor; kol sayısını artırın' : `Tutulmayan çubuktan tutulan çubuğa net uzaklık ${tr(acik, 0)} mm ≤ 150 mm`));
  } else if (I) L.push(enCok(e1, 'Sarılma bölgesi aralığı', sc * 10, Math.min(dn / 4, 8 * fmin, 24 * ce, 300), 'mm', { hesap: `min(d/4 = ${tr(dn / 4, 0)}; 8db = ${8 * fmin}; 24dt = ${24 * ce}; 300) mm` }));
  /* Eğilme */
  const mm_ = [['Msol', 'Sol mesnet M (−)', K.solN], ['Msolp', 'Sol mesnet M (+)', K.solP], ['Mac', 'Açıklık M (+)', K.acP], ['Msag', 'Sağ mesnet M (−)', K.sagN], ['Msagp', 'Sağ mesnet M (+)', K.sagP]];
  if (mm_.some(([k]) => n0(g[k]))) { for (const [k, ad, x] of mm_) if (n0(g[k])) L.push(dayanim(A + '9.5.1.1', ad, Math.abs(n0(g[k])), x.Mr, 'kNm', { hesap: `φMn: As = ${tr(x.As, 0)} mm², d = ${tr(x.d, 0)} mm, c = ${tr(x.c, 0)} mm, φ = ${tr(phiAci(m)(x.epsS), 2)}` })); }
  else L.push(eksik(A + '9.5.1.1', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi'));
  /* Kesme */
  const Av = (+g.kol || 2) * alan(ce), w = n0(g.pd), lm = ln / 100, Vg = w * lm / 2, d = dm, Mt = Math.max(Kn.solN.Mr + Kn.sagP.Mr, Kn.sagN.Mr + Kn.solP.Mr), Vm_ = Mt / lm, a1 = A + (S ? '18.6.5' : I ? '18.4.2.3' : '9.5.1.1');
  let Ve = n0(g.Vd), dep = 0, acik = `Vu = ${tr(Ve, 0)} kN`;
  if (S || I) {
    dep = Vm_; let V = Vg + Vm_; acik = `Ve = wu·ℓn/2 ${tr(Vg, 0)} + Σ${S ? 'Mpr' : 'Mn'}/ℓn ${tr(Vm_, 0)} = ${tr(V, 0)} kN`;
    if (I && n0(g.VD) > 0 && n0(g.VD) < V) { V = n0(g.VD); dep = Math.max(0, V - Vg); acik += `; depremi iki kat alan ${tr(V, 0)} kN daha küçük, o kullanıldı`; }
    if (Ve > V) acik += `; çözümlemedeki Vu = ${tr(Ve, 0)} kN daha büyük, o kullanıldı`; else Ve = V;
  }
  const sS = S || I ? sc : so, VU = d => 0.33 * m.kfc * bwm * d / 1e3, ro = Math.min(K.solN.As, K.sagN.As) / (bwm * d);
  if (Ve > 0) {
    const yet = s => Av / (s * 10) >= avMin(m, bwm), sifir = S && dep >= 0.5 * Ve && Nu * 1e3 < 0.05 * Ag * m.fck, q = s => vc(m, bwm, d, { N: Nu, Ag, yeter: yet(s), roW: ro }), Vc1 = sifir ? 0 : q(sS), V1 = vs(m, Av, sS * 10, d), Vort = Math.max(0, Ve - w * o.ls / 100), Vc2 = q(so), V2 = vs(m, Av, so * 10, d);
    L.push(dayanim(a1, S || I ? 'Kesme, sarılma bölgesi' : 'Kesme', Ve, PHI_V * (Vc1 + V1), 'kN', { hesap: `${acik}; φVn = 0,75·(Vc ${tr(Vc1, 0)} + Vs ${tr(V1, 0)})${sifir ? ' (deprem payı ≥ ½, Vc = 0)' : ''}` }));
    if ((S || I) && o.bol.length > 1) L.push(dayanim(a1, 'Kesme, orta bölge', Vort, PHI_V * (Vc2 + V2), 'kN', { hesap: `Yüzden 2h uzakta V = ${tr(Vort, 0)} kN; φVn = 0,75·(Vc ${tr(Vc2, 0)} + Vs ${tr(V2, 0)})` }));
    L.push(dayanim(A + '22.5.1.2', 'Kesit sınırı φ(Vc + 0,66√f\'c·bw·d)', Ve, PHI_V * (Vc1 + vsMax(m, bwm, d)), 'kN'));
    const son = S || I ? Vort : Ve;
    if (son > PHI_V * 0.083 * m.kfc * bwm * d / 1e3) L.push(enAz(A + '9.6.3.4', 'En az kesme donatısı Av/s', Av / (so * 10), avMin(m, bwm), 'mm²/mm', { hesap: 'max(0,062√f\'c; 0,35)·bw/fyt' }));
    const iki = (S || I) && o.bol.length > 1; burulmaAci(L, g, o, K, m, { V: Ve, d, phi: PHI_V, avMin: avMin(m, bwm), N: Nu, B: [{ ad: S || I ? ', sarılma bölgesi' : '', V: Ve, Vc: Vc1, s: sS * 10 }, ...(iki ? [{ ad: ', orta bölge', V: Vort, Vc: Vc2, s: so * 10 }] : [])] });
    const cok = Ve / PHI_V - Vc1 > VU(d), cokO = son / PHI_V - Vc2 > VU(d), sO = S || I ? Math.min(d / 2, cokO ? Math.min(d / 4, 300) : 600) : cok ? Math.min(d / 4, 300) : Math.min(d / 2, 600);
    L.push(enCok(A + (S ? '18.6.4.6' : I ? '18.4.2.5' : '9.7.6.2.2'), S || I ? 'Orta bölge aralığı' : 'Etriye aralığı', so * 10, sO, 'mm', { hesap: cokO || (!S && !I && cok) ? 'Vs > 0,33√f\'c·bw·d: min(d/4; 300) mm' : 'min(d/2; 600) mm' }));
    L.push(enCok(A + '9.7.6.2.2', 'Etriye kolları arası', enBuyukAra(kollar) * 10, cok ? Math.min(d / 2, 300) : Math.min(d, 600), 'mm', { hesap: cok ? 'min(d/2; 300) mm' : 'min(d; 600) mm' }));
  } else { L.push(eksik(a1, 'Kesme', 'Kesme etkisi girilmedi; kesme denetlenmedi'), enCok(A + (S ? '18.6.4.6' : I ? '18.4.2.5' : '9.7.6.2.2'), 'Orta bölge aralığı', so * 10, Math.min(d / 2, 600), 'mm', { hesap: 'min(d/2; 600) mm' })); burulmaEksik(L, A + '22.7', g); }
  /* Sehim */
  const seh = o.solK && o.sagK ? 16 : o.solK || o.sagK ? 18.5 : 21, kf = 0.4 + m.fyk / 700, hm = o.l / seh * kf;
  const sS_ = kirisSehim(g, ayar, u, K), ince = h < hm - 1e-6, gerek = ince || g.kirik;
  if (!gerek) L.push(kirisYeter(A + '9.3.1.1', `h ≥ ℓ/${tr(seh, 1)}·(0,4 + fy/700) = ${tr(hm, 0)} cm`, sS_));
  L.push(...kirisCatlak(g, ayar, u, K)); if (sS_) L.push(...sS_.satir); else if (gerek) L.push(kirisEksik(A + '24.2', ince ? `h < ℓ/${tr(seh, 1)}·(0,4 + fy/700) = ${tr(hm, 0)} cm` : ''));
  return { liste: L, kapasite: { ...K, Ve, tablaB: o.bT } };
}
