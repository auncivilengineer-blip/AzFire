/* ACI 318-19 (SI) ortak bağıntılar. Gerilme MPa, boy mm, kuvvet N; sonuçlar kN. λ = 1 (normal ağırlıklı beton). */
import { enAz, bilgi, uyari } from '../bicim.js';

export const A = 'ACI 318 ';
export const PHI_V = 0.75, PHI_J = 0.85;                    // Tablo 21.2.1, 21.2.4.4
export const ozel = a => a.suneklik === 'yuksek' || !a.suneklik, orta = a => a.suneklik === 'sinirli', siradan = a => a.suneklik === 'normal';
export const lamS = d => Math.min(1, Math.sqrt(2 / (1 + 0.004 * d))); // 22.5.5.1.3
/* Tablo 22.5.5.1. yeter: Av ≥ Av,min; roW: çekme donatısı oranı; N basınç +, kN */
export function vc(m, bw, d, { N = 0, Ag = 1, yeter = true, roW = 0 } = {}) {
  const nt = Math.min(N * 1e3 / (6 * Ag), 0.05 * m.fck), t = yeter ? 0.17 * m.kfc : 0.66 * lamS(d) * Math.cbrt(Math.max(0, roW)) * m.kfc;
  return Math.max(0, Math.min(0.42 * m.kfc, t + nt)) * bw * d / 1e3;
}
export const vs = (m, Av, s, d) => Av * m.fywd * d / s / 1e3;                                  // 22.5.8.5.3
export const vsMax = (m, bw, d) => 0.66 * m.kfc * bw * d / 1e3;                                 // 22.5.1.2
export const avMin = (m, bw) => Math.max(0.062 * m.kfc, 0.35) * bw / m.fywd;                    // 9.6.3.4, 10.6.2.2
// 25.4.3.1 standart kanca (ψe = 1). dar: kanca aralığı < 6db ve Ath ≥ 0,4Ahs bağ donatısı yok (ψr = 1,6); kenar: yan örtü < min(65 mm; 6db) (ψo = 1,25)
export function ldh(m, cap, { dar, kenar } = {}) {
  const pc = m.fck < 42 ? m.fck / 105 + 0.6 : 1;
  return Math.max(m.fyk * (dar ? 1.6 : 1) * (kenar ? 1.25 : 1) * pc / (23 * m.kfc) * Math.pow(cap, 1.5), 8 * cap, 150);
}
export const ldhD = (m, cap) => Math.max(m.fyk * cap / (5.4 * m.kfc), 8 * cap, 150);           // 18.8.5.1
export const ldc = (m, cap) => Math.max(0.24 * m.fyk * cap / m.kfc, 0.043 * m.fyk * cap, 200);  // 25.4.9.2
export const asMin = (m, bw, d) => Math.max(0.25 * m.kfc, 1.4) * bw * d / m.fyk;                // 9.6.1.2
// 24.3.2: çekme donatısının en büyük merkez aralığı, fs = 2/3·fy
export const catlakAra = (m, cc) => { const fs = 2 / 3 * m.fyk; return Math.min(380 * 280 / fs - 2.5 * cc, 300 * 280 / fs); };
export function malzemeSat(L, m, ayar, cerceve = true) {
  L.push(enAz(A + '19.2.1.1', 'Beton dayanımı', m.fck, cerceve && ozel(ayar) ? 21 : 17, 'MPa'));
  if (cerceve && ozel(ayar)) L.push(bilgi(A + '20.2.2.5', 'Donatı çeliği', 'Özel çerçeve ve perdede ASTM A706 ya da eşdeğeri: gerçek akma fy + 125 MPa sınırını aşmaz, fu/fy ≥ 1,25'));
  if (cerceve && m.fyk > 420) L.push(bilgi(A + '20.2.2.4', 'Enine donatının hesap dayanımı', `Sargıda fyt = ${m.fywk} MPa, kesmede fyt = ${m.fywd} MPa (Tablo 20.2.2.4(a))`));
}
// 18.7.5.4: sargı donatısı oranı, Ash/(s·bc). Pu kN, nl: tutulan boyuna çubuk sayısı
export function sargiOran(m, Ag, Ach, Pu, nl, dai) {
  const a = (dai ? 0.45 : 0.3) * (Ag / Ach - 1) * m.fck / m.fywk, b = (dai ? 0.12 : 0.09) * m.fck / m.fywk, yuk = Pu * 1e3 > 0.3 * Ag * m.fck || m.fck > 70;
  const kf = Math.max(1, m.fck / 175 + 0.6), kn = nl > 2 ? nl / (nl - 2) : 1, c = yuk ? (dai ? 0.35 * kf : 0.2 * kf * kn) * Pu * 1e3 / (m.fywk * Ach) : 0;
  return { a, b, c, yuk, kf, kn, ger: Math.max(a, b, c) };
}
export const soHx = hx => Math.min(150, Math.max(100, 100 + (350 - hx) / 3)); // 18.7.5.3(d)
/* 25.4.2.4: Ktr = 40·Atr/(s·n). Grade 550 çubukta kenetlenme ve ek boyunca Ktr ≥ 0,5db (9.7.1.4, 10.7.1.3, 25.4.2.2) */
export const ktrSat = (L, m, madde, ad, cap, Atr, s, n) => { if (m.fyk > 500) L.push(enAz(madde, 'Kenetlenme ve ek boyunca Ktr' + ad, 40 * Atr / (s * n), 0.5 * cap, 'mm', { hesap: 'Grade 550: 40·Atr/(s·n) ≥ 0,5db' })); };
export const sikSat = (L, m, s) => { if (m.fyk > 500 && s < 150 - 1e-6) L.push(uyari(A + '25.4.2.2', 'Sık çubukta kenetlenme', 'Grade 550 çubuk 150 mm’den sık: kenetlenme ve ek boyunca Ktr ≥ 0,5db veren enine donatı gerekir. Aralığı 150 mm ya da üstüne çıkarın')); };
export const catKat = m => m.fyk > 500 ? 5 : 6;                                // 18.6.4.4, 18.7.5.3: Gr 550 için 5db
