/* Çözümden elemanlara: kuvvetler yönetmeliğin birleşimleriyle toplanır, plandaki her poz ve kat grubu için eleman formunun alanlarına çevrilir.
   Depremsiz birleşimler brüt, depremliler etkin kesit rijitlikli modelin düşey yük sonuçlarını kullanır (TBDY 4.5.8.3). */
import { n0, tr } from '../bicim.js';
import { kod } from '../kural.js';
import { onEk } from '../adlar.js';
import { depremYon } from '../sismik.js';
import { birlesimAyar, birlesimListe, isaretli, PSI } from '../birlesim.js';
import { malzeme } from '../malzeme.js';
import { gruplar } from './veri.js';
import { geometri } from './geometri.js';

const mut = Math.abs, yv = x => Math.round(x * 10) / 10, cm = x => Math.round(x * 1000) / 10, enB = (l, f) => l.reduce((a, b) => f(b) > f(a) ? b : a);
/* Birleşimlerin açılımı: [{ ad, E, d: [[v, cN, cA, cB, sp]] }]. Değer = Σ c·v; tepki spektrumunda Σ c·|v|, işaretler N, a çifti ve b çifti için ayrı ayrı denenir.
   kat: [x, y] deprem etkisini büyüten çarpan (dayanım fazlalığı D gibi) */
export function kombinasyonlar(D, s, { kat = [1, 1], yalnizE = false } = {}) {
  const a = birlesimAyar(D), n = n0(s.B.ayar.n), H = s.hal, var_ = ['G', ...(H.Q ? ['Q'] : []), ...(H.S ? ['S'] : []), ...(H.Wx || H.Wy ? ['W'] : []), ...(s.dep && s.dep.haller ? ['Ex', 'Ey'] : [])], psi = kod(D.ayar) === 'ec' ? Object.keys(PSI).find(k => PSI[k][3] >= n - 1e-6) || 'E' : 'A';
  const son = [], hal = (t, E) => E && H[t + '*'] ? H[t + '*'].v : H[t].v;
  for (const b of birlesimListe(D.ayar, var_, { ...a, psi })) {
    if (yalnizE && !b.E) continue; const sta = ['G', 'Q', 'S'].filter(t => b.k[t]).map(t => [hal(t, b.E), b.k[t], b.k[t], b.k[t], false]), sec = (t, l) => b.k[t] ? l.filter(k => H[k]).map(k => [t, k]) : [null], h = s.dep && s.dep.haller;
    for (const ex of sec('Ex', h ? h.x : [])) for (const ey of sec('Ey', h ? h.y : [])) for (const w of sec('W', ['Wx', 'Wy'])) {
      const et = [ex, ey, w].filter(Boolean); if (!et.length) { son.push({ ad: b.ad, E: b.E, k: b.k, d: sta }); continue; }
      const sp = et.some(([, k]) => H[k].sp), c = et.map(([t]) => b.k[t] * (t === 'Ex' ? kat[0] : t === 'Ey' ? kat[1] : 1)), ek = ' [' + et.map(x => x[1]).join(', ') + ']';
      for (let i = 0; i < (sp ? 8 : 2 ** et.length); i++) { const q = [0, 1, 2].map(j => i >> j & 1 ? -1 : 1); son.push(sp ? { ad: `${b.ad}${ek} (${['N', 'M3', 'M2'].map((x, j) => x + (q[j] > 0 ? '+' : '−')).join(' ')})`, E: b.E, k: b.k, d: [...sta, ...et.map(([, k], j) => [H[k].v, c[j] * q[0], c[j] * q[1], c[j] * q[2], true])] } : { ad: isaretli(b.ad, et.map(x => x[0]), q) + ek, E: b.E, k: b.k, d: [...sta, ...et.map(([, k], j) => [H[k].v, c[j] * q[j], c[j] * q[j], c[j] * q[j], false])] }); }
    }
  }
  return son;
}
/* Birleşimde bir sayının değeri; yon: 0 eksenel, 1 a çifti, 2 b çifti */
const deg = (b, yer, yon) => { let t = 0; for (const q of b.d) t += q[1 + yon] * (q[4] ? mut(q[0][yer]) : q[0][yer]); return t; };

/* Belirleyici satırlar: etkileşim yüzeyine dik olabilecek her doğrultuda en uzaktaki nokta. nok: satırın ölçeklenmiş koordinatları */
function sec(l, nok, yonler, pay = 0.004) {
  const P = l.map(nok), al = []; for (const y of yonler) { const d = typeof y === 'function' ? y : p => { let t = 0; for (let i = 0; i < y.length; i++) t += y[i] * p[i]; return t; }; let en = -Infinity, k = -1; for (let i = 0; i < P.length; i++) { const v = d(P[i]); if (v > en) { en = v; k = i; } } if (k >= 0 && !al.some(i => d(P[i]) >= en - pay * 0.1)) al.push(k); }
  return al.sort((a, b) => a - b).map(i => l[i]);
}
const EG = [0, -0.3, -0.7, -1.3, -2.2, -3.5, 0.15, 0.4, 0.8, 1.5, 2.5], ACI = Array.from({ length: 7 }, (_, i) => i * Math.PI / 12), TUR = Array.from({ length: 16 }, (_, i) => i * Math.PI / 8);
// Kolon: [N, Mb, Mh, Vb, Vh]; perde: [N, M, V]; kollu perde: [N, Mx, My, |Vx|, |Vy|]. Kesme ve yatay derz dayanımı küçük eksenel kuvvette azalır; küçük momentli çekme satırı bindirme boyunu belirler (TS 500 9.2.5)
const YONLER = {
  kolon: [[1, 0, 0, 0, 0], [-1, 0, 0, 0, 0], ...EG.flatMap(n => ACI.map(a => [n, Math.cos(a), Math.sin(a), 0, 0])), ...[0, -0.1, -0.5].flatMap(n => [[n, 0, 0, 1, 0], [n, 0, 0, 0, 1]])],
  perde: [[1, 0, 0], [-1, 0, 0], ...EG.map(n => [n, 1, 0]), ...[0, -0.1, -0.5, -1.5, -4, -9].map(n => [n, 0, 1]), [-2.5, -1, 0]],
  kperde: [[1, 0, 0, 0, 0], [-1, 0, 0, 0, 0], ...EG.flatMap(n => TUR.map(a => [n, Math.cos(a), Math.sin(a), 0, 0])), ...[0, -0.1, -0.5, -2, -5, -10].flatMap(n => [[n, 0, 0, 1, 0], [n, 0, 0, 0, 1]]), p => -3 * p[0] - Math.max(mut(p[1]), mut(p[2]))]
};
const ALAN = { kolon: ['N', 'Mb', 'Mh', 'Vb', 'Vh'], perde: ['N', 'M', 'V'], kperde: ['N', 'Mx', 'My', 'Vx', 'Vy'] };
/* Satırları deprem içeren ve içermeyen diye ayırıp seçer. olcek: [N, M1, M2, V1, V2] kesitin taşıma gücü mertebesinde */
export const belirleyici = (tip, l, olcek) => [false, true].flatMap(E => { const q = l.filter(r => !!r.E === E); return q.length ? sec(q, r => ALAN[tip].map((k, i) => r[k] / olcek[i]), YONLER[tip]) : []; });

