/* Kolon: ACI 318-19 Bölüm 10, 18.3, 18.4.3, 18.7, 22.4, 22.5, 25 */
import { ADET } from '../../dil.js';
import { alan, kenet, malzeme, n0, tr } from '../tipler/ortak.js';
import { kesitYap, uret } from '../tipler/kolon.js';
import { etkilesim, cevre, ikiEksenliOran, enBuyukMr, Npmax, phiAci } from '../kesit.js';
import { enAz, enCok, dayanim, sart, uyari, bilgi, eksik, adli } from '../bicim.js';
import { altBul, kolonSurek } from '../sureklilik.js';
import { kesitTut } from '../tutulma.js';
import { A, PHI_V, ozel, orta, vc, vs, vsMax, avMin, ldh, ldhD, ldc, malzemeSat, sargiOran, soHx, catKat, ktrSat } from './ortak.js';

const satirlar = g => adli(g.yukler).filter(y => [y.N, y.Mb, y.Mh, y.Vb, y.Vh].some(v => n0(v) !== 0));
export const mprKesit = (g, ayar, o, kat = 1.25) => { const k = kesitYap(g, ayar, o); return { ...k, m: { ...k.m, fyd: kat * k.m.fyk } }; };

export function denetle(g, ayar, u, ctx) {
  const o = u.ozet, m = malzeme(ayar), S = ozel(ayar), I = orta(ayar), L = [], P = { kesit: null }, D = o.D;
  const cb = n0(g.cb), ce = n0(g.ce), sc = n0(g.sc) * 10, so = n0(g.so) * 10, sj = (n0(g.sj) || n0(g.sc)) * 10, pp = n0(g.pp), Ag = o.Ac * 100, As = o.n * alan(cb), ro = As / Ag * 100, fe = ce / 10;
  const yk = satirlar(g), k = { ...kesitYap(g, ayar, o), phi: phiAci(m) }, bk = [o.b, o.h], bmin = o.bmin * 10, ln = o.ln * 10, kat = catKat(m);

  malzemeSat(L, m, ayar);
  if (S) {
    L.push(enAz(A + '18.7.2.1', D ? 'Kolon çapı' : 'En küçük kesit boyutu', bmin, 300, 'mm'));
    if (!D) L.push(enAz(A + '18.7.2.1', 'Kesit kenar oranı', o.bmin / Math.max(o.b, o.h), 0.4, ''));
  }

  /* Boyuna donatı */
  const b1 = A + (S ? '18.7.4.1' : '10.6.1.1');
  L.push(enAz(b1, 'Boyuna donatı oranı', ro, 1, '%', { hesap: `ρ = ${o.n}·${tr(alan(cb), 0)} / ${tr(Ag, 0)} = %${tr(ro, 2)}` }), enCok(b1, 'Boyuna donatı oranı', ro, S ? 6 : 8, '%'));
  if (D) L.push(enAz(A + (S ? '18.7.4.2' : '10.7.3.1'), 'Çubuk sayısı', o.n, S ? 6 : 4, ADET));
  const alt = altBul(g, ctx, 'kolon'), ld = kenet(cb, ayar) * 10;
  // Sarılma bölgesi aralığı (bindirme boyunca da gerekir)
  const X = o.b / 2 - pp - fe - cb / 20, Yy = o.h / 2 - pp - fe - cb / 20, T = D ? null : kesitTut({ X, Y: Yy, nx: Math.max(2, n0(g.nx)), ny: Math.max(2, n0(g.ny)), kolX: o.kolX, kolY: o.kolY, cap: cb });
  const hx = D ? 2 * X * Math.sin(Math.PI / o.n) * 10 : T.ara, soz_ = soHx(hx), eks = D ? hx : Math.min(2 * X * 10 / (Math.max(2, g.nx) - 1), 2 * Yy * 10 / (Math.max(2, g.ny) - 1)), dar = eks < 6 * cb - 1e-6, psi = dar ? '; ψr = 1,6: aralık < 6db. Kancalar boyunca Ath ≥ 0,4Ahs etriye konursa 1,0' : '';
  const E = yk.filter(y => y.E), Pu = Math.max(n0(g.Ndm), ...E.map(y => n0(y.N)), E.length || n0(g.Ndm) ? 0 : Math.max(0, ...yk.map(y => n0(y.N))));
  const s1 = S ? Math.min(bmin / 4, kat * cb, soz_) : I ? Math.min(m.fyk > 500 ? 6 * cb : 8 * cb, m.fyk > 500 ? 150 : 200, bmin / 2) : Math.min(16 * cb, 48 * ce, bmin);
  const sAcik = S ? `min(${tr(bmin, 0)}/4; ${kat}db = ${kat * cb}; so = ${tr(soz_, 0)}) mm, hx = ${tr(hx, 0)} mm` : I ? `min(${m.fyk > 500 ? 6 : 8}db; ${m.fyk > 500 ? 150 : 200}; ${tr(bmin, 0)}/2) mm` : '';
  if (g.ekTip !== 'manson') {
    if (!alt) L.push(enCok(A + '10.6.1.1', 'Bindirmeli kesitte donatı oranı', 2 * ro, 8, '%', { not: 'Bütün çubuklar aynı kesitte ekli' }));
    L.push(enAz(A + '25.5.2.1', 'Bindirme boyu', o.l0, 0.13 * ld, 'cm', { hesap: `B sınıfı ek: 1,3ℓd = 1,3·${tr(ld, 0)} mm` }));
    if (D) ktrSat(L, m, A + '10.7.1.3', '', cb, alan(ce), o.sl * 10, 1);
    else for (const [ad, k_, n] of [[', b kenarı', o.kolX, g.nx], [', h kenarı', o.kolY, g.ny]]) ktrSat(L, m, A + '10.7.1.3', ad, cb, (2 + k_.length) * alan(ce), o.sl * 10, Math.max(2, n0(n)));
    if (cb > 36) L.push(sart(A + '25.5.1.1', 'Bindirmeli ek', false, 'No. 36’dan kalın çubuk bindirmeyle eklenemez'));
    if (S) {
      L.push(enCok(A + '18.7.4.4', 'Bindirme net boyun orta yarısında', o.l0, o.ln / 2, 'cm', { not: 'Sığmıyorsa manşonlu ek ya da daha ince çubuk' }));
      L.push(enCok(A + '18.7.4.4', 'Bindirme boyunca etriye aralığı', o.sl * 10, s1, 'mm', { hesap: sAcik }));
    }
  } else L.push(bilgi(A + (S ? '18.2.7' : '25.5.7'), 'Manşonlu ek', S ? 'Mafsal bölgesinde (uçtan iki kesit yüksekliği içinde) yalnız Tip 2 manşon kullanılır' : 'Tam mekanik ek en az 1,25fy taşır'));
  if (S) L.push(enCok(A + '18.7.4.3', 'Aderans yarılması, 1,25ℓd', 1.25 * ld / 10, o.ln / 2, 'cm', { hesap: `ℓd = ${tr(ld, 0)} mm, ℓu/2 = ${tr(o.ln / 2, 0)} cm`, not: 'Sağlanmıyorsa daha ince çubuk seçin' }));
  L.push(...kolonSurek(g, o, ctx, { alt, a: alt && uret(alt.g, ayar).ozet, lb: 0, madde: A + '10.7.4.1', oran: A + '10.6.1.1', ust: 8, ken: alt && `alttaki çubuk birleşimde en az ${tr((S || I ? ldhD : ldh)(m, n0(alt.g.cb)) / 10, 0)} cm kancayla kenetlenir, üst kat çubuğu ayrı filizle başlar`, manson: A + '25.5.7' }));
  if (g.konum === 'son') {
    const lh = S || I ? ldhD(m, cb) : ldh(m, cb, { dar, kenar: pp * 10 + ce < Math.min(65, 6 * cb) });
    L.push(enAz(A + (S ? '18.8.5.1' : I ? '18.4.4.3' : '25.4.3.1'), 'Son katta kancalı kenetlenme ℓdh', o.sonA, lh / 10, 'cm', { hesap: S || I ? `fy·db/(5,4√f'c) = ${tr(lh, 0)} mm` : `ℓdh = ${tr(lh, 0)} mm${psi}` }));
    L.push(enAz(A + '25.3.1', 'Kanca ucu', o.sonKanca * 10, 16 * cb, 'mm', { hesap: '90° kanca: düz uç 12db + büküm' }));
  }
  if (g.konum === 'temel') {
    const ic = n0(g.ht) * 10 - 50, lc = ldc(m, cb), lh = ldh(m, cb, { dar });
    L.push(enAz(A + '25.4.9.1', 'Filizin temeldeki kenetlenmesi, basınç', ic - 4 * cb, lc, 'mm', { hesap: `ℓdc = ${tr(lc, 0)} mm; büküm boyu sayılmaz` }));
    const cek = enAz(A + (S ? '18.13.2.2' : '25.4.3.1'), 'Filizin temeldeki kenetlenmesi, çekme', ic, lh, 'mm', { hesap: `ℓdh = ${tr(lh, 0)} mm${psi}` });
    L.push(S || I || cek.durum === 'uygun' ? cek : uyari(cek.madde, cek.ad, `ℓdh = ${tr(lh, 0)} mm > ${tr(ic, 0)} mm${psi}. Filiz hiçbir birleşimde çekme almıyorsa aranmaz`));
    if (S) L.push(bilgi(A + '18.13.2.3', 'Filiz kancalarının yönü', 'Kolon tabanda ankastre kabul edildiğinde kancalar kolon merkezine döner; çizim buna göredir. Kesişen kancaları farklı kotlara yerleştirin'));
  }
  let net;
  if (D) net = 2 * X * Math.sin(Math.PI / o.n) * 10 - cb; else net = Math.min(2 * X * 10 / (Math.max(2, g.nx) - 1), 2 * Yy * 10 / (Math.max(2, g.ny) - 1)) - cb;
  L.push(enAz(A + '25.2.3', 'Boyuna çubuk net aralığı', net, Math.max(1.5 * cb, 4 / 3 * n0(ayar.agrega || 22), 40), 'mm', { hesap: 'max(1,5db; 4/3·dagg; 40 mm)' }));
  L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü (çiroz dışı)', pp * 10 - (o.kolX.length || o.kolY.length ? ce : 0), 40, 'mm', { not: 'İç ortam; hava koşullarına açıkta No. 19 ve üstü çubukta 50 mm' }));

  /* Enine donatı */
  const e1 = A + (S ? '18.7.5.3' : I ? '18.4.3.3' : '25.7.2.1');
  L.push(enAz(A + '25.7.2.2', 'Etriye çapı', ce, cb > 32 ? 12.7 : 9.5, 'mm', { hesap: cb > 32 ? 'No. 36 ve üstünde No. 13' : 'No. 10' }));
  if (S || I) L.push(bilgi(A + (S ? '18.7.5.1' : '18.4.3.3'), 'Sarılma bölgesi boyu', `max(${tr(Math.max(o.b, o.h), 0)}; ${tr(o.ln, 0)}/6; 45) = ${tr(o.lc, 1)} cm`));
  L.push(enCok(e1, 'Sarılma bölgesi aralığı', sc, Math.min(s1, 16 * cb, 48 * ce, bmin), 'mm', { hesap: sAcik || `min(16db; 48dt; ${tr(bmin, 0)}) mm` }));
  if (!D) {
    const yuk = Pu * 1e3 > 0.3 * Ag * m.fck || m.fck > 70;
    if (S) {
      L.push(enCok(A + '18.7.5.2', 'Tutulan çubuk aralığı hx', hx, yuk ? 200 : 350, 'mm', { hesap: yuk ? `Pu = ${tr(Pu, 0)} kN > 0,3Ag·f'c = ${tr(0.3 * Ag * m.fck / 1e3, 0)} kN` : 'Pu ≤ 0,3Ag·f\'c' }));
      if (yuk) L.push(sart(A + '18.7.5.2', 'Her çubuk tutulu', T.hepsi, T.hepsi ? 'Bütün boyuna çubuklar etriye köşesi ya da çirozla tutulu' : 'Pu > 0,3Ag·f\'c: her boyuna çubuk etriye köşesi ya da deprem kancalı çirozla tutulmalı'));
    }
    L.push(sart(A + '25.7.2.3', 'Çubukların tutulması', !T.yan && T.acik <= 150 + 1e-6, T.yan ? 'Yan yana iki çubuk tutulmuyor; en az biri çirozla tutulmalı' : `Tutulmayan çubuktan tutulan çubuğa net uzaklık ${tr(T.acik, 0)} mm ≤ 150 mm`));
  }
  if (S) {
    if (D) {
      const Dc = o.A * 10, q = sargiOran(m, Ag, Math.PI * Dc * Dc / 4, Pu, o.n, true), ros = 4 * alan(ce) / ((Dc - ce) * sc);
      L.push(enAz(A + '18.7.5.4', 'Hacimsel sargı oranı ρs', ros * 100, q.ger * 100, '%', { oran: q.ger / ros, hesap: `max[0,45(Ag/Ach−1); 0,12]·f'c/fyt${q.yuk ? `; 0,35kf·Pu/(fyt·Ach), kf = ${tr(q.kf, 2)}` : ''} = %${tr(q.ger * 100, 2)}` }));
    } else {
      const q = sargiOran(m, Ag, o.A * o.B * 100, Pu, T.n);
      for (const [ad, bc, kol] of [['b yönündeki kollar', o.B * 10, 2 + o.kolY.length], ['h yönündeki kollar', o.A * 10, 2 + o.kolX.length]]) {
        const Ash = kol * alan(ce), ger = q.ger * sc * bc;
        L.push(enAz(A + '18.7.5.4', `Sargı donatısı Ash, ${ad}`, Ash, ger, 'mm²', { oran: ger / Ash, hesap: `max[0,3(Ag/Ach−1); 0,09]·f'c/fyt${q.yuk ? `; 0,2kf·kn·Pu/(fyt·Ach), kf = ${tr(q.kf, 2)}, kn = ${tr(q.kn, 2)}` : ''} = ${tr(q.ger, 4)}; s = ${tr(sc, 0)}, bc = ${tr(bc, 0)} mm → ${tr(ger, 0)} mm²` }));
      }
    }
  }
  if (!g.kisa) L.push(enCok(A + (S ? '18.7.5.5' : '25.7.2.1'), 'Orta bölge aralığı', so, S ? Math.min(kat * cb, 150) : Math.min(16 * cb, 48 * ce, bmin), 'mm', { hesap: S ? `min(${kat}db; 150) mm` : `min(16db; 48dt; ${tr(bmin, 0)}) mm` }));
  L.push(enCok(A + (S ? '18.8.3.1' : I ? '18.4.4.4' : '15.3.1.4'), 'Birleşim bölgesi aralığı', sj, S || I ? s1 : 200, 'mm', S ? { not: 'Dört yanından kirişle kuşatılan birleşimde 150 mm’ye kadar gevşetilebilir (18.8.3.2)' } : {}));

  /* Eksenel kuvvet ve eğilme */
  P.kesit = k; P.egri = { b: etkilesim(k, 0), h: etkilesim(k, Math.PI / 2) }; P.noktalar = [];
  if (yk.length) {
    const Nmx = Math.max(...yk.map(y => n0(y.N))), Nmn = Math.min(...yk.map(y => n0(y.N))), Nr = 0.8 * Npmax(k);
    L.push(dayanim(A + '22.4.2.1', 'Eksenel kuvvet sınırı', Nmx, Nr, 'kN', { kim: 'N', hesap: `φPn,max = 0,65·0,80·[0,85f'c(Ag − Ast) + fy·Ast]` }));
    const lk = Math.max(0.1, n0(g.k)) * ln, bet = [1, 1], nar = [false, false], lim = g.onlenmis ? Math.min(40, 34 - 12 * n0(g.m12)) : 22;
    bk.forEach((d, i) => {
      if (D && i) { bet[1] = bet[0]; nar[1] = nar[0]; return; }
      const r = (D ? 0.25 : 0.30) * d * 10, lam = lk / r, yon = D ? '' : i ? ', h yönü' : ', b yönü';
      if (lam <= lim) { L.push(enCok(A + '6.2.5.1', 'Narinlik kℓu/r' + yon, lam, lim, '', { not: 'İkinci mertebe etkisi ihmal edilir' })); return; }
      const Ic = D ? Math.PI * Math.pow(d * 10, 4) / 64 : (i ? o.b : o.h) * 10 * Math.pow(d * 10, 3) / 12, EI = 0.4 * m.Ec * Ic / (1 + n0(g.Rm)), Pc = Math.PI ** 2 * EI / (lk * lk) / 1e3, Cm = g.onlenmis ? 0.6 + 0.4 * n0(g.m12) : 1, pay = 1 - Nmx / (0.75 * Pc);
      nar[i] = true; bet[i] = pay > 0 ? Math.max(1, Cm / pay) : Infinity;
      L.push(pay > 0 ? uyari(A + '6.6.4.5', 'Narinlik kℓu/r' + yon, `${tr(lam, 1)} > ${tr(lim, 1)}; momentler δ = ${tr(bet[i], 2)} ile büyütüldü`, { hesap: `Pc = π²EI/(kℓu)² = ${tr(Pc, 0)} kN` }) : sart(A + '6.6.4.5', 'Burkulma yükü' + yon, false, `Pu > 0,75Pc = ${tr(0.75 * Pc, 0)} kN`));
      if (pay > 0) L.push(enCok(A + '6.2.5.3', 'İkinci mertebe moment oranı' + yon, bet[i], 1.4, ''));
    });
    let en = { oran: -1 };
    for (const y of yk) {
      const N = n0(y.N), emin = i => nar[i] ? (15 + 0.03 * bk[i] * 10) / 1000 * Math.max(0, N) : 0, Mb = Math.abs(n0(y.Mb)), Mh = Math.abs(n0(y.Mh)), cv = isFinite(bet[0] * bet[1]) ? cevre(k, N, D ? 24 : 72) : null;
      for (const [x, z] of [[Math.max(Mb, emin(0)) * bet[0], Mh * bet[1]], [Mb * bet[0], Math.max(Mh, emin(1)) * bet[1]]]) {
        const r = cv ? ikiEksenliOran(k, N, x, z, cv) : { oran: Infinity, Mr: 0 };
        if (r.oran > en.oran) en = { oran: r.oran, Mr: r.Mr, N, x, z, ad: y.ad, cv };
      }
      P.noktalar.push({ ad: y.ad, N, Mb: Mb * bet[0], Mh: Mh * bet[1] });
    }
    P.enKotu = en;
    L.push(dayanim(A + '22.4', 'Eksenel kuvvet + iki eksenli eğilme', Math.hypot(en.x, en.z), en.Mr, 'kNm', { oran: en.oran, durum: en.oran <= 1 ? 'uygun' : 'uygunsuz', hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN, Mb = ${tr(en.x, 0)}, Mh = ${tr(en.z, 0)} kNm; φMn, φ Tablo 21.2.2’den` }));

    /* Kesme */
    const Ne = (E.length ? E : yk).map(y => n0(y.N)), nMn = Math.min(...Ne), nMx = Math.max(...Ne), kp = mprKesit(g, ayar, o, S ? 1.25 : 1), fi = [];
    P.kesme = [];
    [['b', 0, o.b, o.h, 'Vb', g.VDb, 2 + o.kolY.length], ['h', Math.PI / 2, o.h, o.b, 'Vh', g.VDh, 2 + o.kolX.length]].forEach(([yon, teta, d0, bw0, V, VD, kol], i) => {
      if (D && i) return;
      const d = D ? 8 * d0 : (d0 - pp) * 10 - ce - cb / 2, bw = bw0 * 10, etk = D ? '' : `, ${yon} yönü`, Vu = Math.max(...yk.map(y => D ? Math.hypot(n0(y.Vb), n0(y.Vh)) : Math.abs(n0(y[V]))));
      const kisaO = !S && !I && o.ln <= 5 * d0, mp = enBuyukMr(kp, teta, nMn, nMx); let Ve = Vu, kay = `Vu = ${tr(Vu, 0)} kN`;
      if (S || I || kisaO) {
        Ve = 2 * mp.Mr / (o.ln / 100); kay = `Ve = 2·${S ? 'Mpr' : 'Mn'}/ℓu = 2·${tr(mp.Mr, 0)}/${tr(o.ln / 100, 2)} = ${tr(Ve, 0)} kN`;
        if (n0(VD) > 0 && n0(VD) < Ve && !g.kisa) { Ve = n0(VD); kay += `; girilen sınır ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
        if (Vu > Ve) { Ve = Vu; kay += `; çözümlemedeki Vu = ${tr(Vu, 0)} kN daha büyük, o kullanıldı`; }
      }
      const Av = (D ? 2 : kol) * alan(ce), sO = g.kisa ? sc : Math.max(so, o.sl * 10), Vc1 = vc(m, bw, d, { N: nMn, Ag, yeter: Av / sc >= avMin(m, bw), roW: As / 2 / (bw * d) }), Vc2 = vc(m, bw, d, { N: nMn, Ag, yeter: Av / sO >= avMin(m, bw), roW: As / 2 / (bw * d) });
      const sifir = S && nMn * 1e3 < 0.05 * Ag * m.fck, Vca = sifir ? 0 : Vc1, Va = vs(m, Av, sc, d), Vb = vs(m, Av, sO, d), a1 = A + (S ? '18.7.6' : I ? '18.4.3.1' : kisaO ? '18.3.3' : '22.5.1.1');
      L.push(dayanim(a1, 'Kesme, sarılma bölgesi' + etk, Ve, PHI_V * (Vca + Va), 'kN', { hesap: `${kay}; φVn = 0,75·(Vc ${tr(Vca, 0)} + Vs ${tr(Va, 0)})${sifir ? ' (Pu < Ag·f\'c/20, Vc = 0)' : ''}` }));
      if (!g.kisa) L.push(dayanim(a1, 'Kesme, orta bölge' + etk, Ve, PHI_V * (Vc2 + Vb), 'kN', { hesap: `φVn = 0,75·(Vc ${tr(Vc2, 0)} + Vs ${tr(Vb, 0)})` }));
      L.push(dayanim(A + '22.5.1.2', 'Kesit sınırı φ(Vc + 0,66√f\'c·bw·d)' + etk, Ve, PHI_V * (Vca + vsMax(m, bw, d)), 'kN'));
      if (Ve > 0.5 * PHI_V * Vc2) L.push(enAz(A + '10.6.2.2', 'En az kesme donatısı Av/s' + etk, Av / sO, avMin(m, bw), 'mm²/mm'));
      const Vsg = Ve / PHI_V - Vca, cok = Vsg > 0.33 * m.kfc * bw * d / 1e3;
      if (Vsg > 0) L.push(enCok(A + '10.7.6.5.2', 'Kesme donatısı aralığı' + etk, sO, cok ? Math.min(d / 4, 300) : Math.min(d / 2, 600), 'mm', { hesap: cok ? 'Vs > 0,33√f\'c·bw·d: min(d/4; 300)' : 'min(d/2; 600)' }));
      P.kesme.push({ yon, Ve, Vr: PHI_V * (Vca + Va), Mr: mp.Mr, N: mp.N }); fi.push(PHI_V * (Vc2 + Vb));
    });
    if (!D) {
      let en2 = { t: 0 }; for (const y of yk) { const a = Math.abs(n0(y.Vb)) / fi[0], b = Math.abs(n0(y.Vh)) / fi[1]; if (a > 0.5 && b > 0.5 && a + b > en2.t) en2 = { t: a + b, ad: y.ad }; }
      if (en2.t) L.push(enCok(A + '22.5.1.10', 'İki yönlü kesme etkileşimi', en2.t, 1.5, '', { hesap: `${en2.ad}: Vub/φVnb + Vuh/φVnh` }));
    }
  } else L.push(eksik(A + '22.4', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; yalnız kesit ve donatı kuralları denetlendi'));
  P.Npmax = Npmax(k); P.ro = ro;
  return { liste: L, kapasite: P };
}
