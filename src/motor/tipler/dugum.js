/* Kolon–kiriş birleşimi: TBDY 2018 7.3.5 (güçlü kolon), 7.5 (düğüm kesmesi).
   Donatı saymaz; projedeki kolon ve kirişlerin taşıma güçlerini bir araya getirir. */
import { n0, tr, alan, malzeme, enBuyukAra } from './ortak.js';
import { cevir } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik } from '../bicim.js';
import * as kolon from './kolon.js';
import * as kiris from './kiris.js';

export const varsayilan = { alt: '', ust: '', sol: '', sag: '', yon: 'h', e: 0, kus: false, Vkol: '', sonKat: false };
export const bagli = ['alt', 'ust', 'sol', 'sag'];
const sec = (ctx, tip) => [['', 'Yok'], ...(ctx ? ctx.elemanlar.filter(e => e.tip === tip && (tip !== 'kolon' || e.g.kesit !== 'daire')).map(e => [e.id, e.ad]) : [])];
export const alanlar = [
  ['Birleşen elemanlar', [
    { k: 'alt', ad: 'Alttaki kolon', t: 'secim', s: c => sec(c, 'kolon') }, { k: 'ust', ad: 'Üstteki kolon', t: 'secim', s: c => sec(c, 'kolon'), kosul: g => !g.sonKat },
    { k: 'sol', ad: 'Soldaki kiriş', t: 'secim', s: c => sec(c, 'kiris'), ip: 'Sağ ucu bu düğümde' }, { k: 'sag', ad: 'Sağdaki kiriş', t: 'secim', s: c => sec(c, 'kiris'), ip: 'Sol ucu bu düğümde' },
    { k: 'sonKat', ad: 'Kolon yukarı devam etmiyor', t: 'anahtar' }
  ]],
  ['Birleşim', [
    { k: 'yon', ad: 'Kirişlerin doğrultusu', t: 'secim', s: [['h', 'Kolonun h yönü'], ['b', 'Kolonun b yönü']] }, { k: 'e', ad: 'Kiriş ekseni kaçıklığı', b: 'cm' },
    { k: 'kus', ad: 'Dört yandan kuşatılmış', t: 'anahtar', ip: 'Her yandan kiriş, genişlikleri kolonun en az 3/4’ü' }, { k: 'Vkol', ad: 'Kolon kesmesi min(Va, Vü)', b: 'kN', yer: '0' }
  ]]
];
const bul = (ctx, id) => { const e = id && ctx && ctx.elemanlar.find(x => x.id === id); return e ? { ad: e.ad, g: e.g, u: (e.tip === 'kolon' ? kolon : kiris).uret(e.g, ctx.ayar) } : null; };

