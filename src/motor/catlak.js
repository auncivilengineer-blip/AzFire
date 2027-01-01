/* Çatlak genişliği. Kesit çatlamış, beton çekme almıyor; donatı gerilmesi katsayısız yüklerden.
     TS 500 13.3: ω = 1,3·(At·c)^⅓·σs·10⁻⁵, At = 2a·bw/n (Denk. 13.5, Şekil 13.1)
     EN 1992-1-1 7.3.4: wk = sr,max·(εsm − εcm), yarı kalıcı yükte (7.8, 7.9, 7.11, 7.14)
     ACI 318-19 24.3: çatlak genişliği değil çubuk aralığı sınırlanır; genişlik Frosch (1999) bağıntısıyla yalnız bilgi için bulunur
   Uzunluk mm, moment kNm, gerilme MPa. */
import { kod } from './kural.js';
import { malzeme } from './malzeme.js';
import { kesitI, kirisHizmet } from './sehim.js';
import { enCok, bilgi, eksik, n0, tr } from './bicim.js';

const A1 = c => Math.PI * c * c / 4;
/* Ortam: TS 500 Çizelge 13.4; Eurocode sütunu EN 1992-1-1 Tablo 7.1N (X0, XC1: 0,4; ötekiler 0,3) */
export const ORTAM = [['ic', 'Yapı içi, normal'], ['nem', 'Yapı içi nemli ya da yapı dışı'], ['acik', 'Yapı dışı, nemli'], ['zarar', 'Zararlı (agresif) ortam']];
const WL = { tr: { ic: 0.4, nem: 0.3, acik: 0.2, zarar: 0.1 }, ec: { ic: 0.4, nem: 0.3, acik: 0.3, zarar: 0.3 } };
export const ortamAlan = { k: 'ort', ad: 'Ortam', t: 'secim', s: ORTAM, uzun: true, ip: 'Çatlak genişliğinin sınırını belirler' };
const MAD = { tr: 'TS 500 13.3', ec: 'EN 1992-1-1 7.3.4', aci: 'ACI 318 R24.3.2' };

