/* Planda ve düşeyde düzensizlikler, perde payları, mod katkıları: üç boyutlu çözümden çıkan bina denetimleri.
   Kapsam: TBDY 2018 Tablo 3.6 ve 4.3.2.4 · ASCE 7-16 Tablo 12.3-1, 12.3-2 · EN 1998-1 4.2.3.2, 5.1.2 */
import { n0, tr, enAz, enCok, sart, bilgi, uyari } from '../bicim.js';
import { MADDE, RIJIT } from './veri.js';

const RAD = { kb: 'kolon eğilme', bb: 'kiriş eğilme', pe: 'perde eğilme', pk: 'perde kesme', pd: 'perde düzlem dışı' };

const yuv = v => Math.round(v * 1e3) / 1e3, TOL = 0.02, tekil = l => [...new Set(l.map(yuv))].sort((a, b) => a - b);

/* Dışbükey zarf ve dikdörtgenle kesişim alanı: girintinin zarf içinde kalan kısmı (EN 1998-1 4.2.3.2(3)) */
function zarf(P) { const p = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]), don = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), yar = l => { const s = []; for (const q of l) { while (s.length > 1 && don(s.at(-2), s.at(-1), q) <= 0) s.pop(); s.push(q); } s.pop(); return s; }; return [...yar(p), ...yar(p.reverse())]; }
const alanP = p => Math.abs(p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;
function kirpP(p, [x0, y0, x1, y1]) { for (const [e, s, d] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) { const o = [], ic = a => d * (a[e] - s) >= 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (ic(a)) o.push(a); if (ic(a) !== ic(b)) { const t = (s - a[e]) / (b[e] - a[e]); o.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); } }); p = o; if (!p.length) return 0; } return alanP(p); }

