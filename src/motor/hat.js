/* Sürekli kiriş (kiriş hattı): açıklıklar boyunca doğrusal elastik çözüm, hareketli yük düzenlemesi, moment ve kesme zarfı.
     TS 500 6.3.3, 6.3.5–6.3.7, 6.3.9 · ACI 318-19 6.4.2, 9.4.2.1 · EN 1992-1-1 5.1.3, 5.3.2.2
   Yöntem: mesnet dönmeleri bilinmeyen alınır (rijitlik yöntemi); mesnetler çökmez, kolonlar uzak uçlarında ankastre yaylardır.
   Birimler m, kN, kNm. Moment alt lif çekmede artı; kesme kesitin solundaki parçada yukarı artı. */
import { n0, tr } from './bicim.js';
import { kod } from './kural.js';
import { malzeme } from './malzeme.js';
import { kesitI } from './sehim.js';
import { birlesimListe, birlesimAyar, yalinAlan, yalinSatir } from './birlesim.js';
import { hesapla } from './eleman.js';

/* ---------- Bir açıklığın yükleri: seg [a, b, wa, wb] doğrusal yayılı, nok [a, P] tekil ---------- */
const GX = [-Math.sqrt(0.6), 0, Math.sqrt(0.6)], GW = [5 / 9, 8 / 9, 5 / 9];
// ∫ w(s)·f(s) ds, parça üzerinde; üç noktalı Gauss beşinci dereceye kadar tam sonuç verir
const segI = ([a, b, wa, wb], f, x0 = a, x1 = b) => { const p = Math.max(a, x0), q = Math.min(b, x1); if (q <= p) return 0; const o = (p + q) / 2, r = (q - p) / 2; let t = 0; for (let i = 0; i < 3; i++) { const s = o + r * GX[i]; t += GW[i] * (wa + (wb - wa) * (s - a) / (b - a)) * f(s); } return t * r; };
const topla = (y, f, x0 = -Infinity, x1 = Infinity, uc = false) => y.seg.reduce((t, s) => t + segI(s, f, x0, x1), 0) + y.nok.reduce((t, [a, P]) => t + (a > x0 && (uc ? a <= x1 : a < x1) ? P * f(a) : 0), 0);

/* ac: [{ L, EI }], mes: [{ k, bos }] (k: kNm/rad, 0 mafsal, Infinity ankastre; bos: serbest uç), yuk: her açıklık için { seg, nok }.
   Dönen: ic(j, x, sag) → { M, V }, R mesnet tepkileri, kol kolonlara giren moment */
export function cozum(ac, mes, yuk) {
  const n = ac.length, sol = mes[0].bos, sag = mes[n].bos, m = ac.map(() => [0, 0]), A = Array.from({ length: n + 1 }, () => Array(n + 2).fill(0));
  const kons = j => j === 0 && sol || j === n - 1 && sag;
  ac.forEach(({ L, EI }, j) => {
    const y = yuk[j];
    if (kons(j)) { if (j === 0 && sol) m[j][1] = -topla(y, s => L - s); else m[j][0] = -topla(y, s => s); return; }
    const k = EI / L, a = topla(y, x => x * (L - x) ** 2) / L ** 2, b = topla(y, x => x * x * (L - x)) / L ** 2; m[j] = [-a, -b];
    A[j][j] += 4 * k; A[j][j + 1] += 2 * k; A[j + 1][j] += 2 * k; A[j + 1][j + 1] += 4 * k; A[j][n + 1] -= a; A[j + 1][n + 1] += b;
  });
  // Konsol ucun momenti komşu mesnede dış moment olarak gelir
  if (sol) A[1][n + 1] += -m[0][1]; if (sag) A[n - 1][n + 1] -= -m[n - 1][0];
  mes.forEach((q, i) => { if (q.bos || q.k === Infinity) { A[i] = A[i].map(() => 0); A[i][i] = 1; } else A[i][i] += q.k || 0; });
  const t = gauss(A);
  ac.forEach(({ L, EI }, j) => { if (kons(j)) return; const k = EI / L; m[j][0] += -(4 * k * t[j] + 2 * k * t[j + 1]); m[j][1] += 2 * k * t[j] + 4 * k * t[j + 1]; });
  // Basit kiriş tepkileri + uç momentlerinin kesmesi
  const V0 = ac.map(({ L }, j) => { const y = yuk[j]; if (j === 0 && sol) return 0; if (j === n - 1 && sag) return topla(y, () => 1); return topla(y, s => L - s) / L + (m[j][1] - m[j][0]) / L; });
  const ic = (j, x, sagda = false) => { const y = yuk[j], M0 = m[j][0]; return { V: V0[j] - topla(y, () => 1, -Infinity, x, sagda), M: M0 + V0[j] * x - topla(y, s => x - s, -Infinity, x, true) }; };
  const R = mes.map((q, i) => q.bos ? 0 : (i < n ? V0[i] : 0) - (i > 0 ? ic(i - 1, ac[i - 1].L, true).V : 0));
  return { m, ic, R, t, kol: mes.map((q, i) => q.bos ? 0 : (i < n ? -m[i][0] : 0) + (i > 0 ? m[i - 1][1] : 0)) };
}
function gauss(A) {
  const n = A.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-9) throw new Error('oynak'); [A[i], A[p]] = [A[p], A[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c]; } }
  const x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x;
}