/* Aks adı: kolon “3B”, çizgi eleman “1–3/A” */
export function yerAdi(B, x1, y1, x2, y2) {
  const bul = (l, u) => { const q = l.filter(a => mut(a.u - u) < 0.3); return q.length ? enB(q, a => -mut(a.u - u)).ad : tr(u, 2); }; if (x2 === undefined) return bul(B.x, x1) + bul(B.y, y1);
  const a = [bul(B.x, x1), bul(B.x, x2)], b = [bul(B.y, y1), bul(B.y, y2)]; return `${a[0] === a[1] ? a[0] : a.join('–')}/${b[0] === b[1] ? b[0] : b.join('–')}`;
}
const katAra = (B, l) => l.length > 1 ? `${B.kat[l[0]].ad}–${B.kat[l.at(-1)].ad}` : B.kat[l[0]].ad;

/* Birbirine değen perdelerin tek parça kesiti: { sekil, Lg, bg, Lk, Lk2, bk, ex, ey } ya da null. ex gövde, ey kol doğrultusu (plan eksenlerinde) */
export function kolluKesit(kol) {
  const uc = w => [[w.nok[0][0], w.nok[0][1]], [w.nok.at(-1)[0], w.nok.at(-1)[1]]], U = kol.map(uc), es = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05, dik = (a, b) => mut(a.c * b.c + a.s * b.s) < 0.05, n = kol.length, t = (a, b) => mut(a - b) < 0.006;
  const ortak = (i, j) => { for (const a of [0, 1]) for (const b of [0, 1]) if (es(U[i][a], U[j][b])) return [a, b]; return null; }, ort = (i, j, a) => { const p = U[i][a], q = kol[j].nok; return q.slice(1, -1).some(r => es(p, r)) && mut(Math.hypot(p[0] - q[0][0], p[1] - q[0][1]) - Math.hypot(p[0] - q.at(-1)[0], p[1] - q.at(-1)[1])) < 0.1; };
  const bir = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, L = i => kol[i].Lg, T = i => kol[i].t, yaz = (sekil, g, k, ex, ey, Lk, Lk2) => ({ sekil, Lg: cm(L(g) + (sekil === 'L' || sekil === 'T' ? T(k) / 2 : T(k))), bg: cm(T(g)), Lk: cm(Lk), Lk2: Lk2 === undefined || t(Lk, Lk2) ? '' : cm(Lk2), bk: cm(T(k)), ex, ey });
  if (n === 2 && dik(...kol)) {
    const c = ortak(0, 1); if (c) { let [g, k] = [0, 1], ex = bir(U[0][c[0]], U[0][1 - c[0]]), ey = bir(U[1][c[1]], U[1][1 - c[1]]); if (ex[0] * ey[1] - ex[1] * ey[0] < 0) { [g, k] = [1, 0]; [ex, ey] = [ey, ex]; } return yaz('L', g, k, ex, ey, L(k) + T(g) / 2); }
    for (const [g, k] of [[0, 1], [1, 0]]) for (const a of [0, 1]) if (ort(g, k, a)) { const ex = bir(U[g][a], U[g][1 - a]); return yaz('T', g, k, ex, [-ex[1], ex[0]], L(k)); }
  }
  if (n === 3) for (let g = 0; g < 3; g++) {
    const [i, j] = [0, 1, 2].filter(q => q !== g); if (!dik(kol[g], kol[i]) || !dik(kol[g], kol[j]) || !t(T(i), T(j))) continue; const a = ortak(g, i), b = ortak(g, j);
    if (a && b && a[0] !== b[0]) { const e1 = bir(U[i][a[1]], U[i][1 - a[1]]), e2 = bir(U[j][b[1]], U[j][1 - b[1]]); if (e1[0] * e2[0] + e1[1] * e2[1] < 0.9) continue; let ex = bir(U[g][a[0]], U[g][b[0]]), [p, q] = [i, j]; if (ex[0] * e1[1] - ex[1] * e1[0] < 0) { ex = ex.map(v => -v); [p, q] = [j, i]; } return yaz('U', g, p, ex, e1, L(p) + T(g) / 2, L(q) + T(g) / 2); }
    for (const [p, q] of [[i, j], [j, i]]) if (ort(g, p, 0) && ort(g, q, 1)) { const ex = bir(U[g][0], U[g][1]); return yaz('I', g, p, ex, [-ex[1], ex[0]], L(p), L(q)); }
  }
  if (n === 4) { const g = enB([0, 1, 2, 3], L), e = [0, 1, 2, 3].find(q => q !== g && mut(kol[q].c * kol[g].c + kol[q].s * kol[g].s) > 0.99), [i, j] = [0, 1, 2, 3].filter(q => q !== g && q !== e); if (e !== undefined && ortak(g, i) && ortak(g, j) && ortak(e, i) && ortak(e, j) && t(T(g), T(e)) && t(T(i), T(j)) && t(L(i), L(j)) && t(L(g), L(e))) { const a = ortak(g, i), ex = bir(U[g][a[0]], U[g][1 - a[0]]), ey = bir(U[i][a[1]], U[i][1 - a[1]]); return yaz('kutu', g, i, ex, ey, L(i) + T(g)); } }
  return null;
}

/* Kritik yüksekliğin üstünde tasarım momenti: taban ve tepe momentlerini birleştiren doğruya paralel (TBDY 7.6.6.1, EN 1998-1 5.4.2.4(5)) */
const zarfM = (M0, Mt, z, Hcr, Hw) => z <= Hcr + 1e-6 ? M0 : M0 - (M0 - Mt) * (z - Hcr) / Hw;