/* k katının döşemesi: boşluk ve girintiler. Kiriş ya da perdeyle çevrili, döşemesiz hücre boşluktur; dışarıyla bağlantılı döşemesiz hücre plan dışında kalır */
export function katPlan(B, k) {
  const ic = e => e.a <= k && k <= e.u, S = B.doseme.filter(ic).map(s => [Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.max(s.x1, s.x2), Math.max(s.y1, s.y2)]), cz = [...B.kiris, ...B.perde].filter(ic); if (!S.length) return null;
  const ux = tekil([...S.flatMap(s => [s[0], s[2]]), ...cz.flatMap(e => [e.x1, e.x2])]), uy = tekil([...S.flatMap(s => [s[1], s[3]]), ...cz.flatMap(e => [e.y1, e.y2])]), nx = ux.length - 1, ny = uy.length - 1, no = (i, j) => i * ny + j, A = (i, j) => (ux[i + 1] - ux[i]) * (uy[j + 1] - uy[j]);
  const dolu = new Uint8Array(nx * ny), dis = new Uint8Array(nx * ny); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (ux[i] + ux[i + 1]) / 2, y = (uy[j] + uy[j + 1]) / 2; if (S.some(s => x > s[0] && x < s[2] && y > s[1] && y < s[3])) dolu[no(i, j)] = 1; }
  const duv = (e, x, a, b) => cz.some(q => Math.abs(q[e + '1'] - x) < TOL && Math.abs(q[e + '2'] - x) < TOL && Math.min(q[e === 'x' ? 'y1' : 'x1'], q[e === 'x' ? 'y2' : 'x2']) < (a + b) / 2 && Math.max(q[e === 'x' ? 'y1' : 'x1'], q[e === 'x' ? 'y2' : 'x2']) > (a + b) / 2), yigin = [];
  const gir = (i, j, d) => { if (i < 0 || j < 0 || i >= nx || j >= ny || d || dolu[no(i, j)] || dis[no(i, j)]) return; dis[no(i, j)] = 1; yigin.push([i, j]); };
  for (let i = 0; i < nx; i++) { gir(i, 0, duv('y', uy[0], ux[i], ux[i + 1])); gir(i, ny - 1, duv('y', uy[ny], ux[i], ux[i + 1])); } for (let j = 0; j < ny; j++) { gir(0, j, duv('x', ux[0], uy[j], uy[j + 1])); gir(nx - 1, j, duv('x', ux[nx], uy[j], uy[j + 1])); }
  while (yigin.length) { const [i, j] = yigin.pop(); gir(i - 1, j, duv('x', ux[i], uy[j], uy[j + 1])); gir(i + 1, j, duv('x', ux[i + 1], uy[j], uy[j + 1])); gir(i, j - 1, duv('y', uy[j], ux[i], ux[i + 1])); gir(i, j + 1, duv('y', uy[j + 1], ux[i], ux[i + 1])); }
  let bos = 0, brut = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; const kose = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (!dis[no(i, j)]) { const a = A(i, j); brut += a; if (!dolu[no(i, j)]) bos += a; x0 = Math.min(x0, ux[i]); x1 = Math.max(x1, ux[i + 1]); y0 = Math.min(y0, uy[j]); y1 = Math.max(y1, uy[j + 1]); kose.push([ux[i], uy[j]], [ux[i + 1], uy[j]], [ux[i], uy[j + 1]], [ux[i + 1], uy[j + 1]]); }
  const Lx = x1 - x0, Ly = y1 - y0, H = zarf(kose), gor = new Uint8Array(nx * ny), girinti = [], icte = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && ux[i] >= x0 - 1e-6 && ux[i + 1] <= x1 + 1e-6 && uy[j] >= y0 - 1e-6 && uy[j + 1] <= y1 + 1e-6;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (!dis[no(i, j)] || gor[no(i, j)] || !icte(i, j)) continue; const q = [[i, j]], g = []; gor[no(i, j)] = 1; while (q.length) { const [a, b] = q.pop(); g.push([a, b]); for (const [c, d] of [[a - 1, b], [a + 1, b], [a, b - 1], [a, b + 1]]) if (icte(c, d) && dis[no(c, d)] && !gor[no(c, d)]) { gor[no(c, d)] = 1; q.push([c, d]); } }
    const a0 = Math.min(...g.map(c => ux[c[0]])), a1 = Math.max(...g.map(c => ux[c[0] + 1])), b0 = Math.min(...g.map(c => uy[c[1]])), b1 = Math.max(...g.map(c => uy[c[1] + 1])), sol = a0 < x0 + TOL, sag = a1 > x1 - TOL, alt = b0 < y0 + TOL, ust = b1 > y1 - TOL;
    // Köşe girintisinde girintinin iki boyutu; tek kenara açılan girintide derinlik ve yanındaki kolun genişliği
    const dx = (sol || sag) && !(alt || ust) ? a1 - a0 : (alt || ust) && !(sol || sag) ? Math.max(a0 - x0, x1 - a1) : a1 - a0, dy = (alt || ust) && !(sol || sag) ? b1 - b0 : (sol || sag) && !(alt || ust) ? Math.max(b0 - y0, y1 - b1) : b1 - b0;
    girinti.push({ x: dx / Lx, y: dy / Ly, alan: g.reduce((t, [a, b]) => t + kirpP(H, [ux[a], uy[b], ux[a + 1], uy[b + 1]]), 0) / brut });
  }
  return { k, Lx, Ly, brut, bos: bos / brut, girinti };
}

/* Modelden bağımsız düzensizlikler: A2, A3, B1, B3 ve düşey deprem gerektiren elemanlar */
export function duzenBul(B, G) {
  const kat = B.kat.map((_, k) => katPlan(B, k)).filter(Boolean), Ae = ['x', 'y'].map(d => G.kat.map(({ Kk, Pk }) => Kk.reduce((t, c) => t + c.bx * c.by, 0) + Pk.filter(w => Math.abs(d === 'x' ? w.c : w.s) > 0.94).reduce((t, w) => t + w.t * w.Lg, 0)));
  const b1 = Ae.map(l => { let en = null; for (let i = 0; i < l.length - 1; i++) { const v = l[i] / l[i + 1]; if (!en || v < en.v) en = { v, k: i }; } return en; }), B1 = { x: b1[0], y: b1[1] }, eB = [b1[0], b1[1]].filter(Boolean).reduce((a, q) => Math.min(a, q.v), Infinity);
  const sap = G.K.filter(c => c.saplama).map(c => { const k = c.a - 1, o = G.kat[k].kirisler.find(o => { const q = o.r.iz(c.x, c.y); return Math.abs(q.n) < o.r.bw / 2 + TOL && q.t > -TOL && q.t < o.r.L + TOL; }); return { p: c.p, k: c.a, konsol: !!o && o.m.some(m => m.tur === 'bos') }; });
  const uzun = [...new Set(G.kat.flatMap(({ kirisler, k }) => kirisler.filter(o => o.m.some(m => m.tur === 'bos') ? o.r.L >= 5 : o.r.L >= 20).map(o => `${o.r.p} (${B.kat[k].ad})`)))], sur = G.K.some(c => c.a > 0 && !c.altD && !c.saplama && !c.perdeUstu) || G.K.some(c => c.u < G.N - 1);
  return { kat, B1, rk: eB < 0.8 - 1e-9 ? Math.max(0.6, eB) * 1.25 : 1, enB: eB, sap, uzun, kesik: sur };
}