/* ---------- Proje verisi ---------- */
export const YUK_TUR = [['d', 'Döşemeden (üçgen ya da trapez)'], ['p', 'Tekil'], ['k', 'Bir bölümde yayılı']];
export const MES_TUR = [['kolon', 'Kolona bağlı'], ['mafsal', 'Dönebilir (duvar, kiriş)'], ['ankastre', 'Dönmez'], ['bos', 'Boşta (konsol ucu)']];
export const DUZEN = [['tam', 'Her kesit için en elverişsiz açıklıklar'], ['kod', 'Birer atlayarak ve yan yana iki açıklık'], ['hepsi', 'Bütün açıklıklar yüklü']];
export const yukBos = (t = 'd') => ({ t, a: '', b: '', yan: 2, g: '', q: '' });
export const acBos = () => ({ el: '', L: 5, b: 30, h: 50, g: 20, q: 8, yuk: [] });
export const mesBos = (t = 'kolon') => ({ t, w: 40, ab: 40, ah: 40, aL: 3, ub: 40, uh: 40, uL: 3 });
export const HAT = { id: '', ad: '', duzen: 'kod', duzelt: true, oz: true, psi: 'A', ac: [{ ...acBos(), yuk: [yukBos()] }], mes: [mesBos()] };
export const hatBos = (y, n = 2) => ({ ...HAT, duzen: y === 'tr' ? 'tam' : 'kod', ac: Array.from({ length: n }, acBos), mes: Array.from({ length: n + 1 }, () => mesBos()) });
/* Projedeki kirişlerden hat: açıklık, kesit ve mesnet derinliği kirişten; yük varsa sehim bölümündeki G ve Q */
export function hatKiris(D, idler) {
  const l = idler.map(id => D.elemanlar.find(e => e.id === id)).filter(e => e && e.tip === 'kiris'), n = l.length, H = hatBos(kod(D.ayar), n), kat = n0(D.deprem.katlar?.[0]?.h) || 3;
  l.forEach((e, j) => { H.ac[j] = { ...acBos(), el: e.id, L: '', b: '', h: '', g: n0(e.g.sg) > 0 ? n0(e.g.sg) : 20, q: n0(e.g.sg) > 0 ? n0(e.g.sq) : 8 }; });
  if (l.some(e => n0(e.g.sg) > 0)) H.oz = false; // sehim bölümündeki G öz ağırlığı içerir
  H.mes = Array.from({ length: n + 1 }, (_, i) => { const s = l[i], o = l[i - 1], w = n0(s ? s.g.ms : o.g.md), b = n0((s || o).g.bkol), ken = i === 0 ? l[0].g.sol : i === n ? l[n - 1].g.sag : 'orta', m = { ...mesBos(ken === 'kiris' ? 'mafsal' : 'kolon'), w: o && s ? Math.max(w, n0(o.g.md)) : w }; return { ...m, ab: b, ah: m.w, aL: kat, ub: b, uh: m.w, uL: kat }; });
  return H;
}