export function uret(g, ayar, ctx) {
  const c = ctx && { ...ctx, ayar }, a = bul(c, g.alt), us = g.sonKat ? null : bul(c, g.ust), sl = bul(c, g.sol), sg = bul(c, g.sag), T = [], govde = [], bos = { takimlar: T, govde, beton: 0, kalip: 0, eksen: 'z', boy: 0, bolgeler: [], kesitler: [], ozet: { a, us, sl, sg } };
  if (!a) return bos;
  const hy = g.yon === 'h', b = n0(a.g.b), h = n0(a.g.h), C = hy ? h : b, W = hy ? b : h, kh = Math.max(sl ? n0(sl.g.h) : 0, sg ? n0(sg.g.h) : 0) || n0(a.g.hk) || 50, U = 75, don = hy ? (x, y, z) => [y, -x, z] : (x, y, z) => [x, y, z];
  const koy = (rol, ad, cap, vary, yer) => yer.length && T.push({ rol, ad, cap, sekil: 'DUZ', a: 0, varyant: vary, yer, ornek: true });
  const govdeKol = (z0, dz, q) => { const B = n0(q.g.b), H = n0(q.g.h), X = hy ? H : B, Y = hy ? B : H; govde.push({ tip: 'kutu', x: -X / 2, y: -Y / 2, z: z0, dx: X, dy: Y, dz }); };
  govdeKol(-kh - U, kh + U, a); if (us) govdeKol(0, U, us);
  const kolB = a.u.ozet.cub, zUst = us ? U : -3; koy('boyuna', 'kolon boyuna', n0(a.g.cb), [[[[0, 0, -kh - U], [0, 0, zUst]]]], kolB.map(q => { const p = don(q.x, q.y, 0); return [p[0], p[1], 0, 0]; }));
  const H = n0(a.g.H);
  for (const t of a.u.takimlar) if (t.rol === 'etriye' || t.rol === 'ciroz') koy(t.rol, t.ad, t.cap, t.varyant.map(v => v.map(p => cevir(p, don))), t.yer.filter(y => y[2] > H - kh - U && y[2] < H - 2).map(y => { const p = don(y[0], y[1], 0); return [p[0], p[1], y[2] - H, y[3]]; }));
  if (us) for (const t of us.u.takimlar) if (t.rol === 'etriye' || t.rol === 'ciroz') koy(t.rol, t.ad, t.cap, t.varyant.map(v => v.map(p => cevir(p, don))), t.yer.filter(y => y[2] > 1 && y[2] < U - 2).map(y => { const p = don(y[0], y[1], 0); return [p[0], p[1], y[2], y[3]]; }));
  const e = n0(g.e), K = 110;
  const kir = (k, s) => {
    const o = k.u.ozet, kH = n0(k.g.h), bw = n0(k.g.bw), dz = -kH, xs = s * C / 2; govde.push({ tip: 'kutu', x: s < 0 ? -C / 2 - K : C / 2, y: e - bw / 2, z: -kH, dx: K, dy: bw, dz: kH });
    const gec = (s < 0 ? sg : sl) ? C / 2 + 12 : C / 2 - 6, cz = l => l.forEach(q => koy(q.rol, 'kiriş boyuna', q.cap, [[[[xs + s * K, 0, 0], [-s * gec, 0, 0]]]], [[0, q.y + e + s * q.cap / 20, q.z + dz, 0]]));
    cz([...o.cub.ust, ...(s < 0 ? o.cub.sagIl : o.cub.solIl), ...o.cub.alt]);
    for (const t of k.u.takimlar) if (t.rol === 'etriye') koy('etriye', 'kiriş etriyesi', t.cap, t.varyant, t.yer.filter(y => s < 0 ? y[0] > o.ln - K : y[0] < K).map(y => [s < 0 ? xs - (o.ln - y[0]) : xs + y[0], y[1] + e, y[2] + dz, y[3]]));
  };
  if (sl) kir(sl, -1); if (sg) kir(sg, 1);
  return { ...bos, eksen: 'z', boy: kh, bolgeler: [], kesitler: a.u.kesitler, ozet: { a, us, sl, sg, C, W, kh } };
}
export function denetle(g, ayar, u, ctx) {
  const { a, us, sl, sg, C, W } = u.ozet, m = malzeme(ayar), Y = ayar.suneklik !== 'sinirli', L = [];
  if (!a || (!sl && !sg)) return { liste: [eksik('TBDY 7.5', 'Kolon-kiriş birleşimi', 'Alttaki kolonu ve en az bir kirişi seçin')], kapasite: null };
  const Ks = sl && kiris.kapasite(sl.g, ayar, sl.u), Kg = sg && kiris.kapasite(sg.g, ayar, sg.u), P = {};
  /* Güçlü kolon: en küçük moment veren deprem birleşimi */
  const kolM = q => { const l = (q.g.yukler || []).filter(y => y.E && n0(y.N)).map(y => n0(y.N)), N = l.length ? l : [0]; let r = null; for (const n of N) { const M = kolon.mrKolon(q.g, ayar, q.u, g.yon, n); if (!r || M < r.M) r = { M, N: n }; } const Ac = n0(q.g.b) * n0(q.g.h) * 100; return { ...r, dusuk: Math.max(...N) <= 0.1 * Ac * m.fck / 1e3 }; };
  const Ma = kolM(a), Mu = us ? kolM(us) : null, kM = Ma.M + (Mu ? Mu.M : 0);
  const y1 = (Ks ? Ks.sagN.Mr : 0) + (Kg ? Kg.solP.Mr : 0), y2 = (Ks ? Ks.sagP.Mr : 0) + (Kg ? Kg.solN.Mr : 0), kr = Math.max(y1, y2), r7 = 'TBDY 7.3.5.1';
  P.gk = { kolon: [Ma, Mu], y1, y2, kM };
  if (Y) {
    if (g.sonKat || !us) L.push(g.sonKat ? bilgi('TBDY 7.3.5.3', 'Güçlü kolon', 'Kolon yukarı devam etmiyor; Denk. 7.3 aranmaz') : eksik('TBDY 7.3.5.1', 'Güçlü kolon', 'Üstteki kolon seçilmedi; Denk. 7.3 denetlenmedi'));
    else {
      const muaf = Ma.dusuk && Mu.dusuk, c = dayanim(r7, 'Kolonlar kirişlerden güçlü', 1.2 * kr, kM, 'kNm', { hesap: `Mra + Mrü = ${tr(Ma.M, 0)} + ${tr(Mu.M, 0)} (N = ${tr(Ma.N, 0)} ve ${tr(Mu.N, 0)} kN); 1,2·(Mri + Mrj) = 1,2·max(${tr(y1, 0)}; ${tr(y2, 0)}); oran ${tr(kM / kr, 2)}` });
      if (muaf && c.durum === 'uygunsuz') { c.durum = 'bilgi'; c.metin = 'Sağlanmıyor, ancak iki kolonda da Nd ≤ 0,10·Ac·fck olduğundan zorunlu değil'; }
      L.push(c);
    }
  } else L.push(bilgi('TBDY 7.7', 'Güçlü kolon', 'Süneklik düzeyi sınırlı sistemde Denk. 7.3 aranmaz'));
  /* Düğüm kesmesi. Şekil 7.10: bj, iki kirişten dar olanla belirlenir */
  const As1 = [(Ks ? Ks.sagN.As : 0) + (Kg ? Kg.solP.As : 0), (Ks ? Ks.sagP.As : 0) + (Kg ? Kg.solN.As : 0)], As = Math.max(...As1), Vk = n0(g.Vkol), Ve = 1.25 * m.fyk * As / 1e3 - Vk;
  const bw = Math.min(sl ? n0(sl.g.bw) : Infinity, sg ? n0(sg.g.bw) : Infinity), e = Math.abs(n0(g.e)), bj = bw >= W ? W : Math.min(W - 2 * e, bw + C, W), kat = g.kus ? 1.7 : 1.0, Vr = kat * bj * 10 * C * 10 * Math.sqrt(m.fck) / 1e3;
  if (Y) L.push(dayanim('TBDY 7.5.2.2', `Düğüm kesmesi (${g.kus ? 'kuşatılmış' : 'kuşatılmamış'})`, Ve, Vr, 'kN', { hesap: `Ve = 1,25·fyk·(As1+As2) − Vkol = 1,25·${m.fyk}·${tr(As, 0)}/1000 − ${tr(Vk, 0)}; sınır ${tr(kat, 1)}·bj·h·√fck, bj = ${tr(bj, 1)} cm, h = ${tr(C, 0)} cm` }));
  if (Y && !Vk) L.push(bilgi('TBDY 7.5.2.1', 'Kolon kesmesi', 'Vkol girilmedi; sıfır alınması güvenli taraftadır'));
  if (g.kus) { const ok = bw >= 0.75 * W; L.push(sart('TBDY 7.5.1', 'Kuşatılmışlık koşulu', ok, `En dar kiriş ${tr(bw, 0)} cm, kolon genişliğinin 3/4’ü ${tr(0.75 * W, 1)} cm; öteki iki kirişi siz denetleyin`)); }
  const sj = n0(a.g.sj) || n0(a.g.sc), sc = n0(a.g.sc), pay = g.kus ? 40 : 60, r5 = 'TBDY 7.5.2.3';
  L.push(enAz(r5, 'Birleşimde enine donatı / sarılma bölgesi', sc / sj * 100, pay, '%', { hesap: 'Aynı etriye ve çiroz düzeni sürer, aralık oranı' }), enCok(r5, 'Birleşimde etriye aralığı', sj, g.kus ? 15 : 10, 'cm'), enAz(r5, 'Birleşimde etriye çapı', n0(a.g.ce), 8, 'mm'));
  P.dk = { As, Ve, Vr, bj };
  return { liste: L, kapasite: P };
}
export const etiket = g => g.kus ? 'kuşatılmış' : 'kuşatılmamış';
