/* Perde, ACI 318-19: özel perde 18.10, sıradan perde Bölüm 11. Düz, L, U, T, I ve kutu kesit. */
import { malzeme, alan, kenet } from '../malzeme.js';
import { phiAci, Npmax } from '../kesit.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, n0, tr } from '../bicim.js';
import { altBul, perdeSurek } from '../sureklilik.js';
import { uret as uretDuz } from '../tipler/perde.js';
import { uret as uretKollu } from '../tipler/kperde.js';
import { duvar, tabani, mdUyari, mrYon, cYon, mEnb, nEnb, egilme, ucGerilme } from '../tipler/duvar.js';
import { A, PHI_V, ozel, orta, ldh, malzemeSat, sargiOran, soHx, catKat, ktrSat, sikSat } from './ortak.js';

const mpr = (k, m) => ({ ...k, m: { ...m, fyd: 1.25 * m.fyk } });
export const alfaC = r => r <= 1.5 ? 0.25 : r >= 2 ? 0.17 : 0.25 - 0.08 * (r - 1.5) / 0.5;            // 18.10.4.1, 11.5.4.3
// 11.5.4.4: net çekmede αc = 0,17(1 + 0,29·Nu/Ag) ≥ 0; sig = Nu/Ag, MPa, çekme −
export const alfaN = (r, sig) => sig < 0 ? Math.max(0, 0.17 * (1 + 0.29 * sig)) : alfaC(r);
export const omegaV = (hwcs, H) => { const ns = Math.max(Math.round(hwcs / H), 0.00028 * hwcs * 10); return { ns, w: ns <= 6 ? 0.9 + ns / 10 : Math.min(1.8, 1.3 + ns / 30) }; }; // 18.10.3.1.3