/* Açıklığın kesiti ve boyu: bağlı kirişten ya da hattın kendi alanlarından. b tabla genişliği, cm */
export function acKesit(D, a) {
  const e = a.el && D.elemanlar.find(x => x.id === a.el && x.tip === 'kiris'); if (!e) return { L: n0(a.L), bw: n0(a.b), h: n0(a.h), b: n0(a.b), hf: 0 };
  const g = e.g, h = hesapla(e, D.ayar, D.elemanlar), b = h.u?.ozet?.bT || n0(g.bw), Lk = (n0(g.ln) + (n0(g.ms) + n0(g.md)) / 2) / 100; return { e, L: n0(a.L) || Lk, Lk, bw: n0(g.bw), h: n0(g.h), b, hf: b > n0(g.bw) ? n0(g.hf) : 0, tabla: g.tabla !== 'yok' ? n0(g.hf) : 0 };
}
const BIRIM = 25; // betonarme birim ağırlığı, kN/m³
export const ozAg = k => k.bw / 100 * (k.h - (k.tabla || 0)) / 100 * BIRIM;
/* Açıklığın bir yük türündeki (g ya da q) dağılımı */
export function yukDag(a, k, L, oz = 0) {
  const seg = [], nok = [], w = n0(a[k]) + (k === 'g' ? oz : 0); if (w) seg.push([0, L, w, w]);
  for (const y of a.yuk || []) {
    const v = n0(y[k]); if (!v) continue;
    if (y.t === 'p') nok.push([Math.min(L, Math.max(0, n0(y.a))), v]);
    else if (y.t === 'k') { const p = Math.max(0, n0(y.a)), q = Math.min(L, n0(y.b) || L); if (q > p) seg.push([p, q, v, v]); }
    else { const r = Math.min(L, n0(y.b) || L) / 2, t = v * r * (+y.yan === 1 ? 1 : 2); seg.push([0, r, 0, t]); if (L - 2 * r > 1e-9) seg.push([r, L - r, t, t]); seg.push([L - r, L, t, 0]); } // 45° dağılım
  }
  return { seg, nok };
}
const BOS = { seg: [], nok: [] }, yayK = (E, b, h, L) => b > 0 && h > 0 && L > 0 ? 4 * E * (b / 100) * (h / 100) ** 3 / 12 / L : 0;

/* Hareketli yük düzenleri: açıklık kümeleri. tam: kümeler yerine her kesitte yalnız artıran açıklıklar */
export const duzenler = n => { const h = Array.from({ length: n }, (_, i) => i), l = [h, h.filter(i => i % 2 === 0), h.filter(i => i % 2), ...h.slice(1).map(i => [i - 1, i])].filter(x => x.length); return l.filter((x, i) => l.findIndex(y => y.join() === x.join()) === i); };

