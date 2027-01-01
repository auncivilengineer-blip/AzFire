/* Kolon–kiriş birleşimi: EN 1998-1 4.4.2.3, 5.4.3.3 (DCM), 5.5.2.3 ve 5.5.3.3 (DCH) */
import { ADET } from '../../dil.js';
import { n0, tr, alan, malzeme } from '../tipler/ortak.js';
import * as kolon from '../tipler/kolon.js';
import * as kiris from '../tipler/kiris.js';
import { enAz, enCok, dayanim, sart, bilgi, eksik } from '../bicim.js';
import { E2, E8, dch, dcl, muFi } from './ortak.js';

export function denetle(g, ayar, u) {
  const { a, us, sl, sg, C, W, kh } = u.ozet, m = malzeme(ayar), H = dch(ayar), N0 = dcl(ayar), L = [], P = {}, gc = E8 + '4.4.2.3(4)';
  if (!a || (!sl && !sg)) return { liste: [eksik(N0 ? E2 + '9.5' : E8 + (H ? '5.5.3.3' : '5.4.3.3'), 'Kolon-kiriş birleşimi', 'Alttaki kolonu ve en az bir kirişi seçin')], kapasite: null };
  const Ks = sl && kiris.kapasite(sl.g, ayar, sl.u), Kg = sg && kiris.kapasite(sg.g, ayar, sg.u), yN = q => (q.g.yukler || []).filter(y => y.E && n0(y.N)).map(y => n0(y.N));
  const kolM = q => { const l = yN(q); let r = null; for (const n of l.length ? l : [0]) { const M = kolon.mrKolon(q.g, ayar, q.u, g.yon, n); if (!r || M < r.M) r = { M, N: n }; } return r; };
  const Ma = kolM(a), Mu = us ? kolM(us) : null, kM = Ma.M + (Mu ? Mu.M : 0), y1 = (Ks ? Ks.sagN.Mr : 0) + (Kg ? Kg.solP.Mr : 0), y2 = (Ks ? Ks.sagP.Mr : 0) + (Kg ? Kg.solN.Mr : 0), kr = Math.max(y1, y2); P.gk = { kolon: [Ma, Mu], y1, y2, kM, kat: 1.3 };
  if (N0) L.push(bilgi(E8 + '5.3', 'Süneklik', 'DCL: güçlü kolon ve düğüm kesmesi için EN 1998-1 koşulu aranmaz; EN 1992-1-1 ayrıntı kuralları geçerli'));
  else if (g.sonKat) L.push(bilgi(gc, 'Güçlü kolon', 'Çok katlı binada en üst katta koşul aranmaz'));
  else if (!us) L.push(eksik(gc, 'Güçlü kolon', 'Üstteki kolon seçilmedi; ΣMRc ≥ 1,3·ΣMRb denetlenmedi'));
  else L.push(dayanim(gc, 'Kolonlar kirişlerden güçlü', 1.3 * kr, kM, 'kNm', { hesap: `ΣMRc = ${tr(Ma.M, 0)} + ${tr(Mu.M, 0)} (N = ${tr(Ma.N, 0)} ve ${tr(Mu.N, 0)} kN); 1,3·ΣMRb = 1,3·max(${tr(y1, 0)}; ${tr(y2, 0)}); oran ${tr(kM / kr, 2)}`, not: 'Kirişin etkili tabla genişliğindeki döşeme donatısı da ΣMRb’ye girer (5.4.3.1.1); programda yalnız kiriş çubukları sayılır' }));
  const bw = Math.min(sl ? n0(sl.g.bw) : Infinity, sg ? n0(sg.g.bw) : Infinity), bj = W > bw ? Math.min(W, bw + 0.5 * C) : Math.min(bw, W + 0.5 * C), o = a.u.ozet, ce = n0(a.g.ce), cb = n0(a.g.cb), pp = n0(a.g.pp), sj = (n0(a.g.sj) || n0(a.g.sc)) * 10, ic = !!(sl && sg), As1 = Math.max(Ks ? Ks.sagN.As : 0, Kg ? Kg.solN.As : 0), t1 = (Ks ? Ks.sagN.As : 0) + (Kg ? Kg.solP.As : 0), t2 = (Ks ? Ks.sagP.As : 0) + (Kg ? Kg.solN.As : 0), As = ic ? Math.max(t1, t2) : As1, As2 = Math.max(Ks ? Ks.sagP.As : 0, Kg ? Kg.solP.As : 0);
  if (!N0) {
    const b0 = Math.min(o.A, o.B) * 10 - ce, md = E8 + (H ? '5.5.3.3' : '5.4.3.3(1)'), lim = H ? Math.min((b0 - ce) / 3, 125, 6 * cb) : Math.min(b0 / 2, 175, 8 * cb), sc = n0(a.g.sc) * 10, kus = !!g.kus;
    L.push(enCok(E8 + (kus ? '5.4.3.3(2)' : H ? '5.5.3.3(7)' : '5.4.3.3(1)'), 'Birleşimde etriye aralığı', sj, kus ? Math.min(2 * Math.min(lim, sc || lim), 150) : Math.min(lim, sc || lim), 'mm', { hesap: kus ? 'Dört yandan kuşatılmış: kritik bölge aralığının 2 katı, en çok 150 mm' : `Kolon kritik bölgesinden seyrek olamaz: min(${H ? 'b0/3; 125; 6dbL' : 'b0/2; 175; 8dbL'}; ${tr(sc, 0)} mm)` }));
    if (kus) L.push(sart(E8 + '5.4.3.3(2)', 'Kuşatılmışlık koşulu', bw >= 0.75 * W, `En dar kiriş ${tr(bw, 0)} cm, kolon genişliğinin 3/4’ü ${tr(0.75 * W, 1)} cm; öteki iki kirişi siz denetleyin`));
    const hy = g.yon === 'h', ara = (hy ? n0(a.g.ny) : n0(a.g.nx)) - 2; L.push(enAz(E8 + '5.4.3.3(3)', 'Her yüzde köşeler arası düşey çubuk', ara, 1, ADET));
    if (H) {
      const Vk = n0(g.Vkol), Ve = 1.2 * As * m.fyd / 1e3 - Vk, hjc = C * 10 - 2 * (pp * 10 + ce) - cb, kd = (sl || sg), hjw = kh * 10 - 2 * (n0(kd.g.pp) * 10 + n0(kd.g.ce)) - Math.max(n0(kd.g.cu), n0(kd.g.ca)), Ag = o.b * o.h * 100, nd = (q, f = Math.min) => q ? Math.max(0, f(...(yN(q).length ? yN(q) : [0]))) * 1e3 / (Ag * m.fcd) : 0, nu = nd(us), nb = nd(us, Math.max), na = nd(a), eta = 0.6 * (1 - m.fck / 250), Vr = (ic ? 1 : 0.8) * eta * m.fcd * Math.sqrt(Math.max(0, 1 - nb / eta)) * bj * 10 * hjc / 1e3;
      L.push(dayanim(E8 + '5.5.3.3(2)', `Düğüm kesmesi (${ic ? 'iç' : 'dış'} düğüm)`, Ve, Vr, 'kN', { hesap: `Vjhd = 1,2·${ic ? '(As1 + As2)' : 'As1'}·fyd − VC = 1,2·${tr(As, 0)}·${tr(m.fyd, 0)}/1000 − ${tr(Vk, 0)}; ${ic ? '' : '0,8·'}η·fcd·√(1 − νd/η)·bj·hjc, η = ${tr(eta, 3)}, üst kolonda en büyük νd = ${tr(nb, 2)}, bj = ${tr(bj, 1)}, hjc = ${tr(hjc / 10, 1)} cm` }));
      if (!g.sonKat && !(us && yN(us).length)) L.push(eksik(E8 + '5.5.3.3(2)', 'Üst kolonun eksenel kuvveti', 'Üstteki kolon ya da depremli eksenel kuvveti yok; düğüm kesmesinde νd = 0 alındı, bu güvenli tarafta değildir'));
      if (!Vk) L.push(bilgi(E8 + '5.5.2.3', 'Kolon kesmesi', 'Vkol girilmedi; sıfır alınması güvenli taraftadır'));
      const kat = Math.max(1, Math.floor(hjw / sj)), kol = 2 + (hy ? o.kolX : o.kolY).length, Ash = kat * kol * alan(ce), tj = Ve * 1e3 / (bj * 10 * hjc), g1 = Math.max(0, tj * tj / (m.fctd + nu * m.fcd) - m.fctd) * bj * 10 * hjw / m.fywd, g2 = 1.2 * (ic ? As : As2) * m.fyd * (1 - 0.8 * (ic ? nu : na)) / m.fywd;
      L.push(enAz(E8 + '5.5.3.3(3), (4)', 'Birleşimde yatay etriye Ash', Ash, Math.min(g1, g2), 'mm²', { hesap: `${kat} sıra × ${kol} kol; min(5.35: ${tr(g1, 0)}; 5.36: ${tr(g2, 0)}) mm², hjw = ${tr(hjw / 10, 0)} cm` }));
      L.push(enAz(E8 + '5.5.3.3(6)', 'Birleşimden geçen düşey ara çubuklar Asv,i', Math.max(0, 2 * ara) * alan(cb), 2 / 3 * Math.min(g1, g2) * hjc / hjw, 'mm²', { hesap: '5.37: ⅔·Ash·hjc/hjw, gereken Ash ile' }));
      P.dk = { As, Ve, Vr, bj };
    } else L.push(bilgi(E8 + '5.4.3.3', 'Düğüm kesmesi', 'DCM için ayrıca kesme hesabı istenmez; kolon kritik bölge donatısının düğümde sürmesi yeterli'));
    /* 5.6.2.2: birleşimden geçen kiriş çubuğunun çapı */
    if (ic) { const Ag = o.b * o.h * 100, nd = us && yN(us).length ? Math.max(0, Math.min(...yN(us))) * 1e3 / (Ag * m.fcd) : 0, c = Math.max(...[sl, sg].flatMap(q => [n0(q.g.cu), n0(q.g.ci)])), x = Ks.sagN, r2 = x.Asb / (bw * 10 * x.d), rm = r2 + 0.0018 / (muFi(ayar, m) * m.fyd / m.Es) * m.fcd / m.fyd, kD = H ? 1 : 2 / 3, gR = H ? 1.2 : 1, sn = C * 10 * 7.5 * m.fctm / (gR * m.fyd) * (1 + 0.8 * nd) / (1 + 0.75 * kD * r2 / rm); L.push(enCok(E8 + '5.6.2.2', 'Birleşimden geçen kiriş çubuğunun çapı', c, sn, 'mm', { hesap: `hc·7,5·fctm/(γRd·fyd)·(1 + 0,8νd)/(1 + 0,75kD·ρ′/ρmax), νd = ${tr(nd, 2)}` })); }
  } else L.push(enCok(E2 + '9.5.3(3)', 'Birleşimde etriye aralığı', sj, 0.6 * Math.min(20 * cb, o.bmin * 10, 400), 'mm', { hesap: '0,6·min(20φ; b; 400) mm, kiriş üstü ve altında kolonun büyük boyutu boyunca' }));
  return { liste: L, kapasite: P };
}