/* Plandaki her poz ve kat grubu için: { ad, tip, grup, katlar, adet, el, g, fark, uyari, yeni: {imalat, …} }. s: binaCoz sonucu */
export function aktarimHazirla(D, s, { hepsi = false } = {}) {
  const bel = hepsi ? (_, l) => l : belirleyici;
  const { B, Dz } = s, G = geometri(B), kd = kod(D.ayar), m = malzeme(D.ayar), K = kombinasyonlar(D, s), Kg = K.filter(b => !b.E), uyari = [], sun = D.ayar.suneklik || 'yuksek', dep = s.dep && !s.dep.hata, h = dep ? depremYon(s.dep.veri, D.ayar) : null, Dk = h && h.y ? [h.x, h.y].map(q => kd === 'tr' ? n0(q.D) || 1 : kd === 'aci' ? n0(q.s && q.s.O) || 1 : 1) : [1, 1];
  // Kapasiteyle tasarımda kesmenin üst sınırı: TBDY D·E (perdede 1,2D; boşluklu perdede 1,4D), ACI 318 sınırlı düktil çerçevede Ω0·E ve 2·E
  const ust = { kolon: kd === 'tr' ? Dk : kd === 'aci' && sun === 'sinirli' ? Dk : null, kiris: kd === 'tr' ? Dk : kd === 'aci' && sun === 'sinirli' ? [2, 2] : null, perde: kd === 'tr' ? Dk.map(d => 1.2 * d) : null }, Ku = {}; const KU = (t, c = 1) => ust[t] && dep ? Ku[t + c] ||= kombinasyonlar(D, s, { kat: ust[t].map(d => d * c), yalnizE: true }) : null;
  const dur = s.dur, adEs = x => String(x).toLocaleLowerCase('tr').replace(/\s/g, ''), bulEl = (tip, ad) => D.elemanlar.find(e => e.tip === tip && adEs(e.ad) === adEs(ad)) || null, ix = (l, e) => { const o = new Map(); l.forEach(q => o.set(q.k + '|' + q.no, q)); return o; }, kolM = ix(Dz.kolon), kirM = ix(Dz.kiris), perM = ix(Dz.perde), GR = gruplar(B), grupAd = new Map(); for (const q of GR) for (const [k, no] of q.uyeler) grupAd.set(k + '|' + no, q.ad);
  const no = (l, n) => l.find(e => e.no === n), son = [], sayac = { top: 0, sec: 0 };
  const koy = (q, tip, g, o = {}) => { const el = bulEl(tip, q.ad); son.push({ ad: q.ad, tip, p: q.p, grup: q.grup, katlar: q.katlar, adet: o.adet ?? q.uyeler.length, el: el ? el.id : '', g, yeni: o.yeni || {}, uyari: o.uyari || [], sec: o.sec ?? true, alt: o.alt || '', taban: o.taban || '', nerede: o.nerede || {}, uye: tip === 'temel' ? [] : q.uyeler.flatMap(x => Array.isArray(x) ? [`${tip}|${x[0]}|${x[1]}`] : x.g.nolar.map(n => `perde|${x.g.k}|${n}`)) }); return son.at(-1); };
  const hEs = (l, ad, u) => { const a = Math.min(...l), b = Math.max(...l); if (b - a > 0.02 * b + 0.5) u.push(`${ad}: ${tr(a, 0)}–${tr(b, 0)} cm; en elverişsizi alındı, istenirse ayrı poz verin`); };

  for (const q of GR.filter(q => q.tip === 'kolon')) {
    const b = n0(q.poz.b), hh = n0(q.poz.h), Ac = b * hh / 1e4, fc = m.fcd * 1e3, ol = [Ac * fc, 0.15 * Ac * fc * b / 100, 0.15 * Ac * fc * hh / 100, 0.15 * Ac * fc, 0.15 * Ac * fc], u = []; let l = [], VDb = 0, VDh = 0, Nd = 0, m12 = -1; const H = [], hk = [];
    for (const [k, n] of q.uyeler) {
      const d = kolM.get(k + '|' + n); if (!d) continue; const y = d.yer, e = no(B.kolon, n), yer = `${yerAdi(B, n0(e.x), n0(e.y))} ${B.kat[k].ad}`; let r = []; H.push(d.L * 100); if (d.hb) hk.push(d.hb * 100);
      for (const c of K) {
        const V = [deg(c, y + 1, 1), deg(c, y + 2, 2), deg(c, y + 7, 1), deg(c, y + 8, 2)].map(mut), Vh = yv(Math.max(V[0], V[2])), Vb = yv(Math.max(V[1], V[3])), kes = [0, 6].map(o => ({ ad: `${c.ad} · ${yer}`, N: yv(deg(c, y + o, 0)), Mb: yv(mut(deg(c, y + o + 4, 2))), Mh: yv(mut(deg(c, y + o + 3, 1))), Vb, Vh, E: c.E }));
        r.push(...kes); sayac.top += 2;
      }
      for (const c of Kg) for (const [a, z] of [[3, 1], [4, 2]]) { const A = deg(c, y + a, z), U = deg(c, y + 6 + a, z), N = mut(deg(c, y, 0)), bu = Math.max(mut(A), mut(U)); if (bu > 0.01 * N) m12 = Math.max(m12, (A * U < 0 ? -1 : 1) * Math.min(mut(A), mut(U)) / bu); }
      for (const c of KU('kolon') || []) { VDh = Math.max(VDh, mut(deg(c, y + 1, 1)), mut(deg(c, y + 7, 1))); VDb = Math.max(VDb, mut(deg(c, y + 2, 2)), mut(deg(c, y + 8, 2))); }
      for (const x of r) if (x.E) Nd = Math.max(Nd, x.N); l.push(...bel('kolon', r, ol));
    }
    if (!l.length) continue; l = bel('kolon', l, ol); sayac.sec += l.length; hEs(H, 'Kat yükseklikleri farklı', u);
    const k0 = q.katlar[0], k1 = q.katlar.at(-1), A = altUye(q, k0), us = q.uyeler.filter(([k]) => k === k1).every(([k, n]) => !G.K.some(c => c.a <= k + 1 && c.u >= k + 1 && ayniYer(c, n))), ot = dur && q.katlar.every(k => Math.max(dur.x[k], dur.y[k]) <= 0.05);
    if (dur && !ot) u.push('Yanal öteleme önlenmemiş sayıldı: etkili boy katsayısı k’yı elemanda girin');
    koy(q, 'kolon', { b, h: hh, H: cm(Math.max(...H) / 100), ...(hk.length && { hk: cm(Math.max(...hk) / 100) }), konum: !k0 ? 'temel' : us ? 'son' : 'ara', Ndm: yv(Nd), ...(dur && { onlenmis: ot }), m12: Math.round(Math.max(-1, m12) * 20) / 20, VDb: ust.kolon && dep ? yv(VDb) : '', VDh: ust.kolon && dep ? yv(VDh) : '', yukler: l }, { uyari: u, alt: A });
  }
  // Alt kattaki aynı eleman hangi gruptadır
  function ayniYer(c, n) { const e = no(B.kolon, n); return e && Math.hypot(c.x - n0(e.x) - n0(e.kx) / 100, c.y - n0(e.y) - n0(e.ky) / 100) < 0.5; }
  function altUye(q, k0) { if (!k0) return ''; const s_ = new Map(); for (const [k, n] of q.uyeler) if (k === k0) { const c = G.K.find(c => c.a <= k - 1 && c.u >= k - 1 && ayniYer(c, n)), a = c && grupAd.get((k - 1) + '|' + c.no); if (a) s_.set(a, (s_.get(a) || 0) + 1); } return s_.size ? enB([...s_], x => x[1])[0] : ''; }

  // Kollu perdeler: birbirine değen perdeler tek kesit olarak tasarlanır (TBDY 4.5.3.5)
  const kollu = new Map(), kolGr = new Set();
  Dz.grup.forEach((g, i) => { if (g.nolar.length < 2) return; const kol = g.nolar.map(n => G.kat[g.k].Pk.find(w => w.no === n)), ks = kolluKesit(kol), im = g.nolar.join('+'); if (!ks) { const t = `${kol.map(w => w.p).join(', ')}: birbirine değen perdeler L, U, T, I ya da kutu kesite uymuyor; kolları ayrı perde olarak yazıldı, başlık katkısı sayılmadı`; if (!uyari.includes(t)) uyari.push(t); return; } for (const n of g.nolar) kolGr.add(g.k + '|' + n); const a = [ks.sekil, ks.Lg, ks.bg, ks.Lk, ks.Lk2, ks.bk].join('x'), gr = B.kat[g.k].gd, key = a + '|' + gr + '|' + g.nolar.map(n => no(B.perde, n).p).sort().join('+'); if (!kollu.has(key)) kollu.set(key, { ks, grup: gr, katlar: [], uye: [], p: g.nolar.map(n => no(B.perde, n).p).sort().join('+') }); const o = kollu.get(key); if (!o.katlar.includes(g.k)) o.katlar.push(g.k); o.uye.push({ g, im, ks }); });
  const perH = n => { const e = no(B.perde, n), a = Math.max(0, n0(e.a)), u = Math.min(G.N - 1, n0(e.u)); return { a, u, z0: G.z[a], Hw: G.z[u + 1] - G.z[a] }; }, hpOf = k => { const l = G.kat[k].Sk.map(x => x.h * 100); return l.length ? Math.max(...l) : 0; };
  const pz = kd === 'aci' ? () => false : (L, Hw) => Hw / L > 2;
  for (const q of GR.filter(q => q.tip === 'perde')) {
    const bw = n0(q.poz.b), u = []; let l = [], VD = 0, Nd = 0, Md = 0, Lw = 0, Hw = 0, krit = 0, kn = 0, tabanda = false, hp = 0; const Ls = [], H = []; const el = bulEl('perde', q.ad), c14 = el && el.g.bagK ? 1.4 / 1.2 : 1;
    for (const [k, n] of q.uyeler) { const d = perM.get(k + '|' + n); if (d) { Ls.push(d.Lw * 100); Lw = Math.max(Lw, d.Lw); } } if (!Ls.length) continue; const A = Lw * bw / 100, fc = m.fcd * 1e3, ol = [A * fc, 0.2 * A * fc * Lw, 0.15 * A * fc]; let kol = false;
    for (const [k, n] of q.uyeler) {
      const d = perM.get(k + '|' + n); if (!d) continue; const w = perH(n), alt = perM.get(w.a + '|' + n), tep = perM.get(w.u + '|' + n), z = G.z[k] - w.z0, Hcr = Math.min(2 * d.Lw, Math.max(d.Lw, w.Hw / 6)), dar = pz(d.Lw, w.Hw), e = no(B.perde, n), yer = `${yerAdi(B, n0(e.x1), n0(e.y1), n0(e.x2), n0(e.y2))} ${B.kat[k].ad}`, r = []; Hw = Math.max(Hw, w.Hw); H.push((G.z[k + 1] - G.z[k]) * 100); hp = Math.max(hp, hpOf(k)); if (z < Hcr - 1e-6) krit++; kn++; if (k === w.a) tabanda = true; if (kolGr.has(k + '|' + n)) kol = true;
      for (const c of K) { const M0 = deg(c, alt.yer + 2, 1), Mz = deg(c, d.yer + 2, 1), Mu = deg(c, d.yer + 5, 1), M = c.E && dar ? Math.max(mut(zarfM(M0, deg(c, tep.yer + 5, 1), z, Hcr, w.Hw)), mut(Mz)) : mut(Mz), N = deg(c, d.yer, 0), V = yv(Math.max(mut(deg(c, d.yer + 1, 1)), mut(deg(c, d.yer + 4, 1)))); r.push({ ad: `${c.ad} · ${yer}`, N: yv(N), M: yv(M), V, E: c.E }); sayac.top++; if (mut(Mu) > M + 0.05) { r.push({ ad: `${c.ad} · ${yer} üst`, N: yv(deg(c, d.yer + 3, 0)), M: yv(mut(Mu)), V, E: c.E }); sayac.top++; } if (c.E) { Md = Math.max(Md, mut(M0)); Nd = Math.max(Nd, N); } }
      for (const c of KU('perde', c14) || []) VD = Math.max(VD, mut(deg(c, d.yer + 1, 1)), mut(deg(c, d.yer + 4, 1))); l.push(...bel('perde', r, ol));
    }
    l = bel('perde', l, ol); sayac.sec += l.length; hEs(Ls, 'Perde boyları farklı', u); hEs(H, 'Kat yükseklikleri farklı', u); if (krit && krit < kn) u.push('Grubun bir bölümü kritik perde yüksekliğinin üstünde; hepsi kritik yükseklikte sayıldı'); if (Lw * 100 < 6 * bw - 0.5) u.push(`ℓw/bw = ${tr(Lw * 100 / bw, 1)} < 6: bu eleman perde değil kolon sayılır (TBDY 4.5.3.2)`);
    const k0 = q.katlar[0], us = q.uyeler.every(([k, n]) => k < q.katlar.at(-1) || perH(n).u === k), al = (k, n) => { const c = k > 0 && G.kat[k - 1].Pk.find(w => w.no === n) || k > 0 && G.kat[k - 1].Pk.find(w => mut(w.iz(n0(no(B.perde, n).x1), n0(no(B.perde, n).y1)).n) < 0.02); return c ? grupAd.get((k - 1) + '|' + c.no) || '' : ''; }, n0_ = q.uyeler.find(([k]) => k === k0)[1];
    koy(q, 'perde', { Lw: cm(Lw), bw, H: cm(Math.max(...H) / 100), Hw: cm(Hw), ...(hp && { hp: yv(hp) }), konum: !k0 ? 'temel' : us ? 'son' : 'ara', kritik: krit > 0, Ndm: yv(Nd), Md: dep ? yv(Md) : '', VD: ust.perde && dep ? yv(VD) : '', yukler: l }, { uyari: u, alt: al(k0, n0_), taban: tabanda ? '' : grupAd.get(perH(n0_).a + '|' + n0_) || '', sec: !kol, ...(kol && { uyari: [...u, 'Kollu perdenin parçası: birleşik kesit ayrı satırda'] }) });
  }
  let pn = 0; const PK = new Map();
  for (const o of [...kollu.values()].sort((a, b) => a.katlar[0] - b.katlar[0])) {
    if (!PK.has(o.p)) PK.set(o.p, ++pn); o.katlar.sort((a, b) => a - b); const ad0 = onEk('PK') + PK.get(o.p), q = { ad: o.grup ? `${ad0}-${o.grup}` : ad0, p: ad0, grup: o.grup, katlar: o.katlar, uyeler: o.uye }, { ks } = o, u = [], A = o.uye[0].g.A, fc = m.fcd * 1e3, Lx = ks.Lg / 100, Ly = Math.max(ks.Lk, ks.Lk2 || 0) / 100, ol = [A * fc, 0.15 * A * fc * Lx, 0.15 * A * fc * Ly, 0.08 * A * fc, 0.08 * A * fc]; let l = [], Nd = 0, Mdx = 0, Mdy = 0, VDx = 0, VDy = 0, Hw = 0, krit = 0, tabanda = false, hp = 0, H = 0;
    for (const { g, ks: kk } of o.uye) {
      const w = perH(g.nolar[0]), es = k => Dz.grup.find(x => x.k === k && g.nolar.every(n => x.nolar.includes(n))) || g, a0 = es(w.a), t0 = es(w.u), z = G.z[g.k] - w.z0, [ex, ey] = [kk.ex, kk.ey], r = [], yer = `${yerAdi(B, g.x0, g.y0)} ${B.kat[g.k].ad}`; Hw = Math.max(Hw, w.Hw); H = Math.max(H, G.z[g.k + 1] - G.z[g.k]); hp = Math.max(hp, hpOf(g.k)); if (g.k === w.a) tabanda = true;
      const Hc = L => Math.min(2 * L, Math.max(L, w.Hw / 6)), uz = Math.max(Lx, Ly); if (z < Hc(uz) - 1e-6) krit++;
      // Plan eksenlerindeki (Mx, My) bileşkesi kesitin gövde ve kol doğrultusuna çevrilir; spektrumda iki bileşen ayrı işaret alır
      const M = (c, y, e) => e[0] * deg(c, y + 4, mut(e[0]) > 0.7 ? 1 : 2) + e[1] * deg(c, y + 3, mut(e[1]) > 0.7 ? 1 : 2), My_ = (c, y) => ey[0] * deg(c, y + 4, 2) + ey[1] * deg(c, y + 3, 2);
      const V1 = (c, y, e) => mut(e[0] * deg(c, y + 1, 1) + e[1] * deg(c, y + 2, 1));
      for (const c of K) { const x0 = M(c, a0.yer, ex), y0 = My_(c, a0.yer), xz = M(c, g.yer, ex), yz = My_(c, g.yer), f = (M0, Mz, Mt, L) => { if (!c.E || !pz(L, w.Hw)) return Mz; const v = zarfM(M0, Mt, z, Hc(L), w.Hw); return mut(v) > mut(Mz) ? v : Mz; }; const N = deg(c, g.yer, 0); r.push({ ad: `${c.ad} · ${yer}`, N: yv(N), Mx: yv(f(x0, xz, M(c, t0.yer + 6, ex), Lx)), My: yv(f(y0, yz, My_(c, t0.yer + 6), Ly)), Vx: yv(V1(c, g.yer, ex)), Vy: yv(V1(c, g.yer, ey)), E: c.E }); sayac.top++; if (c.E) { Nd = Math.max(Nd, N); Mdx = Math.max(Mdx, mut(x0)); Mdy = Math.max(Mdy, mut(y0)); } }
      for (const c of KU('perde') || []) { VDx = Math.max(VDx, V1(c, g.yer, ex)); VDy = Math.max(VDy, V1(c, g.yer, ey)); } l.push(...bel('kperde', r, ol));
    }
    l = bel('kperde', l, ol); sayac.sec += l.length; const k0 = o.katlar[0], n = o.uye.find(x => x.g.k === k0).g.nolar, alt = k0 ? [...kollu.values()].find(x => x.p === o.p && x.katlar.includes(k0 - 1)) : null, tb = [...kollu.values()].find(x => x.p === o.p && x.katlar.includes(perH(n[0]).a)), isim = x => x ? (x.grup ? `${ad0}-${x.grup}` : ad0) : '';
    koy(q, 'kperde', { sekil: ks.sekil, Lg: ks.Lg, bg: ks.bg, Lk: ks.Lk, Lk2: ks.Lk2, bk: ks.bk, H: cm(H), Hw: cm(Hw), ...(hp && { hp: yv(hp) }), konum: !k0 ? 'temel' : o.katlar.at(-1) === perH(n[0]).u ? 'son' : 'ara', kritik: krit > 0, Ndm: yv(Nd), Mdx: dep && tabanda ? yv(Mdx) : '', Mdy: dep && tabanda ? yv(Mdy) : '', VDx: ust.perde && dep ? yv(VDx) : '', VDy: ust.perde && dep ? yv(VDy) : '', ters: false, yukler: l }, { uyari: u, alt: isim(alt), taban: tabanda ? '' : isim(tb), adet: o.uye.length });
  }

  // Tekil temel: en alt kattaki kolonların taban kuvvetleri, plan eksenlerinde
  const TY = [[1, 0, 0, 0, 0], [-1, 0, 0, 0, 0], ...EG.flatMap(n => ACI.map(a => [n, Math.cos(a), Math.sin(a), 0, 0])), ...[0, -0.3, -1, -3].flatMap(n => [[n, 0, 0, 1, 0], [n, 0, 0, 0, 1], [n, 0, 0, 0.7, 0.7]])];
  for (const q of GR.filter(q => q.tip === 'kolon' && q.katlar[0] === 0)) {
    const al = q.uyeler.filter(([k]) => !k), Kk = al.map(([, n]) => G.kat[0].Kk.find(c => c.no === n)).filter(Boolean); let l = []; if (!Kk.length) continue;
    for (const c of Kk) { const y = kolM.get('0|' + c.no).yer, [ix_, iy] = c.don ? [1, 2] : [2, 1], yer = yerAdi(B, c.x, c.y); for (const b of K) l.push({ ad: `${b.ad} · ${yer}`, N: yv(deg(b, y, 0)), Mx: yv(mut(deg(b, y + 2 + ix_, ix_))), My: yv(mut(deg(b, y + 2 + iy, iy))), Vx: yv(mut(deg(b, y + ix_, ix_))), Vy: yv(mut(deg(b, y + iy, iy))), kg: Math.round(b.k.G * 1000) / 1000, tur: '', E: b.E }); }
    const Nm = Math.max(...l.map(r => mut(r.N)), 1), Mm = Math.max(0.1 * Nm, ...l.map(r => Math.max(r.Mx, r.My))), Vm = Math.max(0.02 * Nm, ...l.map(r => Math.max(r.Vx, r.Vy))); sayac.top += l.length; l = hepsi ? l : [false, true].flatMap(E => { const w = l.filter(r => r.E === E); return w.length ? sec(w, r => [r.N / Nm, (r.Mx + 0.6 * r.Vx) / Mm, (r.My + 0.6 * r.Vy) / Mm, r.Vx / Vm, r.Vy / Vm], TY) : []; }); sayac.sec += l.length;
    koy({ ...q, ad: `${onEk('T')}-${q.p}`, grup: '', katlar: [0] }, 'temel', { cx: cm(Kk[0].bx), cy: cm(Kk[0].by), yukler: l }, { adet: Kk.length, sec: !!bulEl('temel', `${onEk('T')}-${q.p}`), uyari: ['Tekil temel yapılacaksa işaretleyin; temel boyutu ve zemin bilgisi elemanda girilir'] });
  }

  const cevrik = new Map();
  for (const q of GR.filter(q => q.tip === 'kiris')) {
    const u = [], el = bulEl('kiris', q.ad), uye = q.uyeler.map(([k, n]) => { const d = kirM.get(k + '|' + n), o = d && G.kat[k].kirisler.find(o => o.r.no === n); return d && { k, n, d, o, uc: [0, 1].map(i => ucTur(k, o, i)) }; }).filter(Boolean); if (!uye.length) continue;
    const il = uye[0], hed = el ? [el.g.sol, el.g.sag] : il.uc[1] === 'kenar' && il.uc[0] !== 'kenar' ? [il.uc[1], il.uc[0]] : il.uc, uy = a => (a[0] === hed[0]) + (a[1] === hed[1]), z = { Msol: 0, Msolp: 0, Mac: 0, Msag: 0, Msagp: 0, Vd: 0, Td: 0 }, ner = {}; let VD = 0, pd = 0, hiz = null; const ln = [], ms = [], md = [], yan = [];
    for (const { k, n, d, o, uc } of uye) {
      const ters = uy([uc[1], uc[0]]) > uy(uc), y = d.yer, N = d.x.length, L = d.s1 - d.s0, e = no(B.kiris, n), yer = `${yerAdi(B, n0(e.x1), n0(e.y1), n0(e.x2), n0(e.y2))} ${B.kat[k].ad}`, bu = (f, v, c) => { if (v > z[f]) { z[f] = v; ner[f] = `${c.ad} · ${yer}`; } }; cevrik.set(k + '|' + n, ters); ln.push(L * 100);
      const yz = [d.s0, o.r.L - d.s1].map((x, i) => o.m[i].tur === 'bos' ? 0 : 2 * x * 100); ms.push(yz[ters ? 1 : 0]); md.push(yz[ters ? 0 : 1]); yan.push(tablaYan(k, o));
      for (const c of K) { const a = deg(c, y + 1, 1), b = deg(c, y + 4 * (N - 1) + 1, 1), [sl, sg] = ters ? [b, a] : [a, b]; bu('Msol', -sl, c); bu('Msolp', sl, c); bu('Msag', -sg, c); bu('Msagp', sg, c); for (let i = 1; i < N - 1; i++) bu('Mac', deg(c, y + 4 * i + 1, 1), c); for (let i = 0; i < N; i++) { bu('Vd', mut(deg(c, y + 4 * i, 1)), c); bu('Td', mut(deg(c, y + 4 * i + 2, 2)), c); } }
      for (const c of KU('kiris') || []) VD = Math.max(VD, mut(deg(c, y, 1)), mut(deg(c, y + 4 * (N - 1), 1)));
      // Kapasite kesmesindeki düşey yük: basit kirişin büyük mesnet tepkisini veren eşdeğer yayılı yük
      const de = K.filter(c => c.E), dq = de.length ? enB(de, c => n0(c.k.Q) * 10 + n0(c.k.G)).k : kd === 'aci' ? { G: 1.2, Q: 1, S: 0.2 } : { G: 1, Q: 1 }, top = i => ['G', 'Q', 'S'].reduce((t, h) => t + (s.hal[h] ? n0(dq[h]) * (s.hal[h + '*'] || s.hal[h]).v[i] : 0), 0), V0 = top(y), V1 = top(y + 4 * (N - 1)), M0 = top(y + 1), M1 = top(y + 4 * (N - 1) + 1), ort = (M1 - M0) / L; pd = Math.max(pd, 2 * Math.max(mut(V0 - ort), mut(V1 - ort)) / L);
      const mg = i => s.hal.G.v[y + 4 * i + 1], mq = i => s.hal.Q ? s.hal.Q.v[y + 4 * i + 1] : 0; let en = 1; for (let i = 1; i < N - 1; i++) if (mg(i) + mq(i) > mg(en) + mq(en)) en = i; const top_ = mg(en) + mq(en); if (!hiz || top_ > hiz.t) { const [A, Z] = ters ? [N - 1, 0] : [0, N - 1], ar = x => yv(Math.max(0, -x)); hiz = { t: top_, g: { MgA: yv(mg(en)), MqA: yv(mq(en)), MgM: yv(-(mg(A) + mg(Z)) / 2), MqM: yv(-(mq(A) + mq(Z)) / 2), Mg1: ar(mg(A)), Mq1: ar(mq(A)), Mg2: ar(mg(Z)), Mq2: ar(mq(Z)) } }; }
    }
    hEs(ln, 'Net açıklıklar farklı', u); const T = enB(yan, y => y.n), im = uye.map(x => [...x.uc].sort().join()); if (new Set(im).size > 1) u.push('Mesnet türleri farklı: kenar açıklık ile iç açıklığa ayrı poz verin'); if (uye.some(x => x.o.m.some(a => a.tur === 'bos'))) u.push('Konsol kiriş var: serbest uç, konsol boyu kenetlenmesi ve uç sehimi ayrıca denetlenmeli');
    for (const f in z) z[f] = yv(z[f]); if (z.Td < 0.5) z.Td = '';
    koy(q, 'kiris', { bw: n0(q.poz.b), h: n0(q.poz.h), ln: cm(Math.max(...ln) / 100), ...z, pd: yv(pd), VD: ust.kiris && dep ? yv(VD) : '', ...hiz.g }, { uyari: u, nerede: ner, yeni: { sol: hed[0], sag: hed[1], ms: cm(Math.max(...ms) / 100) || 30, md: cm(Math.max(...md) / 100) || 30, bkol: cm(bkol(il)), tabla: T.n > 1 ? 'T' : T.n ? 'L' : 'yok', ...(T.n && { hf: T.hf, an: T.an }) } });
  }
  function ucTur(k, o, i) { const t = o.m[i]; if (t.tur === 'kiris') return 'kiris'; if (i ? o.r.m2 : o.r.m1) return 'kenar'; const p = i ? [o.r.x2, o.r.y2] : [o.r.x1, o.r.y1], dv = G.kat[k].kirisler.some(v => v !== o && mut(v.r.c * o.r.s - v.r.s * o.r.c) < 0.05 && [[v.r.x1, v.r.y1, v.r.m1], [v.r.x2, v.r.y2, v.r.m2]].some(x => !x[2] && Math.hypot(x[0] - p[0], x[1] - p[1]) < 0.4)); return dv ? 'orta' : 'kenar'; }
  function bkol({ o }) { const t = o.m.find(x => x.tur === 'kolon'); return t ? mut(o.r.c) > 0.7 ? t.e.by : t.e.bx : 0.5; }
  function tablaYan(k, o) { const { r } = o, [x, y] = r.nk((o.s0 + o.s1) / 2), l = [1, -1].map(i => { const px = x - i * r.s * (r.bw / 2 + 0.05), py = y + i * r.c * (r.bw / 2 + 0.05); return G.kat[k].Sk.find(q => px > q.x1 && px < q.x2 && py > q.y1 && py < q.y2); }).filter(Boolean), en = q => mut(r.c) > 0.7 ? q.y2 - q.y1 : q.x2 - q.x1; return { n: l.length, hf: l.length ? Math.round(Math.min(...l.map(q => q.h)) * 1000) / 10 : 0, an: l.length ? cm(Math.max(0, Math.min(...l.map(en)) - r.bw)) : 0 }; }

  for (const q of GR.filter(q => q.tip === 'doseme')) {
    const u = [], im = [], ck = []; for (const [k, n] of q.uyeler) { const e = G.kat[k].Sk.find(x => x.no === n); if (!e) continue; const kn = kenarlar(k, e); im.push({ k, e, kn }); ck.push([[kn.sol, kn.sag], [kn.alt, kn.ust]].map(a => a.filter(x => x === 'kenar').length).join()); } if (!im.length) continue; const { k, e, kn } = im[0], ct = B.kat[k].cati, Lx = Math.max(...im.map(x => x.e.x2 - x.e.x1)), Ly = Math.max(...im.map(x => x.e.y2 - x.e.y1)), bk = G.kat[k].kirisler.length ? Math.min(...G.kat[k].kirisler.map(o => o.r.bw)) * 100 : 25;
    hEs(im.map(x => (x.e.x2 - x.e.x1) * 100), 'X açıklıkları farklı', u); hEs(im.map(x => (x.e.y2 - x.e.y1) * 100), 'Y açıklıkları farklı', u); if (new Set(ck).size > 1) u.push('Süreksiz kenar sayıları farklı: ayrı poz verin'); const a = B.ayar;
    koy(q, 'doseme', { Lx: cm(Lx), Ly: cm(Ly), h: n0(q.poz.h), g: ct ? n0(a.cg) : n0(q.poz.g), q: ct ? Math.round((n0(a.cq) + n0(a.cs)) * 100) / 100 : n0(q.poz.q) }, { uyari: u, yeni: { bk: cm(bk / 100), ...kn } });
  }
  function kenarlar(k, e) {
    const S = G.kat[k].Sk.filter(x => x !== e), o = {}; for (const [ad, dik, sb, ters] of [['sol', 'x', 'x1', 'x2'], ['sag', 'x', 'x2', 'x1'], ['alt', 'y', 'y1', 'y2'], ['ust', 'y', 'y2', 'y1']]) { const p = dik === 'x' ? 'y' : 'x', L = e[p + '2'] - e[p + '1'], ks = S.map(x => ({ x, v: mut(x[ters] - e[sb]) < 0.05 ? Math.min(x[p + '2'], e[p + '2']) - Math.max(x[p + '1'], e[p + '1']) : 0 })).filter(x => x.v > 0.05), t = ks.reduce((a, b) => a + b.v, 0); if (t < 0.5 * L) { o[ad] = 'kenar'; continue; } const ko = enB(ks, x => x.v).x, a = e[dik + '2'] - e[dik + '1'], b = ko[dik + '2'] - ko[dik + '1']; o[ad] = a > b + 0.01 || mut(a - b) <= 0.01 && (ad === 'sag' || ad === 'ust') ? 'surekli' : 'komsu'; } return o;
  }

  // Kolon–kiriş birleşimleri: aynı kolon ve kiriş gruplarının buluştuğu düğümler tek satırdır
  const dg = new Map();
  for (let k = 0; k < G.N; k++) for (const c of G.kat[k].Kk) {
    const us = G.K.find(x => x.a <= k + 1 && x.u >= k + 1 && Math.hypot(x.x - c.x, x.y - c.y) < 0.3), yn = [[], []]; for (const o of G.kat[k].kirisler) [0, 1].forEach(i => { if (o.m[i].tur === 'kolon' && o.m[i].e === c && !(i ? o.r.m2 : o.r.m1)) { const d = mut(o.r.c) > 0.7 ? 0 : mut(o.r.s) > 0.7 ? 1 : -1; if (d >= 0) yn[d].push({ o, yon: Math.sign((i ? -1 : 1) * (d ? o.r.s : o.r.c)), i }); } });
    const en = [c.by, c.bx], kus = yn.every((l, d) => [1, -1].every(y => l.some(x => x.yon === y && x.o.r.bw >= 0.75 * en[d] - 1e-6)));
    yn.forEach((l, d) => { if (!l.length) return; let A = l.find(x => x.yon < 0), Z = l.find(x => x.yon > 0); const ad = x => x ? grupAd.get(k + '|' + x.o.r.no) : '', tr_ = x => x && cevrik.get(k + '|' + x.o.r.no), don = x => { const t = tr_(x); return x ? (d ? x.o.r.s : x.o.r.c) < 0 ? !t : t : false; }; // kirişin sol ucu bu düğümde mi, ayna görüntüsüyle birlikte
      if ((A && don(A) ? 1 : 0) + (Z && don(Z) ? 1 : 0) > ((A ? 1 : 0) + (Z ? 1 : 0)) / 2) [A, Z] = [Z, A]; const g = { alt: grupAd.get(k + '|' + c.no) || '', ust: us ? grupAd.get((k + 1) + '|' + us.no) || '' : '', sol: ad(A), sag: ad(Z), yon: d === (c.don ? 0 : 1) ? 'h' : 'b', kus, sonKat: !us }, e = l[0].o, kc = cm(mut(e.r.iz(c.x, c.y).n)), key = JSON.stringify([g, Math.round(kc)]); if (!dg.has(key)) dg.set(key, { g, e: kc, d, uye: [] }); dg.get(key).uye.push([k, c]); });
  }
  const dEl = D.elemanlar.filter(e => e.tip === 'dugum').map(e => ({ e, a: ['alt', 'ust', 'sol', 'sag'].map(f => { const x = D.elemanlar.find(y => y.id === e.g[f]); return x ? adEs(x.ad) : ''; }) })); let dn = 0; const yd = onEk('B');
  for (const o of dg.values()) { const [k, c] = o.uye[0], a = ['alt', 'ust', 'sol', 'sag'].map(f => adEs(o.g[f])), e = dEl.find(x => !x.al && x.e.g.yon === o.g.yon && (x.a.join() === a.join() || [x.a[0], x.a[1], x.a[3], x.a[2]].join() === a.join())); if (e) e.al = true; let ad = e ? e.e.ad : ''; if (!ad) { do ad = yd + ++dn; while (D.elemanlar.some(x => x.tip === 'dugum' && x.ad === ad)); } son.push({ ad, tip: 'dugum', p: '', grup: '', katlar: [...new Set(o.uye.map(x => x[0]))], adet: o.uye.length, el: e ? e.e.id : '', g: { yon: o.g.yon, e: o.e, kus: o.g.kus, sonKat: o.g.sonKat }, bag: { alt: o.g.alt, ust: o.g.ust, sol: o.g.sol, sag: o.g.sag }, yeni: {}, uyari: [], uye: [], sec: !!e || !dEl.length, alt: '', taban: '', nerede: {}, yer: `${yerAdi(B, c.x, c.y)} ${B.kat[k].ad}` }); }
  return { liste: son, uyari, sayac };
}