/* ---------- Hattın çözümü ---------- */
export function hatCoz(hat, D) {
  const kk = kod(D.ayar), m = malzeme(D.ayar), E = m.Ec * 1000, n = hat.ac.length, hata = s => ({ hata: s }), uyari = [];
  if (!n) return hata('Açıklık yok'); if (hat.mes.length !== n + 1) return hata('Mesnet sayısı açıklık sayısından bir fazla olmalı');
  const K = hat.ac.map(a => acKesit(D, a)), mt = hat.mes.map((q, i) => q.t === 'bos' && i && i < n ? 'mafsal' : q.t);
  for (let j = 0; j < n; j++) { if (!(K[j].L > 0.2)) return hata(`${j + 1}. açıklığın boyu girilmemiş`); if (!(K[j].bw > 0 && K[j].h > 0)) return hata(`${j + 1}. açıklığın kesiti girilmemiş`); }
  const ac = K.map(k => ({ L: k.L, EI: E * kesitI({ b: k.b * 10, bw: k.bw * 10, hf: k.hf * 10, h: k.h * 10, d: k.h * 9, As: 1 }, 1).Ic / 1e12 }));
  const mes = hat.mes.map((q, i) => mt[i] === 'bos' ? { k: 0, bos: true } : { k: mt[i] === 'ankastre' ? Infinity : mt[i] === 'kolon' ? yayK(E, n0(q.ab), n0(q.ah), n0(q.aL)) + yayK(E, n0(q.ub), n0(q.uh), n0(q.uL)) : 0 });
  const yG = hat.ac.map((a, j) => yukDag(a, 'g', K[j].L, hat.oz ? ozAg(K[j]) : 0)), yQ = hat.ac.map((a, j) => yukDag(a, 'q', K[j].L));
  let G, Q; try { G = cozum(ac, mes, yG); Q = yQ.map((y, i) => cozum(ac, mes, yQ.map((z, j) => j === i ? z : BOS))); } catch { return hata('Sistem oynak: en az iki mesnet ya da dönmeyen bir mesnet gerekli'); }
  const bir = birlesimListe(D.ayar, ['G', 'Q'], {}), D_ = hat.duzen === 'kod' ? duzenler(n) : hat.duzen === 'hepsi' ? [hat.ac.map((_, i) => i)] : null;
  // Doğrusal büyüklüğün zarfı. f: bir yük durumunun değeri → [en büyük, en küçük]; kat: [γG, γQ] listesi
  const qz = d => D_ ? D_.reduce(([a, b], s) => { const t = s.reduce((x, i) => x + d[i], 0); return [Math.max(a, t), Math.min(b, t)]; }, [-Infinity, Infinity]) : [d.reduce((t, x) => t + Math.max(0, x), 0), d.reduce((t, x) => t + Math.min(0, x), 0)];
  const zarf = (f, kat = bir) => { const g = f(G), [a, b] = qz(Q.map(f)); return kat.reduce(([x, y], { k }) => [Math.max(x, k.G * g + (k.Q || 0) * a), Math.min(y, k.G * g + (k.Q || 0) * b)], [-Infinity, Infinity]); };
  const genis = i => n0(hat.mes[i].w) / 100, uctaMafsal = i => (i === 0 || i === n) && mes[i].k === 0;
  // Mesnet momentinin tasarım kesiti: TS 500 Denk. 6.15 (V·a/3), ACI 9.4.2.1 (mesnet yüzü), EC2 5.3.2.2 (yüz ya da F·t/8)
  const mesM = (j, sag) => { const i = j + sag, L = ac[j].L, w = hat.duzelt ? genis(i) : 0, x = sag ? L : 0, c = Math.min(w / 2, L / 2); if (uctaMafsal(i)) return () => 0;
    if (kk === 'tr') return q => { const s = q.ic(j, x, !sag); return s.M + (sag ? -1 : 1) * s.V * w / 3; };
    if (kk === 'ec' && mt[i] === 'mafsal') return q => q.ic(j, x).M + q.R[i] * w / 8;
    return q => q.ic(j, kk === 'aci' && mt[i] === 'mafsal' ? x : sag ? L - c : c).M; };
  const acik = ac.map(({ L }, j) => {
    const X = [...new Set([...Array.from({ length: 121 }, (_, i) => i * L / 120), ...[...yG[j].nok, ...yQ[j].nok].flatMap(([a]) => [a, a - 1e-7, a + 1e-7])].filter(x => x >= 0 && x <= L))].sort((a, b) => a - b);
    const z = X.map(x => { const [Mp, Mn] = zarf(q => q.ic(j, x).M), [Vp, Vn] = zarf(q => q.ic(j, x, x === 0).V); return { x, Mp, Mn, Vp, Vn }; });
    const kons = mes[j].bos ? 1 : mes[j + 1].bos ? 2 : 0, c0 = Math.min(genis(j) / 2, L / 2), c1 = Math.min(genis(j + 1) / 2, L / 2), e = z.reduce((a, b) => b.Mp > a.Mp ? b : a), y = [0, 1].map(s => mes[j + s].bos ? null : mesM(j, s));
    const uc = y.map((f, s) => { if (!f) return { M: 0, Mp: 0, V: 0, Me: 0, g: 0, q: 0 }; const [a, b] = zarf(f), F = q => q.ic(j, s ? L - c1 : c0, !s).V, [p, r] = zarf(F), [ea, eb] = zarf(q => q.ic(j, s ? L : 0).M); let M = Math.max(0, -b);
      // EC2 5.3.2.2(3): yüzdeki moment, ankastre uç momentinin 0,65 katından küçük alınmaz
      let alt = 0; if (kk === 'ec' && hat.duzelt && mt[j + s] !== 'mafsal' && !kons && M > 0) { const A = q => { const d = q === G ? yG[j] : q === Q[j] ? yQ[j] : BOS; return topla(d, x => s ? x * x * (L - x) : x * (L - x) ** 2) / L ** 2; }; alt = 0.65 * zarf(A)[0]; M = Math.min(Math.max(M, alt), Math.max(0, -eb)); }
      return { M, Mp: Math.max(0, a), V: Math.max(Math.abs(p), Math.abs(r)), Me: Math.max(0, -eb), Mep: Math.max(0, ea), alt: alt && M <= alt + 1e-9 ? alt : 0, g: f(G), q: qz(Q.map(f))[1], vg: Math.abs(F(G)), vq: Math.max(...qz(Q.map(F)).map(Math.abs)) }; });
    // Hizmet momentleri: açıklıkta en büyük momentin kesiti, aynı düzenin mesnet momentleri
    const fx = q => q.ic(j, e.x).M, dq = Q.map(fx), kume = D_ ? D_.reduce((a, b) => b.reduce((t, i) => t + dq[i], 0) > a.reduce((t, i) => t + dq[i], 0) + 1e-9 ? b : a) : dq.map((_, i) => i).filter(i => dq[i] > 0), ort = f => -[0, 1].reduce((t, s) => t + (mes[j + s].bos ? 0 : f(j, s)), 0) / 2;
    const bas = d => { const A = topla(d, s => L - s) / L, B = topla(d, s => s) / L; let M = 0; for (const x of X) M = Math.max(M, A * x - topla(d, s => x - s, -Infinity, x, true)); return { V: 2 * Math.max(A, B) / L, M: 8 * M / L ** 2 }; }, bg = bas(yG[j]), bq = bas(yQ[j]), orta = zarf(q => q.ic(j, L / 2).M)[1];
    return { ad: K[j].e ? K[j].e.ad : `${j + 1}. açıklık`, el: K[j].e?.id || '', L, K: K[j], kons, X: z, Mac: Math.max(0, e.Mp), xac: e.x, Mort: Math.max(0, -orta), sol: uc[0], sag: uc[1], g: n0(hat.ac[j].g) + (hat.oz ? ozAg(K[j]) : 0), oz: hat.oz ? ozAg(K[j]) : 0, yG: yG[j], yQ: yQ[j],
      hz: { MgA: fx(G), MqA: kume.reduce((t, i) => t + dq[i], 0), MgM: ort((a, s) => G.m[a][s]), MqM: ort((a, s) => kume.reduce((t, i) => t + Q[i].m[a][s], 0)), sg: bg.M, sq: bq.M, vg: bg.V, vq: bq.V } };
  });
  K.forEach((k, j) => { if (k.e && n0(hat.ac[j].L) > 0 && Math.abs(k.L - k.Lk) > 0.02) uyari.push(`${k.e.ad}: hattaki açıklık ${tr(k.L, 2)} m, kirişin ölçülerinden gelen ${tr(k.Lk, 2)} m`); });
  acik.forEach(a => { if (!a.kons && a.Mort > 0.5) uyari.push(`${a.ad}: açıklık ortasında üst lifte çekme çıkıyor (${tr(a.Mort, 1)} kNm); üstteki sürekli donatı bunu karşılamalı`); });
  const mesnet = hat.mes.map((q, i) => { const [p, r] = zarf(c => c.R[i]), [s, t] = zarf(c => c.kol[i]), [qp, qn] = qz(Q.map(c => c.R[i])); const K_ = (b, h, L) => n0(b) > 0 && n0(h) > 0 && n0(L) > 0; return { bos: !!mes[i].bos, t: mt[i], alt: K_(q.ab, q.ah, q.aL), ust: K_(q.ub, q.uh, q.uL), R: p, Rn: r, G: G.R[i], Q: qp, Qn: qn, Mk: mes[i].k ? Math.max(Math.abs(s), Math.abs(t)) : 0 }; });
  mesnet.forEach((q, i) => { if (!q.bos && q.Rn < -0.05) uyari.push(`${i + 1}. mesnette yukarı çekme çıkıyor (${tr(-q.Rn, 1)} kN): kiriş mesnede tutturulmalı`); });
  return { acik, mes: mesnet, bir, uyari, kk, G, Q, top: acik.reduce((t, a, j) => t + topla(yG[j], () => 1), 0) };
}

