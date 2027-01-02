/* TBDY 2018 Bölüm 2, 3, 4: tasarım spektrumu, sınıflar, taşıyıcı sistem, eşdeğer deprem yükü */
import { n0, tr, enAz, enCok, sart, bilgi, uyari } from './bicim.js';

export const ZEMIN = { ZA: 'Sağlam, sert kayalar', ZB: 'Az ayrışmış, orta sağlam kayalar', ZC: 'Çok sıkı kum-çakıl, sert kil ya da ayrışmış kaya', ZD: 'Orta sıkı–sıkı kum-çakıl, çok katı kil', ZE: 'Gevşek kum-çakıl, yumuşak-katı kil', ZF: 'Sahaya özel inceleme gerektiren zemin' };
const Sx = [0.25, 0.5, 0.75, 1, 1.25, 1.5], S1x = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
export const FS = { ZA: [.8, .8, .8, .8, .8, .8], ZB: [.9, .9, .9, .9, .9, .9], ZC: [1.3, 1.3, 1.2, 1.2, 1.2, 1.2], ZD: [1.6, 1.4, 1.2, 1.1, 1, 1], ZE: [2.4, 1.7, 1.3, 1.1, .9, .8] };
export const F1 = { ZA: [.8, .8, .8, .8, .8, .8], ZB: [.8, .8, .8, .8, .8, .8], ZC: [1.5, 1.5, 1.5, 1.5, 1.5, 1.4], ZD: [2.4, 2.2, 2, 1.9, 1.8, 1.7], ZE: [4.2, 3.3, 2.8, 2.4, 2.2, 2] };
const ara = (X, Yy, x) => { if (x <= X[0]) return Yy[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Yy[i - 1] + (Yy[i] - Yy[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); return Yy[Yy.length - 1]; };
export const TL = 6;

export function spektrum(SS, S1, zemin) {
  if (!FS[zemin]) return null;
  const fs = ara(Sx, FS[zemin], n0(SS)), f1 = ara(S1x, F1[zemin], n0(S1)), SDS = n0(SS) * fs, SD1 = n0(S1) * f1, TB = SDS > 0 ? SD1 / SDS : 0, TA = 0.2 * TB;
  return { fs, f1, SDS, SD1, TA, TB, TL, Sae: T => T <= 0 ? 0.4 * SDS : T < TA ? (0.4 + 0.6 * T / TA) * SDS : T <= TB ? SDS : T <= TL ? SD1 / T : SD1 * TL / T / T,
    SaeD: T => { const a = TA / 3, b = TB / 3; return T < a ? (0.32 + 0.48 * T / a) * SDS : T <= b ? 0.8 * SDS : 0.8 * SDS * b / T; } };
}
export const BKS = { 1: { I: 1.5, ad: 'Deprem sonrası kullanımı zorunlu, uzun süreli yoğun ya da tehlikeli madde içeren', dts: 'a' }, 2: { I: 1.2, ad: 'Kısa süreli, yoğun kullanım (AVM, spor tesisi, sinema…)', dts: '' }, 3: { I: 1, ad: 'Diğer (konut, işyeri, otel, sanayi)', dts: '' } };
export const dtsBul = (SDS, bks) => (SDS < 0.33 ? '4' : SDS < 0.5 ? '3' : SDS < 0.75 ? '2' : '1') + (+bks === 1 ? 'a' : '');
// Tablo 3.3: alt sınırlar (m), BYS 1 → 8
const HNs = { a: [70, 56, 42, 28, 17.5, 10.5, 7, 0], b: [91, 70, 56, 42, 28, 17.5, 10.5, 0], c: [105, 91, 56, 42, 28, 17.5, 10.5, 0] };
export function bysBul(dts, HN) { const s = HNs[/^[12]/.test(dts) ? 'a' : dts[0] === '3' ? 'b' : 'c']; return s.findIndex(x => n0(HN) > x) + 1 || 8; }

/* Tablo 4.1, yerinde dökme betonarme */
export const SISTEM = {
  A11: { R: 8, D: 3, bys: 3, sun: 'yuksek', tur: 'cerceve', ad: 'Moment aktaran çerçeve, süneklik yüksek' },
  A12: { R: 7, D: 2.5, bys: 2, sun: 'yuksek', tur: 'perde', bag: true, ad: 'Bağ kirişli (boşluklu) perde, süneklik yüksek' },
  A13: { R: 6, D: 2.5, bys: 2, sun: 'yuksek', tur: 'perde', ad: 'Boşluksuz perde, süneklik yüksek' },
  A14: { R: 8, D: 2.5, bys: 2, sun: 'yuksek', tur: 'birlikte', bag: true, ad: 'Çerçeve + bağ kirişli perde, süneklik yüksek' },
  A15: { R: 7, D: 2.5, bys: 2, sun: 'yuksek', tur: 'birlikte', ad: 'Çerçeve + boşluksuz perde, süneklik yüksek' },
  A16: { R: 3, D: 2, bys: 0, sun: 'yuksek', tur: 'mafsalli', ad: 'Tek katlı (≤ 12 m), üstten mafsallı kolonlar' },
  A21: { R: 6, D: 2.5, bys: 4, sun: 'karma', tur: 'birlikte', bag: true, ad: 'Sınırlı çerçeve + yüksek sünek bağ kirişli perde' },
  A22: { R: 5, D: 2.5, bys: 4, sun: 'karma', tur: 'birlikte', ad: 'Sınırlı çerçeve + yüksek sünek boşluksuz perde' },
  A23: { R: 6, D: 2.5, bys: 6, sun: 'karma', tur: 'birlikte', bag: true, ad: 'Sınırlı asmolen + yüksek sünek bağ kirişli perde' },
  A24: { R: 5, D: 2.5, bys: 6, sun: 'karma', tur: 'birlikte', ad: 'Sınırlı asmolen + yüksek sünek boşluksuz perde' },
  A31: { R: 4, D: 2.5, bys: 7, sun: 'sinirli', tur: 'cerceve', ad: 'Moment aktaran çerçeve, süneklik sınırlı' },
  A32: { R: 4, D: 2, bys: 6, sun: 'sinirli', tur: 'perde', ad: 'Boşluksuz perde, süneklik sınırlı' },
  A33: { R: 4, D: 2, bys: 6, sun: 'sinirli', tur: 'birlikte', ad: 'Çerçeve + boşluksuz perde, süneklik sınırlı' }
};
/* md: perdelerin taban devrilme momenti toplamının Mo’a oranı (%), çözümlemeden; boşsa koşul yazıyla hatırlatılır */
export function sistemDenetle(k, dts, bys, HN, n = 9, md = 0, pd = null) {
  const s = SISTEM[k], L = [], a = dts.endsWith('a'), nD = +dts[0], r = 'TBDY Tablo 4.1';
  if (bys === 1) L.push(sart('TBDY 3.3.2', 'Yüksek bina', false, 'BYS = 1: Bölüm 13 ve özel tasarım kuralları geçerli; bu ekran kullanılamaz'));
  if (k === 'A16') L.push(sart(r, 'Tek katlı sistem', n === 1 && HN <= 12, 'Yalnız tek katlı ve en çok 12 m yükseklikte kullanılabilir'));
  else { const izin = (k === 'A21' || k === 'A22') && nD === 4 ? 2 : s.bys; L.push(sart(izin === 2 && s.bys === 4 ? 'TBDY 4.3.1.2' : r, 'İzin verilen yükseklik sınıfı', bys >= izin, `BYS = ${bys}, izin verilen BYS ≥ ${izin}`)); }
  if (a && s.sun === 'sinirli') L.push(sart('TBDY 4.3.4.1', 'BKS = 1 olan bina', false, `DTS = ${dts} için süneklik düzeyi sınırlı sistem kullanılamaz`));
  if ((dts === '1a' || dts === '2a') && s.sun === 'karma') L.push(sart('TBDY 4.3.4.1', 'Karma sistem', bys > 6, `DTS = ${dts} ve BYS ≤ 6 için karma sistem kullanılamaz`));
  if (k === 'A31') L.push(sart('TBDY 4.3.4.3', 'Sınırlı çerçeve', nD >= 3, 'Yalnız DTS = 3 ve DTS = 4 için kullanılabilir'));
  const pay = md > 0 && s.tur === 'birlikte', yz = `ΣMDEV = %${tr(md, 1)}·Mo`, p2 = SISTEM[s.bag ? 'A12' : 'A13'];
  if (pay && s.sun === 'yuksek') L.push(md >= 75 ? sart('TBDY 4.3.4.5', 'Perde payı', false, `${yz}, üst sınır %75: bu doğrultuda yalnız perdeli sistemin katsayıları kullanılır (${s.bag ? 'A12' : 'A13'}: R = ${p2.R}, D = ${tr(p2.D, 1)})`) : md <= 40 ? sart('TBDY 4.3.4.5', 'Perde payı', bys >= s.bys + 1, `${yz}, alt sınır %40: R ve D değişmez, izin verilen yükseklik sınıfı BYS ≥ ${s.bys + 1} olur`) : sart('TBDY 4.3.4.5', 'Perde payı', true, `${yz}; %40 ile %75 arasında`));
  else if (pay) L.push(sart(s.sun === 'karma' ? 'TBDY 4.3.4.6' : 'TBDY 4.3.4.7', 'Perde payı', md >= 75, `${yz}, en az %75${md >= 75 ? '' : `: süneklik düzeyi sınırlı çerçevenin katsayıları kullanılır (A31: R = ${SISTEM.A31.R}, D = ${tr(SISTEM.A31.D, 1)})`}`));
  else if (s.tur === 'birlikte' && s.sun === 'yuksek') L.push(bilgi('TBDY 4.3.4.5', 'Perde payı', 'Perdelerin taban devrilme momentleri toplamı, toplam devrilme momentinin %40’ından çok ve %75’inden az olmalı'));
  else if (s.sun === 'karma') L.push(bilgi('TBDY 4.3.4.6', 'Perde payı', 'Perdeler toplam devrilme momentinin en az %75’ini karşılamalı'));
  if (s.tur === 'perde' && nD <= 2 && pd == null) L.push(bilgi('TBDY 4.3.2.4', 'Perde dağılımı', 'Tek perdenin payı Mo/3’ü geçerse ya da kenar akslar Mo/6’yı karşılamazsa R yerine 4/5·R kullanılır'));
  return L;
}
export const NKAT = [[0.3, 'Konut, işyeri, otel, hastane (0,30)'], [0.6, 'Okul, mağaza, tiyatro, garaj… (0,60)'], [0.8, 'Depo, antrepo (0,80)']];

export const varsayilanDeprem = {
  SS: 1.062, S1: 0.287, SS3: 0.386, S13: 0.099, zemin: 'ZC', bks: 3, sistem: 'A15', aw: 6.4, periyot: 'elle', Tp: 0.81, TpY: '', awY: '', derz: 'bitisik', dbi: false, sistemY: '', md: '', mdY: '', mt: '', mtY: '', mk: '', mkY: '', rk: '', yontem: '', otS: false, otV: '', otVY: '',
  katlar: [['Zemin', 3.5, 3150], ['1. kat', 3, 2980], ['2. kat', 3, 2980], ['3. kat', 3, 2980], ['4. kat', 3, 2980], ['5. kat', 3, 2310]].map(([ad, h, w]) => ({ ad, h, w, d: '', d2: '', dy: '', dy2: '', eb: '', ebY: '' }))
};
const bosMu = v => v === '' || v == null;
/* İki doğrultu: Y için Tp, At ve kat yerdeğiştirmeleri ayrı girilebilir; Tp ya da At boşsa X değeri kullanılır.
   Y verisi hiç yoksa tek hesap döner ve iki doğrultuya da uygulanır. */
export const ikiYon = d => n0(d.TpY) > 0 || n0(d.awY) > 0 || (d.katlar || []).some(k => !bosMu(k.dy));
export function depremYon(d) {
  const x = depremHesap(d), y = ikiYon(d) ? depremHesap({ ...d, Tp: n0(d.TpY) || d.Tp, aw: n0(d.awY) || d.aw, katlar: d.katlar.map(k => ({ ...k, d: bosMu(k.dy) ? '' : k.dy, d2: bosMu(k.dy2) ? '' : k.dy2 })) }) : null;
  if (!y || !x.liste || !y.liste) return { x, y: null, liste: x.liste || [] };
  const im = l => new Set(l.map(q => JSON.stringify(q))), X = im(x.liste), Y = im(y.liste), ek = (l, s, ad) => l.filter(q => !s.has(JSON.stringify(q))).map(q => ({ ...q, ad: `${q.ad}, ${ad} yönü` }));
  return { x, y, liste: [...x.liste.filter(q => Y.has(JSON.stringify(q))), ...ek(x.liste, Y, 'X'), ...ek(y.liste, X, 'Y')] };
}
export function depremHesap(d) {
  const sp = spektrum(d.SS, d.S1, d.zemin), kat = (d.katlar || []).filter(k => n0(k.h) > 0), HN = kat.reduce((t, k) => t + n0(k.h), 0); if (!sp || !(sp.SDS > 0) || !kat.length) return { sp, HN, hata: !sp ? 'ZF sınıfı zeminde sahaya özel spektrum gerekir (TBDY 16.5)' : 'SS, S1 ve kat bilgilerini girin' };
  const I = BKS[d.bks].I, dts = dtsBul(sp.SDS, d.bks), bys = bysBul(dts, HN), s = SISTEM[d.sistem], rk = n0(d.rk) > 0 ? Math.min(1, n0(d.rk)) : 1, pd = s.tur === 'perde' && +dts[0] <= 2 && n0(d.mt) > 0 ? n0(d.mt) <= 100 / 3 && n0(d.mk) >= 100 / 6 : null, R = s.R * rk * (pd === false ? 0.8 : 1), D = s.D, RI = R / I;
  const Ct = s.tur === 'cerceve' ? 0.1 : s.tur === 'perde' && n0(d.aw) > 0 ? Math.min(0.07, 0.1 / Math.sqrt(n0(d.aw))) : 0.07, TpA = Ct * HN ** 0.75, dogrudan = +dts[0] >= 3 || bys >= 6;
  let Tp = TpA, tNot = 'Ampirik periyot'; if (d.periyot === 'elle' && n0(d.Tp) > 0) { Tp = Math.min(n0(d.Tp), 1.4 * TpA); tNot = n0(d.Tp) > 1.4 * TpA ? 'Hesap periyodu 1,4·TpA ile sınırlandı' : 'Çözümlemeden girilen periyot'; }
  const Ra = T => T > sp.TB ? RI : sp.TB > 0 ? D + (RI - D) * T / sp.TB : D, Sae = sp.Sae(Tp), SaR = Sae / Ra(Tp), W = kat.reduce((t, k) => t + n0(k.w), 0), taban = 0.04 * I * sp.SDS * W, V0 = W * SaR, Vt = Math.max(V0, taban),
    // 4.9.1.1: kat ötelemesi 1,4·TpA sınırı ve en küçük taban kesmesi olmadan bulunan kuvvetle hesaplanır. Dağılım periyoda bağlı değildir, kuvvetler oranla küçülür
    Tu = d.periyot === 'elle' && n0(d.Tp) > 0 ? n0(d.Tp) : TpA, Vo = W * sp.Sae(Tu) / Ra(Tu), fo = Vt > 0 ? Vo / Vt : 1, To = d.otS ? Tu : Tp, Vg = n0(d.otV) > 0 ? n0(d.otV) : Vo, fV = d.otS && Vt > 0 ? Vg / Vt : 1, N = kat.length, dF = 0.0075 * N * Vt;
  let H = 0; const kt = kat.map((k, i) => { H += n0(k.h); return { ...k, i, H, w: n0(k.w), h: n0(k.h) }; }), top = kt.reduce((t, k) => t + k.w * k.H, 0);
  kt.forEach((k, i) => { k.F = (Vt - dF) * k.w * k.H / top + (i === N - 1 ? dF : 0); }); let V = 0, Wu = 0; for (let i = N - 1; i >= 0; i--) { V += kt[i].F; Wu += kt[i].w; kt[i].V = V; kt[i].Wu = Wu; }
  const Mo = kt.reduce((t, k) => t + k.F * k.H, 0), L = [];
  L.push(...sistemDenetle(d.sistem, dts, bys, HN, N, n0(d.md), pd)); if (n0(d.mt) > 0 && +dts[0] <= 2) { const t = `En çok pay alan tek perde %${tr(n0(d.mt), 1)}·Mo (sınır %33,3), kenar akslardaki perdelerin küçüğü %${tr(n0(d.mk), 1)}·Mo (sınır %16,7)`; L.push(pd === false ? uyari('TBDY 4.3.2.4', 'Perde dağılımı', `${t}: R yerine 4/5·R kullanıldı, R = ${tr(R, 2)}`) : pd ? sart('TBDY 4.3.2.4', 'Perde dağılımı', true, t) : bilgi('TBDY 4.3.2.4', 'Perde dağılımı', `${t}. 4/5·R kuralı burada yalnız perdeli sistemlere uygulanır`)); } if (rk < 1) L.push(uyari('TBDY 3.6.2.3', 'B1 zayıf kat', `En küçük ηci = ${tr(rk / 1.25, 2)} < 0,80: R iki doğrultuda da 1,25·ηci = ${tr(rk, 2)} ile çarpıldı, R = ${tr(R, 2)}`));
  /* Kat yerdeğiştirmeleri, azaltılmış yükten (mm): d bir kenarda, d2 karşı kenarda. Tek değer varsa kat ortalaması sayılır. */
  const dVar = kt.every(k => !bosMu(k.d)), d2Var = dVar && kt.every(k => !bosMu(k.d2));
  if (dVar) { let a = 0, b = 0; for (const k of kt) { const p = Math.abs(n0(k.d) - a), q = d2Var ? Math.abs(n0(k.d2) - b) : p; a = n0(k.d); b = n0(k.d2); k.delta = Math.max(p, q); k.ort = (p + q) / 2; if (d2Var) k.eta = !bosMu(k.eb) ? n0(k.eb) : k.ort > 0 ? k.delta / k.ort : 1; } }
  let eb = null, ek2 = null; if (d2Var) eb = kt.reduce((a, k) => k.eta > a.eta ? k : a);
  if (dVar) for (let i = 0; i < N; i++) for (const j of [i - 1, i + 1]) if (kt[j] && kt[j].ort > 0) { const v = kt[i].ort / kt[i].h / (kt[j].ort / kt[j].h); if (!ek2 || v > ek2.v) ek2 = { v, k: kt[i], j: kt[j] }; }
  const a1 = eb && eb.eta > 2, b2 = ek2 && ek2.v > 2, sinir = (+dts[0] <= 2 ? 4 : 5) + (a1 || b2 ? 1 : 0), neden = a1 || b2 ? `${[a1 && 'ηbi > 2', b2 && 'B2 düzensizliği'].filter(Boolean).join(' ve ')} var: BYS ≥ ${sinir} gerekir` : eb && ek2 ? `ηbi ≤ 2 ve B2 yok: BYS ≥ ${sinir} gerekir` : `A1 burulma ηbi ≤ 2 ve B2 yoksa BYS ≥ ${sinir}, aksi durumda BYS ≥ ${sinir + 1}`;
  const modal = d.yontem === 'modal'; if (modal) L.push(bilgi('TBDY 4.8.2', 'Mod birleştirme yöntemi', 'Kuvvetler ve ötelemeler üç boyutlu mod birleştirmeden alındı; aşağıdaki Vt alt sınır karşılaştırmasında kullanılır (4.8.4.1)'));
  else L.push(sart('TBDY Tablo 4.4', 'Eşdeğer deprem yükü yöntemi', bys >= sinir, `BYS = ${bys}; ${neden}`));
  if (eb) { const v = Math.max(1, (eb.eta / 1.2) ** 2), t = `ηbi = ${tr(eb.eta, 3)} > 1,2, ${eb.ad}: ±%5 ek dışmerkezlik bu katta Dbi = (ηbi/1,2)² = ${tr(v, 3)} ile büyütülür`; kt.forEach(k => { k.Dbi = Math.max(1, (k.eta / 1.2) ** 2); });
    L.push(eb.eta <= 1.2 ? enCok('TBDY Tablo 3.6', `A1 burulma düzensizliği ηbi, ${eb.ad}`, eb.eta, 1.2, '', { hesap: 'Δmax/Δort, ±%5 ek dışmerkezlikli yerdeğiştirmelerden' }) : modal ? bilgi('TBDY 4.8.2', 'A1 burulma düzensizliği', `ηbi = ${tr(eb.eta, 3)} > 1,2, ${eb.ad}. Mod birleştirmede kütle merkezi ±%5 kaydırılır; Dbi büyütmesi yalnız eşdeğer deprem yükü yöntemindedir`) : d.dbi ? bilgi('TBDY 4.7.4', 'A1 burulma düzensizliği', t + '; iç kuvvetler büyütülmüş çözümden alındı') : uyari('TBDY 4.7.4', 'A1 burulma düzensizliği', t + '. Çözümü yineleyip iç kuvvetleri ondan alın'));
  } else L.push(bilgi('TBDY Tablo 3.6', 'A1 burulma düzensizliği', 'Karşı kenarın kat yerdeğiştirmesi girilince denetlenir'));
  if (ek2) L.push(b2 ? bilgi('TBDY 3.6.2.1', 'B2 yumuşak kat', `ηki = ${tr(ek2.v, 2)} > 2 (${ek2.k.ad} / ${ek2.j.ad}); yalnız hesap yönteminin seçimini etkiler`) : enCok('TBDY Tablo 3.6', `B2 yumuşak kat ηki, ${ek2.k.ad}`, ek2.v, 2, '', { hesap: `Ortalama göreli öteleme oranı, ${ek2.k.ad} / ${ek2.j.ad}` }));
  if (d.periyot !== 'elle' && !dogrudan) L.push(uyari('TBDY 4.7.3.3', 'Periyot', `DTS = ${dts}, BYS = ${bys}: TpA doğrudan alınamaz. Çözümlemeden bulunan Tp’yi girin; üst sınır 1,4·TpA = ${tr(1.4 * TpA, 3)} s`)); else L.push(bilgi('TBDY 4.7.3', 'Hâkim periyot', `${tNot}: Tp = ${tr(Tp, 3)} s, TpA = ${tr(TpA, 3)} s, 1,4·TpA = ${tr(1.4 * TpA, 3)} s`));
  if (V0 < taban) L.push(bilgi('TBDY 4.7.1.1', 'En küçük taban kesmesi', `0,04·mt·I·SDS·g = ${tr(taban, 0)} kN belirleyici`));
  /* Göreli öteleme ve ikinci mertebe; d: azaltılmış yükten bulunan kat yerdeğiştirmesi u (mm) */
  const sp3 = spektrum(d.SS3, d.S13, d.zemin), lam = sp3 && Sae > 0 ? sp3.Sae(To) / sp.Sae(To) : 0; let son = null;
  if (lam > 0 && dVar) {
    const sn = d.derz === 'esnek' ? 0.016 : 0.008; for (const k of kt) { k.del = RI * k.delta; k.oran = lam * k.del / (k.h * 1000); k.teta = k.ort / 1000 * k.Wu / (fV * k.V * k.h); k.ot = sn; }
    const ek = kt.reduce((a, k) => k.oran > a.oran ? k : a), et = kt.reduce((a, k) => k.teta > a.teta ? k : a), Ch = 0.5, tl = 0.12 * D / (Ch * R);
    if (fo < 0.995) L.push(bilgi('TBDY 4.9.1.1', 'Öteleme hesabındaki kuvvet', d.otS ? `Yerdeğiştirmeler, periyodun 1,4·TpA sınırı ve en küçük taban kesmesi uygulanmadan bulundu: Tp = ${tr(Tu, 3)} s, taban kesmesi ${tr(Vg, 0)} kN` : `Öteleme, periyodun 1,4·TpA sınırı ve en küçük taban kesmesi olmadan hesaplanır. Yerdeğiştirmeler yukarıdaki kat kuvvetlerinden alındıysa %${tr(fo * 100, 0)}’ine iner; denetim girilen değerle yapıldı`));
    L.push(enCok('TBDY 4.9.1.3', `Etkin göreli öteleme, ${ek.ad}`, ek.oran * 1000, sn * 1000, '‰', { oran: ek.oran / sn, hesap: `λ·δ/h; λ = ${tr(lam, 3)} (DD-3/DD-2 ivme oranı), δ = (R/I)·Δ, ${d.derz === 'esnek' ? 'esnek derzli dolgu: 0,016κ' : 'çerçeveye bitişik dolgu: 0,008κ'}` }));
    L.push(et.teta <= tl ? enCok('TBDY 4.9.2.2', `İkinci mertebe θ, ${et.ad}`, et.teta, tl, '', { oran: et.teta / tl, hesap: '0,12·D/(Ch·R)' }) : uyari('TBDY 4.9.2.3', 'İkinci mertebe', `θ = ${tr(et.teta, 3)} > ${tr(tl, 3)}: iç kuvvetler β = ${tr(Math.max(1, 0.88 + Ch * R * et.teta / D), 3)} ile büyütülür`)); son = { lam };
  } else L.push(bilgi('TBDY 4.9', 'Öteleme denetimi', 'Kat yerdeğiştirmelerini ve DD-3 değerlerini girince yapılır'));
  return { sp, sp3, lam, HN, I, dts, bys, s, rk, R, D, Ct, TpA, Tp, tNot, dogrudan, Ra, Sae, SaR, W, V0, taban, Vt, dF, Mo, Tu, Vo, Fo: kt.map(k => k.F * fo), kat: kt, liste: L, ot: son };
}
