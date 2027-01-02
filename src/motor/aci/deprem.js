/* ASCE/SEI 7-16 Bölüm 11 ve 12: tasarım spektrumu, SDC, eşdeğer yatay kuvvet yöntemi (ELF), göreli öteleme, P-Δ */
import { n0, tr, enCok, sart, bilgi, uyari, eksik } from '../bicim.js';
import { katKur, kuvvetDagit, otele } from '../katlar.js';

const S = 'ASCE 7 ', NL = Infinity;
export const ZEMIN = { A: 'Sert kaya', B: 'Kaya', C: 'Çok sıkı zemin, yumuşak kaya', D: 'Katı zemin', Dv: 'Zemin etüdü yok, varsayılan', E: 'Yumuşak kil', F: 'Sahaya özel inceleme gerektiren zemin' };
const Sx = [0.25, 0.5, 0.75, 1, 1.25, 1.5], S1x = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
// Tablo 11.4-1 ve 11.4-2. E sınıfında SS ≥ 1,0 için 11.4.8 gereği C değeri; S1 ≥ 0,2 için değerler yalnız Ts hesabında kullanılır
const FA = { A: [.8, .8, .8, .8, .8, .8], B: [.9, .9, .9, .9, .9, .9], C: [1.3, 1.3, 1.2, 1.2, 1.2, 1.2], D: [1.6, 1.4, 1.2, 1.1, 1, 1], E: [2.4, 1.7, 1.3, 1.2, 1.2, 1.2] };
const FV = { A: [.8, .8, .8, .8, .8, .8], B: [.8, .8, .8, .8, .8, .8], C: [1.5, 1.5, 1.5, 1.5, 1.5, 1.4], D: [2.4, 2.2, 2, 1.9, 1.8, 1.7], E: [4.2, 3.3, 2.8, 2.4, 2.2, 2] };
const ara = (X, Yy, x) => { if (x <= X[0]) return Yy[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Yy[i - 1] + (Yy[i] - Yy[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Yy.at(-1); };

export const RISK = { 1: { I: 1, ad: 'I, can güvenliği riski düşük' }, 2: { I: 1, ad: 'II, konut, işyeri ve diğer yapılar' }, 3: { I: 1.25, ad: 'III, kalabalık ya da tehlikesi yüksek yapılar' }, 4: { I: 1.5, ad: 'IV, hastane, itfaiye ve benzeri zorunlu yapılar' } };
/* Tablo 12.2-1, betonarme sistemler. sin: SDC B, C, D, E, F için yükseklik sınırı (m); 0 = izin yok */
export const SISTEM = {
  C5: { R: 8, O: 3, Cd: 5.5, sun: 'yuksek', tur: 'cerceve', sin: [NL, NL, NL, NL, NL], ad: 'Özel moment çerçevesi (SMF)' },
  C6: { R: 5, O: 3, Cd: 4.5, sun: 'sinirli', tur: 'cerceve', sin: [NL, NL, 0, 0, 0], ad: 'Orta moment çerçevesi (IMF)' },
  C7: { R: 3, O: 3, Cd: 2.5, sun: 'normal', tur: 'cerceve', sin: [NL, 0, 0, 0, 0], ad: 'Sıradan moment çerçevesi (OMF)' },
  A1: { R: 5, O: 2.5, Cd: 5, sun: 'yuksek', tur: 'perde', sin: [NL, NL, 48.8, 48.8, 30.5], ad: 'Taşıyıcı duvar sistemi, özel perde' },
  A2: { R: 4, O: 2.5, Cd: 4, sun: 'normal', tur: 'perde', sin: [NL, NL, 0, 0, 0], ad: 'Taşıyıcı duvar sistemi, sıradan perde' },
  B4: { R: 6, O: 2.5, Cd: 5, sun: 'yuksek', tur: 'perde', sin: [NL, NL, 48.8, 48.8, 30.5], ad: 'Bina çerçevesi, özel perde' },
  B5: { R: 5, O: 2.5, Cd: 4.5, sun: 'normal', tur: 'perde', sin: [NL, NL, 0, 0, 0], ad: 'Bina çerçevesi, sıradan perde' },
  D3: { R: 7, O: 2.5, Cd: 5.5, sun: 'yuksek', tur: 'ikili', sin: [NL, NL, NL, NL, NL], ad: 'İkili sistem: özel çerçeve + özel perde' },
  D4: { R: 6, O: 2.5, Cd: 5, sun: 'karma', tur: 'ikili', sin: [NL, NL, 0, 0, 0], ad: 'İkili sistem: özel çerçeve + sıradan perde' },
  E2: { R: 6.5, O: 2.5, Cd: 5, sun: 'karma', tur: 'ikili', sin: [NL, NL, 48.8, 30.5, 30.5], ad: 'İkili sistem: orta çerçeve + özel perde' },
  E8: { R: 5.5, O: 2.5, Cd: 4.5, sun: 'karma', tur: 'ikili', sin: [NL, NL, 0, 0, 0], ad: 'İkili sistem: orta çerçeve + sıradan perde' },
  F: { R: 4.5, O: 2.5, Cd: 4, sun: 'normal', tur: 'ikili', sin: [NL, 0, 0, 0, 0], ad: 'Etkileşimli sistem: sıradan çerçeve + sıradan perde' }
};
export function spektrum(SS, S1, zemin, TL = 8) {
  const z = zemin === 'Dv' ? 'D' : zemin; if (!FA[z]) return null;
  const fa = Math.max(zemin === 'Dv' ? 1.2 : 0, ara(Sx, FA[z], SS)), fv = ara(S1x, FV[z], S1), SDS = 2 / 3 * fa * SS, SD1 = 2 / 3 * fv * S1, TB = SDS > 0 ? SD1 / SDS : 0, TA = 0.2 * TB;
  return { fs: fa, f1: fv, SDS, SD1, TA, TB, TL, tepe: SDS, Sae: T => T < TA ? SDS * (0.4 + 0.6 * T / TA) : T <= TB ? SDS : T <= TL ? SD1 / T : SD1 * TL / T / T };
}
// Tablo 11.6-1, 11.6-2; S1 ≥ 0,75 ise E ya da F
export function sdcBul(SDS, SD1, S1, rk) {
  const sn = (v, l) => v < l[0] ? 0 : v < l[1] ? 1 : v < l[2] ? 2 : 3, a = sn(SDS, [0.167, 0.33, 0.5]), b = sn(SD1, [0.067, 0.133, 0.2]), H = +rk === 4 ? 'ACDD' : 'ABCD';
  if (S1 >= 0.75) return { sdc: +rk === 4 ? 'F' : 'E', a: H[a], b: H[b] }; return { sdc: H[Math.max(a, b)], a: H[a], b: H[b] };
}
// Tablo 12.8-1
export const CU = SD1 => ara([0.1, 0.15, 0.2, 0.3], [1.7, 1.6, 1.5, 1.4], SD1);
/* 12.8.1.1 ve 11.4.8: sismik tepki katsayısı, alt sınırlar dışında */
export function csHesap(sp, T, RI, { zemin, S1 }) {
  const c0 = sp.SDS / RI, c1 = T <= sp.TL ? sp.SD1 / (T * RI) : sp.SD1 * sp.TL / (T * T * RI), d = zemin === 'D' || zemin === 'Dv';
  if (d && S1 >= 0.2) return T <= 1.5 * sp.TB ? c0 : Math.min(c0, 1.5 * c1);
  return Math.min(c0, c1);
}
export function hesap(d) {
  const SS = n0(d.uSs), S1 = n0(d.uS1), sp = spektrum(SS, S1, d.uZemin, n0(d.uTL) || 8), kt = katKur(d), HN = kt.length ? kt.at(-1).H : 0, N = kt.length;
  // Kategori katlara bağlı değil: kat girilmeden de bilinir, birleşimlerdeki ρ ona bağlıdır
  if (!sp || !(sp.SDS > 0) || !N) return { sp, HN, sdc: sp && sp.SDS > 0 ? sdcBul(sp.SDS, sp.SD1, S1, d.uRisk).sdc : '', hata: !sp ? 'F sınıfı zeminde sahaya özel spektrum gerekir (ASCE 7, 11.4.8)' : 'SS, S1 ve kat bilgilerini girin' };
  const I = RISK[d.uRisk].I, s = SISTEM[d.uSis], R = s.R, RI = R / I, { sdc, a, b } = sdcBul(sp.SDS, sp.SD1, S1, d.uRisk), D = 'DEF'.includes(sdc), L = [];
  const [Ct, x] = s.tur === 'cerceve' ? [0.0466, 0.9] : [0.0488, 0.75], TpA = Ct * HN ** x, cu = CU(sp.SD1), elle = d.periyot === 'elle' && n0(d.Tp) > 0, Tp = elle ? Math.min(n0(d.Tp), cu * TpA) : TpA, W = kt.reduce((t, k) => t + k.w, 0);
  const c0 = csHesap(sp, Tp, RI, { zemin: d.uZemin, S1 }), cm = Math.max(0.044 * sp.SDS * I, 0.01, S1 >= 0.6 ? 0.5 * S1 / RI : 0), Cs = sdc === 'A' ? 0.01 : Math.max(c0, cm), Vt = Cs * W, us = T => T <= 0.5 ? 1 : T >= 2.5 ? 2 : 1 + (T - 0.5) / 2, k = sdc === 'A' ? 0 : us(Tp), Mo = kuvvetDagit(kt, Vt, k), q = otele(kt), Ta35 = 3.5 * sp.TB;
  // 12.8.6.1 ve 12.8.6.2: öteleme Cu·Ta sınırı ve (12.8-5) alt sınırı olmadan bulunan kuvvetle hesaplanabilir; (12.8-6) geçerli kalır
  const Tu = elle ? n0(d.Tp) : TpA, c6 = S1 >= 0.6 ? 0.5 * S1 / RI : 0, Vo = sdc === 'A' ? Vt : Math.max(csHesap(sp, Tu, RI, { zemin: d.uZemin, S1 }), c6) * W, kto = katKur(d); kuvvetDagit(kto, Vo, sdc === 'A' ? 0 : us(Tu)); const fo = Vt > 0 ? Vo / Vt : 1, Vg = n0(d.otV) > 0 ? n0(d.otV) : Vo;
  L.push(bilgi(S + '11.6', 'Deprem tasarım kategorisi', `SDC ${sdc}: SDS’den ${a}, SD1’den ${b}${S1 >= 0.75 ? ', S1 ≥ 0,75' : ''}`));
  if (d.uZemin === 'E' && (S1 >= 0.2 || SS >= 1)) L.push((S1 >= 0.2 && Tp > sp.TB ? sart : uyari)(...S1 >= 0.2 && Tp > sp.TB ? [S + '11.4.8', 'Zemin E', false, `S1 ≥ 0,2 ve T = ${tr(Tp, 2)} > Ts = ${tr(sp.TB, 2)} s: sahaya özel yer hareketi çalışması gerekir`] : [S + '11.4.8', 'Zemin E', 'Sahaya özel çalışma yapılmadı; istisna kullanıldı (Fa için C sınıfı değeri, T ≤ Ts)']));
  else if (sp && (d.uZemin === 'D' || d.uZemin === 'Dv') && S1 >= 0.2) L.push(bilgi(S + '11.4.8', 'Zemin D', `S1 ≥ 0,2: sahaya özel çalışma yerine istisna kullanıldı; T ≤ 1,5Ts ise Cs = SDS/(R/Ie), daha uzun periyotta 1,5 kat`));
  if (sdc !== 'A') { const sn = s.sin['BCDEF'.indexOf(sdc)]; L.push(sn === NL ? sart(S + 'Tablo 12.2-1', 'Taşıyıcı sistem', true, `SDC ${sdc} için yükseklik sınırı yok`) : sn === 0 ? sart(S + 'Tablo 12.2-1', 'Taşıyıcı sistem', false, `Bu sistem SDC ${sdc} için kullanılamaz`) : enCok(S + 'Tablo 12.2-1', 'Yapı yüksekliği', HN, sn, 'm', { hesap: `SDC ${sdc}; 12.2.5.4 koşulları sağlanırsa sınır artırılabilir` })); }
  const e12 = q.eb && q.eb.eta > 1.2, e14 = q.eb && q.eb.eta > 1.4, yum = q.yk && q.yk.v > 1.3;
  const modal = d.yontem === 'modal'; if (modal) L.push(bilgi(S + '12.9.1', 'Mod birleştirme yöntemi', 'Kuvvetler ve ötelemeler üç boyutlu mod birleştirmeden alındı; taban kesmesi V’den küçükse kuvvetler V’ye büyütülür (12.9.1.4.1)'));
  else if (D) { const iki = +d.uRisk <= 2 && N <= 2, ok = iki || (!e12 && (HN <= 48.8 || Tp < Ta35)); if (ok && !iki && yum) L.push(uyari(S + 'Tablo 12.6-1', 'Eşdeğer yatay kuvvet yöntemi', `SDC ${sdc}: kat rijitlikleri yumuşak kat düzensizliği (Tablo 12.3-2, 1a) gösterirse kullanılamaz`)); else L.push(sart(S + 'Tablo 12.6-1', 'Eşdeğer yatay kuvvet yöntemi', ok, ok ? (q.eb || iki ? `SDC ${sdc} için kullanılabilir` : `SDC ${sdc}: burulma düzensizliği yoksa kullanılabilir`) + `; T = ${tr(Tp, 2)}, 3,5Ts = ${tr(Ta35, 2)} s` : `SDC ${sdc}: ${[e12 && 'burulma düzensizliği', HN > 48.8 && Tp >= Ta35 && 'hn > 48,8 m ve T ≥ 3,5Ts'].filter(Boolean).join(', ')} nedeniyle mod birleştirme ya da zaman tanım alanında hesap gerekir`)); }
  else L.push(sart(S + 'Tablo 12.6-1', 'Eşdeğer yatay kuvvet yöntemi', true, `SDC ${sdc} için kullanılabilir`));
  L.push(bilgi(S + '12.8.2', 'Hâkim periyot', `${elle ? n0(d.Tp) > cu * TpA ? 'Hesap periyodu Cu·Ta ile sınırlandı' : 'Çözümlemeden girilen periyot' : 'Yaklaşık periyot'}: T = ${tr(Tp, 3)} s, Ta = ${tr(TpA, 3)} s, Cu·Ta = ${tr(cu * TpA, 3)} s`));
  L.push(bilgi(S + '12.8.1.1', 'Sismik tepki katsayısı Cs', sdc === 'A' ? 'SDC A: her kata 0,01·wx (1.4.2)' : `Cs = ${tr(Cs, 4)}${c0 < cm ? ` (alt sınır belirleyici; hesap ${tr(c0, 4)})` : ''}; alt sınır max(0,044·SDS·Ie; 0,01${S1 >= 0.6 ? '; 0,5·S1/(R/Ie)' : ''}) = ${tr(cm, 4)}`));
  if (q.eb) {
    const Ax = e => Math.min(3, Math.max(1, (e / 1.2) ** 2)); kt.forEach(z => { z.Dbi = Ax(z.eta); });
    if (!e12) L.push(enCok(S + 'Tablo 12.3-1', `Burulma düzensizliği, ${q.eb.ad}`, q.eb.eta, 1.2, '', { hesap: 'Δmax/Δort, ek dışmerkezlik dahil' }));
    else { const t = `Δmax/Δort = ${tr(q.eb.eta, 3)}, ${q.eb.ad}${e14 ? ': aşırı burulma düzensizliği (1b)' : ''}`; L.push(e14 && 'EF'.includes(sdc) ? sart(S + '12.3.3.1', 'Burulma düzensizliği', false, `${t}; SDC ${sdc} için izin yok`) : 'AB'.includes(sdc) ? bilgi(S + 'Tablo 12.3-1', 'Burulma düzensizliği', t) : modal ? bilgi(S + '12.9.1.5', 'Burulma düzensizliği', `${t}; kütle merkezi modelde ±%5 kaydırıldı, Ax büyütmesi gerekmez`) : (d.dbi ? bilgi : uyari)(S + '12.8.4.3', 'Burulma düzensizliği', `${t}; ek dışmerkezlik Ax = ${tr(Ax(q.eb.eta), 2)} ile büyütülür${d.dbi ? ', iç kuvvetler büyütülmüş çözümden alındı' : '. Çözümü yineleyip iç kuvvetleri ondan alın'}`)); }
  } else if (sdc !== 'A') L.push(bilgi(S + 'Tablo 12.3-1', 'Burulma düzensizliği', 'Karşı kenarın kat yerdeğiştirmesi girilince denetlenir'));
  if (q.yk) L.push(yum ? uyari(S + '12.3.2.2', 'Yumuşak kat', `${q.yk.k.ad} öteleme oranı üstündeki katın ${tr(q.yk.v, 2)} katı (> 1,3); kat rijitliklerini Tablo 12.3-2’ye göre denetleyin`) : enCok(S + '12.3.2.2', `Yumuşak kat: öteleme oranı, ${q.yk.k.ad} / ${q.yk.j.ad}`, q.yk.v, 1.3, '', { hesap: 'İstisna 1; oran 1,3’ü geçmiyorsa düşey düzensizlik 1a, 1b, 2 yok sayılır' }));
  const ro = D ? n0(d.uRo) || 1.3 : 1, es = d.derz === 'esnek' && N <= 4, da = (es ? [0.025, 0.025, 0.02, 0.015] : [0.02, 0.02, 0.015, 0.01])[+d.uRisk - 1] / (D && s.tur === 'cerceve' ? ro : 1); let ot = null;
  if (q.var_ && sdc !== 'A') {
    if (modal && d.otS && n0(d.otV) > 0) { if (Vg < 0.995 * Vt) L.push(bilgi(S + '12.9.1.4.2', 'Öteleme hesabındaki kuvvet', `Ötelemeler V’ye büyütülmez${c6 > c0 ? '; (12.8-6) belirleyici olduğu için Cs·W’ye büyütüldü' : ''}: taban kesmesi ${tr(Vg, 0)} kN`)); }
    else if (fo < 0.995) L.push(bilgi(S + '12.8.6.2', 'Öteleme hesabındaki kuvvet', d.otS ? `Yerdeğiştirmeler, periyodun Cu·Ta sınırı ve Cs için (12.8-5) alt sınırı uygulanmadan bulundu: T = ${tr(Tu, 3)} s, V = ${tr(Vg, 0)} kN` : `Yerdeğiştirmeler Cu·Ta sınırı ve (12.8-5) alt sınırı olmadan bulunan kuvvetle hesaplanabilir; taban kesmesi o durumda %${tr(fo * 100, 0)}’ine iner. Denetim girilen değerle yapıldı`));
    for (const z of kt) { const Vz = d.otS ? kto[z.i].V * Vg / Vo : z.V; z.del = s.Cd * (D || 'C' === sdc ? z.delta : z.ort) / I; z.oran = z.del / (z.h * 1e3); z.ot = da; z.teta = z.Wu * s.Cd * z.ort / I * I / (Vz * z.h * 1e3 * s.Cd); }
    const ek = kt.reduce((p, z) => z.oran > p.oran ? z : p), et = kt.reduce((p, z) => z.teta > p.teta ? z : p), tm = Math.min(0.25, 0.5 / s.Cd);
    L.push(enCok(S + '12.12.1', `Göreli kat ötelemesi Δ/hsx, ${ek.ad}`, ek.oran * 1e3, da * 1e3, '‰', { oran: ek.oran / da, hesap: `Δ = Cd·δxe/Ie, Cd = ${tr(s.Cd, 1)}; Tablo 12.12-1${D && s.tur === 'cerceve' && ro > 1 ? ', Δa/ρ (12.12.1.1)' : ''}` }));
    L.push(et.teta <= 0.1 ? enCok(S + '12.8.7', `P-Δ katsayısı θ, ${et.ad}`, et.teta, 0.1, '', { hesap: 'Px·Δ·Ie/(Vx·hsx·Cd); Px deprem ağırlığıdır, hareketli yük eklenmedi; 0,10’a kadar ikinci mertebe etkisi alınmaz' }) : et.teta <= tm ? uyari(S + '12.8.7', 'P-Δ etkisi', `θ = ${tr(et.teta, 3)} > 0,10 (${et.ad}): ötelemeler ve iç kuvvetler 1/(1 − θ) = ${tr(1 / (1 - et.teta), 3)} ile büyütülür`) : sart(S + '12.8.7', 'P-Δ kararlılığı', false, `θ = ${tr(et.teta, 3)} > θmax = ${tr(tm, 3)} (${et.ad}); yapı yeniden boyutlandırılmalı`)); ot = true;
  } else if (sdc !== 'A') L.push(eksik(S + '12.12', 'Göreli kat ötelemesi', 'Kat yerdeğiştirmeleri girilince denetlenir'));
  if (D) L.push(bilgi(S + '12.3.4', 'Yedeklilik katsayısı ρ', `ρ = ${tr(ro, 1)}; eleman hesabında yatay etki ρ·QE alınır${ro < 1.3 ? '. ρ = 1,0 için 12.3.4.2 koşullarından birini gösterin' : ''}`));
  L.push(bilgi(S + '2.3.6', 'Depremli yük birleşimleri', `1,2D + Ev + Eh + L ve 0,9D − Ev + Eh; Ev = 0,2·SDS·D = ${tr(0.2 * sp.SDS, 3)}·D, Eh = ${ro > 1 ? tr(ro, 1) + '·' : ''}QE, Ω0 = ${tr(s.O, 1)}`));
  return { kod: 'aci', Tu, Vo, Fo: kto.map(z => z.F), c6, c0, sp, HN, I, sdc, s, R, RI, Cd: s.Cd, O: s.O, TpA, cu, Tp, Cs, W, Vt, k, Mo, kat: kt, liste: L, ot, SaR: Cs, Sd: T => Math.max(csHesap(sp, Math.max(T, 0.01), RI, { zemin: d.uZemin, S1 }), cm), oranAd: 'Δ/hsx',
    kart: [['SDS / SD1', `${tr(sp.SDS, 3)} / ${tr(sp.SD1, 3)}`, '', `Fa = ${tr(sp.fs, 2)}, Fv = ${tr(sp.f1, 2)}`], ['Kategori', `SDC ${sdc}`, '', `hn = ${tr(HN, 2)} m`], ['R / Ω0 / Cd', `${tr(R, 1)} / ${tr(s.O, 1)} / ${tr(s.Cd, 1)}`, '', `Ie = ${tr(I, 2)}`]],
    girdi: [['SS / S1 (MCER)', `${tr(SS, 3)} / ${tr(S1, 3)}`], ['Zemin sınıfı', `${d.uZemin === 'Dv' ? 'D' : d.uZemin}, ${ZEMIN[d.uZemin]}`], ['Fa / Fv', `${tr(sp.fs, 2)} / ${tr(sp.f1, 2)}`], ['SDS / SD1', `${tr(sp.SDS, 3)} / ${tr(sp.SD1, 3)}`], ['Risk kategorisi', `${RISK[d.uRisk].ad}, Ie = ${tr(I, 2)}`], ['Deprem tasarım kategorisi', `SDC ${sdc}`], ['Taşıyıcı sistem', `${s.ad}; R = ${tr(R, 1)}, Ω0 = ${tr(s.O, 1)}, Cd = ${tr(s.Cd, 1)}`]] };
}
