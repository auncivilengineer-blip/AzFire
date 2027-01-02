/* EN 1998-1:2004 Bölüm 3, 4 ve 5.2: tasarım spektrumu, davranış katsayısı, yatay kuvvet yöntemi, kat ötelemesi. Ülke ekleri değil, önerilen değerler. */
import { n0, tr, enCok, sart, bilgi, uyari, eksik } from '../bicim.js';
import { katKur, kuvvetDagit, otele } from '../katlar.js';

const S = 'EN 1998-1 ';
export const ZEMIN = { A: 'Kaya', B: 'Çok sıkı kum, çakıl ya da çok katı kil', C: 'Sıkı–orta sıkı kum, çakıl ya da katı kil', D: 'Gevşek–orta sıkı zemin, yumuşak–katı kil', E: 'Sert tabaka üstünde 5–20 m alüvyon' };
// Tablo 3.2 ve 3.3: S, TB, TC, TD
const TAB = { 1: { A: [1, .15, .4, 2], B: [1.2, .15, .5, 2], C: [1.15, .2, .6, 2], D: [1.35, .2, .8, 2], E: [1.4, .15, .5, 2] }, 2: { A: [1, .05, .25, 1.2], B: [1.35, .05, .25, 1.2], C: [1.5, .1, .25, 1.2], D: [1.8, .1, .3, 1.2], E: [1.6, .05, .25, 1.2] } };
export const ONEM = { 1: { g: 0.8, nu: 0.5, ad: 'I, tarım yapısı gibi az önemli' }, 2: { g: 1, nu: 0.5, ad: 'II, olağan yapılar' }, 3: { g: 1.2, nu: 0.4, ad: 'III, okul, toplantı salonu' }, 4: { g: 1.4, nu: 0.4, ad: 'IV, hastane, itfaiye, enerji santrali' } };
/* Tablo 5.1: q0 (DCM, DCH); au: αu/α1 yaklaşık değeri (5.2.2.2(5)); kw: duvar katsayısı uygulanır mı */
export const SISTEM = {
  C1: { ad: 'Çerçeve, tek katlı', m: 3, h: 4.5, au: 1.1, tur: 'cerceve' },
  C2: { ad: 'Çerçeve, çok katlı, tek açıklıklı', m: 3, h: 4.5, au: 1.2, tur: 'cerceve' },
  C3: { ad: 'Çerçeve ya da çerçeve eşdeğeri ikili sistem, çok katlı, çok açıklıklı', m: 3, h: 4.5, au: 1.3, tur: 'cerceve' },
  P1: { ad: 'Perde eşdeğeri ikili sistem', m: 3, h: 4.5, au: 1.2, kw: true, tur: 'perde' },
  P2: { ad: 'Bağ kirişli perde sistemi', m: 3, h: 4.5, au: 1.2, kw: true, tur: 'perde' },
  P3: { ad: 'Bağlantısız perde sistemi', m: 3, h: 4, au: 1.1, kw: true, auM: 1, tur: 'perde' },
  P4: { ad: 'Her yönde yalnız iki bağlantısız perde', m: 3, h: 4, au: 1, kw: true, auM: 1, tur: 'perde' },
  B1: { ad: 'Burulmaya esnek sistem', m: 2, h: 3, au: 1, kw: true, tur: 'perde' },
  S1: { ad: 'Ters sarkaç', m: 1.5, h: 2, au: 1, tur: 'cerceve' }
};
export function spektrum(ag, zemin, tip) { const [s, TA, TB, TD] = TAB[+tip === 2 ? 2 : 1][zemin] || TAB[1].C, p = ag * s * 2.5; return { S: s, TA, TB, TD, ag, tepe: p, Sae: T => T < TA ? ag * s * (1 + 1.5 * T / TA) : T <= TB ? p : T <= TD ? p * TB / T : p * TB * TD / T / T }; }
export function tasarimS(sp, q, T) { const { ag, S: s, TA, TB, TD } = sp, p = ag * s * 2.5 / q; return T < TA ? ag * s * (2 / 3 + T / TA * (2.5 / q - 2 / 3)) : T <= TB ? p : Math.max(0.2 * ag, T <= TD ? p * TB / T : p * TB * TD / T / T); }
/* q0T: düşey düzensizlikle azaltılmamış q0, eğrilik sünekliğinde bu kullanılır (5.2.3.4(3)).
   5.2.2.2: q = q0·kw ≥ 1,5; düşeyde düzensizse q0 0,8 ile, planda düzensizse αu/α1 1 ile ortalaması */
