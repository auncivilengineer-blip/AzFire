/* Kirişli plak döşeme: ACI 318-19 Bölüm 7 (tek doğrultu) ve 8 (çift doğrultu) */
import { malzeme, n0, tr } from '../tipler/ortak.js';
import { asM, mrPlak } from '../tipler/plak.js';
import { momentler } from '../tipler/doseme.js';
import { phiAci } from '../kesit.js';
import { enAz, enCok, dayanim, bilgi, uyari } from '../bicim.js';
import { dosemeSehim } from '../sehim.js';
import { dosemeCatlak } from '../catlak.js';
import { A, PHI_V, lamS, ldh, catlakAra, malzemeSat, sikSat } from './ortak.js';

/* Birim şerit: φMn ve çekme donatısı birim uzaması */
export function serit(m, As, b, d) { const r = mrPlak(m, As, b, d), et = r.x > 0 ? m.ecu * (d - r.x) / r.x : 0.1, phi = phiAci(m)(et); return { Mr: phi * r.Mr, phi, et }; }
// 22.5.5.1(c): etriyesiz plak; kat = λs
export const vcPlak = (m, As, b, d, kat) => PHI_V * 0.66 * kat * Math.cbrt(As / (b * d)) * m.kfc * b * d / 1e3;

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), bk = n0(g.bk), M = momentler(g, ayar, o), K = M.kisa, U = M.uzun, tek = M.tek, bol = tek ? '7.' : '8.', sr = { x: [g.sol, g.sag], y: [g.alt, g.ust] }, su = y => sr[y].map(v => v !== 'kenar'), nK = su(K).filter(Boolean).length, kf = 0.4 + m.fyk / 700;
  malzemeSat(L, m, ayar, false);
  L.push(bilgi(A + bol + (tek ? '3' : '10'), 'Çalışma biçimi', `ℓl/ℓs = ${tr(M.m, 2)}: ${tek ? 'bir doğrultuda çalışır' : 'iki doğrultuda çalışır'}, ${M.sinir}`));
  /* İnce döşeme 24.2’ye göre hesaplanan sehimle kabul edilir (7.3.2.1, 8.3.2.1) */
  let hesapla = tek && !!g.kirik; const kal = x => { if (x.durum === 'uygun') L.push(x); else { hesapla = true; L.push(bilgi(x.madde, 'Kalınlık', `h = ${tr(x.deger, 0)} mm < ${tr(x.sinir, 0)} mm; sehim hesaplandı`, { hesap: x.hesap })); } };
  if (tek) { const b = [20, 24, 28][nK], l = Math.min(o.ls + h, o.ls + bk); kal(enAz(A + '7.3.1.1', 'Kalınlık', h * 10, l * 10 / b * kf, 'mm', { hesap: `ℓ/${b}${m.fyk === 420 ? '' : `·(0,4 + fy/700 = ${tr(kf, 2)})`}, ℓ = ${tr(l, 0)} cm; sehim hesabı yapılmadan` })); }
  else { const ln = Math.max(o.xn, o.yn), be = ln / o.ls; kal(enAz(A + '8.3.1.2', 'Kalınlık', h * 10, Math.max(90, ln * 10 * (0.8 + m.fyk / 1400) / (36 + 9 * be)), 'mm', { hesap: `ℓn(0,8 + fy/1400)/(36 + 9β), β = ${tr(be, 2)}, en az 90 mm; çevre kirişleri rijit kabul edildi (αfm > 2)` })); }
  L.push(enAz(A + '20.5.1.3.1', 'Net beton örtüsü', n0(g.pp) * 10, 20, 'mm', { not: 'İç ortam' }));
  const D = { x: { A: asM(n0(g.cax), n0(g.sax)), d: o.dax, s: n0(g.sax), U: asM(n0(g.cux), n0(g.sux)), du: o.dux, su: n0(g.sux) }, y: { A: asM(n0(g.cay), n0(g.say)), d: o.day, s: n0(g.say), U: asM(n0(g.cuy), n0(g.suy)), du: o.duy, su: n0(g.suy) } }, mn = 0.0018 * h * 1e4, ca = catlakAra(m, n0(g.pp) * 10);
  const sk = tek ? Math.min(30 * h, 450, ca) : Math.min(20 * h, 450, ca), yz = tek ? 'min(3h; 450; 24.3.2 çatlak sınırı) mm' : 'min(2h; 450; 24.3.2 çatlak sınırı) mm', md = A + bol + '6.1.1', ms = A + (tek ? '7.7.2.3' : '8.7.2.2');
  for (const y of tek ? [K] : ['x', 'y']) L.push(enAz(md, tek ? 'Asal donatı' : `Alt donatı, ${y}`, D[y].A, mn, 'mm²/m', { hesap: '0,0018·Ag' }), enCok(ms, tek ? 'Asal donatı aralığı' : `Alt donatı aralığı, ${y}`, D[y].s * 10, sk, 'mm', { hesap: yz }));
  if (tek) L.push(enAz(A + '24.4.3.2', 'Dağıtma donatısı', D[U].A, mn, 'mm²/m', { hesap: 'Büzülme ve sıcaklık, 0,0018·Ag' }), enCok(A + '24.4.3.3', 'Dağıtma aralığı', D[U].s * 10, Math.min(50 * h, 450), 'mm', { hesap: 'min(5h; 450) mm' }));
  const P = { momentler: M, satir: [] }, es = A + bol + '5.2';
  const sat = (ad, Md, As, d, hs) => { const r = serit(m, As, 1000, d * 10); P.satir.push({ ad, Md, Mr: r.Mr, As }); L.push(dayanim(es, ad, Md, r.Mr, 'kNm/m', { hesap: `${hs}; As = ${tr(As, 0)} mm²/m, d = ${tr(d, 1)} cm, φ = ${tr(r.phi, 2)}` })); return r.et; };
  let et = 1; const kt = a => `m = ${tr(a, 4)}·wu·ℓ² = ${tr(a, 4)}·${tr(M.pd, 2)}·${tr(M.L, 2)}²`;
  for (const y of tek ? [K] : ['x', 'y']) {
    et = Math.min(et, sat(`Açıklık, ${y} yönü`, M[y].ac, D[y].A, D[y].d, kt(M[y].al))); const ad = y === 'x' ? ['Sol', 'Sağ'] : ['Alt', 'Üst'];
    [0, 1].forEach(i => { const s = su(y)[i]; et = Math.min(et, sat(`${ad[i]} ${s ? 'mesnet' : 'dış kenar'}, üst`, M[y].mes[i], D[y].U, D[y].du, kt(s ? M[y].an : M[y].dis))); });
    L.push(enAz(md, `Mesnet üst donatısı, ${y}`, D[y].U, mn, 'mm²/m', { hesap: '0,0018·Ag' }), enCok(ms, `Mesnet üst donatısı aralığı, ${y}`, D[y].su * 10, sk, 'mm', { hesap: yz }));
  }
  L.push(enAz(A + bol + '3.3.1', 'Çekme donatısı birim uzaması εt', et * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003; en elverişsiz kesit' }));
  const d = Math.min(o.dax, o.day), ek = nK === 1 ? tek ? 1.15 : 1.25 : 1, V = M.pd * (ek * o.ls / 2 - d) / 100, As = D[K].U || D[K].A;
  L.push(dayanim(A + bol + '5.3', 'Kesme (etriyesiz)', V, vcPlak(m, As, 1000, d * 10, lamS(d * 10)), 'kN/m', { hesap: `Vu mesnet yüzünden d uzakta${ek > 1 ? ` (${tr(ek, 2)}·wu·ℓn/2)` : ''}; φVc = 0,75·0,66·λs·ρw^⅓·√f'c·b·d, λs = ${tr(lamS(d * 10), 2)}` }));
  if (Object.values(sr).flat().includes('kenar')) { const c = Math.max(su('x').every(Boolean) ? 0 : n0(g.cux), su('y').every(Boolean) ? 0 : n0(g.cuy)); L.push(enAz(A + '25.4.3.1', 'Dış kenarda kancalı kenetlenme ℓdh', (bk - n0(g.pp)) * 10, ldh(m, c, { dar: Math.min(n0(g.sux), n0(g.suy)) * 10 < 6 * c }), 'mm', { hesap: `Kiriş genişliği − örtü; Ø${c}` })); }
  sikSat(L, m, Math.min(...Object.values(D).flatMap(v => [v.s, v.su])) * 10);
  const kose = su('x').some(v => !v) && su('y').some(v => !v);
  if (!tek && kose) L.push(uyari(A + '8.7.3', 'Dış köşe donatısı', `Kiriş rijitse (αf > 1) dış köşede, ${tr(Math.max(o.xn, o.yn) / 5, 0)} cm boyunca altta ve üstte açıklık donatısı kadar köşe donatısı konur; çizime eklenmedi`));
  L.push(bilgi(A + bol + '7', 'Üst donatının boyu', `Mesnet yüzünden ${tr(o.uz, 0)} cm (yaklaşık 0,3ℓn). Açıklıklar ya da yükler çok farklıysa moment sıfır noktasına göre uzatın`));
  if (tek && M.Q > 3 * M.G) L.push(uyari(A + '6.5.1', 'Katsayı yöntemi', 'Hareketli yük kalıcı yükün 3 katını aşıyor; yaklaşık katsayılar geçerli değil'));
  if (hesapla) L.push(...dosemeSehim(g, ayar, o, M, D, [...su('x'), ...su('y')]).satir);
  L.push(...dosemeCatlak(g, ayar, M, D));
  L.push(bilgi(A + (tek ? '6.5' : '8.2.1'), 'Moment katsayıları', tek ? 'ACI 318 6.5.2 katsayıları: komşu açıklıklar %20’den çok farklı olmamalı' : 'Akma çizgisi katsayıları (BS 8110-1, 3.5.3.4) kullanıldı. Plak dört kenarda rijit kirişe oturmalı'));
  L.push(bilgi(A + '18.12', 'Deprem yükü aktarımı', 'Düzlem içi aktarma bu ekranda hesaplanmaz; boşluklu döşemede ayrıca gösterilmeli'));
  return { liste: L, kapasite: P };
}