const Y2 = [['x', 'X'], ['y', 'Y']], yz = v => tr(100 * v, 1);
/* Çözümden sonraki denetim satırları. s: binaCoz sonucu, dz: duzenBul, h: depremYon sonucu */
export function binaSatir(s, dz, h) {
  const L = [], { B, dep, kod } = s, ad = k => B.kat[k] ? B.kat[k].ad : '', en = (l, f) => l.length ? l.reduce((a, q) => f(q) > f(a) ? q : a) : null, ek = (q, y) => `${q}, ${y} yönü`;
  const G = s.denge.G, d = Object.values(s.denge).reduce((t, q) => Math.max(t, Math.abs(q.R - q.Wm) / Math.max(1, q.Wm)), 0);
  L.push(sart('Statik denge', 'Düşey yük ile mesnet tepkisi', d < 1e-3, `G: yük ${tr(G.Wm, 0)} kN, kolon ve perde altlarındaki tepki ${tr(G.R, 0)} kN`));
  const rj = RIJIT[kod], fk = Object.keys(rj).filter(k => k !== 'n' && k !== 'nc' && Math.abs(n0(B.ayar[k]) - rj[k]) > 1e-6), nk = n0(B.ayar.n), md = { tr: 'TBDY 4.5.9.2', aci: 'ASCE 7 12.7.2', ec: 'EN 1998-1 3.2.4' }[kod];
  if (fk.length) L.push(uyari(MADDE[kod], 'Etkin kesit çarpanları', `Girilen çarpanlar yönetmelik tablosundan farklı: ${fk.map(k => `${RAD[k]} ${tr(n0(B.ayar[k]), 2)} (tablo ${tr(rj[k], 2)})`).join(', ')}`));
  L.push((nk < rj.n - 1e-6 ? uyari : bilgi)(md, 'Deprem ağırlığı', `w = G + ${tr(nk, 2)}·Q${kod === 'tr' ? ' + 0,30·S' : kod === 'ec' ? `, çatıda G + ${tr(n0(B.ayar.nc), 2)}·Q` : ''}; toplam ${tr(s.kutle.reduce((t, k) => t + k.w, 0), 0)} kN${nk < rj.n - 1e-6 ? `. Konutta hareketli yük katkısı en az ${tr(rj.n, 2)}` : ''}`));
  if (s.dur) for (const [y, Y] of Y2) { const q = en(s.dur[y].map((v, k) => ({ v, k })), a => a.v), ok = q.v <= 0.05; L.push(bilgi(kod === 'aci' ? 'ACI 318-19 6.6.4.3' : 'TS 500 7.6.2.1', ek('Yanal ötelenme', Y), `${kod === 'aci' ? 'Q = ΣPu·Δo/(Vus·ℓc)' : 'φ = 1,5·Δi·Σ(Nd/ℓ)/Vf'} = ${tr(q.v, 3)} ${ok ? '≤' : '>'} 0,05 (${ad(q.k)}): ${ok ? 'önlenmiş sayıldı, kolonlarda k ≤ 1' : 'önlenmemiş; kolonlarda k > 1 ve kat çarpanı βs gerekir'}`)); }
  const bos = en(dz.kat, q => q.bos), gr = dz.kat.flatMap(q => q.girinti.map(g => ({ ...g, k: q.k }))), a3 = en(gr, g => Math.min(g.x, g.y)), mxy = g => Math.min(g.x, g.y);
  if (kod === 'tr') {
    if (bos) L.push(bos.bos <= 1 / 3 ? enCok('TBDY Tablo 3.6', `A2 döşeme boşluğu, ${ad(bos.k)}`, 100 * bos.bos, 100 / 3, '%', { hesap: 'Kiriş ve perdelerle çevrili döşemesiz alan / kat brüt alanı' }) : uyari('TBDY 3.6.2.2', `A2 döşeme boşluğu, ${ad(bos.k)}`, `Boşluk oranı %${yz(bos.bos)} > %33,3: döşeme levha ya da kabuk elemanla modellenmeli (4.5.6.2). Buradaki çözüm rijit diyafram kabul eder, bu bina için yeterli değildir`));
    L.push(a3 && mxy(a3) > 0.2 ? uyari('TBDY 3.6.2.2', `A3 planda çıkıntı, ${ad(a3.k)}`, `Çıkıntı plan boyutlarının %${yz(a3.x)} ve %${yz(a3.y)} kadarı, ikisi de > %20: döşeme levha ya da kabuk elemanla modellenmeli (4.5.6.2). Buradaki çözüm rijit diyafram kabul eder, bu bina için yeterli değildir`) : enCok('TBDY Tablo 3.6', 'A3 planda çıkıntı', a3 ? 100 * mxy(a3) : 0, 20, '%', { hesap: a3 ? `Girinti köşesinden ölçülen iki boyutun küçüğü, ${ad(a3.k)}` : 'Planda girinti yok' }));
    if (dz.B1.x) for (const [y, Y] of Y2) { const q = dz.B1[y], e = { hesap: `ΣAe(${ad(q.k)}) / ΣAe(${ad(q.k + 1)}); kolonlar ve bu yöndeki perdeler. Dolgu duvar alanları girilmediği için katılmadı` }, a = ek('B1 zayıf kat ηci', Y); L.push(q.v >= 0.8 ? enAz('TBDY Tablo 3.6', a, q.v, 0.8, '', e) : q.v >= 0.6 ? uyari('TBDY 3.6.2.3', a, `ηci = ${tr(q.v, 2)} < 0,80 (${ad(q.k)}): R iki yönde de 1,25·ηci ile çarpıldı`) : enAz('TBDY 3.6.2.3', a, q.v, 0.6, '', e)); }
    for (const c of dz.sap) L.push(c.konsol ? sart('TBDY 3.6.2.4(a)', `B3 konsola oturan kolon ${c.p}`, false, `${ad(c.k)}: kolonun konsol kirişe oturmasına izin verilmez`) : uyari('TBDY 3.6.2.4(b)', `B3 kirişe oturan kolon ${c.p}`, `${ad(c.k)}: düşey deprem hesabı 4.4.3.1’e göre yapılmalı; buradaki birleşimler yalnız 4.4.3.2’deki (2/3)·SDS·G etkisini içerir`));
    if (dz.uzun.length) L.push(uyari('TBDY 4.4.3.1', 'Düşey deprem etkisi', `Açıklığı 20 m’yi bulan kiriş ya da 5 m’yi bulan konsol: ${dz.uzun.slice(0, 6).join(', ')}. Düşey deprem için ayrı hesap gerekir`));
  } else if (kod === 'aci') {
    if (bos) L.push(bos.bos <= 0.5 ? enCok('ASCE 7 Tablo 12.3-1', `Diyafram boşluğu (3), ${ad(bos.k)}`, 100 * bos.bos, 50, '%', { hesap: 'Kiriş ve perdelerle çevrili döşemesiz alan / kat brüt alanı' }) : uyari('ASCE 7 12.3.1', `Diyafram boşluğu (3), ${ad(bos.k)}`, `%${yz(bos.bos)} > %50: diyafram rijit sayılamaz, buradaki çözüm yeterli değildir`));
    L.push(a3 && mxy(a3) > 0.15 ? uyari('ASCE 7 12.3.1.2', `Girintili köşe (2), ${ad(a3.k)}`, `Çıkıntı plan boyutlarının %${yz(a3.x)} ve %${yz(a3.y)} kadarı, ikisi de > %15: planda düzensiz binada betonarme döşeme kendiliğinden rijit sayılmaz; diyaframı 12.3.1.3’e göre denetleyin`) : enCok('ASCE 7 Tablo 12.3-1', 'Girintili köşe (2)', a3 ? 100 * mxy(a3) : 0, 15, '%', { hesap: a3 ? `Girinti köşesinden ölçülen iki boyutun küçüğü, ${ad(a3.k)}` : 'Planda girinti yok' }));
    for (const c of dz.sap) L.push(uyari('ASCE 7 12.3.3.3', `Kirişe oturan kolon ${c.p}`, `${ad(c.k)}: düşey düzensizlik (4). SDC B–F’de taşıyan kiriş ve kolonlar Ω0’lı birleşimle boyutlandırılır; bu aktarılan kuvvetlere eklenmedi`));
  } else {
    const q = dz.kat.map(p => ({ k: p.k, v: Math.max(p.Lx, p.Ly) / Math.min(p.Lx, p.Ly) })), lm = en(q, p => p.v), ga = en(gr, g => g.alan), du = (ok, r) => ok ? r : { ...r, durum: 'uyari' };
    if (lm) L.push(du(lm.v <= 4, enCok('EN 1998-1 4.2.3.2(5)', `Plan narinliği λ, ${ad(lm.k)}`, lm.v, 4, '', { hesap: 'Lmax/Lmin; aşılırsa bina planda düzensiz sayılır' })));
    L.push(du(!ga || ga.alan <= 0.05, enCok('EN 1998-1 4.2.3.2(3)', ga ? `Girinti alanı, ${ad(ga.k)}` : 'Girinti alanı', ga ? 100 * ga.alan : 0, 5, '%', { hesap: ga ? 'Dışbükey zarf ile kat çevresi arasındaki en büyük tek alan / kat alanı; aşılırsa bina planda düzensiz sayılır' : 'Planda girinti yok' })));
    if (bos && bos.bos > 1 / 3) L.push(uyari('EN 1998-1 4.3.1(4)', `Döşeme boşluğu, ${ad(bos.k)}`, `Kat alanının %${yz(bos.bos)} kadarı boş: rijit diyafram kabulünü gösterin`));
    for (const c of dz.sap) L.push(uyari('EN 1998-1 4.2.3.3(2)', `Kirişe oturan kolon ${c.p}`, `${ad(c.k)}: yatay yük sistemi temele kadar sürmüyor, bina düşeyde düzensiz`));
  }
  if (!dep || dep.hata) return L;
  // Burulma yarıçapı ve dışmerkezlik
  if (dep.bur) for (const [y, Y] of Y2) { const q = dep.bur[y], a = en(q, t => t.e / Math.max(0.01, t.r)), b = en(q, t => t.ls / Math.max(0.01, t.r)); if (kod === 'ec') { L.push({ ...enCok('EN 1998-1 4.2.3.2(6)', ek(`Dışmerkezlik eo, ${ad(a.k)}`, Y), a.e, 0.3 * a.r, 'm', { hesap: `eo ≤ 0,30·r, r = ${tr(a.r, 2)} m; rijitlik merkezi kat kuvvetleri altındaki dönmeden` }), ...(a.e <= 0.3 * a.r ? {} : { durum: 'uyari' }) }, { ...enAz('EN 1998-1 4.2.3.2(6)', ek(`Burulma yarıçapı r, ${ad(b.k)}`, Y), b.r, b.ls, 'm', { hesap: 'r ≥ ls; sağlanmazsa sistem burulmaya esnektir (5.2.2.1(4))' }), ...(b.r >= b.ls || s.sis === 'B1' ? {} : { durum: 'uygunsuz', metin: 'Burulmaya esnek sistem: davranış katsayısını bu sisteme göre seçin' }) }); } else L.push(bilgi('Rijitlik merkezi', ek('Dışmerkezlik', Y), `En büyük ${tr(a.e, 2)} m (${ad(a.k)}), burulma yarıçapı ${tr(a.r, 2)} m, kütle dönme yarıçapı ${tr(a.ls, 2)} m`)); }
  for (const [y, Y] of Y2) {
    const [M, Mo] = dep.pay[y], [Vp, V] = dep.payV[y]; if (!(Mo > 0)) continue; const yok = !dep.perdeVar[y], ts = kod === 'tr' ? 'TBDY Tablo 4.1' : kod === 'aci' ? 'ASCE 7 Tablo 12.2-1' : 'EN 1998-1 5.1.2', cer = dep.sis && dep.sis[y] === 'cerceve', mf = dep.sis && dep.sis[y] === 'mafsalli';
    if (yok && !cer && !mf && dep.sis) { L.push(sart(ts, ek('Taşıyıcı sistem', Y), false, 'Bu yönde perde yok, seçilen sistem ise perdeli. Deprem sayfasında çerçeve sistemini seçin')); continue; }
    if (yok) { if (kod !== 'tr') L.push(bilgi(ts, ek('Perde payı', Y), 'Bu yönde perde yok; çerçeve sistemi')); continue; }
    if (cer && kod !== 'ec') L.push(sart(ts, ek('Taşıyıcı sistem', Y), false, `Perdeler devrilme momentinin %${yz(M / Mo)} kadarını alıyor, seçilen sistem ise perdesiz çerçeve. Deprem sayfasında perdeli sistemi seçin`));
    if (kod === 'tr') { if (h && !(dep.sis && dep.sis[y] === 'birlikte')) L.push(bilgi('TBDY 4.3.4.8', ek('Perdelerin devrilme momenti', Y), `ΣMDEV = ${tr(M, 0)} kNm, Mo = ${tr(Mo, 0)} kNm, oran %${yz(M / Mo)}; bağ kirişli perdelerde c·NV katkısı katılmadı (4.5.4.3)`)); }
    else if (kod === 'aci') { const c = Math.max(0, 1 - Vp / V); L.push(dep.sis && dep.sis[y] === 'ikili' ? (c >= 0.25 ? bilgi : uyari)('ASCE 7 12.2.5.1', ek('İkili sistem', Y), `Bu çözümde çerçevelerin taban kesmesindeki payı %${yz(c)}. Çerçevelerin tasarım kuvvetlerinin en az %25’ini tek başına taşıyabildiği ayrıca gösterilmeli`) : bilgi('ASCE 7 12.2', ek('Perde payı', Y), `Taban kesmesinin %${yz(Vp / V)}, devrilme momentinin %${yz(M / Mo)} kadarı perdelerde`)); }
    else { const p = Vp / V, t = p > 0.65 ? 'perde sistemi' : p >= 0.5 ? 'perde eşdeğeri ikili sistem' : p >= 0.35 ? 'çerçeve eşdeğeri ikili sistem' : 'çerçeve sistemi', uy = !s.sis || s.sis === 'B1' || s.sis === 'S1' || (p >= 0.5) === (s.sis[0] === 'P'); L.push((uy ? bilgi : uyari)('EN 1998-1 5.1.2', ek('Perde payı', Y), `Perdeler taban kesmesinin %${yz(p)} kadarını alıyor: ${t}${uy ? '' : '. Seçilen taşıyıcı sistem bununla uyuşmuyor'}`)); }
  }
  const tx = s.mod.reduce((t, m) => t + m.mx, 0), nM = dep.nMod || s.mod.length, kx = s.mod.slice(0, nM).reduce((t, m) => t + m.mx, 0), ky = s.mod.slice(0, nM).reduce((t, m) => t + m.my, 0);
  if (dep.modal && tx) { const [md, sn] = kod === 'tr' ? ['TBDY 4.8.1.2', 95] : kod === 'aci' ? ['ASCE 7 12.9.1.1', 90] : ['EN 1998-1 4.3.3.3.1(3)', 90]; for (const [v, Y] of [[kx, 'X'], [ky, 'Y']]) L.push(enAz(md, ek('Etkin kütle katkısı', Y), 100 * v, sn, '%', { hesap: `${nM} mod hesaba katıldı` }));
    for (const [y, Y] of Y2) { const Vt = dep['V' + y], be = dep.beta[y]; L.push(bilgi(kod === 'tr' ? 'TBDY 4.8.4.1' : kod === 'aci' ? 'ASCE 7 12.9.1.4.1' : 'EN 1998-1 4.3.3.3', ek('Modal taban kesmesi', Y), kod === 'ec' ? `Vmod = ${tr(dep.Vmod[y], 0)} kN; eşdeğer yük yönteminin Fb değeri ${tr(Vt, 0)} kN` : `Vmod = ${tr(dep.Vmod[y], 0)} kN, eşdeğer V = ${tr(Vt, 0)} kN${kod === 'tr' ? `, γE = ${tr(dep.gammaE, 2)}` : ''}; kuvvetler β = ${tr(be, 3)} ile çarpıldı`)); } }
  return L;
}
