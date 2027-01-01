/* Kirişli plak döşeme: EN 1992-1-1 9.3, 6.1, 6.2.2, 7.3, 7.4; EN 1998-1 5.10 */
import { malzeme, n0, tr, kenet } from '../tipler/ortak.js';
import { asM, mrPlak } from '../tipler/plak.js';
import { momentler } from '../tipler/doseme.js';
import { enAz, enCok, dayanim, bilgi, uyari, sart } from '../bicim.js';
import { dosemeSehim } from '../sehim.js';
import { E2, E8, dcl, asMin, vrdc, cnom, sinirLd } from './ortak.js';

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), bk = n0(g.bk), M = momentler(g, ayar, o), K = M.kisa, U = M.uzun, tek = M.tek, sr = { x: [g.sol, g.sag], y: [g.alt, g.ust] }, su = y => sr[y].map(v => v !== 'kenar'), nK = su(K).filter(Boolean).length;
  L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'), bilgi(E2 + '5.3.1', 'Çalışma biçimi', `ℓuzun/ℓkısa = ${tr(M.m, 2)}: ${tek ? 'bir doğrultuda çalışır' : 'iki doğrultuda çalışır'}, ${M.sinir}`));
  L.push(dcl(ayar) ? bilgi(E2 + '9.3', 'Kalınlık', `${tr(h * 10, 0)} mm; kesme donatısız plakta alt sınır yok`) : enAz(E8 + '5.10', 'Kalınlık', h * 10, 70, 'mm', { hesap: 'Rijit diyafram olarak çalışan dolu döşeme' }));
  const cap = Math.max(n0(g.cax), n0(g.cay), n0(g.cux), n0(g.cuy)); L.push(enAz(E2 + '4.4.1', 'Net beton örtüsü', n0(g.pp) * 10, cnom(cap, 10), 'mm', { hesap: 'cnom = max(φ; cmin,dur; 10) + 10; XC1, plak (S3)' }));
  const D = { x: { A: asM(n0(g.cax), n0(g.sax)), d: o.dax, s: n0(g.sax), c: n0(g.cax), U: asM(n0(g.cux), n0(g.sux)), du: o.dux, su: n0(g.sux) }, y: { A: asM(n0(g.cay), n0(g.say)), d: o.day, s: n0(g.say), c: n0(g.cay), U: asM(n0(g.cuy), n0(g.suy)), du: o.duy, su: n0(g.suy) } };
  const sk = Math.min(20 * h, 250), mn = d => asMin(m, 1e3, d * 10), P = { momentler: M, satir: [] };
  for (const y of tek ? [K] : ['x', 'y']) L.push(enAz(E2 + '9.3.1.1(1)', tek ? 'Asal donatı' : `Alt donatı, ${y}`, D[y].A, mn(D[y].d), 'mm²/m', { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }), enCok(E2 + '9.3.1.1(3)', tek ? 'Asal donatı aralığı' : `Alt donatı aralığı, ${y}`, D[y].s * 10, sk, 'mm', { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' }));
  if (tek) L.push(enAz(E2 + '9.3.1.1(2)', 'Dağıtma donatısı', D[U].A, 0.2 * D[K].A, 'mm²/m', { hesap: 'Asal donatının %20’si' }), enCok(E2 + '9.3.1.1(3)', 'Dağıtma aralığı', D[U].s * 10, Math.min(30 * h, 400), 'mm', { hesap: 'min(3h; 400) mm' }));
  let xd = 0, sg = 0; const kt = a => `m = ${tr(a, 4)}·p·ℓ² = ${tr(a, 4)}·${tr(M.pd, 2)}·${tr(M.L, 2)}²`, yk = (M.G + 0.3 * M.Q) / M.pd;
  const sat = (ad, Md, As, d, s, hs) => { const r = mrPlak(m, As, 1e3, d * 10); P.satir.push({ ad, Md, Mr: r.Mr, As }); xd = Math.max(xd, r.x / (d * 10)); if (h > 20) { const t = yk * Md * 1e6 / (As * 0.9 * d * 10 || 1e-9); sg = Math.max(sg, s * 10 / Math.max(50, Math.min(300, 550 - 1.25 * t))); } L.push(dayanim(E2 + '6.1', ad, Md, r.Mr, 'kNm/m', { hesap: `${hs}; As = ${tr(As, 0)} mm²/m, d = ${tr(d, 1)} cm` })); };
  for (const y of tek ? [K] : ['x', 'y']) {
    sat(`Açıklık, ${y} yönü`, M[y].ac, D[y].A, D[y].d, D[y].s, kt(M[y].al)); const ad = y === 'x' ? ['Sol', 'Sağ'] : ['Alt', 'Üst'];
    [0, 1].forEach(i => { const s = su(y)[i]; sat(`${ad[i]} ${s ? 'mesnet' : 'dış kenar'}, üst`, M[y].mes[i], D[y].U, D[y].du, D[y].su, kt(s ? M[y].an : M[y].dis)); });
    L.push(enAz(E2 + '9.3.1.1(1)', `Mesnet üst donatısı, ${y}`, D[y].U, mn(D[y].du), 'mm²/m', { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }), enCok(E2 + '9.3.1.1(3)', `Mesnet üst donatısı aralığı, ${y}`, D[y].su * 10, sk, 'mm', { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' }));
  }
  L.push(enCok(E2 + '5.6.2', 'Tarafsız eksen derinliği x/d', xd, 0.25, '', { hesap: 'Akma çizgisi katsayıları için; en elverişsiz kesit' }));
  const d = Math.min(o.dax, o.day), V = M.pd * ((nK === 1 ? tek ? 1.15 : 1.25 : 1) * o.ls / 2 - d) / 100, As = D[K].U || D[K].A; L.push(dayanim(E2 + '6.2.2', 'Kesme (etriyesiz)', V, vrdc(m, 1e3, d * 10, { Asl: As }), 'kN/m', { hesap: `VEd mesnet yüzünden d uzakta; VRd,c = CRd,c·k·(100ρl·fck)^⅓·b·d ≥ vmin·b·d, As = ${tr(As, 0)} mm²/m` }));
  // 7.4.2 iki doğrultuda çalışan plakta kısa açıklık (not 2)
  const kul = Math.min(1, M[K].ac / P.satir.find(s => s.ad === `Açıklık, ${K} yönü`).Mr), kK = tek ? [1, 1.3, 1.5][nK] : nK ? 1.3 : 1, le = tek ? o.ls + Math.min(h, bk) : M.le * 100, ror = kul * D[K].A / (1e4 * D[K].d), q = sinirLd(m, kK, ror, kul) * (le > 700 ? 700 / le : 1), od = le / D[K].d, eh = { hesap: `7.16: K = ${tr(kK, 1)}, gereken ρ = %${tr(ror * 100, 2)}` };
  if (od <= q) L.push(sart(E2 + '7.4.2', 'Sehim', true, `ℓ/d = ${tr(od, 1)} ≤ ${tr(Math.min(q, 99), 1)}, sehim hesabı gerekmez`, eh));
  else L.push(bilgi(E2 + '7.4.2', 'Açıklık/faydalı yükseklik', `ℓ/d = ${tr(od, 1)} > ${tr(q, 1)}; sehim hesaplandı`, eh), ...dosemeSehim(g, ayar, o, M, D, [...su('x'), ...su('y')]).satir);
  L.push(h <= 20 ? bilgi(E2 + '7.3.3(1)', 'Çatlak genişliği', 'h ≤ 200 mm ve 9.3 sağlandığında ayrıca çatlak denetimi gerekmez') : enCok(E2 + '7.3.3(2)', 'Çatlak için donatı aralığı / sınırı', sg, 1, '', { hesap: 'Tablo 7.3N, wk = 0,4 mm; σs yarı kalıcı yükte (ψ2 = 0,3)' }));
  if (Object.values(sr).flat().includes('kenar')) { const c = Math.max(su('x').every(Boolean) ? 0 : n0(g.cux), su('y').every(Boolean) ? 0 : n0(g.cuy)); L.push(enAz(E2 + '8.4.4', 'Dış kenarda kenetlenme (kancalı)', bk - n0(g.pp) + n0(g.h) - 2 * n0(g.pp), Math.max(0.7 * kenet(c, ayar), c, 10), 'cm', { hesap: `Yatay kol + düşey kol; α1 = 0,7, Ø${c}, tam gerilme` })); }
  if (!tek && su('x').some(v => !v) && su('y').some(v => !v)) L.push(uyari(E2 + '9.3.1.3', 'Dış köşe donatısı', `Kalkması önlenen dış köşede, ${tr(o.ls / 5, 0)} cm boyunca altta ve üstte açıklık donatısı kadar köşe donatısı konur; çizime eklenmedi`));
  L.push(bilgi(E2 + '9.3.1.2', 'Üst donatının boyu', `Mesnet yüzünden ${tr(o.uz, 0)} cm (0,3ℓn); dış kenarda en az 0,2ℓ ve açıklık momentinin %25’i kadar donatı`));
  L.push(bilgi(E2 + (tek ? '5.5' : '5.6'), 'Moment katsayıları', tek ? 'Yaygın kullanılan katsayılar (kenar açıklık 0,086, iç açıklık 0,063·F·ℓ): en az üç yaklaşık eşit açıklık, Qk ≤ 1,25Gk, qk ≤ 5 kN/m²' : 'Akma çizgisi katsayıları (BS 8110-1, 3.5.3.4) kullanıldı. Plak dört kenarda rijit kirişe oturmalı'));
  return { liste: L, kapasite: P };
}
