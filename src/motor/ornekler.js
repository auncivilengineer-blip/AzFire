/* Yayımlanmış çözümlü örnekler. Girdiler kaynaktan alınır, AzFire sütunu her açılışta motorla yeniden hesaplanır.
   Satır: [büyüklük, birim, AzFire, kaynak, not]. Not varsa fark beklenir ve nedeni yazılıdır; yoksa test %2'den büyük farkı reddeder. */
import { VARSAYILAN } from './cekirdek.js';
import { malzeme } from './malzeme.js';
import { TIP, yeniG, hesapla } from './eleman.js';
import { depremHesap, varsayilanDeprem } from './deprem.js';
import { zimba, mrPlak, asBul } from './tipler/plak.js';
import { mrT, etkiler as asmolenEtki } from './tipler/asmolen.js';
import { olcut, kiris as basitKiris } from './tipler/merdiven.js';
import { tasarim } from './serit.js';
import { mrKolon } from './tipler/kolon.js';
import { kapasite as kirisKap } from './tipler/kiris.js';
import { depremYon } from './deprem.js';
import { binaVeri } from './bina.js';
import { sehimHesap } from './sehim.js';
import { GW, agirliklar, duvarDenge, kAktif, kPasif, depremAcisi, suDeprem } from './zemin.js';
import { enKritik } from './kayma.js';
import { zeminDirenci } from './tipler/kazikli.js';
import { ORNEK_ACI } from './ornekAci.js';
import { ORNEK_EC } from './ornekEc.js';
import { ORNEK_HAT } from './ornekHat.js';
import { ORNEK_BINA } from './ornekBina.js';

const TF = 9.80665; // 1 tf, kN
const ayar = (beton, celik) => ({ ...VARSAYILAN, dts: '1', SDS: 1.27, zemin: 'ZC', beton, celik });
const el = (tip, g, id = 'x') => ({ id, tip, ad: TIP[tip].on, benzer: 1, g: { ...yeniG(tip), ...g } });
const hes = (tip, g, a) => { const e = el(tip, g); return { g: e.g, ...hesapla(e, a, [e]) }; };
const bul = (r, a) => r.liste.find(x => typeof a === 'string' ? x.ad === a : a.test(x.ad)) || {};
const PROTA = 'https://cdn.protayazilim.com/documents/whitepaper/', IDE = 'https://help.idecad.com.tr/ideCAD/', CU = 'https://abs.cu.edu.tr/Dokumanlar/2015/IMZ303/241760414_ornek_problemlerle_betonarme.pdf';

