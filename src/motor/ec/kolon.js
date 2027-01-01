/* Kolon: EN 1992-1-1 5.8, 6.1, 6.2, 8, 9.5 ve EN 1998-1 5.4.2.3, 5.4.3.2, 5.5.2.2, 5.5.3.2, 5.6 */
import { ADET } from '../../dil.js';
import { alan, kenet, malzeme, n0, tr } from '../tipler/ortak.js';
import { kesitYap, uret } from '../tipler/kolon.js';
import { etkilesim, cevre, ikiEksenliOran, enBuyukMr, Npmax } from '../kesit.js';
import { enAz, enCok, dayanim, sart, uyari, bilgi, eksik, adli } from '../bicim.js';
import { altBul, kolonSurek } from '../sureklilik.js';
import { kesitTut } from '../tutulma.js';
import { E2, E8, dch, dcm, dcl, vrdc, vrd, roWmin, muFi, malzemeSat, cnom, netAra, sargiAlfa } from './ortak.js';

const satirlar = g => adli(g.yukler).filter(y => [y.N, y.Mb, y.Mh, y.Vb, y.Vh].some(v => n0(v) !== 0));

export function denetle(g, ayar, u, ctx) {
  const o = u.ozet, m = malzeme(ayar), H = dch(ayar), M = dcm(ayar), Lw = dcl(ayar), L = [], P = { kesit: null }, D = o.D, md = (h, md_, l) => H ? E8 + h : M ? E8 + md_ : E2 + l;
  const cb = n0(g.cb), ce = n0(g.ce), sc = n0(g.sc) * 10, so = n0(g.so) * 10, sj = (n0(g.sj) || n0(g.sc)) * 10, pp = n0(g.pp), Ac = o.Ac * 100, As = o.n * alan(cb), ro = As / Ac * 100, fe = ce / 10;
  const yk = satirlar(g), k = kesitYap(g, ayar, o), bk = [o.b, o.h], bmin = o.bmin * 10, ln = o.ln * 10, E = yk.filter(y => y.E);
  const Nsis = Math.max(n0(g.Ndm), ...E.map(y => n0(y.N))), Nmax = Math.max(n0(g.Ndm), ...yk.map(y => n0(y.N))), Nmin = Math.min(0, ...E.map(y => n0(y.N))), nud = Nsis * 1e3 / (Ac * m.fcd);

  malzemeSat(L, m, ayar);
  if (H) L.push(enAz(E8 + '5.5.1.2.2', D ? 'Kolon çapı' : 'En küçük kesit boyutu', bmin, 250, 'mm'));
  if (!Lw) {
    if (Nsis > 0) L.push(enCok(md('5.5.3.2.1', '5.4.3.2.1'), 'Boyutsuz eksenel kuvvet νd', nud, H ? 0.55 : 0.65, '', { kim: 'N', lim: (H ? 0.55 : 0.65) * Ac * m.fcd / 1e3, hesap: `NEd/(Ac·fcd) = ${tr(Nsis, 0)}·10³ / (${tr(Ac / 100, 0)}·10²·${tr(m.fcd, 1)})` }));
    else L.push(eksik(md('5.5.3.2.1', '5.4.3.2.1'), 'Boyutsuz eksenel kuvvet νd', 'Deprem birleşimindeki eksenel kuvvet girilmedi; νd denetlenmedi'));
  }

  /* Boyuna donatı */
  if (Lw) {
    const rmin = Math.max(0.1 * Math.max(0, Nmax) * 1e3 / m.fyd, 0.002 * Ac) / Ac * 100;
    L.push(enAz(E2 + '9.5.2', 'Boyuna donatı oranı', ro, rmin, '%', { hesap: `max(0,10·NEd/fyd; 0,002·Ac); ρ = ${o.n}·${tr(alan(cb), 0)} / ${tr(Ac, 0)}` }), enCok(E2 + '9.5.2', 'Boyuna donatı oranı', ro, 4, '%'), enAz(E2 + '9.5.2', 'Boyuna donatı çapı', cb, 8, 'mm'));
  } else {
    const b1 = E8 + '5.4.3.2.2';
    L.push(enAz(b1, 'Boyuna donatı oranı', ro, 1, '%', { hesap: `ρ = ${o.n}·${tr(alan(cb), 0)} / ${tr(Ac, 0)} = %${tr(ro, 2)}` }), enCok(b1, 'Boyuna donatı oranı', ro, 4, '%'));
    if (!D) L.push(enAz(b1, 'Her yüzde çubuk sayısı', Math.min(n0(g.nx), n0(g.ny)), 3, ADET, { not: 'Köşe çubukları arasında en az bir ara çubuk' }));
  }
  if (D) L.push(enAz(E2 + '9.5.2', 'Çubuk sayısı', o.n, 4, ADET));
  const alt = altBul(g, ctx, 'kolon'), cek = Nmin < 0 && !Lw ? 1.5 : 1, lb = kenet(cb, ayar) * cek;
  if (g.ekTip !== 'manson') {
    if (!alt) L.push(enCok(E2 + '9.5.2', 'Bindirmeli kesitte donatı oranı', 2 * ro, 8, '%', { not: 'Bütün çubuklar aynı kesitte ekli' }));
    L.push(enAz(E2 + '8.7.3', 'Bindirme boyu', o.l0, Math.max(1.5 * lb, 1.5 * cb, 20), 'cm', { hesap: `α6·ℓb,rqd = 1,5·${tr(lb * 10, 0)} mm${cek > 1 ? ' (kolonda çekme var: 1,5 kat, EN 1998-1 5.6.2.1)' : ''}` }));
    if (cb > 32) L.push(sart(E2 + '8.8', 'Bindirmeli ek', false, 'φ32’den kalın çubuk bindirmeyle eklenmez'));
    const dis = o.zs >= o.lc0 - 0.05 && o.zs + o.l0 <= o.ln - o.lc0 + 0.05;
    L.push((dis ? sart : uyari)(E2 + '8.7.2', 'Bindirmenin yeri', dis ? true : 'Bindirme, momentin büyük olduğu uç bölgeye giriyor; manşon ya da daha ince çubuk düşünülmeli', dis ? 'Bindirme sarılma bölgelerinin dışında' : undefined));
    const sl = o.sl * 10, sS = Lw ? 0.6 * Math.min(20 * cb, bmin, 400) : Math.min(bmin / 4, 100);
    L.push(enCok(Lw ? E2 + '9.5.3' : E8 + '5.6.3', 'Bindirme boyunca etriye aralığı', sl, sS, 'mm', { hesap: Lw ? '0,6·min(20φ; b; 400)' : 'min(h/4; 100) mm' }));
    if (!Lw) L.push(enAz(E8 + '5.6.3', 'Bindirmede etriye kolu alanı', alan(ce), sl * cb / 50 * m.fyd / m.fywd, 'mm²', { hesap: 'Ast = s·(dbL/50)·fyld/fywd' }));
  } else L.push(bilgi(E8 + '5.6.3', 'Manşonlu ek', 'Manşon, seçilen süneklik sınıfına uygun deneylerle belgelenmiş olmalı'));
  L.push(...kolonSurek(g, o, ctx, { alt, a: alt && uret(alt.g, ayar).ozet, lb: alt && kenet(n0(alt.g.cb), ayar), madde: E2 + '8.4', oran: E2 + '9.5.2', ust: 8, ken: alt && `alttaki çubuk karşı kirişin içinde en az ${tr(kenet(n0(alt.g.cb), ayar), 0)} cm kenetlenir, üst kat çubuğu ayrı filizle başlar`, manson: E8 + '5.6.3' }));
  if (g.konum === 'son') L.push(enAz(E2 + '8.4', 'Son katta kenetlenme, a + b', o.sonA + o.sonKanca - (H ? 0.5 * cb : 0), lb, 'cm', { hesap: `ℓb,rqd = ${tr(lb * 10, 0)} mm; a = ${tr(o.sonA, 1)} cm kiriş içinde, b = ${tr(o.sonKanca, 1)} cm gönye${H ? '; DCH: kiriş yüzünden 5dbL içeriden ölçülür (5.6.1)' : ''}` }));
  if (g.konum === 'temel') L.push(enAz(E2 + '8.4', 'Filizin temeldeki kenetlenmesi', n0(g.ht) - 5 + Math.max(1.6 * cb, 30) - (H ? 0.5 * cb : 0), lb, 'cm', { hesap: `ℓb,rqd = ${tr(lb * 10, 0)} mm, gönye dahil` }));
  const X = o.b / 2 - pp - fe - cb / 20, Yy = o.h / 2 - pp - fe - cb / 20, T = D ? null : kesitTut({ X, Y: Yy, nx: Math.max(2, n0(g.nx)), ny: Math.max(2, n0(g.ny)), kolX: o.kolX, kolY: o.kolY, cap: cb });
  const net = D ? 2 * X * Math.sin(Math.PI / o.n) * 10 - cb : Math.min(2 * X * 10 / (Math.max(2, g.nx) - 1), 2 * Yy * 10 / (Math.max(2, g.ny) - 1)) - cb;
  L.push(enAz(E2 + '8.2', 'Boyuna çubuk net aralığı', net, netAra(cb, ayar), 'mm', { hesap: 'max(φ; Dmax + 5; 20 mm)' }));
  const ciroz = o.kolX.length || o.kolY.length ? ce : 0;
  L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü (çiroz dışı)', pp * 10 - ciroz, cnom(ce), 'mm', { not: 'XC1, S4, Δcdev = 10 mm; ağır çevre sınıfında artar' }));
  L.push(enAz(E2 + '4.4.1.2', 'Boyuna çubuğun net örtüsü', pp * 10 + ce, cb + 10, 'mm', { hesap: 'cmin,b + Δcdev = φ + 10 mm' }));

  /* Enine donatı */
  const sEc2 = Math.min(20 * cb, bmin, 400), b0 = o.A * 10 - ce, h0 = (D ? o.A : o.B) * 10 - ce, b0m = Math.min(b0, h0);
  L.push(enAz(E2 + '9.5.3', 'Etriye çapı', ce, Math.max(6, cb / 4), 'mm', { hesap: 'max(6; φ/4) mm' }));
  if (H) L.push(enAz(E8 + '5.5.3.2.2', 'Etriye çapı', ce, 0.4 * cb * Math.sqrt(m.fyd / m.fywd), 'mm', { hesap: '0,4·dbL·√(fydL/fydw)' }));
  if (!Lw) L.push(bilgi(md('5.5.3.2.2', '5.4.3.2.2'), 'Sarılma bölgesi boyu', `max(${H ? '1,5·' : ''}${tr(Math.max(o.b, o.h), 0)}; ${tr(o.ln, 0)}/6; ${H ? 60 : 45}) = ${tr(o.lc0, 1)} cm${o.lc > o.lc0 ? `; en alttaki iki katta sıkı etriye 1,5 kat boyda, ${tr(o.lc, 1)} cm (5.5.3.2.2(13))` : ''}`));
  if (!Lw && bmin < ln / 10) L.push(uyari(E8 + '5.4.1.2.2', 'En küçük kesit boyutu', `θ > 0,10 ise en küçük boyut, momentin sıfır olduğu yerin kolon ucuna büyük uzaklığının 1/10’undan az olamaz; ${tr(bmin, 0)} mm < ℓcl/10 = ${tr(ln / 10, 0)} mm`));
  if (!Lw && o.ln / Math.max(o.b, o.h) < 3) L.push(sart(E8 + '5.4.3.2.2', 'Kısa kolon', !!g.kisa, g.kisa ? 'Bütün boy sarılma bölgesi' : 'ℓcl/hc < 3: bütün boy kritik bölge sayılır, “Kısa kolon” seçilmeli'));
  const s1 = Lw ? 0.6 * sEc2 : H ? Math.min((b0m - ce) / 3, 125, 6 * cb) : Math.min(b0m / 2, 175, 8 * cb);
  L.push(enCok(md('5.5.3.2.2', '5.4.3.2.2', '9.5.3'), 'Sarılma bölgesi aralığı', sc, Math.min(s1, sEc2 * 0.6), 'mm', { hesap: Lw ? '0,6·min(20φ; b; 400) mm' : H ? `min(b0/3 = ${tr((b0m - ce) / 3, 0)}; 125; 6dbL = ${6 * cb}) mm` : `min(b0/2 = ${tr(b0m / 2, 0)}; 175; 8dbL = ${8 * cb}) mm` }));
  if (!D) {
    L.push(sart(E2 + '9.5.3', 'Çubukların tutulması', T.acik <= 150 + 1e-6, `Tutulmayan çubuktan tutulan çubuğa uzaklık ${tr(T.acik, 0)} mm, sınır 150 mm`));
    if (!Lw) L.push(enCok(md('5.5.3.2.2', '5.4.3.2.2'), 'Tutulan çubuk aralığı', T.ara, H ? 150 : 200, 'mm'));
  }
  if (!Lw) {
    // Sargı donatısı
    const hac = D ? 4 * alan(ce) / (b0 * sc) : alan(ce) * ((2 + o.kolY.length) * b0 + (2 + o.kolX.length) * h0) / (sc * b0 * h0), om = hac * m.fywd / m.fcd;
    const taban = g.konum === 'temel', al = D ? Math.pow(Math.max(0, 1 - sc / (2 * b0)), 2) : sargiAlfa(T.dizi, b0, h0, sc), gev = M && nud < 0.2 && (+ayar.q || 9) <= 2;
    const wmin = H ? (taban ? 0.12 : 0.08) : taban ? 0.08 : 0;
    if (!gev && wmin) L.push(enAz(md('5.5.3.2.2', '5.4.3.2.2'), 'Mekanik sargı oranı ωwd', om, wmin, '', { hesap: `Etriye hacmi / çekirdek hacmi·fywd/fcd = ${tr(hac, 4)}·${tr(m.fywd, 0)}/${tr(m.fcd, 1)}` }));
    if (gev) L.push(bilgi(E8 + '5.4.3.2.2', 'Sargı donatısı', 'νd < 0,2 ve q ≤ 2,0: taban sargısı EN 1992-1-1’e göre belirlenebilir'));
    else if (taban || H) {
      const mu = muFi(ayar, m, taban ? 1 : g.gucluK ? 2 / 3 : 1);
      if (Nsis > 0) for (const [ad, bc, b00] of D ? [['', o.b * 10, b0]] : [[', b yönü', o.h * 10, h0], [', h yönü', o.b * 10, b0]]) {
        const ger = Math.max(0, 30 * mu * nud * (m.fyd / m.Es) * bc / b00 - 0.035);
        L.push(enAz(md('5.5.3.2.2', '5.4.3.2.2'), 'Sargı etkinliği α·ωwd' + ad, al * om, ger, '', { oran: al * om > 0 ? ger / (al * om) : Infinity, hesap: `30·μφ·νd·εsy,d·bc/b0 − 0,035; μφ = ${tr(mu, 1)}${+ayar.q0 ? '' : ' (q0 deprem sayfasından gelmedi, çerçeve değeri alındı)'}, νd = ${tr(nud, 2)}, α = ${tr(al, 2)}, ωwd = ${tr(om, 3)}` }));
      }
    }
  }
  if (!g.kisa) L.push(enCok(E2 + '9.5.3', 'Orta bölge aralığı', so, sEc2, 'mm', { hesap: 'min(20φ; b; 400) mm' }));
  L.push(enCok(Lw ? E2 + '9.5.3' : E8 + '5.4.3.3', 'Birleşim bölgesi aralığı', sj, s1, 'mm', Lw ? {} : { not: 'Dört yanından kirişle kuşatılan birleşimde iki katına, en çok 150 mm’ye çıkabilir' }));

  /* Eksenel kuvvet ve eğilme */
  P.kesit = k; P.egri = { b: etkilesim(k, 0), h: etkilesim(k, Math.PI / 2) }; P.noktalar = [];
  if (yk.length) {
    const Nr = Npmax(k), nr = Math.max(0, Nmax) * 1e3 / (Ac * m.fcd), om = As * m.fyd / (Ac * m.fcd), lk = Math.max(0.1, n0(g.k)) * ln, fef = Math.max(0, g.fef == null || g.fef === '' ? 1.5 : n0(g.fef)), rm = Math.max(-1, Math.min(1, n0(g.m12)));
    L.push(dayanim(E2 + '6.1', 'Eksenel kuvvet sınırı', Math.max(...yk.map(y => n0(y.N))), Nr, 'kN', { kim: Lw ? 'N' : undefined, hesap: 'NRd = fcd·(Ac − As) + As·min(fyd; εc2·Es)' }));
    const nar = [null, null];
    bk.forEach((d0, i) => {
      if (D && i) { nar[1] = nar[0]; return; }
      const h = d0 * 10, ir = D ? h / 4 : h / Math.sqrt(12), lam = lk / ir, Af = 1 / (1 + 0.2 * fef), Bf = Math.sqrt(1 + 2 * om), Cf = g.onlenmis ? 1.7 - rm : 0.7, lim = nr > 0 ? 20 * Af * Bf * Cf / Math.sqrt(nr) : Infinity, yon = D ? '' : i ? ', h yönü' : ', b yönü';
      if (lam <= lim) { L.push(enCok(E2 + '5.8.3.1', 'Narinlik λ = ℓ0/i' + yon, lam, Math.min(lim, 999), '', { hesap: `λlim = 20·A·B·C/√n = 20·${tr(Af, 2)}·${tr(Bf, 2)}·${tr(Cf, 2)}/√${tr(nr, 2)}`, not: 'İkinci mertebe etkisi ihmal edilir' })); return; }
      // 5.8.8 nominal eğrilik yöntemi
      const d = h / 2 + Math.sqrt(k.cubuk.reduce((t, c) => t + (i ? c.y - k.yo : c.x - k.xo) ** 2, 0) / k.cubuk.length), be = 0.35 + m.fck / 200 - lam / 150, Kf = Math.max(1, 1 + be * fef);
      nar[i] = { lam, e2: n => { const nu = 1 + om, nn = Math.max(0, n) * 1e3 / (Ac * m.fcd), Kr = Math.min(1, Math.max(0, (nu - nn) / (nu - 0.4))); return Kr * Kf * (m.fyd / m.Es) / (0.45 * d) * lk * lk / 10; } };
      L.push(uyari(E2 + '5.8.8', 'Narinlik λ = ℓ0/i' + yon, `${tr(lam, 1)} > ${tr(lim, 1)}; ikinci mertebe momenti nominal eğrilikle eklendi, e2 = ${tr(nar[i].e2(Nmax), 0)} mm`, { hesap: `φef = ${tr(fef, 2)}, Kφ = ${tr(Kf, 2)}, d = h/2 + is = ${tr(d, 0)} mm` }));
    });
    const mom = (i, M, y, kus) => {
      const N = Math.max(0, n0(y.N)), h = bk[i] * 10, ei = y.E ? 0 : lk / 400 * kus, M02 = M + N * ei / 1e3, a = nar[i];
      let r = M02; if (a) { const M2 = N * a.e2(N) / 1e3, M01 = rm * M + N * ei / 1e3, M0e = g.onlenmis ? Math.max(0.6 * M02 + 0.4 * M01, 0.4 * M02) : M02; r = Math.max(M02, M0e + M2, Math.abs(M01) + 0.5 * M2); }
      return kus ? Math.max(r, N * Math.max(h / 30, 20) / 1e3) : r;
    };
    let en = { oran: -1 };
    for (const y of yk) {
      const N = n0(y.N), Mb = Math.abs(n0(y.Mb)), Mh = Math.abs(n0(y.Mh)), cv = cevre(k, N, D ? 24 : 72);
      for (const [x, z] of [[mom(0, Mb, y, 1), mom(1, Mh, y, 0)], [mom(0, Mb, y, 0), mom(1, Mh, y, 1)]]) { const r = ikiEksenliOran(k, N, x, z, cv); if (r.oran > en.oran) en = { oran: r.oran, Mr: r.Mr, N, x, z, ad: y.ad, cv }; }
      P.noktalar.push({ ad: y.ad, N, Mb: mom(0, Mb, y, 0), Mh: mom(1, Mh, y, 0) });
    }
    P.enKotu = en;
    L.push(dayanim(E2 + '6.1', 'Eksenel kuvvet + iki eksenli eğilme', Math.hypot(en.x, en.z), en.Mr, 'kNm', { oran: en.oran, durum: en.oran <= 1 ? 'uygun' : 'uygunsuz', hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN, Mb = ${tr(en.x, 0)}, Mh = ${tr(en.z, 0)} kNm; e0 = max(h/30; 20 mm), ei = ℓ0/400` }));

    /* Kesme */
    const Ne = (E.length ? E : yk).map(y => n0(y.N)), nMn = Math.min(...Ne), nMx = Math.max(...Ne), gR = H ? 1.3 : 1.1;
    P.kesme = [];
    [['b', 0, o.b, o.h, 'Vb', g.VDb, 2 + o.kolY.length], ['h', Math.PI / 2, o.h, o.b, 'Vh', g.VDh, 2 + o.kolX.length]].forEach(([yon, teta, d0, bw0, V, VD, kol], i) => {
      if (D && i) return;
      const d = D ? o.b * 5 + 2 * X * 10 / Math.PI : (d0 - pp) * 10 - ce - cb / 2, bw = D ? 0.9 * o.b * 10 : bw0 * 10, z = 0.9 * d, etk = D ? '' : `, ${yon} yönü`, VEd = Math.max(...yk.map(y => D ? Math.hypot(n0(y.Vb), n0(y.Vh)) : Math.abs(n0(y[V]))));
      const mp = enBuyukMr(k, teta, nMn, nMx); let Ve = VEd, kay = `VEd = ${tr(VEd, 0)} kN`;
      if (!Lw) {
        Ve = 2 * gR * mp.Mr / (o.ln / 100); kay = `VEd = 2·γRd·MRc/ℓcl = 2·${tr(gR, 1)}·${tr(mp.Mr, 0)}/${tr(o.ln / 100, 2)} = ${tr(Ve, 0)} kN`;
        if (n0(VD) > 0 && n0(VD) < Ve && !g.kisa) { Ve = n0(VD); kay += `; girilen sınır ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
        if (VEd > Ve) { Ve = VEd; kay += `; çözümlemedeki VEd = ${tr(VEd, 0)} kN daha büyük, o kullanıldı`; }
      }
      const Asw = (D ? 2 : kol) * alan(ce), sO = g.kisa ? sc : Math.max(so, o.sl * 10), q = { Ac, verim: D ? Math.PI / 4 : 1 }, kotu = s => [nMn, nMx].map(N => vrd(m, bw, z, Asw, s, { ...q, N })).reduce((a, b) => b.V < a.V ? b : a), R1 = kotu(sc), R2 = kotu(sO), Vc = vrdc(m, bw, d, { Asl: As / 2, N: nMn, Ac });
      const a1 = Lw ? E2 + '6.2.3' : E8 + (H ? '5.5.2.2' : '5.4.2.3'), yaz = R => `VRd,s = ${tr(R.s, 0)}, VRd,max = ${tr(R.max, 0)} kN, cotθ = ${tr(R.cot, 2)}; donatısız VRd,c = ${tr(Vc, 0)} kN`;
      L.push(dayanim(a1, 'Kesme, sarılma bölgesi' + etk, Ve, Math.max(R1.V, Vc), 'kN', { hesap: `${kay}; ${yaz(R1)}` }));
      if (!g.kisa) L.push(dayanim(a1, 'Kesme, orta bölge' + etk, Ve, Math.max(R2.V, Vc), 'kN', { hesap: yaz(R2) }));
      P.kesme.push({ yon, Ve, Vr: Math.max(R1.V, Vc), Mr: mp.Mr, N: mp.N });
    });
  } else L.push(eksik(E2 + '6.1', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; yalnız kesit ve donatı kuralları denetlendi'));
  P.Npmax = Npmax(k); P.ro = ro;
  return { liste: L, kapasite: P };
}
