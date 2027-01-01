/* Tekil temel: EN 1992-1-1 9.8.2, 6.1, 6.2.2, 6.4, 6.7; zemin EN 1997-1 6.5, EN 1998-5 5.4 */
import { malzeme, alan, kenet, n0, tr } from '../tipler/ortak.js';
import { mrPlak, tabanBasinci, konsol } from '../tipler/plak.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari, eksik, adli } from '../bicim.js';
import { E2, E8, dcl, asMin, vrdc } from './ortak.js';
import { zimbaEc } from './zimba.js';

export const zimbaYaz = (z, d) => `kolon yüzünden a = ${tr(z.a / d, 1)}d: VEd,red = ${tr(z.V, 0)} kN, u = ${tr(z.u / 10, 0)} cm, β = ${tr(z.be, 2)}, d = ${tr(d / 10, 1)} cm`;
export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], Bx = n0(g.Bx) / 100, By = n0(g.By) / 100, h = n0(g.h), cx = n0(g.cx) / 100, cy = n0(g.cy) / 100, lx = (Bx - cx) / 2, ly = (By - cy) / 2, dx = o.dx * 10, dy = o.dy * 10, d = (dx + dy) / 2, Z5 = 'EN 1998-5 5.4.1.1', Z7 = 'EN 1997-1 6.5';
  L.push(enAz(E2 + '3.1.2', 'Beton sınıfı', m.fck, 12, 'MPa'), enAz(E2 + '4.4.1.3(4)', 'Net beton örtüsü (zeminle temas)', n0(g.pp) * 10, 40, 'mm', { hesap: 'Grobeton üstüne döküm', not: 'Doğrudan zemine dökülüyorsa 75 mm' }), enAz(E2 + '9.8.2.1(1)', 'Donatı çapı', Math.min(n0(g.cax), n0(g.cay)), 8, 'mm'));
  const Ax = o.nx * alan(n0(g.cax)), Ay = o.ny * alan(n0(g.cay)), sm = Math.min(20 * h, 250), P = { satir: [] }, mnx = asMin(m, By * 1e3, dx), mny = asMin(m, Bx * 1e3, dy), hm = { hesap: 'max(0,26·fctm/fyk; 0,0013)·b·d' }, hs = { hesap: 'En büyük moment bölgesi: min(2h; 250) mm' };
  L.push(enAz(E2 + '9.2.1.1(1)', 'Donatı, x', Ax, mnx, 'mm²', hm), enAz(E2 + '9.2.1.1(1)', 'Donatı, y', Ay, mny, 'mm²', hm), enCok(E2 + '9.3.1.1(3)', 'Donatı aralığı, x', n0(g.sax) * 10, sm, 'mm', hs), enCok(E2 + '9.3.1.1(3)', 'Donatı aralığı, y', n0(g.say) * 10, sm, 'mm', hs));
  const yk = adli(g.yukler).filter(y => n0(y.N) > 0), wG = 25 * h / 100 * Bx * By + n0(g.gz) * Math.max(0, n0(g.Df) - h) / 100 * (Bx * By - cx * cy), en = {}; let dev = null;
  const al = (k, oran, v) => { if (!en[k] || oran > en[k].oran) en[k] = { oran, ...v }; }, rx = mrPlak(m, Ax, By * 1e3, dx), ry = mrPlak(m, Ay, Bx * 1e3, dy), vx = vrdc(m, By * 1e3, dx, { Asl: Ax }), vy = vrdc(m, Bx * 1e3, dy, { Asl: Ay }), ro = Math.sqrt(Ax / (By * 1e3 * dx) * Ay / (Bx * 1e3 * dy));
  for (const y of yk) {
    const W = (n0(y.kg) || 1) * wG, N = n0(y.N), Mx = Math.abs(n0(y.Mx)) + Math.abs(n0(y.Vx)) * h / 100, My = Math.abs(n0(y.My)) + Math.abs(n0(y.Vy)) * h / 100, t = tabanBasinci(Bx, By, N + W, Mx, My), ze = y.tur !== 'kesit', ke = y.tur !== 'zemin';
    if (t.devrilme) { dev = y.ad; continue; }
    const w = W / (Bx * By), ex = Mx / (N + W), ey = My / (N + W); P.satir.push({ ad: y.ad, qmax: t.qmax, qmin: t.qmin, temas: t.temas, kose: t.kose }); al('e', Math.max(ex / Bx, ey / By), { ad: y.ad, t, ex, ey });
    if (ze) { const A = (Bx - 2 * ex) * (By - 2 * ey), q = (N + W) / A; al('q', q / (n0(g.qt) || 1e-9), { ad: y.ad, t, q, A, W }); const Vt = Math.hypot(n0(y.Vx), n0(y.Vy)), R = (N + W) * n0(g.tan) / 1.25; if (Vt) al('K', Vt / R, { ad: y.ad, V: Vt, r: R }); }
    if (!ke) continue;
    const kx = konsol(t, Bx, By, 'x', cx / 2, w), ky = konsol(t, Bx, By, 'y', cy / 2, w); al('Mx', kx.M / rx.Mr, { ad: y.ad, M: kx.M, r: rx.Mr }); al('My', ky.M / ry.Mr, { ad: y.ad, M: ky.M, r: ry.Mr });
    const Vx = konsol(t, Bx, By, 'x', cx / 2 + dx / 1e3, w).V, Vy = konsol(t, Bx, By, 'y', cy / 2 + dy / 1e3, w).V; al('Vx', Vx / vx, { ad: y.ad, V: Vx, r: vx }); al('Vy', Vy / vy, { ad: y.ad, V: Vy, r: vy });
    const qo = a => { const A = (cx + 2 * a) * (cy + 2 * a); return Math.max(0, t.ortada(cx + 2 * a, cy + 2 * a) / A - w); }, z = zimbaEc(m, { c1: cx * 1e3, c2: cy * 1e3, d, N, M1: Mx, M2: My, ro, aMax: Math.min(lx, ly) * 1e3, tepki: (a, q) => qo(a / 1e3) * q.A / 1e6 });
    if (z.en) al('Z', z.en.v / z.en.r, { ad: y.ad, z: z.en, V: z.en.v * z.en.u * d / 1e3, r: z.en.r * z.en.u * d / 1e3 }); al('Z0', z.v0 / z.vMax, { ad: y.ad, z }); al('B', N, { ad: y.ad, N });
    // 9.8.2.2: temel kenarından x = h/2 uzaktaki eğik çatlakta çekme; Fs = R·ze/zi
    for (const [yy, l, c, B, As, dd, cap, b] of [['x', lx, cx, By, Ax, dx, n0(g.cax), Bx], ['y', ly, cy, Bx, Ay, dy, n0(g.cay), By]]) { const x = h / 200, R = Math.max(0, yy === 'x' ? konsol(t, Bx, By, 'x', b / 2 - x, w).V : konsol(t, Bx, By, 'y', b / 2 - x, w).V), F = R * (l - x / 2 + 0.15 * c) / (0.9 * dd / 1e3), s = F * 1e3 / As; al('A' + yy, s, { ad: y.ad, s, F, cap, x }); }
  }
  if (dev) L.push(sart(Z7 + '.4', 'Devrilme', false, `${dev}: bileşke kuvvet temel tabanının dışına çıkıyor`));
  if (en.q || en.Mx) {
    P.enKotu = { ...en, q: en.q || { oran: 0, t: { qmax: 0 } } };
    if (!en.q) L.push(eksik(Z7 + '.2', 'Taban basıncı', 'Zemin denetimi için yük birleşimi yok; taban basıncı denetlenmedi'));
    else if (!n0(g.qt)) L.push(eksik(Z7 + '.2', 'Taban basıncı', 'Zemin dayanımı girilmedi; taban basıncı denetlenmedi'));
    else L.push(dayanim(Z7 + '.2', 'Taban basıncı', en.q.q, n0(g.qt), 'kPa', { hesap: `${en.q.ad}: (N + W)/A′, etkili alan A′ = (B − 2eB)(L − 2eL) = ${tr(en.q.A, 2)} m², W = ${tr(en.q.W, 0)} kN` }));
    L.push((en.e.oran > 1 / 3 ? uyari : bilgi)(Z7 + '.4', 'Dışmerkezlik', `${en.e.ad}: e/B = ${tr(en.e.oran, 2)}${en.e.oran > 1 / 3 ? ' > 1/3; özel önlem ve ayrıntılı zemin hesabı gerekir' : ' ≤ 1/3'}; tabanın %${tr(en.e.t.temas * 100, 0)}’ı basınç altında`));
    if (en.Mx) {
      const yz = (k, n, c, dd) => ({ hesap: `${en[k].ad}: kolon yüzünde; ${n}Ø${c}, d = ${tr(dd, 1)} cm` });
      L.push(dayanim(E2 + '9.8.2.1', 'Eğilme, x yönü', en.Mx.M, en.Mx.r, 'kNm', yz('Mx', o.nx, g.cax, o.dx)), dayanim(E2 + '9.8.2.1', 'Eğilme, y yönü', en.My.M, en.My.r, 'kNm', yz('My', o.ny, g.cay, o.dy)));
      const kv = { hesap: 'Kolon yüzünden d uzakta; VRd,c = CRd,c·k·(100ρl·fck)^⅓·b·d ≥ vmin·b·d' }; L.push(dayanim(E2 + '6.2.2', 'Kesme, x yönü', en.Vx.V, en.Vx.r, 'kN', kv), dayanim(E2 + '6.2.2', 'Kesme, y yönü', en.Vy.V, en.Vy.r, 'kN', kv));
      if (en.Z) L.push(dayanim(E2 + '6.4.4(2)', 'Zımbalama', en.Z.z.v, en.Z.z.r, 'MPa', { hesap: `${en.Z.ad}: ${zimbaYaz(en.Z.z, d)}; vRd = vRd,c·2d/a` })); else L.push(bilgi(E2 + '6.4.4(2)', 'Zımbalama', 'Temel kenarı kolon yüzünden 0,5d’den yakın; zımbalama çevresi oluşmaz'));
      L.push(dayanim(E2 + '6.4.5(3)', 'Kolon yüzünde zımbalama üst sınırı', en.Z0.z.v0, en.Z0.z.vMax, 'MPa', { hesap: `${en.Z0.ad}: β·VEd/(u0·d) ≤ 0,4·ν·fcd` }));
      for (const [yy, l] of [['x', lx], ['y', ly]]) { const q = en['A' + yy], c = q.cap, lb = kenet(c, ayar), a1 = o.gn > 0 && Math.min(n0(g['sa' + yy]) * 5, n0(g.pp) * 10) > 3 * c ? 0.7 : 1; L.push(enAz(E2 + '9.8.2.2', `Temel kenarında kenetlenme, ${yy}`, q.x * 100 - n0(g.pp) + o.gn, Math.max(a1 * lb * Math.min(1, q.s / m.fyd), 0.3 * lb, c, 10), 'cm', { hesap: `x = h/2’de Fs = R·ze/zi = ${tr(q.F, 0)} kN, σs = ${tr(q.s, 0)} MPa; ${a1 < 1 ? 'α1 = 0,7 (gönye)' : 'α1 = 1'}` })); }
      const k2 = Math.min(3, Math.sqrt(Math.min(3 * cx, cx + h / 100, Bx) * Math.min(3 * cy, cy + h / 100, By) / (cx * cy))); L.push(dayanim(E2 + '6.7', 'Kolon altında ezilme', en.B.N, m.fcd * cx * cy * k2 * 1e3, 'kN', { hesap: `${en.B.ad}: Ac0·fcd·√(Ac1/Ac0) ≤ 3fcd·Ac0, √(Ac1/Ac0) = ${tr(k2, 2)}; kolon betonu daha yüksek dayanımlıysa kolon tarafını da denetleyin` }));
    }
    if (en.K) L.push(dayanim(Z5, 'Yatay kayma', en.K.V, en.K.r, 'kN', { hesap: `${en.K.ad}: (N + W)·tanδ/γM, γM = 1,25; pasif direnç sayılmadı` }));
  } else if (!dev) L.push(eksik(E2 + '9.8.2', 'Taban basıncı, eğilme, kesme, zımbalama', 'Yük birleşimi girilmedi; dayanım denetlenmedi'));
  L.push(bilgi(E2 + '7.3', 'Çatlak genişliği', 'Temelde çatlak genişliği ayrıca hesaplanmadı; saldırgan zeminde wk denetimi gerekir'));
  if (!dcl(ayar)) L.push(bilgi(E8 + '4.4.2.6', 'Temel etkileri', 'Kolon etkileri kapasite tasarımından ya da 1,4 kat artırılmış deprem etkisinden (γRd·Ω) alınır; birleşimleri buna göre girin'));
  return { liste: L, kapasite: P };
}