export const ORNEKLER = [
  {
    id: 'bina-odtu', bina: true, ad: 'Bütün bina, 6 kat, çekirdek perdeli çerçeve', kaynak: 'ODTÜ yüksek lisans tezi, İ. Asgarov', url: 'https://open.metu.edu.tr/bitstream/handle/11511/101202/THESIS%20PRINT%20v4.pdf',
    girdi: 'A15, ZC, SS = 1,1242, S1 = 0,308, T = 0,829 ve 0,547 s, W = 17.062 kN. Kat ağırlıkları plandan hesaplandı, toplamı kaynağınkine eşitlendi', hesap() {
      const d = binaVeri.deprem, W = d.katlar.reduce((t, k) => t + k.w, 0), { x, y } = depremYon({ ...d, Tp: 0.829, TpY: 0.547, katlar: d.katlar.map(k => ({ ...k, w: k.w * 17062 / W })) });
      return [['SDS', '', x.sp.SDS, 1.349], ['SD1', '', x.sp.SD1, 0.462], ['Taban kesmesi Vt, x', 'kN', x.Vt, 1358], ['Taban kesmesi Vt, y', 'kN', y.Vt, 2059], ['Devrilme momenti, x, R = 5', 'kNm', x.Mo * 7 / 5, 25116], ['Devrilme momenti, y, R = 5', 'kNm', y.Mo * 7 / 5, 38051], ['DD-3 / DD-2 ivme oranı λ', '', x.lam, 0.37]];
    }
  },
  {
    id: 'deprem-prota', ad: 'Eşdeğer deprem yükü, 4 katlı bina', kaynak: 'Prota tasarım kılavuzu', url: PROTA + 'protastructure-tasarim-kilavuzu-tbdy-2018-esdeger-deprem-yukleri.pdf',
    girdi: 'A15, ZB, SS = 0,346, S1 = 0,121, 4 × 3,5 m; ağırlıklar tf', hesap() {
      const w = [23.159, 23.053, 23.103, 16.842].map(x => x * 9.81), coz = Tp => depremHesap({ ...varsayilanDeprem, SS: 0.346, S1: 0.121, zemin: 'ZB', bks: 3, sistem: 'A15', periyot: 'elle', Tp, katlar: w.map((v, i) => ({ ad: i + 1 + '', h: 3.5, w: v, d: '' })) });
      const x = coz(0.413), y = coz(0.649);
      return [['SDS', '', x.sp.SDS, 0.3114], ['SD1', '', x.sp.SD1, 0.0968], ['Ampirik periyot TpA', 's', x.TpA, 0.507], ['Taban kesmesi Vt, x', 'tf', x.Vt, 28.417], ['En küçük taban kesmesi', 'tf', x.taban, 10.528], ['Tepe ek kuvveti ΔFN, x', 'tf', x.dF, 0.853], ['4. kat kuvveti, x', 'tf', x.kat[3].F, 9.870], ['1. kat kuvveti, x', 'tf', x.kat[0].F, 3.100], ['Taban kesmesi Vt, y', 'tf', y.Vt, 18.053], ['4. kat kuvveti, y', 'tf', y.kat[3].F, 6.270]];
    }
  },
  {
    id: 'deprem-yapidan', ad: 'Eşdeğer deprem yükü, 5 katlı bina', kaynak: 'yapidan.com', url: 'https://yapidan.com/esdeger-deprem-yuku-yontemi-tbdy-2018',
    girdi: 'R/I = 8, ZC, SDS = 1,2, SD1 = 0,42, HN = 15 m, W = 11.750 kN', hesap() {
      const r = depremHesap({ ...varsayilanDeprem, SS: 1, S1: 0.28, zemin: 'ZC', bks: 3, sistem: 'A11', periyot: 'ampirik', katlar: [1, 2, 3, 4, 5].map(i => ({ ad: i + '', h: 3, w: 2350, d: '' })) });
      return [['Ampirik periyot TpA', 's', r.TpA, 0.762], ['Taban kesmesi Vt', 'kN', r.Vt, 810], ['Tepe ek kuvveti ΔFN', 'kN', r.dF, 30]];
    }
  },
  {
    id: 'kolon-idecad', ad: 'Kolon S1102, 80 × 80, 20Ø22', kaynak: 'ideCAD yardım', url: IDE + 'oernek-kolon-tasarimi',
    girdi: 'C35, B420C, Ø12/10 dört kollu', hesap() {
      const a = ayar('C35', 'B420C'), r = hes('kolon', { b: 80, h: 80, H: 300, hk: 50, pp: 2, nx: 6, ny: 6, cb: 22, ce: 12, cx: 2, cy: 2, sc: 10, so: 10, sj: 10, Ndm: 1031.67, VDb: 130.736, VDh: 98.157, yukler: [{ ad: 'En küçük N', N: 488.165, Mb: 127.385, Mh: 63.501, Vb: 0, Vh: 0, E: true }, { ad: 'En büyük N', N: 1031.67, Mb: 153.62, Mh: 6.72, Vb: 63.939, Vh: 68.614, E: true }] }, a);
      const M = N => mrKolon(r.g, a, r.u, 'h', N), d = 'Kaynak d yerine kesit yüksekliği 80 cm’yi alıyor; AzFire d = 75,7 cm kullanıyor', sg = bul(r, /Ash/);
      return [['Mr, N = 488 kN', 'kNm', M(488.165), 1146.473], ['Mp = 1,4Mr, N = 1128 kN', 'kNm', 1.4 * M(1127.63), 1845.169], ['Eksenel sınır 0,9·fcd·Ac', 'kN', bul(r, 'Eksenel kuvvet sınırı').sinir, 13440], ['Sargı donatısı gereği', 'mm²', sg.sinir, 450, 'Kaynak, Nd ≤ 0,20Acfck iken izin verilen 2/3 indirimini kullanmamış'], ['Etriyenin kesme payı Vw', 'kN', r.kapasite.kesme[0].Vr, 1320, d], ['Gövde ezilme sınırı', 'kN', bul(r, /√fck/).sinir, 3218, d]];
    }
  },
  {
    id: 'kiris1-idecad', ad: 'Kiriş 25 × 50, üstte 3Ø14, altta 2Ø14', kaynak: 'ideCAD yardım', url: IDE + 'oernek-hesap-1',
    girdi: 'C25, S420, ℓn = 3,6 m, Ø8/10', hesap() {
      const a = ayar('C25', 'S420'), r = hes('kiris', { bw: 25, h: 50, ln: 360, ms: 40, md: 40, sol: 'orta', sag: 'orta', pp: 2.5, tabla: 'yok', na: 2, ca: 14, nia: 0, nu: 3, cu: 14, nis: 0, nid: 0, ng: 0, ce: 8, kol: '2', sc: 10, so: 10, Vd: 1, VD: '', pd: 2 * 3.27 * TF / 3.6 }, a), k = kirisKap(r.g, a, r.u);
      return [['Mr, alt donatı', 'kNm', k.solP.Mr, 5.09 * TF], ['Mr, üst donatı', 'kNm', k.solN.Mr, 7.51 * TF], ['Kapasite kesmesi Ve', 'kN', r.kapasite.Ve, 8.17 * TF], ['Kesme dayanımı Vr', 'kN', bul(r, 'Kesme, sarılma bölgesi').sinir, 168.893], ['0,85·bw·d·√fck', 'kN', bul(r, /√fck$/).sinir, 488.75], ['0,22·fcd·bw·d', 'kN', bul(r, /fcd·bw·d$/).sinir, 421.75]];
    }
  },
  {
    id: 'kiris2-idecad', ad: 'Kiriş 30 × 50, karma çaplı mesnet donatısı', kaynak: 'ideCAD yardım', url: IDE + 'oernek-hesap-2',
    girdi: 'C35, B420C; solda üst 3Ø14 + 3Ø16, alt 5Ø14; sağda üst 3Ø14 + 4Ø16', hesap() {
      const a = ayar('C35', 'B420C'), r = hes('kiris', { bw: 30, h: 50, ln: 350, sol: 'orta', sag: 'orta', pp: 3, tabla: 'yok', na: 5, ca: 14, nia: 0, nu: 3, cu: 14, nis: 3, nid: 4, ci: 16, ng: 0, ce: 8, kol: '2', sc: 9, so: 20, pd: 30 }, a), k = kirisKap(r.g, a, r.u);
      return [['Mr, sol mesnet üst', 'kNm', k.solN.Mr, 16.53 * TF], ['Mr, sağ mesnet üst', 'kNm', k.sagN.Mr, 19.32 * TF], ['Mr, sol mesnet alt', 'kNm', k.solP.Mr, 12.252 * TF, 'AzFire altıncı üst çubuğu ikinci sıraya koyuyor; bu çubuk da çekmeye katılıyor'], ['Kesme dayanımı Vr', 'kN', bul(r, 'Kesme, sarılma bölgesi').sinir, 18.26 * TF]];
    }
  },
  {
    id: 'birlesim-prota', ad: 'Kolon–kiriş birleşimi S7, 30 × 100', kaynak: 'Prota tasarım kılavuzu', url: PROTA + 'protastructure-tasarim-kilavuzu-birlesim-bolgesi-kesme-guvenligi-(tbdy-2018).pdf',
    girdi: 'C25, kuşatılmamış; kirişler 30 cm (e = 35 cm) ve 20 cm (e = 5 cm)', hesap() {
      const a = ayar('C25', 'S420'), K = el('kolon', { b: 100, h: 30, nx: 6, ny: 2, cb: 16 }, 'k');
      const dk = (yon, bw, e) => { const l = [K, el('kiris', { bw, h: 50 }, 's'), el('kiris', { bw, h: 50 }, 'g')], d = { ...el('dugum', { alt: 'k', sol: 's', sag: 'g', yon, e, sonKat: true }, 'd') }; return hesapla(d, a, [...l, d]).kapasite.dk; };
      const x = dk('h', 30, 35), y = dk('b', 20, 5);
      return [['Etkili genişlik bj, x', 'cm', x.bj, 30], ['Kesme sınırı, x', 'kN', x.Vr, 450], ['Etkili genişlik bj, y', 'cm', y.bj, 20], ['Kesme sınırı, y', 'kN', y.Vr, 1000]];
    }
  },
  {
    id: 'perde-idecad', ad: 'Perde kolları, 40 cm kalınlık', kaynak: 'ideCAD yardım', url: IDE + 'oernek-perde-tasarimi',
    girdi: 'C35, B420C; ℓw = 340 cm bağ kirişli, ℓw = 840 cm', hesap() {
      const a = ayar('C35', 'B420C'), p = (Lw, bagK) => hes('perde', { Lw, bw: 40, H: 300, Hw: 3000, lu: 70, nu: 12, cu: 16, ce: 10, se: 10, cy: 12, sy: 15, cd: 12, sd: 15, bagK, yukler: [{ ad: 'E', N: 3000, M: 3000, V: 1000, E: true }] }, a), k = p(340, true), u = p(840, false);
      return [['Kesme dayanımı Vr, 340 cm', 'kN', k.kapasite.Vr, 3065.5], ['Üst sınır 0,65·Ach·√fck, 340 cm', 'kN', bul(k, /√fck$/).sinir, 5229.81], ['Üst sınır 0,85·Ach·√fck, 840 cm', 'kN', bul(u, /√fck$/).sinir, 16896.32]];
    }
  },
  {
    id: 'temel-prota', ad: 'Tekil temel F-S1, 210 × 190 × 50', kaynak: 'Prota tasarım kılavuzu', url: PROTA + 'protastructure-tasarim-kilavuzu-ts500-e-gore-tekil-temel-tasarimi.pdf',
    girdi: 'C25, S420, kolon 60 × 30, N = 598,58 kN, iki yönde moment ve kesme', hesap() {
      const r = hes('temel', { Bx: 210, By: 190, h: 50, cx: 60, cy: 30, pp: 5, cax: 16, sax: 20, cay: 16, say: 20, gon: 0, qt: 357.1, Df: 120, gz: 18, yukler: [{ ad: '1', N: 598.58, Mx: 149, My: 45.8, Vx: 67.59, Vy: 27.82, kg: 1 }] }, ayar('C25', 'S420')), e = r.kapasite.enKotu;
      const b = 'Kılavuz en yüklü kenardaki basıncı bütün genişliğe yayıyor; AzFire basıncı gerçek dağılımıyla topluyor';
      return [['En büyük taban basıncı', 'kPa', e.q.t.qmax, 353.3], ['Zımbalama çevresi up', 'm', e.Z.z.up / 1e3, 3.536], ['Zımbalama dayanımı Vpr', 'kN', e.Z.r, 1444.93, 'AzFire dışmerkezliği temel ağırlığını katmadan, yalnız kolon yüküyle bulur'], ['Zımbalama kuvveti Vpd', 'kN', e.Z.V, 565.82, 'Kılavuz temel ve dolgu ağırlığını da zımbalayan yüke katıyor'], ['Kolon yüzünde moment, x', 'kNm', e.Mx.M, 158.7, b], ['Kolon yüzünde moment, y', 'kNm', e.My.M, 211.6, b]];
    }
  },
  {
    id: 'temel-yapidan', ad: 'Tekil temel 210 × 210 × 65', kaynak: 'yapidan.com', url: 'https://yapidan.com/kategoriler/tm/tekil-temel-tasarimi-boyutlandirma-donati-hesabi',
    girdi: 'C25, B420C, kolon 40 × 40, N = 1100 kN', hesap() {
      const e = hes('temel', { Bx: 210, By: 210, h: 65, cx: 40, cy: 40, pp: 8.4, cax: 16, sax: 17, cay: 16, say: 17, Df: 65, qt: 400, yukler: [{ ad: '1', N: 1100, Mx: 0, My: 0, Vx: 0, Vy: 0, kg: 1 }] }, ayar('C25', 'B420C')).kapasite.enKotu;
      return [['Zımbalama çevresi up', 'm', e.Z.z.up / 1e3, 3.8], ['Zımbalama kuvveti Vpd', 'kN', e.Z.V, 874.9], ['Zımbalama dayanımı Vpr', 'kN', e.Z.r, 2445], ['Kolon yüzünde moment', 'kNm', e.Mx.M, 189.2]];
    }
  },
  {
    id: 'temel-insapedia', ad: 'Tekil temel 225 × 225 × 60', kaynak: 'insapedia.com', url: 'https://insapedia.com/tekil-temel-nedir-pabuc-temel-somel-munferit-temel/',
    girdi: 'C30, B420C, kolon 40 × 40, N = 1240 kN', hesap() {
      const e = hes('temel', { Bx: 225, By: 225, h: 60, cx: 40, cy: 40, pp: 5.4, cax: 16, sax: 15, cay: 16, say: 15, Df: 60, qt: 400, yukler: [{ ad: '1', N: 1240, Mx: 0, My: 0, Vx: 0, Vy: 0, kg: 1 }] }, ayar('C30', 'B420C')).kapasite.enKotu;
      return [['Zımbalama çevresi up', 'm', e.Z.z.up / 1e3, 3.72], ['Zımbalama kuvveti Vpd', 'kN', e.Z.V, 1028], ['Zımbalama dayanımı Vpr', 'kN', e.Z.r, 2520], ['Kolon yüzünde moment', 'kNm', e.Mx.M, 235.8], ['Kesme çatlama dayanımı Vcr', 'kN', e.Vx.r, 991]];
    }
  },
  {
    id: 'zimba-idecad', ad: 'Kirişsiz plak zımbalaması, kolon S03', kaynak: 'ideCAD yardım', url: IDE + 'oernek-doeseme-tasarimi',
    girdi: 'C35, kolon 80 × 80, d = 24 cm, Vd = 961,65 kN, M = 125,65 ve 231,39 kNm', hesap() {
      const m = malzeme(ayar('C35', 'B420C')), z = zimba(m, { c1: 800, c2: 800, d: 240, N: 961.65, M1: 125.65, M2: 231.39 });
      return [['Kritik kesit alanı up·d', 'm²', z.up * 0.24 / 1e3, 0.9984], ['Kritik kesit atalet momenti J', 'm⁴', z.K1.J / 1e12, 0.18237435], ['Kayma gerilmesi τpd', 'kPa', z.tau(961.65) * 1e3, 1370.36], ['Sınır fctd', 'kPa', m.fctd * 1e3, 1380.42]];
    }
  },
  {
    id: 'radye-idecad', ad: 'Radye, h = 140 cm, Ø26/20', kaynak: 'ideCAD yardım', url: IDE + 'oernek-temel-tasarimi',
    girdi: 'C35, B420C, d = 133,5 cm', hesap() {
      const r = hes('radye', { h: 140, pp: 5.2, ax: 26, asx: 20, ay: 26, asy: 20, Max: 1270, May: 0, Mux: 0, Muy: 0, Vd: '', bolge: [], kolonlar: [] }, ayar('C35', 'B420C'));
      return [['Moment dayanımı', 'kNm/m', r.kapasite.satir[0].Mr, 1270.75]];
    }
  },
  {
    id: 'burulma-darilmaz', ad: 'Kiriş 40 × 50, kesme ve burulma', kaynak: 'K. Darılmaz, Betonarme (İTÜ)', url: 'https://web.itu.edu.tr/~darilmazk/file/BetonarmeKitapOrnekSayfalar.pdf',
    girdi: 'C30, S420, d = 46 cm, Vd = 152,4 kN, Td = 36 kNm, denge burulması', hesap() {
      const r = hes('kiris', { bw: 40, h: 50, ln: 500, pp: 2.5, tabla: 'yok', na: 3, ca: 14, nia: 0, nu: 3, cu: 14, nis: 0, nid: 0, ng: 1, ce: 8, kol: '2', sc: 10, so: 10, Vd: 152.4, Td: 36, bur: 'denge' }, { ...ayar('C30', 'S420'), suneklik: 'sinirli' }), b = a => bul(r, a), ez = b('Kesme + burulma, gövde ezilmesi'), yuv = 'Kaynak fctd değerini 1,25 MPa’ya yuvarlıyor; AzFire 1,28 alıyor';
      return [['Gövde ezilmesi Td/S + Vd/(bw·d)', 'MPa', ez.deger, 2.18], ['Sınır 0,22·fcd', 'MPa', ez.sinir, 4.4], ['Etriyenin bir kolu Ao/s', 'mm²/mm', r.liste.find(x => x.madde === 'TS 500 8.2.4').sinir, 0.465, yuv], ['En az etriye Ao/s', 'mm²/mm', b('En az etriye, bir kol').sinir, 0.363, yuv], ['Etriye aralığı sınırı', 'mm', b('Burulmada etriye aralığı').sinir, 185]];
    }
  },
  {
    id: 'sehim-topcu', ad: 'Sehim: konsol ve tablalı kiriş', kaynak: 'A. Topçu, Betonarme II (ESOGÜ)', url: 'https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/Betonarme2/Sunular/Betonarme_2_10.pdf',
    girdi: 'C30; konsol 30 × 60, L = 2,5 m; tablalı kiriş 30 × 70, L = 7 m; g = 20, q = 7 kN/m, G = 10 kN', hesap() {
      const a = ayar('C30', 'B420C'), o = { kq: 2 / 7, uc: [] }, L1 = 2500, L2 = 7000;
      const k = sehimHesap(a, { ...o, L: L1, m: { b: 300, h: 600, d: 560, As: 942, d2: 40, As2: 462 }, ro2: 462 / (300 * 560), etki: (g, q) => ({ M: (20 * g + 7 * q) * 3.125 + 25 * g, Mu: [] }), sehimI: (EI, g, q) => ((20 * g + 7 * q) * L1 ** 4 / 8 + 1e4 * g * L1 ** 3 / 3) / EI });
      const t = sehimHesap(a, { ...o, L: L2, m: { b: 1000, bw: 300, hf: 120, h: 700, d: 660, As: 1257, d2: 40, As2: 462 }, ro2: 462 / (300 * 660), etki: (g, q) => ({ M: (20 * g + 7 * q) * 49 / 8 + 17.5 * g, Mu: [] }), sehimI: (EI, g, q) => (5 * (20 * g + 7 * q) * L2 ** 4 / 384 + 1e4 * g * L2 ** 3 / 48) / EI });
      return [['Konsol, çatlamış Icr', 'cm⁴', k.Icr / 1e4, 133000], ['Konsol, etkili Ief', 'cm⁴', k.Ie / 1e4, 195000], ['Konsol, ani sehim', 'mm', k.dT, 2.9, 'Kaynak fctd değerini 1,3 MPa’ya yuvarlıyor; AzFire 1,28 alıyor'], ['Konsol, 5 yıl sonra toplam', 'mm', k.dT + k.lam * k.dS, 7.3, 'Kaynak kalıcı yükte de toplam yükün Ief değerini kullanıyor; AzFire kalıcı yükün kendi Ief değerini alıyor'],
        ['Tablalı kiriş, Ic', 'cm⁴', t.Ic / 1e4, 1372200], ['Tablalı kiriş, çatlama momenti', 'kNm', t.Mcr, 103], ['Tablalı kiriş, Icr', 'cm⁴', t.Icr / 1e4, 280000], ['Tablalı kiriş, etkili Ief', 'cm⁴', t.Ie / 1e4, 475000], ['Tablalı kiriş, ani sehim', 'mm', t.dT, 6, 'Kaynak fctd değerini 1,3 MPa’ya yuvarlıyor; AzFire 1,28 alıyor']];
    }
  },
  {
    id: 'sehim-prota', ad: 'Sehim: sürekli kirişte etkili eylemsizlik', kaynak: 'Prota sehim kılavuzu', url: PROTA + 'protastructure-tasarim-kilavuzu-ts500e-gore-betonarme-kiris-sehim-hesabi.pdf',
    girdi: 'C25, 25 × 50, tabla 100,8 × 12, d = 47 cm; açıklıkta 4,62 cm², mesnetler çatlamamış; momentler tf·m', hesap() {
      const w = { b: 250, bw: 250, h: 500, d: 470, As: 804 }, r = sehimHesap(ayar('C25', 'B420C'), { kq: 0, L: 7250, m: { b: 1008, bw: 250, hf: 120, h: 500, d: 470, As: 462 }, uc: [w, w].map(x => ({ ...x, b: 1008, hf: 120 })), ro2: 0.005387, etki: (g, q) => ({ M: (3.95 * g + 1.28 * q) * TF, Mu: [0, 0] }), sehimI: EI => 1e14 / EI });
      return [['Brüt eylemsizlik momenti Ic', 'm⁴', r.Ic / 1e12, 0.004613], ['Çatlama momenti, açıklık', 'tf·m', r.Mcr / TF, 4.08], ['Çatlamış kesit Icr', 'm⁴', r.Icr / 1e12, 0.000582], ['Ortalama etkili Ief', 'm⁴', r.Ie / 1e12, 0.003554], ['Sünme çarpanı λ', '', r.lam, 1.5756]];
    }
  },
  {
    id: 'konsol-cu9', ad: 'Kısa konsol, yatay çekmeyle', kaynak: 'Çukurova Üniversitesi, Dündar ve ark., Örnek 9', url: CU,
    girdi: 'C25, S420, 40 × 65, d = 60 cm, Vd = 710, Hd = 110 kN, av = 14 cm', hesap() {
      const r = hes('kkonsol', { bw: 40, h: 65, h1: 35, lk: 35, bk: 40, hk: 60, pp: 4.3, c1: 14, n1: 9, Vd: 710, Hd: 110, av: 14, lp: 12, bp: 30 }, ayar('C25', 'S420')), a = r.u.ozet.ara;
      return [['Yatay kuvvet Hd', 'kN', a.H, 142], ['As', 'mm²', a.As, 607.9], ['An', 'mm²', a.An, 389], ['Sürtünme donatısı Awf', 'mm²', a.Awf, 1389.4], ['Ana çekme donatısı Ast', 'mm²', bul(r, 'Ana çekme donatısı Ast').sinir, 1315.3], ['Yatay etriye Asv', 'mm²', bul(r, 'Yatay etriye Asv').sinir, 463], ['0,22·fcd·bw·d', 'kN', bul(r, 'Kesme üst sınırı').sinir, 897.6]];
    }
  },
  {
    id: 'konsol-cu7', ad: 'Kısa konsol, yatay kuvvet yok', kaynak: 'Çukurova Üniversitesi, Dündar ve ark., Örnek 7 ve 8', url: CU,
    girdi: 'S420. Örnek 7: C30, 35 × 50, Vd = 700 kN, av = 12 cm. Örnek 8: C25, 40 × 70, Vd = 920 kN, av = 15 cm. Yatay kuvveti önleyen özel önlem var', hesap() {
      const k = (beton, g) => { const r = hes('kkonsol', { bk: 40, hk: 60, c1: 14, n1: 7, onlem: true, Hd: 0, lp: 10, bp: 30, ...g }, ayar(beton, 'S420')); return { ...r.u.ozet.ara, Ast: bul(r, 'Ana çekme donatısı Ast').sinir, Vr: bul(r, 'Kesme üst sınırı').sinir }; };
      const a = k('C30', { bw: 35, h: 50, h1: 30, lk: 30, pp: 2.8, Vd: 700, av: 12 }), b = k('C25', { bw: 40, h: 70, h1: 40, lk: 35, pp: 3.3, Vd: 920, av: 15 });
      return [['As, Örnek 7', 'mm²', a.As, 618.6], ['Awf, Örnek 7', 'mm²', a.Awf, 1370], ['Ast, Örnek 7', 'mm²', a.Ast, 913.3], ['0,22·fcd·bw·d, Örnek 7', 'kN', a.Vr, 716], ['As, Örnek 8', 'mm²', b.As, 716.06], ['Awf, Örnek 8', 'mm²', b.Awf, 1800], ['Ast, Örnek 8', 'mm²', b.Ast, 1200], ['0,22·fcd·bw·d, Örnek 8', 'kN', b.Vr, 987.36]];
    }
  },
  {
    id: 'merdiven-doran', ad: 'Merdiven, iki ucunda sahanlık', kaynak: 'Merdiven ders notu, B. Doran, Örnek 2', url: 'https://silo.tips/download/1-perdeli-sistemler-statik-ve-betonarme-kesit-hesaplar',
    girdi: 'C20, S420, 17,5/30 cm, plak 20 cm, ℓ = 4,95 m, genişlik 1,20 m, q = 3,5 kN/m²; kaynak kolun yükünü bütün açıklığa yayıyor', hesap() {
      const a = ayar('C20', 'S420'), m = malzeme(a), o = olcut({ nb: 8, rh: 17.5, bs: 30, h: 20, hs: 20, La: 130, Lu: 130, bk: 25, kap: 0.864, q: 3.5 }, 'tr'), pd = tasarim('tr', o.gk, o.q), k = basitKiris([[0, o.L, pd]], o.L), Md = 1.2 * k.Mm;
      return [['Kolun ölü yükü g', 'kN/m²', o.gk, 8.84], ['Tasarım yükü pd', 'kN/m²', pd, 17.98], ['Md, 1,20 m şerit', 'kNm', Md, 66.10], ['Vd, mesnet yüzünde', 'kN', 1.2 * k.V(o.e), 50.71], ['Gereken donatı, 1,20 m', 'mm²', asBul(As => mrPlak(m, As, 1200, 178).Mr, Md), 1113.5], ['Vcr = 0,65·fctd·b·d', 'kN', 0.65 * m.fctd * 1200 * 178 / 1e3, 152.72, 'Kaynak C20 için fctd’yi 1,1 MPa’ya yuvarlıyor; AzFire 1,04 MPa kullanıyor']];
    }
  },
  {
    id: 'merdiven-itu', ad: 'Merdiven, tek sahanlıklı, parçalı yük', kaynak: 'İTÜ, Betonarme örnek sayfaları, K. Darılmaz', url: 'https://web.itu.edu.tr/~darilmazk/file/BetonarmeKitapOrnekSayfalar.pdf',
    girdi: 'Sahanlık 1,65 m, kol 3,10 m; ölü yük 5,25 ve 7,48 kN/m², q = 3,5 kN/m²', hesap() {
      const s = tasarim('tr', 5.25, 3.5), k = tasarim('tr', 7.48, 3.5), b = basitKiris([[0, 165, s], [165, 475, k]], 475);
      return [['Tasarım yükü, sahanlık', 'kN/m²', s, 12.95], ['Tasarım yükü, kol', 'kN/m²', k, 16.07], ['Mesnet tepkisi, sahanlık ucu', 'kN/m', b.RA, 33.92], ['Mesnet tepkisi, kol ucu', 'kN/m', b.RB, 37.27]];
    }
  },
  {
    id: 'balkon-ktu', ad: 'Balkon konsolu, 1,20 m', kaynak: 'KTÜ ders notu, M. Hüsem, Uygulama 5', url: 'https://muyendisler.wordpress.com/wp-content/uploads/2018/11/betonarmeii-dc3b6c59femeler.pdf',
    girdi: 'C25, B420C, h = 13 cm, d = 11,1 cm, g = 6,57 (parapet yayılı), q = 2 kN/m²; konsol boyu kiriş eksenine kadar 1,325 m', hesap() {
      const a = ayar('C25', 'B420C'), m = malzeme(a), r = hes('balkon', { ln: 132.5, h: 13, hic: 13, pp: 1.5, cu: 8, su: 15, g: 3.32, q: 2, P: 0, Hk: 0 }, a), Md = bul(r, 'Mesnet yüzü, üst').deger;
      return [['Tasarım yükü pd', 'kN/m²', tasarim('tr', 6.57, 2), 12.40], ['Md', 'kNm/m', Md, 10.88], ['Gereken donatı', 'mm²/m', asBul(As => mrPlak(m, As, 1000, 111).Mr, Md), 277.5]];
    }
  },
  {
    id: 'asmolen-topcu', ad: 'Asmolen döşeme, iki açıklık', kaynak: 'Eskişehir Osmangazi Üniversitesi, A. Topçu', url: 'https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/Betonarme2/Sunular/Betonarme_2_7.pdf',
    girdi: 'C25, B420C, diş 10/32, aralık 50, tabla 7 cm, d = 30 cm; eksen açıklığı 6,20 m, kiriş 50 cm; g = 6,05, q = 3,5 kN/m²', hesap() {
      const a = ayar('C25', 'B420C'), m = malzeme(a), g = { ln: 570, nd: 6, e0: 40, bw: 10, h: 32, hf: 7, bk: 50, pp: 0.5, dol: 'blok', gam: 5, g: 2.05, q: 3.5, cu: 14, ca: 14, ce: 8 }, E = asmolenEtki({ ...g, sol: 'kenar', sag: 'surekli' }, 'tr'), T = asmolenEtki({ ...g, sol: 'kenar', sag: 'kenar' }, 'tr'), A = (M, b) => asBul(As => mrT(m, As, b, 100, 70, 300).Mr, M), r = hes('asmolen', { ...g, sol: 'kenar', sag: 'surekli' }, a);
      return [['Bir dişin yükü', 'kN/m', E.p, 7], ['Açıklık momenti', 'kNm', E.ac, 24.5], ['Orta mesnet momenti, eksende', 'kNm', E.mesE[1], 33.6], ['Dış mesnet momenti, eksende', 'kNm', E.mesE[0], 11.2], ['Orta mesnet momenti, azaltılmış', 'kNm', E.mes[1], 29.4], ['Dış mesnet momenti, azaltılmış', 'kNm', E.mes[0], 8.2], ['Tek açıklıkta moment', 'kNm', T.ac, 33.6], ['Kesme, orta mesnet yüzünde', 'kN', E.V[1], 23.5],
        ['Açıklık donatısı', 'mm²', A(E.ac, 500), 226], ['Orta mesnet donatısı', 'mm²', A(E.mes[1], 100), 312], ['Dış mesnet donatısı', 'mm²', A(E.mes[0], 100), 78], ['Tek açıklıkta donatı', 'mm²', A(T.ac, 500), 317], ['Vcr = 0,65·fctd·bw·d', 'kN', 0.65 * m.fctd * 100 * 300 / 1e3, 23.4, 'Kaynak C25 için fctd’yi 1,2 MPa’ya yuvarlıyor; AzFire 1,17 MPa kullanıyor'], ['0,22·fcd·bw·d', 'kN', 0.22 * m.fcd * 100 * 300 / 1e3, 110], ['Gereken enine diş', '', bul(r, 'Enine diş sayısı').sinir, 1]];
    }
  },
  {
    id: 'istinat-imo', ad: 'Konsol istinat duvarı, 6 m, depremli', kaynak: 'İMO Ankara Şubesi, TBDY 2018 Bölüm 16 örnek hesapları, Örnek 1', url: 'https://www.imo.org.tr/Eklenti/8164,16-examples-imo-ankarapdf.pdf',
    girdi: 'Gövde 6 m, 50/70 cm; temel 4,00 × 0,70 m; γ = 18 kN/m³, φ = 30°, β = 10°; SDS = 0,5, r = 2', hesap() {
      const w = { Hs: 6, tu: 0.5, ta: 0.7, h: 0.7, on: 0.7, arka: 2.6, yuz: 'on', gc: 23.6, gz: 18, beta: 10, q: 0, Df: 1.5, gb: 18 }, a = agirliklar(w), kh = 0.4 * 0.5 / 2, kv = kh / 2, th = [kv, -kv].map(v => depremAcisi(kh, v)), Kt = th.map(t => kAktif(30, { beta: 10, th: t })), [u, d] = [kv, -kv].map(v => duvarDenge(w, a, { phi: 30, del: 10 }, { E: 1, kh, kv: v })), K = kAktif(30, { beta: 10 }), Pa = K * 9 * a.H ** 2;
      const n = 'Kaynak statik itkiyi kv ile değiştirmiyor; AzFire Denk. 16.23’ü yazıldığı gibi, toplam itkiye uyguluyor';
      return [['Ka', '', K, 0.374], ['Statik itki Pa', 'kN/m', Pa, 172.46], ['Duvar ve topuk üstü dolgu ağırlığı', 'kN/m', a.W, 442.56], ['Deprem açısı θ, kv yukarı', '°', th[0], 6.01], ['Deprem açısı θ, kv aşağı', '°', th[1], 5.44], ['Toplam K, kv yukarı', '', Kt[0], 0.462], ['Toplam K, kv aşağı', '', Kt[1], 0.452], ['Kp, kv yukarı', '', kPasif(30, { th: th[0] }), 2.81], ['Kp, kv aşağı', '', kPasif(30, { th: th[1] }), 2.83],
        ['Deviren moment, kv yukarı', 'kNm/m', u.MO, 684.3, n], ['Tutan moment, kv yukarı', 'kNm/m', u.MR, 1110.2], ['Yatay kuvvet, kv yukarı', 'kN/m', u.V, 252.1, n], ['Düşey kuvvet, kv yukarı', 'kN/m', u.N, 456.6], ['Kayma direnci, kv yukarı', 'kN/m', u.N * 0.6 / 1.1, 249.1],
        ['Deviren moment, kv aşağı', 'kNm/m', d.MO, 681.6, n], ['Tutan moment, kv aşağı', 'kNm/m', d.MR, 1211.6], ['Yatay kuvvet, kv aşağı', 'kN/m', d.V, 251.4], ['Düşey kuvvet, kv aşağı', 'kN/m', d.N, 500.4], ['Kayma direnci, kv aşağı', 'kN/m', d.N * 0.6 / 1.1, 272.9]];
    }
  },
  {
    id: 'istinat-sta4', ad: 'İstinat duvarında deprem ve su etkisi', kaynak: 'Sta4-CAD, TBDY istinat duvarı raporu', url: 'https://www.sta4.net/pict/yazici/istinat.pdf',
    girdi: 'kh = 0,12, kv = −0,08; φ = 30°, β = 10°, duvar arkası düşeyden 0,53° yatık; δ = 20° (suyun üstünde), 10° (su altında); γd/(γd − γsu) = 1900/900; su 1,40 m', hesap() {
      const kv = -0.08, g = 1.9 * GW, w = { Hs: 1, tu: 0.25, ta: 0.25, h: 0.4, on: 0.5, arka: 1, yuz: 'on', gc: 25, gz: g, beta: 0, q: 0, Df: 0, gb: g, su: { ha: 1.4, ho: 0, gd: g } }, d = duvarDenge(w, agirliklar(w), { phi: 30, del: 10 }, { E: 1, kh: 0.12, kv }), th = depremAcisi(0.12, kv), K = (del, t) => kAktif(30, { psi: 89.4695, beta: 10, del, th: t }), s = suDeprem(0.12, 1.4);
      return [['Deprem açısı θ, suyun üstünde', '°', th, 6.3402], ['Deprem açısı θ, su altında', '°', d.th, 13.201], ['Ka, suyun üstünde', '', K(20), 0.34463], ['Ka, su altında', '', K(10), 0.35385], ['(1 − kv)·K, suyun üstünde', '', (1 - kv) * K(20, th), 0.48772], ['(1 − kv)·K, su altında', '', (1 - kv) * K(10, d.th), 0.67079], ['Su itkisi', 'kN/m', d.Pw, 9.6105], ['Depremde suyun ek itkisi', 'kN/m', s.V, 1.3455],
        ['Ek su itkisinin yeri, tabandan', 'm', s.M / s.V, 0.84, 'Kaynak kuvveti tabandan 0,6h yukarıya koyuyor; AzFire Denk. 16.20’deki √(h·z) dağılımının ağırlık merkezini (0,4h) kullanır']];
    }
  },
  {
    id: 'sev-acads', ad: 'Toptan göçme, dairesel kayma yüzeyi', kaynak: 'ACADS şev problemleri 1(a), 1(c), 1(d); GeoStudio doğrulama kılavuzu', url: 'https://files.seequent.com/PDFs/Geostudio-Slope%20Stability%20Verification%20Manual-Oct2022.pdf',
    girdi: '10 m yüksek, 1:2 eğimli şev. Tek zemin: c = 3 kPa, φ = 19,6°, γ = 20; üç tabaka: c = 0 / 5,3 / 7,2 kPa, φ = 38 / 23 / 20°, γ = 19,5 kN/m³; depremde kh = 0,15', hesap() {
      const o = { dip: 20, a: [20.5, 32], b: [45, 69] }, ust = [[20, 25], [30, 25], [50, 35], [70, 35]], g = 19.5, tek = { ...o, kat: [{ ust, g: 20, fi: 19.6, c: 3 }] }, uc = { ...o, kat: [{ ust, g, fi: 38, c: 0 }, { ust: [[30, 25], [40, 27], [50, 29], [54, 31], [70, 31]], g, fi: 23, c: 5.3 }, { ust: [[20, 25], [30, 25], [40, 27], [52, 24], [70, 24]], g, fi: 20, c: 7.2 }] };
      const a = enKritik(tek).F, c = enKritik(uc).F, d = enKritik(uc, { kh: 0.15 }).F;
      return [['Tek zemin, hakem değeri', '', a, 1], ['Tek zemin, GeoStudio Bishop', '', a, 0.963, 'İki program en elverişsiz daireyi farklı yerde buluyor; AzFire’ın sonucu hakem değeri (1,00) ile GeoStudio arasında'], ['Üç tabaka, hakem değeri', '', c, 1.39], ['Üç tabaka, GeoStudio Bishop', '', c, 1.414], ['Üç tabaka ve deprem, hakem değeri', '', d, 1], ['Üç tabaka ve deprem, GeoStudio Bishop', '', d, 1.02]];
    }
  },
  {
    id: 'kazik-imo', ad: 'Fore kazık taşıma gücü, negatif sürtünmeli', kaynak: 'İMO Ankara Şubesi, TBDY 2018 Bölüm 16 örnek hesapları, Örnek 5', url: 'https://www.imo.org.tr/Eklenti/8164,16-examples-imo-ankarapdf.pdf',
    girdi: 'Çap 1,00 m, boy 22 m; 4–10 m arası −24,3 kPa, 10–18 m 51, 18–20 m 43, 20–22 m 780 kPa; uçta 24 MPa; yükleme deneyi yok', hesap() {
      const r = zeminDirenci({ zemin: [{ t: 4, qs: 0 }, { t: 6, qs: -24.3 }, { t: 8, qs: 51 }, { t: 2, qs: 43 }, { t: 2, qs: 780 }], qb: 24000 }, ayar('C30', 'B420C'), { D: 1, L: 22, n: 1 });
      return [['Çevre sürtünmesi Qks', 'kN', r.Qs, 6452], ['Uç direnci Qku', 'kN', r.Qb, 18849], ['Negatif sürtünme', 'kN', r.Qn, 458], ['Tasarım dayanımı Qtv', 'kN', r.al(1).tek, 13267]];
    }
  },
  {
    id: 'temel-itu', ad: 'Tekil temelde zımbalama, momentli kolon', kaynak: 'İTÜ, Betonarme II uygulaması, tekil temel', url: 'https://web.itu.edu.tr/mdaskiran/wp-content/uploads/2014/11/BAII_Uyg_Tekil-_Temel.doc',
    girdi: 'Kolon 60 × 30 cm, temel 3,20 × 2,00 × 0,90 m (üstü eğimli); fctd = 1,0 MPa; N = 1711,9 kN, M = 188,8 kNm', hesap() {
      const N = 1711.9, z = zimba({ fctd: 1 }, { c1: 600, c2: 300, d: 840, N, M1: 188.8 }), n = 'Kaynak momentsiz doğrultuda da 15 + 0,03h = 24 mm dışmerkezlik alıyor; AzFire yalnız girilen momentleri kullanır';
      return [['Zımbalama çevresi up', 'm', z.up / 1e3, 5.16], ['Zımbalama kuvveti Vpd', 'kN', N - z.Ap / 1e6 * 267.5, 1272.9], ['Eğilme etkisi γ', '', z.g, 0.926, n], ['Dayanım Vpr, d = 0,64 m', 'kN', z.Vpr * 640 / 840, 3058, n]];
    }
  }
];
ORNEKLER.push(...ORNEK_ACI, ...ORNEK_EC, ...ORNEK_HAT, ...ORNEK_BINA);
export const ornekHesap = (l = ORNEKLER) => l.map(o => ({ kod: 'tr', ...o, satir: o.hesap().map(([ad, birim, az, ref, not]) => ({ ad, birim, az, ref, not, fark: (az / ref - 1) * 100 })) }));
