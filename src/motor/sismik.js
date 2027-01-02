/* Deprem hesabı, seçilen yönetmeliğe göre: TBDY 2018, ASCE 7-16 ya da EN 1998-1. Sayfalar ve çıktılar yalnız buradan okur. */
import * as TR from './deprem.js';
import * as ACI from './aci/deprem.js';
import * as EC from './ec/deprem.js';
import { kod } from './kural.js';
import { bosMu } from './katlar.js';
import { n0, tr } from './bicim.js';

/* TBDY alanlarına eklenen ASCE 7 (u…) ve Eurocode 8 (e…) alanları; katlar ve periyot ortak */
export const KODDEPREM = { uSs: 1.2, uS1: 0.45, uZemin: 'D', uTL: 8, uRisk: 2, uSis: 'D3', uRo: 1.3, eAg: 0.25, eOnem: 2, eZemin: 'B', eTip: 1, eSis: 'P1', ePlan: true, eDusey: true, eA0: 2, eQ: '', eAc: '', eDolgu: 'gevrek' };
export const varsayilan = { ...TR.varsayilanDeprem, ...KODDEPREM };
export function denetleVeri(d) { // dosyadan gelen değerlerde geçersiz seçimleri düzeltir
  const sec = (k, l, y) => { if (!Object.hasOwn(l, d[k])) d[k] = y; };
  sec('sistem', TR.SISTEM, 'A15'); if (d.sistemY && !TR.SISTEM[d.sistemY]) d.sistemY = ''; if (d.yontem !== 'modal') d.yontem = ''; sec('zemin', TR.ZEMIN, 'ZC'); sec('bks', TR.BKS, 3); sec('uZemin', ACI.ZEMIN, 'D'); sec('uSis', ACI.SISTEM, 'D3'); sec('uRisk', ACI.RISK, 2); sec('eZemin', EC.ZEMIN, 'B'); sec('eSis', EC.SISTEM, 'P1'); sec('eOnem', EC.ONEM, 2); if (![1, 2].includes(+d.eTip)) d.eTip = 1; if (!['gevrek', 'sunek', 'ayrik'].includes(d.eDolgu)) d.eDolgu = 'gevrek'; return d;
}

const Rk = R => tr(R, Math.abs(R - Math.round(R)) < 1e-9 ? 0 : 2);
function trHesap(d) {
  const h = TR.depremHesap(d); if (h.hata) return h; const S = TR.SISTEM[d.sistem], B = TR.BKS[d.bks];
  return { ...h, kod: 'tr',
    kart: [['SDS / SD1', `${tr(h.sp.SDS, 3)} / ${tr(h.sp.SD1, 3)}`, '', `FS = ${tr(h.sp.fs, 2)}, F1 = ${tr(h.sp.f1, 2)}`], ['Sınıflar', `DTS ${h.dts}, BYS ${h.bys}`, '', `HN = ${tr(h.HN, 2)} m`], ['R / D', `${Rk(h.R)} / ${tr(h.D, 1)}`, '', `I = ${tr(h.I, 1)}`]],
    girdi: [['SS / S1 (DD-2)', `${tr(d.SS, 3)} / ${tr(d.S1, 3)}`], ['Yerel zemin sınıfı', `${d.zemin}, ${TR.ZEMIN[d.zemin]}`], ['FS / F1', `${tr(h.sp.fs, 3)} / ${tr(h.sp.f1, 3)}`], ['SDS / SD1', `${tr(h.sp.SDS, 3)} / ${tr(h.sp.SD1, 3)}`], ['Bina kullanım sınıfı', `${d.bks}, I = ${tr(B.I, 1)}`], ['Deprem tasarım sınıfı', h.dts], ['Bina yükseklik sınıfı', `${h.bys}, HN = ${tr(h.HN, 2)} m`], ['Taşıyıcı sistem', `${d.sistem}, ${S.ad}`], ['R / D', `${Rk(h.R)} / ${tr(h.D, 1)}`]] };
}
const HESAP = { tr: trHesap, aci: ACI.hesap, ec: EC.hesap };
/* Çizelge ve grafiklerdeki simgeler: periyot, tasarım ivmesi, taban kesmesi, öteleme, burulma */
export const SIMGE = { tr: { T: 'Tp', S: 'SaR(Tp)', V: 'Vt', oran: 'λ·δ/h', eta: 'ηbi', el: 'Elastik Sae(T)', az: 'Azaltılmış SaR(T)', sad: 'Azaltılmış' }, aci: { T: 'T', S: 'Cs', V: 'V', oran: 'Δ/hsx', eta: 'Δmax/Δort', el: 'Tasarım spektrumu Sa(T)', az: 'Cs(T)', sad: 'Cs' }, ec: { T: 'T1', S: 'Sd(T1)', V: 'Fb', oran: 'ν·dr/h', eta: 'dmax/dort', el: 'Elastik Se(T)', az: 'Tasarım Sd(T)', sad: 'Tasarım' } };

