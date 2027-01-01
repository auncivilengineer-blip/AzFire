/* Bir doğrultuda çalışan plağın 1 m genişlikteki şeridi: balkon, merdiven ve asmolen tablası aynı denetimleri kullanır.
     TS 500 7, 8.1.3, 9.1, 11.2; ACI 318-19 7, 24.4, 25.4; EN 1992-1-1 6.1, 6.2.2, 7.4.2, 8.4, 9.3
   As mm²/m; h, d, s cm; M kNm/m; V kN/m. Her işlev satırlarını L listesine ekler. */
import { kod } from './kural.js';
import { malzeme, kenet } from './malzeme.js';
import { enAz, enCok, dayanim, sart, bilgi, eksik, n0, tr } from './bicim.js';
import { mrPlak, rhoB } from './tipler/plak.js';
import { A, lamS, ldh, catlakAra, malzemeSat, sikSat } from './aci/ortak.js';
import { serit as seritAci, vcPlak } from './aci/doseme.js';
import { E2, asMin, vrdc, cnom, sinirLd } from './ec/ortak.js';

/* Kalıcı ve hareketli yük etkilerinden tasarım etkisi */
export const YUK = { tr: '1,4G + 1,6Q', aci: 'max(1,4D; 1,2D + 1,6L)', ec: '1,35G + 1,5Q' };
export const tasarim = (kk, G, Q) => kk === 'aci' ? Math.max(1.4 * G, 1.2 * G + 1.6 * Q) : kk === 'ec' ? 1.35 * G + 1.5 * Q : 1.4 * G + 1.6 * Q;
/* Boş bırakılan hareketli yük sıfır sayılıp geçilmez; gerçekten yoksa 0 yazılır */
export const qEksik = (L, kk, g) => { if (g.q === '' || g.q == null) L.push(eksik({ tr: 'TS 500 6.2.6', aci: 'ACI 318-19 5.3.1', ec: 'EN 1990 6.10' }[kk], 'Hareketli yük', 'Hareketli yük girilmedi; hesap yalnız kalıcı yükle yapıldı')); };
export const kqOku = g => g.kq === '' || g.kq == null ? 0.3 : Math.min(1, Math.max(0, n0(g.kq)));