/* s: { b, bw, hf, h, d, As, d2, As2 (sehim.js kesiti), cap (en büyük), fi (eşdeğer çap), ara (en dıştaki sırada merkez aralığı), cc (en dıştaki çubuğun net örtüsü) }, M: kNm; ss verilirse gerilme hesaplanmaz */
export function catlakHesap(ayar, s, M, { fi = 2.5, ss } = {}) {
  const m = malzeme(ayar), kk = m.kod, { h, d, As } = s, bw = s.bw || s.b, Ec = kk === 'ec' ? m.Ec / (1 + fi) : m.Ec, k = kesitI(s, m.Es / Ec), x = k.x, f = ss ?? m.Es / Ec * M * 1e6 * (d - x) / k.Ikes, a = h - d, ro = s.cc + s.cap / 2;
  if (kk === 'tr') { const n = As / A1(s.cap), At = 2 * a * bw / n; return { w: 1.3 * Math.cbrt(At * ro) * f * 1e-5, ss: f, At, c: ro, x }; }
  if (kk === 'aci') { const be = (h - x) / (d - x); return { w: 2 * f / m.Es * be * Math.hypot(ro, s.ara / 2), ss: f, be, c: ro, x }; }
  const Ac = Math.min(2.5 * a, (h - x) / 3, h / 2) * bw, r = As / Ac, e = Math.max((f - 0.4 * m.fctm / r * (1 + m.Es / m.Ec * r)) / m.Es, 0.6 * f / m.Es), yakin = s.ara <= 5 * (s.cc + s.fi / 2), sr = yakin ? 3.4 * s.cc + 0.425 * 0.8 * 0.5 * s.fi / r : 1.3 * (h - x);
  return { w: sr * e, ss: f, Ac, r, e, sr, yakin, x };
}
const ACIK = {
  tr: (r, M) => `${M}σs = ${tr(r.ss, 0)} MPa, At = ${tr(r.At, 0)} mm², c = ${tr(r.c, 0)} mm; ω = 1,3·(At·c)^⅓·σs·10⁻⁵`,
  ec: (r, M) => `${M}σs = ${tr(r.ss, 0)} MPa, ρp,eff = %${tr(r.r * 100, 2)}, sr,max = ${tr(r.sr, 0)} mm${r.yakin ? '' : ' (7.14: çubuklar seyrek)'}, εsm − εcm = ‰${tr(r.e * 1e3, 2)}`,
  aci: (r, M) => `${M}fs = ${tr(r.ss, 0)} MPa, β = ${tr(r.be, 2)}, dc = ${tr(r.c, 0)} mm; w = 2·(fs/Es)·β·√(dc² + (s/2)²), Frosch (1999)`
};
/* Denetim satırları. l: [{ ad (bölge), s, G, Q (moment payları) | ss }], muaf: sınır aşılsa da yönetmeliğin ayrıca hesap istemediği durumun açıklaması (kesite göre) */
export function catlakSatir(ayar, l, { ort = 'ic', kq = 0.3, fi, muaf, serit } = {}) {
  const kk = kod(ayar), lim = (WL[kk] || WL.tr)[ort] || 0.4, h = l.map(q => {
    if (!(q.s.As > 0) || !(q.s.d > 0)) return null; const M = q.ss ? 0 : q.G + (kk === 'ec' ? kq : 1) * q.Q; if (!q.ss && !(M > 0)) return null;
    const r = catlakHesap(ayar, q.s, M, { fi, ss: q.ss }); return { ad: q.ad, s: q.s, r, M, not: q.not, yaz: ACIK[kk](r, q.ss ? '' : `M = ${tr(M, 1)} ${serit ? 'kNm/m' : 'kNm'}; `) };
  }).filter(Boolean);
  if (!h.length) return [];
  if (kk === 'aci') { const e = h.reduce((a, b) => b.r.w > a.r.w ? b : a); return [bilgi(MAD.aci, 'Çatlak genişliği, kestirim', `${e.ad}: w ≈ ${tr(e.r.w, 2)} mm; ACI 318 genişliği değil çubuk aralığını sınırlar`, { hesap: e.yaz })]; }
  return h.map(e => {
    const n = muaf && muaf(e.s); if (e.r.w <= lim || !n) return enCok(MAD[kk], `Çatlak genişliği, ${e.ad}`, e.r.w > lim ? e.r.w : Math.round(e.r.w * 1e3) / 1e3, lim, 'mm', { hesap: e.yaz, ...(e.not && { not: e.not }) });
    return bilgi(kk === 'tr' ? 'TS 500 13.3.1' : 'EN 1992-1-1 7.3.3(1)', `Çatlak genişliği, ${e.ad}`, `${kk === 'tr' ? 'ω' : 'wk'} = ${tr(e.r.w, 2)} mm > ${tr(lim, 1)} mm; ${n}`, { hesap: e.yaz });
  });
}
/* TS 500 13.3.1: nervürlü donatı, en az donatı, zararlı olmayan ortam, aralık ≤ 200 mm */
export const muafTr = ort => s => ort !== 'zarar' && s.ara <= 200 + 1e-6 ? 'aralık ≤ 200 mm olduğu ve ortam zararlı olmadığı için ayrıca denetim istenmez' : '';
export const muafEc = h => () => h <= 20 ? 'h ≤ 200 mm plakta 9.3 sağlandığında ayrıca önlem istenmez' : '';

/* 1 m genişliğinde plak şeridi. l: [{ ad, G, Q, As (mm²/m), d (cm), cap, ara (cm), cc (cm), d2, As2 }] ; h cm */
const plakKesit = (q, h) => ({ b: 1000, h: (q.h || h) * 10, d: q.d * 10, As: q.As, cap: q.cap, fi: q.cap, ara: q.ara * 10, cc: q.cc * 10 });
const plakHesap = (ayar, q, { h, kq, fi }) => q.As > 0 && q.d > 0 ? catlakHesap(ayar, plakKesit(q, h), q.G + (kod(ayar) === 'ec' ? kq : 1) * q.Q, { fi }) : { w: 0 };
export function plakCatlak(ayar, l, { h, duvar, ...ek }) {
  const kk = kod(ayar), ort = ek.ort || 'ic';
  return catlakSatir(ayar, l.map(q => ({ ad: q.ad, G: q.G, Q: q.Q, s: plakKesit(q, h) })), { ...ek, ort, serit: true, muaf: kk === 'tr' ? muafTr(ort) : duvar ? null : muafEc(h) });
}