/* Kutuda gösterilecek boyut farkları: elemanın bugünkü ölçüsü → plandaki ölçü */
const BOYUT = { kolon: ['b', 'h', 'H'], perde: ['Lw', 'bw', 'H', 'Hw'], kperde: ['sekil', 'Lg', 'bg', 'Lk', 'bk', 'H', 'Hw'], kiris: ['bw', 'h', 'ln'], doseme: ['Lx', 'Ly', 'h', 'g', 'q'], dugum: [], temel: ['cx', 'cy'] };
export const boyutFark = (q, el) => (BOYUT[q.tip] || []).filter(k => typeof q.g[k] === 'number' ? mut(n0(el.g[k]) - q.g[k]) > 0.15 : q.g[k] !== undefined && el.g[k] !== q.g[k]).map(k => [k, el.g[k], q.g[k]]);

/* Satır ile projedeki eleman: yeni, farkli (kuvveti ya da ölçüsü bu çözümden değil), ayni */
export const satirHal = (q, el) => !el ? 'yeni' : Object.keys(q.g).every(k => JSON.stringify(q.g[k]) === JSON.stringify(el.g[k])) ? 'ayni' : 'farkli';

const IMALAT = { kolon: a => `${a} kolonları`, perde: a => `${a} perdeleri`, kperde: a => `${a} perdeleri`, kiris: a => `${a} tavan kirişleri`, doseme: a => `${a} tavan döşemesi`, dugum: () => '', temel: () => 'Temeller' };
/* Seçilen satırları projeye yazar; var olan elemanda yalnız ölçü ve kuvvet alanları değişir, donatısı kalır. D yerinde değişir */
export function aktar(D, s, liste, yeniG) {
  const ad2 = new Map(), yazilan = []; let n = Math.max(0, ...D.elemanlar.map(e => +String(e.id).slice(1) || 0)); const duz = x => x === undefined ? '' : x;
  for (const e of D.elemanlar) ad2.set(e.tip + '|' + e.ad, e.id); for (const q of liste) ad2.set(q.tip + '|' + q.ad, q.el || 'e' + ++n);
  for (const q of liste) {
    const id = ad2.get(q.tip + '|' + q.ad), var_ = D.elemanlar.find(e => e.id === id), g = { ...(var_ ? var_.g : { ...yeniG(q.tip, D.ayar), ...q.yeni }), ...JSON.parse(JSON.stringify(q.g)) }, bag = (t, a) => a ? duz(ad2.get(t + '|' + a)) : '';
    if (q.tip === 'dugum') { g.alt = bag('kolon', q.bag.alt); g.ust = bag('kolon', q.bag.ust); g.sol = bag('kiris', q.bag.sol); g.sag = bag('kiris', q.bag.sag); } else if (['kolon', 'perde', 'kperde'].includes(q.tip)) { if (!var_ || !g.alt) g.alt = bag(q.tip, q.alt); if (q.tip !== 'kolon') g.taban = bag(q.tip, q.taban); }
    if (var_) { var_.g = g; var_.benzer = q.tip === 'dugum' ? var_.benzer : q.adet; delete var_.yalin; } else D.elemanlar.push({ id, tip: q.tip, ad: q.ad, imalat: IMALAT[q.tip](katAra(s.B, q.katlar)), benzer: q.tip === 'dugum' ? 1 : q.adet, g }); yazilan.push(id);
  }
  if (D.sayac) D.sayac.el = Math.max(n0(D.sayac.el), n + 1);
  if (s.dep && !s.dep.hata) D.deprem = JSON.parse(JSON.stringify(s.dep.veri)); return yazilan;
}