/* İki doğrultu: Y için periyot, perde alanı ve kat yerdeğiştirmeleri ayrı girilebilir; boşsa X değeri kullanılır */
export function depremYon(d, ayar) {
  const k = kod(ayar), f = x => HESAP[k](x, ayar), x = f(d), iki = n0(d.TpY) > 0 || (k === 'tr' && (n0(d.awY) > 0 || n0(d.mdY) > 0 || !!TR.SISTEM[d.sistemY])) || (d.katlar || []).some(q => !bosMu(q.dy));
  const y = iki ? f({ ...d, Tp: n0(d.TpY) || d.Tp, aw: n0(d.awY) || d.aw, md: d.mdY, mt: d.mtY, mk: d.mkY, otV: d.otVY, sistem: k === 'tr' && TR.SISTEM[d.sistemY] ? d.sistemY : d.sistem, katlar: d.katlar.map(q => ({ ...q, d: bosMu(q.dy) ? '' : q.dy, d2: bosMu(q.dy2) ? '' : q.dy2, eb: bosMu(q.dy) ? '' : q.ebY ?? '' })) }) : null;
  if (!y || !x.liste || !y.liste) return { x, y: null, liste: x.liste || [], kod: k };
  const im = l => new Set(l.map(q => JSON.stringify(q))), X = im(x.liste), Y = im(y.liste), ek = (l, s, ad) => l.filter(q => !s.has(JSON.stringify(q))).map(q => ({ ...q, ad: `${q.ad}, ${ad} yönü` }));
  return { x, y, kod: k, liste: [...x.liste.filter(q => Y.has(JSON.stringify(q))), ...ek(x.liste, Y, 'X'), ...ek(y.liste, X, 'Y')] };
}
export const proDeprem = D => depremYon(D.deprem, D.ayar);

/* Elemanların kullandığı değerler */
export function etkinAyar(D) {
  const a = D.ayar, k = kod(a), d = HESAP[k](D.deprem, a), sp = d.sp;
  if (k === 'aci') return { ...a, dts: '1', SDS: sp ? sp.SDS : 0, sdc: d.sdc || '' };
  if (k === 'ec') return { ...a, dts: '1', SDS: 0, zemin: D.deprem.eZemin, ...(d.hata ? {} : { q0: d.q0T, seO: sp.Sae(sp.TB) / sp.Sae(d.Tp), q: d.q, qEnb: d.qEnb, T1: d.Tp, TC: sp.TB, agS: d.aS }) };
  return { ...a, dts: a.dts && a.dts !== 'oto' ? a.dts : d.dts || '1', SDS: sp ? sp.SDS : 0, zemin: D.deprem.zemin };
}
/* Seçilen süneklik, seçilen taşıyıcı sisteme uyuyor mu */
export const sistemSun = D => ({ tr: () => TR.SISTEM[D.deprem.sistem], aci: () => ACI.SISTEM[D.deprem.uSis], ec: () => null })[kod(D.ayar)]();
export const sistemUyumu = D => { const s = sistemSun(D); return !s || s.sun === 'karma' || s.sun === D.ayar.suneklik; };