export function denetle(g, ayar, u, ctx) {
  const D = duvar(g, ayar, u), { o, cok, tek, yon, yk, k: kn, H, Hw } = D, m = malzeme(ayar), S = ozel(ayar), L = [], cu = n0(g.cu), ce = n0(g.ce), cy = n0(g.cy), cd = n0(g.cd), se = n0(g.se) * 10, hu = D.hs * 10, kat = catKat(m), du = Math.max(0.5, n0(g.du)) / 100, kf = { ...kn, phi: phiAci(m) };
  malzemeSat(L, m, ayar);
  if (!S) L.push((orta(ayar) ? uyari : bilgi)(A + '18.2.1.6', 'Perde sınıfı', orta(ayar) ? 'ACI 318 yerinde dökme perdede orta süneklik sınıfı tanımlamaz; sıradan perde kuralları (Bölüm 11) uygulandı' : 'Sıradan perde: Bölüm 11 kuralları uygulandı'));
  for (const k of tek) {
    const boy = Math.min(D.hs, k.L);
    L.push(enAz(A + '11.3.1.1', 'Perde kalınlığı' + k.ek, k.b * 10, Math.max(100, boy * 10 / 25), 'mm', { hesap: `max(100; ${tr(boy * 10, 0)}/25) mm` }));
    if (S) L.push(enAz(A + '18.10.8.1', 'Uzunluk / kalınlık' + k.ek, k.L / k.b, 6, '', { not: 'Küçükse düşey perde parçası (wall pier) kuralları gerekir; program o kuralları denetlemez' }));
  }
  /* Uç ve köşe bölgeleri */
  const N = nEnb(D, g), e1 = A + '18.10.6.4', TB = tabani(g, ayar, ctx, D, d => mpr(d.k, m)); let sbeVar = false;
  const Vu = q => Math.max(0, ...yk.map(y => Math.abs(y['V' + q.e])));
  // 18.10.3.1: tasarım kesmesi Ve = Ωv·ωv·Vu ≤ 3Vu
  const buyut = q => { const r = Hw / q.Lw, Mu = TB.Md(q.e), Mp = Mu > 0 ? Math.max(...mrYon(TB.D, TB.k, q.e, TB.N)) : 0, w = r >= 2 ? omegaV(Hw, H).w : 1, Om = r > 1.5 ? Math.max(1.5, Mu > 0 ? Mp / Mu : 0) : 1; return { Mu, Mp, w, Om, c: Math.min(3, Om * w) }; };
  if (S && yk.length) for (const q of yon) {
    // Özel uç bölgesi gerekli mi? 18.10.6.2 yer değiştirme, 18.10.6.3 gerilme yöntemi
    const yerd = q.narin && n0(g.du) > 0, lw = q.Lw * 10, sinir = lw / (600 * 1.5 * du), bak = new Set();
    for (const i of [0, 1]) {
      const z = q.uc[i], c = cYon(kn, q.e, i, N), sig = ucGerilme(D, q.e, i), im = z.ad + Math.round(c); if (bak.has(im)) continue; bak.add(im);
      if (!cok && i) continue;
      const ad = cok ? `, ${z.ad}` : '', b = z.k.b * 10, gerek = !yerd ? sig > 0.2 * m.fck : g.kritik && c >= sinir, lbe = Math.max(c - 0.1 * lw, c / 2), yh = Math.max(D.hs / 16 * 10, c / lw >= 0.375 && q.narin ? 300 : 0);
      sbeVar = sbeVar || gerek;
      L.push(bilgi(A + (yerd ? '18.10.6.2' : '18.10.6.3'), 'Özel uç bölgesi' + ad, yerd
        ? g.kritik ? `${gerek ? 'Gerekli' : 'Gerekmez'}: c = ${tr(c, 0)} mm ${gerek ? '≥' : '<'} ℓw/(600·1,5δu/hwcs) = ${tr(sinir, 0)} mm` : 'Kritik yüksekliğin üstünde aranmaz'
        : `${gerek ? 'Gerekli' : 'Gerekmez'}: en büyük basınç gerilmesi ${tr(sig, 1)} MPa ${gerek ? '>' : '≤'} 0,2f'c = ${tr(0.2 * m.fck, 1)} MPa`));
      const Ag = z.boy * 10 * b, Ach = z.A * 10 * z.B * 10, kol = [[z.A * 10, z.kon.length, 'kalınlık doğrultusu'], [z.B * 10, 2, 'uzunluk doğrultusu']];
      if (gerek) {
        const V = Math.max(...yk.map(y => Math.abs(y['V' + q.e]))), M = mEnb(yk, q.e);
        if (V > 0 && q.narin) L.push(bilgi(A + '18.10.6.2', 'Özel uç bölgesinin yüksekliği' + ad, `Kritik kesitten en az max(ℓw; Mu/4Vu) = ${tr(Math.max(q.Lw, M / V / 4 * 100), 0)} cm yukarıya sürer`));
        L.push(enAz(e1, 'Uç bölgesi boyu' + ad, z.boy * 10, lbe, 'mm', { hesap: `max(c − 0,1ℓw; c/2), c = ${tr(c, 0)} mm` }));
        L.push(enAz(e1, 'Uç bölgesi kalınlığı' + ad, b, yh, 'mm', { hesap: yh > hu / 16 + 1e-6 ? 'c/ℓw ≥ 3/8: 300 mm' : `hu/16, hu = ${tr(hu, 0)} mm` }));
        if (yerd) {
          const ger = Math.sqrt(0.025 * c * lw), Ve = buyut(q).c * V * 1e3, dc = Math.max(1.5, 4 - lw / b * c / b / 50 - Ve / (0.66 * m.kfc * q.Acv));
          L.push(b >= ger ? enAz(A + '18.10.6.2', 'Kalınlık, √(0,025·c·ℓw)' + ad, b, ger, 'mm') : enAz(A + '18.10.6.2', 'Yer değiştirme kapasitesi δc/hwcs' + ad, dc, 150 * du, '%', { hesap: `4 − (ℓw/b)(c/b)/50 − Ve/(0,66√f'c·Acv); Ve = ${tr(Ve / 1e3, 0)} kN; sınır 1,5δu/hwcs. b < √(0,025·c·ℓw) = ${tr(ger, 0)} mm` }));
        }
        L.push(enCok(e1, 'Etriye aralığı' + ad, se, Math.min(b / 3, kat * cu, 150, soHx(z.ara)), 'mm', { hesap: `min(b/3 = ${tr(b / 3, 0)}; ${kat}db = ${kat * cu}; so = ${tr(soHx(z.ara), 0)}; 150) mm` }));
        L.push(enCok(e1, 'Tutulan çubuk aralığı hx' + ad, z.ara, Math.min(350, 2 * b / 3), 'mm', { hesap: 'min(350; 2b/3) mm' }));
        if (z.tip !== 'tam') L.push(enCok(e1, 'Etriyenin boy / kalınlık oranı' + ad, z.A * 10 / b, 2, '', { not: 'Büyükse uçta iki etriye üst üste bindirilir' }));
        const r = sargiOran(m, Ag, Ach, 0, 2);
        for (const [bc, n, dog] of kol) { const v = n * alan(ce), ger = Math.max(r.a, r.b) * se * bc; L.push(enAz(e1, `Sargı donatısı Ash${ad}, ${dog}`, v, ger, 'mm²', { hesap: `max(0,3(Ag/Ach − 1); 0,09)·f'c/fyt·s·bc, bc = ${tr(bc, 0)} mm, Ag/Ach = ${tr(Ag / Ach, 2)}` })); }
        if (z.tip !== 'serbest') {
          L.push(enAz(e1, 'Uç bölgesinin gövdeye uzaması' + ad, (z.boy - z.k.kar) * 10, 300, 'mm'));
          L.push(uyari(e1, 'Basınçtaki başlık' + ad, 'Özel uç bölgesi, basınçtaki etkili başlık genişliğini de kapsamalı; başlığın sarılmamış kısmı varsa sargı oraya da uzatılmalı'));
        }
        if (o.ht) L.push(enAz(e1, 'Etriyenin temel içindeki boyu' + ad, o.tBoy, 30, 'cm'));
      } else {
        const sin = 2.8 / m.fyk; // 18.10.6.5(b)
        if (z.ro > sin) {
          const yakin = g.kritik && q.narin, s5 = yakin ? Math.min(kat * cu, 150) : Math.min((m.fyk > 500 ? 6 : 8) * cu, m.fyk > 500 ? 150 : 200);
          L.push(enCok(A + '18.10.6.5', 'Etriye aralığı' + ad, se, s5, 'mm', { hesap: `Uçta ρ = %${tr(z.ro * 100, 2)} > 2,8/fy; ${yakin ? `min(${kat}db; 150)` : m.fyk > 500 ? 'min(6db; 150)' : 'min(8db; 200)'} mm` }));
          L.push(enCok(A + '18.10.6.5', 'Tutulan çubuk aralığı hx' + ad, z.ara, 350, 'mm'));
          if (isFinite(lbe)) L.push(enAz(A + '18.10.6.5', 'Uç bölgesi boyu' + ad, z.boy * 10, lbe, 'mm', { hesap: `max(c − 0,1ℓw; c/2), c = ${tr(c, 0)} mm` }));
        } else L.push(bilgi(A + '18.10.6.5', 'Uç etriyesi' + ad, `Uçta ρ = %${tr(z.ro * 100, 2)} ≤ 2,8/fy: sık etriye zorunlu değil`));
      }
      if (q.narin) { const x = 0.15 * q.Lw, As = z.k.uctaki(x, z.j || 0); L.push(enAz(A + '18.10.2.4', 'Uçta boyuna donatı oranı, 0,15ℓw' + ad, As / (x * z.k.b), 50 * m.kfc / m.fyk, '%', { hesap: `0,50√f'c/fy; ${tr(As, 0)} mm² / (${tr(x, 0)}×${tr(z.k.b, 0)} cm)` })); }
    }
  }
  else if (!S) {
    for (const z of D.tek.flatMap(k => k.blg.filter((q, i) => k.blg.findIndex(p => p.tip === q.tip) === i))) if (z.ro > 0.01) L.push(enCok(A + '11.7.4.1', 'Etriye aralığı' + (cok ? ', ' + z.ad : ''), se, Math.min(16 * cu, 48 * ce, z.k.b * 10), 'mm', { hesap: `Uçta ρ = %${tr(z.ro * 100, 2)} > %1: basınç donatısı etriyeyle tutulur; min(16db; 48dt; b) mm` }));
  }
  if (S || Math.max(...tek.flatMap(k => k.blg.map(z => z.ro))) > 0.01) L.push(enAz(A + '25.7.2.2', 'Etriye çapı', ce, cu > 32 ? 12.7 : 9.5, 'mm', { hesap: cu > 32 ? 'No. 36 ve üstünde No. 13' : 'No. 10' }));
  /* Ekler ve kenetlenme */
  if (S && g.kritik && yon.some(q => q.narin) && g.konum !== 'son') L.push(sart(A + '18.10.2.3', 'Uç bölgesinde bindirme yeri', !!o.manson, o.manson ? 'Uç bölgesi çubukları manşonlu; kritik kesitte Tip 2 manşon kullanılır (18.2.7)' : 'Kritik kesitin üstünde bir kat boyu (en çok 6 m) ve altında ℓd boyunca uç bölgesi çubuğuna bindirme yapılamaz; eki “Manşon” seçin'));
  const nk = S && g.kritik ? 1.25 : 1;
  if (!o.manson) L.push(enAz(A + '25.5.2.1', 'Bindirme boyu, uç bölgesi', o.l0u, nk * 0.13 * kenet(cu, ayar) * 10, 'cm', { hesap: `1,3ℓd${nk > 1 ? '; kritik kesitte 1,25fy için (18.10.2.3)' : ''}` }));
  if (tek.some(k => k.gx.length)) L.push(enAz(A + '25.5.2.1', 'Bindirme boyu, gövde', o.l0d, nk * 0.13 * kenet(cd, ayar) * 10, 'cm', { hesap: `1,3ℓd${nk > 1 ? '; kritik kesitte 1,25fy için (18.10.2.3)' : ''}` }));
  const ucb = o.cubuk.filter(c => c.rol === 'boyuna'), ucAra = Math.min(...ucb.flatMap((p, i) => ucb.slice(i + 1).map(q => Math.hypot(p.x - q.x, p.y - q.y)))) * 10; // uç bölgesi çubuklarının en küçük eksen aralığı, mm
  if (!o.manson) for (const k of tek) { const z = k.blg[0], n = Math.round(z.As / alan(cu) / 2); if (ucAra < 150 && n > 0) ktrSat(L, m, A + '25.4.2.2', ', uç bölgesi' + k.ek, cu, z.kon.length * alan(ce), se, n); }
  if (tek.some(k => k.gx.length)) sikSat(L, m, n0(g.sd) * 10);
  if (o.ht) { const [lh, cm, dr] = [[cu, ucAra], ...(tek.some(k => k.gx.length) ? [[cd, n0(g.sd) * 10]] : [])].map(([c, s]) => { const dar = s < 6 * c - 1e-6; return [nk * ldh(m, c, { dar }), c, dar]; }).sort((p, q) => q[0] - p[0])[0]; L.push(enAz(A + (S ? '18.13.2.2' : '25.4.3.1'), 'Filizin temeldeki kenetlenmesi, çekme', (o.ht - 5) * 10, lh, 'mm', { hesap: `Ø${cm}, kancalı ℓdh = ${tr(lh, 0)} mm${nk > 1 ? ' (1,25fy için)' : ''}${dr ? '; ψr = 1,6: aralık < 6db. Kancalar boyunca Ath ≥ 0,4Ahs etriye konursa 1,0' : ''}` })); }
  const altE = altBul(g, ctx, cok ? 'kperde' : 'perde'), uret = cok ? uretKollu : uretDuz;
  L.push(...perdeSurek(g, o, ctx, { alt: altE, a: altE && uret(altE.g, ayar).ozet, parca: cok, kur: { ek: A + '25.5.1.3', don: A + '18.10.2.3', boy: A + '18.10.1', taban: A + '18.10.3.1', ara: l0 => Math.min(l0 / 5, 15), araYaz: 'min(ℓst/5; 150 mm)' } }));
  /* Gövde */
  for (const k of tek) {
    const q = yon.find(x => x.P.includes(k)), r = Hw / k.L, kucuk = !S && yk.every(y => Math.abs(y['V' + q.e]) * 1e3 <= 0.5 * PHI_V * alfaN(r, y.N * 1e3 / D.Ac) * m.kfc * q.Acv), roD = k.roD || k.As / (k.L * k.b * 100);
    const ry = S ? 0.0025 : kucuk && cy <= 16 ? 0.002 : 0.0025, rd = S ? 0.0025 : kucuk ? cd <= 16 ? 0.0012 : 0.0015 : Math.max(0.0025, Math.min(k.roY, 0.0025 + 0.5 * (2.5 - r) * (k.roY - 0.0025))), md = A + (S ? '18.10.2.1' : kucuk ? '11.6.1' : '11.6.2');
    L.push(enAz(md, 'Gövde yatay donatı oranı' + k.ek, k.roY * 100, ry * 100, '%'), enAz(md, 'Gövde düşey donatı oranı' + k.ek, roD * 100, rd * 100, '%', { hesap: S || kucuk ? '' : '0,0025 + 0,5(2,5 − hw/ℓw)(ρt − 0,0025) ≥ 0,0025' }));
    if (S && !k.narin) L.push(enAz(A + '18.10.4.3', 'Düşey donatı ≥ yatay donatı' + k.ek, k.As / (k.L * k.b * 100) * 100, k.roY * 100, '%', { hesap: 'hw/ℓw ≤ 2' }));
    const ld = S ? 450 : Math.min(3 * k.b * 10, 450, kucuk ? 1e9 : k.L * 10 / 3), ly = S ? 450 : Math.min(3 * k.b * 10, 450, kucuk ? 1e9 : k.L * 10 / 5);
    L.push(enCok(A + (S ? '18.10.2.1' : '11.7.2.1'), 'Gövde düşey aralığı' + k.ek, n0(g.sd) * 10, ld, 'mm'), enCok(A + (S ? '18.10.2.1' : '11.7.3.1'), 'Gövde yatay aralığı' + k.ek, n0(g.sy) * 10, ly, 'mm'));
  }
  if (S && sbeVar && g.kritik && tek.some(k => k.gx.length)) {
    const sdG = Math.max(...tek.filter(k => k.gx.length).map(k => k.gx.length > 1 ? k.gx[1] - k.gx[0] : k.gov / 2)); // gövde çubuğu sırası aralığı, cm
    L.push(enAz(e1, 'Gövde çirozu', n0(g.cm2), 1e4 / (sdG * 30), 'adet/m²', { hesap: `Kritik yükseklikte her gövde çubuğu en çok 30 cm düşey arayla tutulur: 1/(${tr(sdG, 1)}·30 cm²)` }));
  }
  const lhY = ldh(m, cy, { dar: n0(g.sy) * 10 < 6 * cy }), icU = Math.min(...tek.flatMap(k => k.blg.filter(z => z.tip === 'serbest').map(z => z.boy - n0(g.pp))), Infinity);
  if (isFinite(icU)) L.push(enAz(S ? e1 : A + '11.7.3', 'Yatay donatının uçta kenetlenmesi', icU * 10, lhY, 'mm', { hesap: `Uç bölgesi içinde kancalı ℓdh = ${tr(lhY, 0)} mm` }));
  if (cok && o.bas) L.push(enAz(A + '25.4.3.1', 'Yatay donatının başlıkta kenetlenmesi', (o.K[1].b - n0(g.pp)) * 10, lhY, 'mm', { hesap: `Başlık içinde kancalı ℓdh = ${tr(lhY, 0)} mm` }));
  else if (cok) L.push(enAz(A + '25.5.2.1', 'Köşede yatay donatı bindirmesi', o.koseBoy, o.l0y, 'cm', { hesap: 'Dış yüz çubuğu köşeyi döner; 1,3ℓd' }));
  L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', n0(g.pp) * 10, 20, 'mm', { not: 'İç ortam; hava koşullarına açıkta 40 mm (No. 19 ve üstü 50 mm)' }));
  if (cok) for (const q of yon) {
    const dig = yon.find(x => x !== q), b = dig.P.map(k => o.bas && k.y ? (k.L - k.kar) / 2 : k.L - k.kar), ara = q.P.length > 1 ? (q.e === 'x' ? n0(g.Lk) - 2 * n0(g.bg) : n0(g.Lg) - 2 * n0(g.bk)) / 2 : Infinity, sinir = Math.min(ara, 0.25 * Hw), en = Math.max(...b.map((x, i) => dig.P[i].uc.every(t => t === 'kose') ? x / 2 : x));
    if (en > sinir + 0.05) L.push(uyari(A + '18.10.5.2', 'Etkili başlık genişliği' + q.ad, `Başlık çıkıntısı ${tr(en, 0)} cm > min(komşu gövdeye uzaklığın yarısı; 0,25hw) = ${tr(sinir, 0)} cm. Hesapta bütün kesit kullanıldı; başlık ucundaki donatı eğilmeye tam katılmayabilir`));
  }
  if (!yk.length) { L.push(eksik(A + '22.4', 'Eğilme ve kesme', 'Yük birleşimi girilmedi; dayanım denetlenmedi')); return { liste: L, kapasite: { kesit: kn, egri: {}, noktalar: [] } }; }
  /* Eğilme + eksenel */
  const { P, en } = egilme(D, kf), Nmx = Math.max(...yk.map(y => y.N)), Nr = 0.8 * Npmax(kf);
  if (Nmx > 0) L.push(dayanim(A + '22.4.2.1', 'Eksenel kuvvet sınırı', Nmx, Nr, 'kN', { kim: 'N', hesap: "φPn,max = 0,65·0,80·[0,85f'c(Ag − Ast) + fy·Ast]" }));
  L.push(dayanim(A + '22.4', cok ? 'Eksenel kuvvet + iki eksenli eğilme' : 'Eksenel kuvvet + eğilme', en.M, en.Mr, 'kNm', { hesap: `Elverişsiz birleşim ${en.ad}: N = ${tr(en.N, 0)} kN${cok ? `, Mx = ${tr(en.Mx, 0)}, My = ${tr(en.My, 0)} kNm` : ''}; φ çekme çubuğunun uzamasına göre 0,65–0,90 (Tablo 21.2.2), bütün çubuklar hesapta` }));
  { const t = Math.min(...D.P.map(k => k.b)) * 10, kl = D.hs * 10, c = 1 - (kl / (32 * t)) ** 2, Pn = 0.65 * 0.55 * m.fck * D.Ac * c / 1e3, ac = `φ·0,55f'c·Ag·[1 − (kℓc/32h)²], k = 1,0, ℓc = ${tr(kl, 0)} mm, h = ${tr(t, 0)} mm`; // 11.5.3.1
    if (Nmx > 0) L.push(c > 0 && Nmx <= Pn ? dayanim(A + '11.5.3.1', 'Düzlem dışı eksenel dayanım', Nmx, Pn, 'kN', { hesap: ac, not: 'Bileşke kuvvet kalınlığın orta üçte birinde olmalı; düzlem dışı moment girilmez' }) : uyari(A + '11.5.3.1', 'Düzlem dışı eksenel dayanım', `Basitleştirilmiş yöntem yetmiyor (Nu = ${tr(Nmx, 0)} kN, φPn = ${tr(Math.max(0, Pn), 0)} kN): düzlem dışı ikinci mertebe etkisini ayrıca hesaplayın (6.6.4 ya da 11.8)`)); }
  /* Kesme */
  if (S) for (const q of yon) mdUyari(L, A + '18.10.3.1', g, D, TB, q);
  if (S && TB.yok) L.push(uyari(A + '18.10.3.1', 'Perdenin taban kesiti', 'Seçilen taban perdesi projede yok ya da yükü girilmemiş; Mpr/Mu bu kesitten alındı'));
  else if (S && TB.kendi && !g.kritik) L.push(uyari(A + '18.10.3.1', 'Perdenin taban kesiti', 'Üst kat perdesinde Mpr/Mu oranı tabandan alınır. Aynı perdenin en alt katını seçin; şimdi bu kesitin oranı kullanıldı'));
  const kesme = [];
  for (const q of yon) {
    const V = Vu(q), r = Hw / q.Lw; if (!(V > 0)) { L.push(eksik(A + (S ? '18.10.4.1' : '11.5.4.3'), 'Kesme dayanımı' + q.ad, 'Kesme kuvveti girilmedi; kesme denetlenmedi')); continue; }
    const VnN = sig => q.P.reduce((t, k) => t + k.L * k.b * 100 * (alfaN(Hw / k.L, sig) * m.kfc + k.roY * m.fywd), 0) / 1e3, sg = y => S ? 0 : Math.min(0, y.N * 1e3 / D.Ac);
    const ek = yk.reduce((p, y) => Math.abs(y['V' + q.e]) / VnN(sg(y)) > Math.abs(p['V' + q.e]) / VnN(sg(p)) ? y : p), sig = sg(ek), Vn = VnN(sig); // sıradan perdede çekme αc’yi düşürür: en elverişsiz birleşim
    let Ve = V, Vk = S ? V : Math.abs(ek['V' + q.e]), ac = `Vu = ${tr(Vk, 0)} kN${sig < 0 ? `; ${ek.ad}: net çekme, αc = 0,17(1 + 0,29·Nu/Ag) (11.5.4.4)` : ''}`, phi = PHI_V;
    if (S) {
      const { Mu, Mp, w, Om, c } = buyut(q), Mn = Mu > 0 ? Math.max(...mrYon(TB.D, TB.D.k, q.e, TB.N)) : 0;
      Ve = Vk = c * V; ac = `Ve = Ωv·ωv·Vu = ${tr(Om, 2)}·${tr(w, 2)}·${tr(V, 0)} = ${tr(Ve, 0)} kN${Om * w > 3 ? ' (en çok 3Vu)' : ''}${Mu > 0 && r > 1.5 ? `; Mpr/Mu = ${tr(Mp, 0)}/${tr(Mu, 0)}${TB.kendi ? '' : `, ${TB.ad} kesitinden`}` : ''}`;
      if (Mu > 0 && Vn < V * Mn / Mu) { phi = 0.6; ac += '; Vn, Mn’ye karşılık gelen kesmeden küçük: φ = 0,60 (21.2.4.1)'; }
    }
    L.push(dayanim(A + (S ? '18.10.4.1' : '11.5.4.3'), 'Kesme dayanımı' + q.ad, Vk, phi * Vn, 'kN', { hesap: `${ac}; φVn = ${tr(phi, 2)}·Acv(αc√f'c + ρt·fyt), αc = ${tr(alfaN(r, sig), sig < 0 ? 3 : 2)}` }));
    L.push(dayanim(A + (S ? '18.10.4.4' : '11.5.4.2'), "Kesme üst sınırı 0,66√f'c·Acv" + q.ad, Ve, phi * 0.66 * m.kfc * q.Acv / 1e3, 'kN'));
    const As0 = q.P.reduce((t, k) => t + k.As, 0); let sur = null;
    for (const y of yk) { const v = Ve * Math.abs(y['V' + q.e]) / V, ck = Math.max(0, -y.N); if (!v) continue; const As = As0 * Math.max(0, 1 - ck * 1e3 / m.fyk / kn.As), Vs = PHI_V * Math.min(As * Math.min(m.fyk, 420), 0.2 * m.fck * q.Acv, (3.3 + 0.08 * m.fck) * q.Acv, 11 * q.Acv) / 1e3; if (!sur || v / Vs > sur.v / sur.Vs) sur = { v, Vs, ck, ad: y.ad }; }
    L.push(dayanim(A + '22.9.4.2', 'Kesme sürtünmesi, yatay derz' + q.ad, sur.v, sur.Vs, 'kN', { hesap: `φμAvf·fy, 6 mm pürüzlendirilmiş yüzeyde μ = 1,0; basıncın katkısı sayılmadı${sur.ck ? `; ${sur.ad} birleşimindeki çekmeyi karşılayan donatı düşüldü` : ''}` }));
    kesme.push({ yon: q.e, Ve, Vr: phi * Vn });
  }
  if (cok) { P.kesme = kesme; L.push(bilgi(A + '18.10.4', 'Burulma ve parçaların kesme payı', `Burulma momenti denetlenmez${yon[1].P.length > 1 ? '; aynı yöndeki parçalara kesme alanlarıyla orantılı dağıtılır. Bir parçanın payı çözümde daha büyükse V değerini ona göre artırın' : ''}`)); }
  else if (kesme.length) { P.Ve = kesme[0].Ve; P.Vr = kesme[0].Vr; }
  if (g.bagK) L.push(bilgi(A + '18.10.7', 'Bağ kirişleri', 'Boşluklu perdenin bağ kirişleri bu programda denetlenmez'));
  if (Math.max(...D.P.map(k => k.L)) > n0(ayar.stokBoy || 1200)) L.push(uyari(A + '25.5.2.1', 'Yatay donatı eki', 'Çubuk boyu yetmiyor; bindirme en az 1,3ℓd ve şaşırtmalı'));
  return { liste: L, kapasite: P };
}
