/* Kolon–kiriş birleşimi: ACI 318-19 18.7.3, 18.8, 18.4.4, Bölüm 15 */
import { n0, tr, alan, malzeme } from '../tipler/ortak.js';
import { kesitTut } from '../tutulma.js';
import * as kolon from '../tipler/kolon.js';
import * as kiris from '../tipler/kiris.js';
import { enAz, enCok, dayanim, sart, bilgi, eksik } from '../bicim.js';
import { A, PHI_V, PHI_J, ozel, orta, sargiOran, soHx, catKat } from './ortak.js';

export function denetle(g, ayar, u) {
  const { a, us, sl, sg, C, W, kh } = u.ozet, m = malzeme(ayar), S = ozel(ayar), I = orta(ayar), L = [], P = {};
  if (!a || (!sl && !sg)) return { liste: [eksik(A + (S ? '18.8' : '15'), 'Kolon-kiriş birleşimi', 'Alttaki kolonu ve en az bir kirişi seçin')], kapasite: null };
  const Ks = sl && kiris.kapasite(sl.g, ayar, sl.u), Kg = sg && kiris.kapasite(sg.g, ayar, sg.u), yN = q => (q.g.yukler || []).filter(y => y.E && n0(y.N)).map(y => n0(y.N));
  const kolM = q => { const l = yN(q); let r = null; for (const n of l.length ? l : [0]) { const M = kolon.mrKolon(q.g, ayar, q.u, g.yon, n); if (!r || M < r.M) r = { M, N: n }; } return r; };
  const Ma = kolM(a), Mu = us ? kolM(us) : null, kM = Ma.M + (Mu ? Mu.M : 0), y1 = (Ks ? Ks.sagN.Mr : 0) + (Kg ? Kg.solP.Mr : 0), y2 = (Ks ? Ks.sagP.Mr : 0) + (Kg ? Kg.solN.Mr : 0), kr = Math.max(y1, y2); P.gk = { kolon: [Ma, Mu], y1, y2, kM, kat: 1.2 };
  if (S) {
    if (g.sonKat || !us) { const Ag = n0(a.g.b) * n0(a.g.h) * 100, Pu = Math.max(0, ...yN(a)); L.push(g.sonKat ? Pu * 1e3 < 0.1 * Ag * m.fck ? bilgi(A + '18.7.3.1', 'Güçlü kolon', 'Kolon yukarı devam etmiyor ve Pu < Ag·f\'c/10; koşul aranmaz') : dayanim(A + '18.7.3.2', 'Kolonlar kirişlerden güçlü', 1.2 * kr, kM, 'kNm', { hesap: 'Kolon yukarı devam etmiyor ama Pu ≥ Ag·f\'c/10' }) : eksik(A + '18.7.3.2', 'Güçlü kolon', 'Üstteki kolon seçilmedi; ΣMnc ≥ 6/5·ΣMnb denetlenmedi')); }
    else L.push(dayanim(A + '18.7.3.2', 'Kolonlar kirişlerden güçlü', 1.2 * kr, kM, 'kNm', { hesap: `ΣMnc = ${tr(Ma.M, 0)} + ${tr(Mu.M, 0)} (N = ${tr(Ma.N, 0)} ve ${tr(Mu.N, 0)} kN); 6/5·ΣMnb = 1,2·max(${tr(y1, 0)}; ${tr(y2, 0)}); oran ${tr(kM / kr, 2)}`, not: 'Kirişin etkili tabla genişliğindeki döşeme donatısı da ΣMnb’ye girer (18.7.3.2); programda yalnız kiriş çubukları sayılır' }));
  } else L.push(bilgi(A + (I ? '18.4' : '18.3'), 'Güçlü kolon', `${I ? 'Orta' : 'Sıradan'} moment çerçevesinde aranmaz`));
  /* Düğüm kesmesi */
  const As = Math.max((Ks ? Ks.sagN.As : 0) + (Kg ? Kg.solP.As : 0), (Ks ? Ks.sagP.As : 0) + (Kg ? Kg.solN.As : 0)), Vk = n0(g.Vkol), al = S ? 1.25 : 1, Ve = al * m.fyk * As / 1e3 - Vk, bw = Math.min(sl ? n0(sl.g.bw) : Infinity, sg ? n0(sg.g.bw) : Infinity), e = Math.abs(n0(g.e)), bj = bw >= W ? W : Math.min(bw + C, Math.max(0, W - 2 * e)); // 15.4.2.4
  // Tablo 18.8.4.3 (özel ve orta) ya da 15.4.2.3: kolon sürekli / kiriş sürekli / dik kirişlerle kuşatılmış
  const s = [!g.sonKat, !!(sl && sg), !!g.kus].filter(Boolean).length, kat = (S || I ? [0.7, 1, 1.3, 1.7] : [1, 1.3, 1.7, 2])[s], phi = S ? PHI_J : PHI_V, Vr = phi * kat * m.kfc * bj * C * 100 / 1e3;
  L.push(dayanim(A + (S ? '18.8.4.1' : I ? '18.4.4.7' : '15.4.2.1'), `Düğüm kesmesi (${g.kus ? 'kuşatılmış' : 'kuşatılmamış'})`, Ve, Vr, 'kN', { hesap: `Vu = ${al > 1 ? '1,25·' : ''}fy·(As1 + As2) − Vkol = ${al > 1 ? '1,25·' : ''}${m.fyk}·${tr(As, 0)}/1000 − ${tr(Vk, 0)}; φ·${tr(kat, 1)}·√f'c·Aj, φ = ${tr(phi, 2)}, Aj = ${tr(bj, 1)}·${tr(C, 0)} cm` }));
  if (!Vk) L.push(bilgi(A + '18.8.2', 'Kolon kesmesi', 'Vkol girilmedi; sıfır alınması güvenli taraftadır'));
  if (g.kus) L.push(sart(A + '15.2.8', 'Kuşatılmışlık koşulu', bw >= 0.75 * W, `En dar kiriş ${tr(bw, 0)} cm, kolon genişliğinin 3/4’ü ${tr(0.75 * W, 1)} cm; öteki iki kirişi siz denetleyin`));
  const cb = q => Math.max(n0(q.g.cu), n0(q.g.ca), n0(q.g.ci)), g5 = m.fyk > 500;
  if (S && sl && sg) { const c = Math.max(cb(sl), cb(sg)); L.push(enAz(A + '18.8.2.3', 'Birleşimin kiriş doğrultusundaki derinliği', C * 10, Math.max((g5 ? 26 : 20) * c, kh * 5), 'mm', { hesap: `max(${g5 ? 26 : 20}db; h/2), Ø${c}` })); }
  else if (S) L.push(enAz(A + '18.8.2.3', 'Birleşimin kiriş doğrultusundaki derinliği', C * 10, kh * 5, 'mm', { hesap: 'h/2' }));
  else if (kh > 2 * C) L.push(eksik(A + (I ? '18.4.4.2' : '15.2.5'), 'Birleşimin kiriş doğrultusundaki derinliği', `Kiriş yüksekliği ${tr(kh, 0)} cm, kolon derinliğinin iki katından (${tr(2 * C, 0)} cm) büyük: birleşim çubuk modeliyle (Bölüm 23) çözülmeli, burada denetlenmiyor`));
  /* Birleşimde enine donatı */
  const o = a.u.ozet, sj = (n0(a.g.sj) || n0(a.g.sc)) * 10, ce = n0(a.g.ce), kb = n0(a.g.cb), X = o.b / 2 - n0(a.g.pp) - ce / 10 - kb / 20, Y = o.h / 2 - n0(a.g.pp) - ce / 10 - kb / 20;
  if (S) {
    const T = kesitTut({ X, Y, nx: Math.max(2, n0(a.g.nx)), ny: Math.max(2, n0(a.g.ny)), kolX: o.kolX, kolY: o.kolY, cap: kb }), Ag = o.b * o.h * 100, Pu = Math.max(0, n0(a.g.Ndm), ...yN(a)), q = sargiOran(m, Ag, o.A * o.B * 100, Pu, T.n), ya = g.kus ? 0.5 : 1;
    L.push(enCok(A + (g.kus ? '18.8.3.2' : '18.8.3.1'), 'Birleşimde etriye aralığı', sj, g.kus ? 150 : Math.min(o.bmin * 10 / 4, catKat(m) * kb, soHx(T.ara)), 'mm', { hesap: g.kus ? 'Dört yandan kuşatılmış: 150 mm' : `min(b/4; ${catKat(m)}db; so) mm` }));
    for (const [ad, bc, kol] of [['b yönündeki kollar', o.B * 10, 2 + o.kolY.length], ['h yönündeki kollar', o.A * 10, 2 + o.kolX.length]]) { const v = kol * alan(ce), ger = ya * q.ger * sj * bc; L.push(enAz(A + (g.kus ? '18.8.3.2' : '18.8.3.1'), `Birleşimde sargı donatısı Ash, ${ad}`, v, ger, 'mm²', { oran: ger / v, hesap: `${ya < 1 ? '½·' : ''}${tr(q.ger, 4)}·s·bc (18.7.5.4); s = ${tr(sj, 0)}, bc = ${tr(bc, 0)} mm` })); }
  } else L.push(enCok(A + (I ? '18.4.4.4' : '15.3.1.4'), 'Birleşimde etriye aralığı', sj, I ? Math.min(g5 ? 6 * kb : 8 * kb, g5 ? 150 : 200, o.bmin * 5) : 200, 'mm', { hesap: I ? g5 ? 'min(6db; 150; b/2) mm' : 'min(8db; 200; b/2) mm' : '' }));
  P.dk = { As, Ve, Vr, bj };
  return { liste: L, kapasite: P };
}