/* ---------- Kirişlere yazılacak kuvvetler ----------
   G ve Q satırları elemanın yalın yüklerine girer; oradaki kar, rüzgâr ve deprem satırları korunur ve birlikte birleştirilir.
   buyuk: bugünkü değerden küçük olan değer yazılmaz */
export function hatYaz(hat, D, c, buyuk = {}) {
  const r1 = x => Math.round(x * 10) / 10, aO = birlesimAyar(D), SDS = n0(aO.SDS), psi2 = { A: 0.3, C: 0.6, E: 0.8 }[hat.psi] ?? 0.3;
  return c.acik.filter(a => a.el && !a.kons).map(a => {
    const el = D.elemanlar.find(e => e.id === a.el), eski = el.yalin || [], T = t => { const s = eski.filter(r => r.tur === t).reduce((x, r) => x + n0(r.T), 0); return s ? { T: s } : {}; }, V = a.sol.V >= a.sag.V ? a.sol : a.sag, h = a.hz;
    const yalin = [{ ad: 'G', tur: 'G', Msol: r1(a.sol.g), Mac: r1(h.MgA), Msag: r1(a.sag.g), V: r1(V.vg), ...T('G') }, { ad: 'Q', tur: 'Q', Msol: r1(a.sol.q), Mac: r1(h.MqA), Msag: r1(a.sag.q), V: r1(V.vq), ...T('Q') }, ...eski.filter(r => r.tur && r.tur !== 'G' && r.tur !== 'Q')];
    const dolu = yalin.filter(r => ['Msol', 'Mac', 'Msag', 'V', 'T'].some(k => n0(r[k]))), turler = Object.fromEntries(dolu.map((r, i) => [r.ad + '|' + i, r.tur])), l = birlesimListe(D.ayar, dolu.map(r => r.tur), { ...aO, psi: hat.psi });
    const g = { ...yalinAlan('kiris', yalinSatir('kiris', dolu), turler, l, new Set(Object.keys(turler).filter(k => /^E/.test(turler[k])))).g };
    g.Msolp = Math.max(n0(g.Msolp), r1(a.sol.Mp)); g.Msagp = Math.max(n0(g.Msagp), r1(a.sag.Mp)); g.Msol = Math.max(n0(g.Msol), r1(a.sol.M)); g.Msag = Math.max(n0(g.Msag), r1(a.sag.M));
    g.pd = r1(c.kk === 'aci' ? (1.2 + 0.2 * SDS) * h.vg + h.vq : c.kk === 'ec' ? h.vg + psi2 * h.vq : (1 + 0.2 * SDS) * h.vg + h.vq);
    const E = eski.some(r => /^E/.test(r.tur)), o = el.g, kucuk = []; if (buyuk[a.el]) for (const k of ['Msol', 'Msolp', 'Mac', 'Msag', 'Msagp', 'Vd', 'pd']) if (n0(o[k]) > n0(g[k])) { g[k] = o[k]; kucuk.push(k); }
    Object.assign(g, { sg: r1(h.sg), sq: r1(h.sq), MgA: r1(h.MgA), MqA: r1(h.MqA), MgM: r1(h.MgM), MqM: r1(h.MqM), Mg1: r1(Math.max(0, -a.sol.g)), Mq1: r1(Math.max(0, -a.sol.q)), Mg2: r1(Math.max(0, -a.sag.g)), Mq2: r1(Math.max(0, -a.sag.q)) });
    return { id: a.el, ad: el.ad, yalin, g, E, kucuk, once: o };
  });
}
/* Aynı kirişi iki açıklıkta kullanan hat: benzer kirişlerde en büyük değer alınır */
export function hatBirlik(l) {
  const m = new Map(); for (const r of l) { const e = m.get(r.id); if (!e) { m.set(r.id, { ...r, g: { ...r.g }, kez: 1 }); continue; } e.kez++; if (n0(r.g.MgA) + n0(r.g.MqA) > n0(e.g.MgA) + n0(e.g.MqA)) for (const k of ['sg', 'sq', 'MgA', 'MqA', 'MgM', 'MqM']) e.g[k] = r.g[k]; for (const k of ['Msol', 'Msolp', 'Mac', 'Msag', 'Msagp', 'Vd', 'pd', 'Mg1', 'Mq1', 'Mg2', 'Mq2']) e.g[k] = Math.max(n0(e.g[k]), n0(r.g[k])); e.yalin = e.yalin.map((y, i) => i > 1 ? y : { ...y, Msol: Math.min(n0(y.Msol), n0(r.yalin[i].Msol)), Msag: Math.min(n0(y.Msag), n0(r.yalin[i].Msag)), Mac: Math.max(n0(y.Mac), n0(r.yalin[i].Mac)), V: Math.max(n0(y.V), n0(r.yalin[i].V)) }); }
  return [...m.values()];
}
export const hatMadde = kk => kk === 'tr' ? 'TS 500 6.3.3, 6.3.5, 6.3.7, 6.3.9' : kk === 'aci' ? 'ACI 318-19 6.4.2, 9.4.2.1' : 'EN 1992-1-1 5.1.3, 5.3.2.2';
/* Silinen kirişin açıklığı kendi ölçüleriyle kalır */
export const hatAyir = (D, id) => (D.hatlar || []).map(h => h.ac.some(a => a.el === id) ? { ...h, ac: h.ac.map(a => { if (a.el !== id) return a; const k = acKesit(D, a); return { ...a, el: '', L: Math.round(k.L * 1000) / 1000, b: k.bw, h: k.h }; }) } : h);
/* Projede birbirini izleyen kirişler: ortak mesnede 'orta' ile bağlananlar bir hattır. Hatta girmiş olanlar yeniden önerilmez */
export function hatOner(D) {
  const l = [], var_ = new Set((D.hatlar || []).flatMap(h => h.ac.map(a => a.el))); let o = null;
  for (const e of D.elemanlar) { if (e.tip !== 'kiris') continue; if (var_.has(e.id)) { o = null; continue; } if (o && o.at(-1).g.sag === 'orta' && e.g.sol === 'orta') o.push(e); else l.push(o = [e]); }
  return l;
}
/* Bir x kesitindeki yük şiddeti (çizim için) */
export const siddet = (y, x) => y.seg.reduce((t, [a, b, p, q]) => t + (x >= a && x <= b && b > a ? p + (q - p) * (x - a) / (b - a) : 0), 0);