export function davranis(d, sun) {
  if (sun === 'normal') return { q0: 1.5, q0T: 1.5, qEnb: 1.5, kw: 1, au: 1 };
  const s = SISTEM[d.eSis], H = sun === 'yuksek', a0 = !H && s.auM ? s.auM : s.au, au = d.ePlan ? a0 : (1 + a0) / 2, q0T = (H ? s.h : s.m) * au, q0 = q0T * (d.eDusey ? 1 : 0.8), kw = s.kw ? Math.min(1, Math.max(0.5, (1 + (n0(d.eA0) || 2)) / 3)) : 1;
  return { q0, q0T, qEnb: Math.max(1.5, q0 * kw), kw, au };
}
export function hesap(d, { suneklik = 'sinirli' } = {}) {
  const on = ONEM[d.eOnem], ag = n0(d.eAg) * on.g, sp = spektrum(ag, d.eZemin, d.eTip), kt = katKur(d), N = kt.length, HN = N ? kt.at(-1).H : 0;
  if (!(ag > 0) || !N) return { sp, HN, hata: 'agR ve kat bilgilerini girin' };
  const s = SISTEM[d.eSis], { q0, q0T, qEnb, kw, au } = davranis(d, suneklik), q = n0(d.eQ) >= 1 ? n0(d.eQ) : qEnb, L = [], Ac = n0(d.eAc), Ct = s.tur === 'cerceve' ? 0.075 : Ac > 0 ? Math.min(0.075 / Math.sqrt(Ac), 0.075) : 0.05, TpA = Ct * HN ** 0.75, elle = d.periyot === 'elle' && n0(d.Tp) > 0, Tp = elle ? n0(d.Tp) : TpA, Sd = T => tasarimS(sp, q, T), W = kt.reduce((t, k) => t + k.w, 0), la = Tp <= 2 * sp.TB && N > 2 ? 0.85 : 1, Vt = Sd(Tp) * W * la, Mo = kuvvetDagit(kt, Vt), o = otele(kt), aS = ag * sp.S, DC = { yuksek: 'DCH', sinirli: 'DCM', normal: 'DCL' }[suneklik] || 'DCM';
  L.push(bilgi(S + '3.2.1', 'Deprem düzeyi', `ag·S = ${tr(aS, 3)}g${aS <= 0.05 ? ': çok düşük, EN 1998 uygulanmayabilir' : aS <= 0.1 ? ': düşük, DCL kullanılabilir' : ''}`));
  if (suneklik === 'normal' && aS > 0.1) L.push(uyari(S + '5.3.1', 'DCL', 'DCL yalnız düşük deprem bölgelerinde (ag·S ≤ 0,10g) önerilir; DCM ya da DCH seçin'));
  L.push(bilgi(S + '5.2.2.2', 'Davranış katsayısı', suneklik === 'normal' ? 'DCL: q ≤ 1,5 (5.3.3)' : `q ≤ q0·kw = ${tr(q0, 2)}·${tr(kw, 2)} = ${tr(qEnb, 2)}; ${DC}, αu/α1 = ${tr(au, 2)}${d.eDusey ? '' : ', düşeyde düzensiz: 0,8q0'}`));
  if (n0(d.eQ) >= 1) L.push(enCok(S + '5.2.2.2', 'Seçilen davranış katsayısı q', q, qEnb));
  const sn = Math.min(4 * sp.TB, 2); L.push(d.yontem === 'modal' ? bilgi(S + '4.3.3.3', 'Mod birleştirme yöntemi', 'Kuvvetler ve ötelemeler üç boyutlu mod birleştirmeden alındı; Fb yalnız karşılaştırma içindir') : !d.eDusey ? sart(S + '4.3.3.2.1', 'Yatay kuvvet yöntemi', false, 'Düşeyde düzensiz binada kullanılamaz; mod birleştirme gerekir') : enCok(S + '4.3.3.2.1', 'Yatay kuvvet yöntemi: T1', Tp, sn, 's', { hesap: 'min(4TC; 2,0 s), düşeyde düzenli bina' }));
  L.push(bilgi(S + '4.3.3.2.2', 'Hâkim periyot', `${elle ? 'Çözümlemeden girilen periyot' : 'Yaklaşık periyot Ct·H^0,75'}: T1 = ${tr(Tp, 3)} s, yaklaşık ${tr(TpA, 3)} s${HN > 40 ? '; H > 40 m, yaklaşık formül geçersiz' : ''}`));
  L.push(bilgi(S + '4.3.3.2.2', 'Taban kesmesi', `Fb = Sd(T1)·m·λ = ${tr(Sd(Tp), 4)}g·${tr(W, 0)}/g·${tr(la, 2)} = ${tr(Vt, 0)} kN`));
  const sD = ({ gevrek: 0.005, sunek: 0.0075, ayrik: 0.01 })[d.eDolgu] || 0.005; let ot = null;
  if (o.var_) {
    for (const z of kt) { z.del = q * z.delta * on.nu; z.oran = z.del / (z.h * 1e3); z.ot = sD; z.teta = z.Wu * q * z.ort / (z.V * z.h * 1e3); }
    const ek = kt.reduce((p, z) => z.oran > p.oran ? z : p), et = kt.reduce((p, z) => z.teta > p.teta ? z : p);
    L.push(enCok(S + '4.4.3.2', `Göreli kat ötelemesi ν·dr/h, ${ek.ad}`, ek.oran * 1e3, sD * 1e3, '‰', { oran: ek.oran / sD, hesap: `dr = q·de, ν = ${tr(on.nu, 1)}; ${({ gevrek: 'gevrek dolgu: 0,005h', sunek: 'sünek dolgu: 0,0075h', ayrik: 'çerçeveden ayrık dolgu: 0,010h' })[d.eDolgu] || ''}` }));
    L.push(et.teta <= 0.1 ? enCok(S + '4.4.2.2', `P-Δ katsayısı θ, ${et.ad}`, et.teta, 0.1, '', { hesap: 'Ptot·dr/(Vtot·h); 0,10’a kadar ikinci mertebe etkisi alınmaz' }) : et.teta <= 0.2 ? uyari(S + '4.4.2.2', 'P-Δ etkisi', `θ = ${tr(et.teta, 3)} > 0,10 (${et.ad}): deprem etkileri 1/(1 − θ) = ${tr(1 / (1 - et.teta), 3)} ile büyütülür`) : et.teta <= 0.3 ? uyari(S + '4.4.2.2', 'P-Δ etkisi', `θ = ${tr(et.teta, 3)} > 0,20 (${et.ad}): ikinci mertebe çözümlemesi gerekir`) : sart(S + '4.4.2.2', 'P-Δ kararlılığı', false, `θ = ${tr(et.teta, 3)} > 0,30 (${et.ad}); yapı yeniden boyutlandırılmalı`)); ot = true;
  } else L.push(eksik(S + '4.4.3.2', 'Göreli kat ötelemesi', 'Kat yerdeğiştirmeleri girilince denetlenir'));
  L.push(bilgi(S + '4.2.3.2', 'Planda düzenlilik', d.ePlan ? 'Düzenli seçildi: her katta e0 ≤ 0,30r ve r ≥ ℓs koşullarını siz denetleyin' : 'Düzensiz seçildi: üç boyutlu model kullanın (4.2.3.1(3))'));
  L.push(bilgi(S + '4.3.2', 'Ek dışmerkezlik', 'Her katta ±0,05·Li; kat yerdeğiştirmelerini bu dışmerkezlikle okuyun'));
  L.push(bilgi('EN 1990 6.4.3.4', 'Depremli yük birleşimi', `G + ψ2·Q + E; E = EEdx ± 0,3·EEdy ve 0,3·EEdx ± EEdy (4.3.3.5.1)`));
  return { kod: 'ec', sp, HN, I: on.g, s, R: q, q0, q0T, q, qEnb, kw, au, aS, TpA, Tp, W, Vt, Mo, la, kat: kt, liste: L, ot, SaR: Sd(Tp), Sd, oranAd: 'ν·dr/h',
    kart: [['ag / S', `${tr(ag, 3)} / ${tr(sp.S, 2)}`, 'g', `Tip ${+d.eTip === 2 ? 2 : 1}, TB–TC–TD = ${tr(sp.TA, 2)}–${tr(sp.TB, 2)}–${tr(sp.TD, 1)} s`], ['Davranış katsayısı', `q = ${tr(q, 2)}`, '', `${DC}, H = ${tr(HN, 2)} m`], ['Periyot', `T1 = ${tr(Tp, 2)}`, 's', `Sd(T1) = ${tr(Sd(Tp), 3)}g`]],
    girdi: [['agR', `${tr(d.eAg, 3)}g`], ['Önem sınıfı', `${on.ad}, γI = ${tr(on.g, 1)}`], ['Zemin sınıfı', `${d.eZemin}, ${ZEMIN[d.eZemin]}`], ['Spektrum', `Tip ${+d.eTip === 2 ? 2 : 1}: S = ${tr(sp.S, 2)}, TB = ${tr(sp.TA, 2)}, TC = ${tr(sp.TB, 2)}, TD = ${tr(sp.TD, 1)} s`], ['Taşıyıcı sistem', s.ad], ['Süneklik sınıfı', DC], ['Davranış katsayısı', `q0 = ${tr(q0, 2)}, kw = ${tr(kw, 2)}, q = ${tr(q, 2)}`]] };
}