/* Döşeme: açıklıkta ve mesnette en elverişsiz doğrultu. M: momentler(), D: yönlerin donatısı { A, d, s, U, du, su } */
export function dosemeCatlak(g, ayar, M, D) {
  const h = n0(g.h), w = [(25 * h / 100 + n0(g.g)) / M.pd, n0(g.q) / M.pd], ort = g.ort || 'ic', kq = g.kq === '' || g.kq == null ? 0.3 : Math.min(1, Math.max(0, n0(g.kq))), ek = { h, ort, kq, fi: n0(g.fi) || 2.5 };
  const kenar = { x: [g.sol, g.sag], y: [g.alt, g.ust] }, yon = M.tek ? [M.kisa] : ['x', 'y'], kes = (ad, m, As, d, cap, s) => ({ ad, G: m * w[0], Q: m * w[1], As, d, cap, ara: s, cc: h - d - cap / 20 });
  const ac = yon.map(y => kes(`açıklık, ${y} yönü`, M[y].ac, D[y].A, D[y].d, n0(g['ca' + y]), D[y].s)), me = yon.flatMap(y => kenar[y].some(k => k !== 'kenar') ? [kes(`mesnet, ${y} yönü`, Math.max(...M[y].mes.filter((_, i) => kenar[y][i] !== 'kenar')), D[y].U, D[y].du, n0(g['cu' + y]), D[y].su)] : []);
  const en = l => l.reduce((a, q) => { const r = plakHesap(ayar, q, ek); return !a || r.w > a.w ? { q, w: r.w } : a; }, null), sec = [ac, me].map(en).filter(Boolean).map(x => x.q); return plakCatlak(ayar, sec, ek);
}

/* Kiriş: açıklıkta alt, mesnetlerde üst çubuklar. Katsayısız yük yoksa TS 500’ün izin verdiği σs = 0,7·fyd kullanılır */
export function kirisCatlak(g, ayar, u, K) {
  const kk = kod(ayar), o = u.ozet, m = malzeme(ayar), H = kirisHizmet(g, o), h = n0(g.h) * 10, bw = n0(g.bw) * 10, hf = g.tabla === 'yok' ? 0 : n0(g.hf) * 10, ort = g.ort || 'ic', kq = g.kq === '' || g.kq == null ? 0.3 : Math.min(1, Math.max(0, n0(g.kq))), ss = !H && kk === 'tr' ? 0.7 * m.fyd : undefined;
  if (!H && !ss) return kk === 'ec' ? [(ort === 'ic' ? bilgi : eksik)(MAD.ec, 'Çatlak genişliği', 'Hesaplanmadı: “Sehim ve çatlak” bölümüne katsayısız yükleri girin')] : [];
  const kes = (k, ust) => {
    const c = k.cek; if (!c || !c.length) return null; const z = q => (ust ? h / 10 - q.z : q.z) * 10, en = Math.min(...c.map(z)), dis = c.filter(q => z(q) < en + 8).map(q => q.y * 10).sort((a, b) => a - b), cap = Math.max(...c.map(q => q.cap)), T = !ust && o.bT * 10 > bw + 1;
    return { b: T ? o.bT * 10 : bw, bw, hf: T ? hf : 0, h, d: k.d, As: k.As, cap, fi: c.reduce((t, q) => t + q.cap ** 2, 0) / c.reduce((t, q) => t + q.cap, 0), ara: Math.max(0, ...dis.slice(1).map((y, i) => y - dis[i])), cc: Math.min(...c.map(q => z(q) - q.cap / 2)) };
  };
  const bol = [['açıklık', K.acP, 0, H && H.M.G, H && H.M.Q], ['sol mesnet', K.solN, 1, H && H.uc[0].G, H && H.uc[0].Q, o.solB], ['sağ mesnet', K.sagN, 1, H && H.uc[1].G, H && H.uc[1].Q, o.sagB]];
  const l = bol.filter(x => !x[5]).map(([ad, k, ust, G, Q]) => ({ ad, s: kes(k, ust), G, Q, ss, not: ss ? 'Katsayısız yük girilmedi: σs = 0,7·fyd alındı (13.3.2)' : ust ? H.uc[ad === 'sol mesnet' ? 0 : 1].not : H.not })).filter(x => x.s);
  return catlakSatir(ayar, l, { ort, kq, fi: n0(g.fi) || 2.5, muaf: kk === 'tr' ? muafTr(ort) : null });
}
/* ACI 318 24.3.2: hizmet yükünde en büyük donatı gerilmesi; katsayısız yük yoksa null */
export function kirisFs(g, ayar, u, K) {
  const H = kirisHizmet(g, u.ozet), m = malzeme(ayar), h = n0(g.h) * 10, bw = n0(g.bw) * 10; if (!H) return null;
  const f = (k, M, b, hf) => M > 0 && k.As ? catlakHesap(ayar, { b, bw, hf, h, d: k.d, As: k.As, cap: 16, fi: 16, ara: 0, cc: 40 }, M).ss : 0, T = u.ozet.bT * 10 > bw + 1;
  return Math.min(2 / 3 * m.fyk, Math.max(f(K.acP, H.M.G + H.M.Q, u.ozet.bT * 10, T ? n0(g.hf) * 10 : 0), u.ozet.solB ? 0 : f(K.solN, H.uc[0].G + H.uc[0].Q, bw, 0), u.ozet.sagB ? 0 : f(K.sagN, H.uc[1].G + H.uc[1].Q, bw, 0)));
}