export function serit(ayar, L) {
  const m = malzeme(ayar), kk = kod(ayar), T = kk === 'tr', C = kk === 'aci', satir = [], kesmeler = []; let et = 1, ro = 0, sik = 1e9;
  const S = {
    m, kk, satir, kesmeler,
    kapasite: bilgi => ({ ad: 'Dayanım, 1 m şerit', genel: [{ tur: 'M', birim: 'kNm/m', satir }, { tur: 'V', birim: 'kN/m', satir: kesmeler }], bilgi }),
    beton() { if (T) L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa')); else if (C) malzemeSat(L, m, ayar, false); else L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa')); },
    /* dis: yüzey hava koşullarına açık */
    ortu(pp, cap, dis) {
      if (T) L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü', pp * 10, 15, 'mm', dis ? { not: 'Çizelge 9.3 döşemede 15 mm ister; paslanma tehlikesi varsa örtü artırılır' } : {}));
      else if (C) L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', pp * 10, dis ? cap > 16 ? 50 : 40 : 20, 'mm', { not: dis ? 'Hava koşullarına açık' : 'İç ortam' }));
      else L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü', pp * 10, cnom(cap, dis ? 25 : 10), 'mm', { hesap: dis ? 'cnom = max(φ; cmin,dur; 10) + 10; XC4, plak (S3)' : 'cnom = max(φ; cmin,dur; 10) + 10; XC1, plak (S3)' }));
    },
    /* Asal donatının en az miktarı ve en büyük aralığı; ek: satır adının sonuna */
    asal(As, s, h, d, pp, ek = '') {
      const ad = 'Asal donatı' + ek, ar = 'Asal donatı aralığı' + ek; sik = Math.min(sik, s);
      if (T) L.push(enAz('TS 500 11.2.3', 'Asal donatı oranı' + ek, As / (1e4 * d) * 100, 0.2, '%'), enCok('TS 500 11.2.3', ar, s, Math.min(1.5 * h, 20), 'cm', { hesap: 'min(1,5h; 20)' }));
      else if (C) L.push(enAz(A + '7.6.1.1', ad, As, 18 * h, 'mm²/m', { hesap: '0,0018·Ag' }), enCok(A + '7.7.2.3', ar, s * 10, Math.min(30 * h, 450, catlakAra(m, pp * 10)), 'mm', { hesap: 'min(3h; 450; 24.3.2 çatlak sınırı) mm' }));
      else L.push(enAz(E2 + '9.3.1.1(1)', ad, As, asMin(m, 1e3, d * 10), 'mm²/m', { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }), enCok(E2 + '9.3.1.1(3)', ar, s * 10, Math.min(20 * h, 250), 'mm', { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' }));
    },
    dagitma(As, s, asal, h) {
      if (T) L.push(enAz('TS 500 11.2.3', 'Dağıtma donatısı', As, asal / 5, 'mm²/m', { hesap: 'Asal donatının 1/5’i' }), enCok('TS 500 11.2.3', 'Dağıtma aralığı', s, 30, 'cm'));
      else if (C) L.push(enAz(A + '24.4.3.2', 'Dağıtma donatısı', As, 18 * h, 'mm²/m', { hesap: 'Büzülme ve sıcaklık, 0,0018·Ag' }), enCok(A + '24.4.3.3', 'Dağıtma aralığı', s * 10, Math.min(50 * h, 450), 'mm', { hesap: 'min(5h; 450) mm' }));
      else L.push(enAz(E2 + '9.3.1.1(2)', 'Dağıtma donatısı', As, 0.2 * asal, 'mm²/m', { hesap: 'Asal donatının %20’si' }), enCok(E2 + '9.3.1.1(3)', 'Dağıtma aralığı', s * 10, Math.min(30 * h, 400), 'mm', { hesap: 'min(3h; 400) mm' }));
    },
    egilme(ad, Md, As, d, hs) {
      const r = C ? seritAci(m, As, 1e3, d * 10) : mrPlak(m, As, 1e3, d * 10); if (C) et = Math.min(et, r.et); ro = Math.max(ro, As / (1e4 * d)); satir.push({ ad, Md, Mr: r.Mr, As });
      L.push(dayanim(T ? 'TS 500 7.1' : C ? A + '7.5.2' : E2 + '6.1', ad, Md, r.Mr, 'kNm/m', { hesap: `${hs}; As = ${tr(As, 0)} mm²/m, d = ${tr(d, 1)} cm` + (C ? `, φ = ${tr(r.phi, 2)}` : '') })); return r;
    },
    // Bütün eğilme satırlarından sonra: sünek kırılma
    sunek() {
      if (T) L.push(enCok('TS 500 7.3', 'En büyük donatı oranı', ro * 100, 0.85 * rhoB(m) * 100, '%', { hesap: '0,85·ρb' }));
      else if (C) { L.push(enAz(A + '7.3.3.1', 'Çekme donatısı birim uzaması εt', et * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003; en elverişsiz kesit' })); sikSat(L, m, sik * 10); }
      else L.push(enCok(E2 + '9.2.1.1(3)', 'En büyük donatı oranı', ro * 100, 4, '%'));
    },
    kesme(V, As, d, yer) {
      const D = d * 10, Vr = T ? 0.65 * m.fctd * D : C ? vcPlak(m, As, 1e3, D, lamS(D)) : vrdc(m, 1e3, D, { Asl: As }); kesmeler.push({ ad: 'Kesme (etriyesiz)', Md: V, Mr: Vr });
      if (T) L.push(dayanim('TS 500 8.1.3', 'Kesme (etriyesiz)', V, Vr, 'kN/m', { hesap: `${yer}; Vcr = 0,65·fctd·b·d` }));
      else if (C) L.push(dayanim(A + '7.5.3', 'Kesme (etriyesiz)', V, Vr, 'kN/m', { hesap: `${yer}; φVc = 0,75·0,66·λs·ρw^⅓·√f'c·b·d, λs = ${tr(lamS(D), 2)}` }));
      else L.push(dayanim(E2 + '6.2.2', 'Kesme (etriyesiz)', V, Vr, 'kN/m', { hesap: `${yer}; VRd,c = CRd,c·k·(100ρl·fck)^⅓·b·d ≥ vmin·b·d, As = ${tr(As, 0)} mm²/m` }));
    },
    /* Kritik kesitten sonraki boy (cm). ust: üst çubuk, h: kesit, kanca: ucu 90° kancalı, oran: Md/Mr (TS 500 ve EC’de boyu kısaltır) */
    kenetle(ad, boy, cap, { ust, h, kanca, oran = 1, s = 20, ek = '', fazla } = {}) {
      const U = !!ust && (T || h > (C ? 30 : 25)), o = Math.min(1, Math.max(0, oran)), p = ek ? ek + '; ' : '';
      if (T) { const lb = kenet(cap, ayar, U), t = kenet(cap, ayar), ger = Math.max(o * lb, lb / 2, 2 * cap) * (kanca ? 0.75 : 1); L.push(enAz('TS 500 9.1.2', ad, boy, ger, 'cm', { hesap: `${p}ℓb = ${tr(t, 0)} cm${U ? '·1,4 (Konum I)' : ''}${o < 1 ? `, Md/Mr = ${tr(o, 2)} (en az ½)` : ''}${kanca ? ', kanca ile ¾' : ''}` })); }
      else if (C) { const g = kanca ? ldh(m, cap, { dar: s * 10 < 6 * cap }) / 10 : kenet(cap, ayar, U), az = fazla && !kanca && o < 1; L.push(enAz(A + (kanca ? '25.4.3.1' : az ? '25.4.10.1' : '25.4.2'), ad, boy, az ? Math.max(o * g, 30) : g, 'cm', { hesap: p + (kanca ? 'ℓdh' : 'ℓd') + `, Ø${cap}` + (az ? `, Mu/φMn = ${tr(o, 2)}, en az 30 cm` : '') + (U && !kanca ? ', ψt = 1,3' : '') })); }
      else { const t = kenet(cap, ayar, U), g = Math.max((kanca ? 0.7 : 1) * o * t, 0.3 * t, cap, 10); L.push(enAz(E2 + '8.4.4', ad, boy, g, 'cm', { hesap: `${p}lb,rqd = ${tr(t, 0)} cm${U ? ', η1 = 0,7' : ''}${o < 1 ? `, MEd/MRd = ${tr(o, 2)}` : ''}${kanca ? ', α1 = 0,7' : ''}` })); }
    },
    gerek: (cap, ust, h) => kenet(cap, ayar, !!ust && (T || h > (C ? 30 : 25))),
    catlak(h) { if (kk === 'ec') L.push(h <= 20 ? bilgi(E2 + '7.3.3(1)', 'Çatlak genişliği', 'h ≤ 200 mm ve 9.3 sağlandığında ayrıca çatlak denetimi gerekmez') : bilgi(E2 + '7.3.3(2)', 'Çatlak genişliği', 'h > 200 mm: donatı aralığını Tablo 7.3N ile karşılaştırın')); },
    /* EN 1992-1-1 7.4.2: hesap gerekmiyorsa true. K: 0,4 konsol, 1 basit, 1,3 kenar, 1,5 iç açıklık */
    ldYeter(le, d, As, K, kul) {
      const k = Math.min(1, Math.max(0.01, kul)), r = k * As / (1e4 * d), q = sinirLd(m, K, r, k) * (le > 700 ? 700 / le : 1), od = le / d, eh = { hesap: `7.16: K = ${tr(K, 1)}, gereken ρ = %${tr(r * 100, 2)}` };
      if (od <= q) { L.push(sart(E2 + '7.4.2', 'Sehim', true, `ℓ/d = ${tr(od, 1)} ≤ ${tr(Math.min(q, 99), 1)}, sehim hesabı gerekmez`, eh)); return true; }
      L.push(bilgi(E2 + '7.4.2', 'Açıklık/faydalı yükseklik', `ℓ/d = ${tr(od, 1)} > ${tr(q, 1)}; sehim hesaplandı`, eh)); return false;
    }
  };
  return S;
}
