/* Tekil temel: ACI 318-19 Bölüm 13, 22.5, 22.6, 22.8; zemin ve kayma ASCE 7-16 12.13.5 */
import { malzeme, alan, kenet, n0, tr } from '../tipler/ortak.js';
import { zimba, tabanBasinci, konsol } from '../tipler/plak.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { A, PHI_V, ldh, catlakAra, malzemeSat, sikSat } from './ortak.js';
import { serit, vcPlak } from './doseme.js';

/* 22.6.5.2 zımbalama gerilmesi dayanımı φvc (MPa); αs = 40 iç, 30 kenar, 20 köşe. Temelde λs = 1 (13.2.6.2) */
export const vcZimba = (m, be, d, bo, konum = 'ic') => PHI_V * Math.min(0.33, 0.17 * (1 + 2 / be), 0.083 * (2 + ({ ic: 40, kenar: 30, kose: 20 })[konum] * d / bo)) * m.kfc;

// 8.6.1.2: vuv > φ·0,17·λs·√f'c ise kolon çevresinde en az 5·vuv·bslab·bo/(φ·αs·fy). Döner: bslab'ın her mm'si için mm²; aranmıyorsa 0
export const asZimba = (m, vuv, bo, konum = 'ic') => vuv > PHI_V * 0.17 * m.kfc ? 5 * vuv * bo / (PHI_V * ({ ic: 40, kenar: 30, kose: 20 })[konum] * m.fyk) : 0;

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], Bx = n0(g.Bx) / 100, By = n0(g.By) / 100, h = n0(g.h), cx = n0(g.cx) / 100, cy = n0(g.cy) / 100, lx = (Bx - cx) / 2, ly = (By - cy) / 2, dx = o.dx * 10, dy = o.dy * 10, d = (dx + dy) / 2;
  malzemeSat(L, m, ayar, false);
  L.push(enAz(A + '13.3.1.2', 'Alt donatının faydalı yüksekliği', Math.min(dx, dy), 150, 'mm'), enAz(A + '20.5.1.3.1', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 75, 'mm', { hesap: 'Doğrudan zemine dökülen beton' }));
  const Ax = o.nx * alan(n0(g.cax)), Ay = o.ny * alan(n0(g.cay)), sm = Math.min(30 * h, 450, catlakAra(m, n0(g.pp) * 10)), P = { satir: [] };
  L.push(enAz(A + '8.6.1.1', 'Donatı oranı, x', Ax / (By * 1e4 * h) * 100, 0.18, '%', { hesap: 'As/(b·h)' }), enAz(A + '8.6.1.1', 'Donatı oranı, y', Ay / (Bx * 1e4 * h) * 100, 0.18, '%', { hesap: 'As/(b·h)' }));
  L.push(enCok(A + '7.7.2.3', 'Donatı aralığı, x', n0(g.sax) * 10, sm, 'mm', { hesap: 'min(3h; 450; 24.3.2) mm' }), enCok(A + '7.7.2.3', 'Donatı aralığı, y', n0(g.say) * 10, sm, 'mm', { hesap: 'min(3h; 450; 24.3.2) mm' }));
  for (const [y, c, l, s] of [['x', n0(g.cax), lx, n0(g.sax)], ['y', n0(g.cay), ly, n0(g.say)]]) { const kn = o.gn >= 1.2 * c, lb = kn ? ldh(m, c, { dar: s * 10 < 6 * c }) / 10 : kenet(c, ayar); L.push(enAz(A + '13.2.8', `Kolon yüzünden kenetlenme, ${y}`, l * 100 - n0(g.pp), lb, 'cm', { hesap: kn ? 'ℓdh, 90° standart kanca' : 'ℓd; gönye 12db’den kısa, standart kanca sayılmadı' })); }
  if (o.gn < 1.2 * Math.max(n0(g.cax), n0(g.cay))) sikSat(L, m, Math.min(n0(g.sax), n0(g.say)) * 10);
  const yk = adli(g.yukler).filter(y => n0(y.N) > 0), wG = 25 * h / 100 * Bx * By + n0(g.gz) * Math.max(0, n0(g.Df) - h) / 100 * (Bx * By - cx * cy), en = {}; let dev = null;
  const al = (k, oran, v) => { if (!en[k] || oran > en[k].oran) en[k] = { oran, ...v }; }, sx = serit(m, Ax, By * 1e3, dx), sy = serit(m, Ay, Bx * 1e3, dy);
  // 13.3.3.3: kısa doğrultunun donatısı düzgün yayıldığından istem 2β/(β+1) ile büyütülür
  const be = Math.max(Bx, By) / Math.min(Bx, By), kat = 2 * be / (be + 1), kx = Bx < By ? kat : 1, ky = By < Bx ? kat : 1, bc = Math.max(cx, cy) / Math.min(cx, cy);
  for (const y of yk) {
    const W = (n0(y.kg) || 1) * wG, N = n0(y.N), Mx = Math.abs(n0(y.Mx)) + Math.abs(n0(y.Vx)) * h / 100, My = Math.abs(n0(y.My)) + Math.abs(n0(y.Vy)) * h / 100, t = tabanBasinci(Bx, By, N + W, Mx, My), ze = y.tur !== 'kesit', ke = y.tur !== 'zemin';
    if (t.devrilme) { dev = y.ad; continue; }
    const w = W / (Bx * By); P.satir.push({ ad: y.ad, qmax: t.qmax, qmin: t.qmin, temas: t.temas, kose: t.kose }); al('e', 1 - t.temas, { ad: y.ad, t });
    if (ze) { al('q', t.qmax / (n0(g.qt) || 1e-9), { ad: y.ad, t, W }); const Vt = Math.hypot(n0(y.Vx), n0(y.Vy)), R = 0.85 * (N + W) * n0(g.tan); if (Vt) al('K', Vt / R, { ad: y.ad, V: Vt, r: R }); }
    if (!ke) continue;
    const mx = kx * konsol(t, Bx, By, 'x', cx / 2, w).M, my = ky * konsol(t, Bx, By, 'y', cy / 2, w).M; al('Mx', mx / sx.Mr, { ad: y.ad, M: mx, r: sx.Mr }); al('My', my / sy.Mr, { ad: y.ad, M: my, r: sy.Mr });
    const vx = vcPlak(m, Ax, By * 1e3, dx, 1), vy = vcPlak(m, Ay, Bx * 1e3, dy, 1), Vx = konsol(t, Bx, By, 'x', cx / 2 + dx / 1e3, w).V, Vy = konsol(t, Bx, By, 'y', cy / 2 + dy / 1e3, w).V; al('Vx', Vx / vx, { ad: y.ad, V: Vx, r: vx }); al('Vy', Vy / vy, { ad: y.ad, V: Vy, r: vy });
    const z = zimba(m, { c1: cx * 1e3, c2: cy * 1e3, d, N, M1: Mx, M2: My, tam: true }), V = N - Math.max(0, t.ortada(z.b1 / 1e3, z.b2 / 1e3) - w * z.Ap / 1e6), vu = z.tau(V), vr = vcZimba(m, bc, d, z.up); al('Z', vu / vr, { ad: y.ad, V: vu * z.up * d / 1e3, r: vr * z.up * d / 1e3, vu, vr, z, Vu: V }); al('S', V, { ad: y.ad, V, vuv: V * 1e3 / (z.up * d), bo: z.up }); al('B', N, { ad: y.ad, N });
  }
  if (dev) L.push(sart(A + '13.3.1.1', 'Devrilme', false, `${dev}: bileşke kuvvet temel tabanının dışına çıkıyor`));
  if (en.q || en.Mx) {
    P.enKotu = { ...en, q: en.q || { oran: 0, t: { qmax: 0 } } }; const zm = 'ASCE 7 12.13.5';
    if (!en.q) L.push(eksik(A + '13.3.1.1', 'Taban basıncı', 'Zemin denetimi için yük birleşimi yok; taban basıncı denetlenmedi'));
    else if (!n0(g.qt)) L.push(eksik(A + '13.3.1.1', 'Taban basıncı', 'Zemin dayanımı girilmedi; taban basıncı denetlenmedi'));
    else L.push(dayanim(A + '13.3.1.1', 'Taban basıncı', en.q.t.qmax, n0(g.qt), 'kPa', { hesap: `${en.q.ad}: köşedeki en büyük basınç, temel ve dolgu ağırlığı (${tr(en.q.W, 0)} kN) dahil, doğrusal dağılım` }));
    L.push(en.e.oran > 0.001 ? uyari(A + '13.2.6', 'Taban teması', `${en.e.ad}: tabanın %${tr((1 - en.e.oran) * 100, 0)}’ı zemine basıyor; basınç dağılımı çekmesiz çözüldü`) : bilgi(A + '13.2.6', 'Taban teması', 'Bütün birleşimlerde tabanın tamamı basınç altında'));
    if (en.Mx) {
      const yz = (k, n, c, dd, s, f) => `${en[k].ad}: kolon yüzünde; ${n}Ø${c}, d = ${tr(dd, 1)} cm, φ = ${tr(s.phi, 2)}${f > 1 ? `; düzgün yayılan kısa yön donatısı için 2β/(β+1) = ${tr(f, 2)} ile büyütüldü` : ''}`;
      L.push(dayanim(A + '13.2.7.1', 'Eğilme, x yönü', en.Mx.M, en.Mx.r, 'kNm', { hesap: yz('Mx', o.nx, g.cax, o.dx, sx, kx) }), dayanim(A + '13.2.7.1', 'Eğilme, y yönü', en.My.M, en.My.r, 'kNm', { hesap: yz('My', o.ny, g.cay, o.dy, sy, ky) }));
      L.push(enAz(A + '8.3.3.1', 'Çekme donatısı birim uzaması εt', Math.min(sx.et, sy.et) * 1e3, (m.ety + 0.003) * 1e3, '‰', { hesap: 'εty + 0,003' }));
      const kv = 'kolon yüzünden d uzakta; φVc = 0,75·0,66·ρw^⅓·√f\'c·b·d, λs = 1 (13.2.6.2)'; L.push(dayanim(A + '22.5.5.1', 'Kesme, x yönü', en.Vx.V, en.Vx.r, 'kN', { hesap: `${en.Vx.ad}: ${kv}` }), dayanim(A + '22.5.5.1', 'Kesme, y yönü', en.Vy.V, en.Vy.r, 'kN', { hesap: `${en.Vy.ad}: ${kv}` }));
      L.push(dayanim(A + '22.6.5.2', 'Zımbalama', en.Z.vu, en.Z.vr, 'MPa', { hesap: `${en.Z.ad}: vu = Vu/(bo·d) + Σγv·M·c/Jc, Vu = ${tr(en.Z.Vu, 0)} kN, bo = ${tr(en.Z.z.up / 10, 0)} cm, d = ${tr(d / 10, 1)} cm; φ·min(0,33; 0,17(1 + 2/β); 0,083(2 + αs·d/bo))·√f'c` }));
      const ab = asZimba(m, en.S.vuv, en.S.bo); if (ab) for (const [e, As, B, c] of [['x', Ax, By, cy], ['y', Ay, Bx, cx]]) { const bs = Math.min(B, c + 3 * h / 100); L.push(enAz(A + '8.6.1.2', `Zımbalama bölgesindeki donatı, ${e}`, As * bs / B, ab * bs * 1e3, 'mm²', { hesap: `${en.S.ad}: vuv = ${tr(en.S.vuv, 2)} > φ·0,17√f'c = ${tr(PHI_V * 0.17 * m.kfc, 2)} MPa; 5·vuv·bslab·bo/(φ·αs·fy), bslab = ${tr(bs * 100, 0)} cm` })); }
      // 22.8.3.2: A2, kolonun her yanından eşit x kadar taşan (düşey 1, yatay 2) ve temelin içinde kalan kesik piramidin tabanı
      const px = Math.max(0, Math.min(2 * h / 100, lx, ly)), k2 = Math.min(2, Math.sqrt((cx + 2 * px) * (cy + 2 * px) / (cx * cy))); L.push(dayanim(A + '22.8.3.2', 'Kolon altında ezilme', en.B.N, 0.65 * 0.85 * m.fck * cx * cy * k2 * 1e3, 'kN', { hesap: `${en.B.ad}: φ·0,85f'c·A1·√(A2/A1), √(A2/A1) = ${tr(k2, 2)}; kolon betonu daha yüksek dayanımlıysa kolon tarafını da denetleyin` }));
    }
    if (en.K) L.push(dayanim(zm, 'Yatay kayma', en.K.V, en.K.r, 'kN', { hesap: `${en.K.ad}: 0,85·(N + W)·tanδ; pasif direnç sayılmadı` }));
  } else if (!dev) L.push(eksik(A + '13.2.6', 'Taban basıncı, eğilme, kesme, zımbalama', 'Yük birleşimi girilmedi; dayanım denetlenmedi'));
  L.push(bilgi(A + '16.3.4.1', 'Kolon filizi', 'Kolon ile temel arasından geçen donatı en az 0,005Ag'), bilgi(A + '18.13.4', 'Bağ kirişi', 'SDC D, E ve F’de, E ve F sınıfı zemindeki tekil temeller bağ kirişiyle bağlanır'));
  return { liste: L, kapasite: P };
}
