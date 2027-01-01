/* Sehim hesabı: çatlamış kesit, etkili eylemsizlik, sünme ve rötre.
     TS 500 13.2: Ief = (Mcr/Mmax)³·Ic + [1 − (Mcr/Mmax)³]·Icr, λ = γt/(1 + 50ρ′)
     ACI 318-19 24.2: Ie = Icr/[1 − (⅔Mcr/Ma)²·(1 − Icr/Ig)], λΔ = ξ/(1 + 50ρ′)
     EN 1992-1-1 7.4.3: α = ζ·αII + (1 − ζ)·αI, ζ = 1 − β·(Mcr/M)², Ec,eff = Ecm/(1 + φ)
   Uzunluk mm, moment kNm, sehim mm. */
import { kod } from './kural.js';
import { malzeme } from './malzeme.js';
import { enCok, eksik, sart, bilgi, n0, tr } from './bicim.js';

/* Kesit: b basınç genişliği, bw gövde, hf tabla kalınlığı (basınç yüzünde); As çekme (d), As2 basınç (d2) donatısı; n = Es/Ec */
export function kesitI({ b, bw = b, hf = 0, h, d, As, d2 = 0, As2 = 0 }, n) {
  const At = (b - bw) * hf, A = bw * h + At, ys = (bw * h * h / 2 + At * hf / 2) / A, Ic = bw * h ** 3 / 12 + bw * h * (h / 2 - ys) ** 2 + (At ? (b - bw) * hf ** 3 / 12 + At * (ys - hf / 2) ** 2 : 0);
  // Çatlamış kesitte tarafsız eksen: basınç alanının statik momenti = n·As·(d − x)
  const S = x => { const t = Math.min(x, hf || x), by = hf ? b * t * (x - t / 2) + bw * Math.max(0, x - hf) ** 2 / 2 : b * x * x / 2; return by + (x > d2 ? (n - 1) * As2 * (x - d2) : 0) - n * As * (d - x); };
  let a = 0, c = d; for (let i = 0; i < 60; i++) { const x = (a + c) / 2; S(x) > 0 ? c = x : a = x; } const x = (a + c) / 2, t = Math.min(x, hf || x);
  const Icr = (hf ? b * t ** 3 / 12 + b * t * (x - t / 2) ** 2 + bw * Math.max(0, x - hf) ** 3 / 3 : b * x ** 3 / 3) + (x > d2 ? (n - 1) * As2 * (x - d2) ** 2 : 0) + n * As * (d - x) ** 2;
  return { Ic, yt: h - ys, x, Icr: Math.min(Icr, Ic), Ikes: Icr }; // Ikes: sınırlanmamış; sünmeli n ile brüt ataleti aşabilir
}
/* Donatı dahil çatlamamış kesit (yalnız Eurocode) */
function kesit1({ b, bw = b, hf = 0, h, d, As, d2 = 0, As2 = 0 }, n) {
  const At = (b - bw) * hf, l = [[bw * h, h / 2, bw * h ** 3 / 12], [At, hf / 2, At * hf * hf / 12], [(n - 1) * As, d, 0], [(n - 1) * As2, d2, 0]], A = l.reduce((t, q) => t + q[0], 0), y = l.reduce((t, q) => t + q[0] * q[1], 0) / A;
  return { I: l.reduce((t, q) => t + q[2] + q[0] * (q[1] - y) ** 2, 0), y, S: As * (d - y) - As2 * (y - d2) };
}
export const cekme = (m, h) => m.kod === 'ec' ? m.fctm : m.kod === 'aci' ? 0.62 * m.kfc : 2.5 * m.fctd; // ec: fctm; aci: fr (19.2.3.1); tr: Denk. 13.3
/* TS 500 ve ACI: M düzeyinde etkili eylemsizlik momenti */
export function etkiliI(kk, M, Mcr, Ic, Icr) {
  M = Math.abs(M); if (kk === 'aci') { const o = 2 / 3 * Mcr / M; return M <= 2 / 3 * Mcr ? Ic : Math.min(Ic, Icr / (1 - o * o * (1 - Icr / Ic))); }
  if (M <= Mcr) return Ic; const k = (Mcr / M) ** 3; return Math.min(Ic, k * Ic + (1 - k) * Icr);
}
/* TS 500 Çizelge 13.3 ve ACI 318 Çizelge 24.2.2: ℓ/… */
export const SINIR = { tr: { q: 360, top: 240, kirik: 480 }, aci: { q: 360, top: 240, kirik: 480 }, ec: { top: 250, kirik: 500 } };
const ZAMAN = 2; // 5 yıl ve üstü: TS 500 γt, ACI 318 ξ

/* Ortak hesap. s: {m (açıklık kesiti), uc: [mesnet kesitleri]}, etki(G, Q payları) → {M açıklık, Mu: uç momentleri}, sehimI(EI, G, Q) → mm, ro2: ρ′, L: mm, kr: rötre katsayısı */
export function sehimHesap(ayar, s) {
  const m = malzeme(ayar), kk = m.kod, kq = s.kq, L = s.L;
  if (kk !== 'ec') {
    const n = m.Es / m.Ec, k0 = kesitI(s.m, n), f = cekme(m), ku = s.uc.map(q => kesitI(q, n)), Mc = k => f * k.Ic / k.yt / 1e6, Mcr = Mc(k0);
    const Ie = (g, q) => { const e = s.etki(g, q), a = etkiliI(kk, e.M, Mcr, k0.Ic, k0.Icr), u = ku.map((k, i) => etkiliI(kk, e.Mu[i], Mc(k), k.Ic, k.Icr)); return u.length ? (a + u.reduce((t, x) => t + x, 0) / u.length) / 2 : a; };
    const del = (g, q) => g || q ? s.sehimI(m.Ec * Ie(g, q), g, q) : 0, dG = del(1, 0), dT = del(1, 1), dS = del(1, kq), lam = ZAMAN / (1 + 50 * s.ro2);
    return { kk, Ic: k0.Ic, Icr: k0.Icr, Mcr, M: s.etki(1, 1).M, Ie: Ie(1, 1), dG, dQ: dT - dG, dT, dS, lam, dU: lam * dS, son: lam * dS + Math.max(0, dT - dS) };
  }
  // Eurocode: yarı kalıcı yük (G + ψ2·Q), etkili elastisite modülü; rötre eğriliği ayrıca
  const Ee = m.Ec / (1 + s.fi), n = m.Es / Ee, k1 = kesit1(s.m, n), k0 = kesitI(s.m, n), Icr = k0.Ikes, e = s.etki(1, kq), f = cekme(m), ka = kesitI(s.m, m.Es / m.Ec), Mcr = f * ka.Ic / ka.yt / 1e6;
  const z = Math.abs(e.M) > Mcr ? 1 - 0.5 * (Mcr / e.M) ** 2 : 0, b1 = s.sehimI(Ee * k1.I, 1, kq), b2 = s.sehimI(Ee * Icr, 1, kq), S2 = s.m.As * (s.m.d - k0.x) - (s.m.As2 || 0) * (k0.x - (s.m.d2 || 0));
  const r1 = s.ecs / 1e3 * n * k1.S / k1.I, r2 = s.ecs / 1e3 * n * S2 / Icr, dr = Math.max(0, (z * r2 + (1 - z) * r1) * L * L * s.kr), dy = z * b2 + (1 - z) * b1;
  // Bölme duvarları yapılırken: öz ağırlık ve kaplamanın ani sehimi düşülür
  const za = Math.abs(s.etki(1, 0).M) > Mcr ? 1 - (Mcr / s.etki(1, 0).M) ** 2 : 0, dG = za * s.sehimI(m.Ec * ka.Icr, 1, 0) + (1 - za) * s.sehimI(m.Ec * ka.Ic, 1, 0);
  return { kk, Ic: k1.I, Icr, Mcr, M: e.M, z, dy, dr, dT: dy + dr, dG, son: Math.max(0, dy + dr - dG), Ee };
}
const i4 = x => tr(x / 1e4, 0) + ' cm⁴';
/* Denetim satırları */
export function sehimSatir(ayar, r, { L, kirik, kq, not }) {
  const kk = r.kk, S = SINIR[kk], ek = not ? { not } : {};
  if (kk === 'ec') {
    const l = [enCok('EN 1992-1-1 7.4.1(4)', 'Sehim, yarı kalıcı yük', r.dT, L / S.top, 'mm', { hesap: `G + ${tr(kq, 2)}·Q: M = ${tr(r.M, 1)} kNm, Mcr = ${tr(r.Mcr, 1)} kNm, ζ = ${tr(r.z, 2)}, Ec,eff = ${tr(r.Ee, 0)} MPa; yük ${tr(r.dy, 1)} + rötre ${tr(r.dr, 1)} mm; sınır ℓ/${S.top}`, ...ek })];
    if (kirik) l.push(enCok('EN 1992-1-1 7.4.1(5)', 'Sehim, bölme duvarları yapıldıktan sonra', r.son, L / S.kirik, 'mm', { hesap: `${tr(r.dT, 1)} − G’nin ani sehimi ${tr(r.dG, 1)} mm; sınır ℓ/${S.kirik}` })); return l;
  }
  const A = kk === 'aci' ? 'ACI 318 24.2' : 'TS 500 13.2', ll = kk === 'aci' ? 'ℓ' : 'ℓn', sn = kirik ? S.kirik : S.top;
  return [enCok(A, 'Ani sehim, hareketli yük', r.dQ, L / S.q, 'mm', { hesap: `M(G+Q) = ${tr(r.M, 1)} kNm, Mcr = ${tr(r.Mcr, 1)} kNm; ${kk === 'aci' ? 'Ig' : 'Ic'} = ${i4(r.Ic)}, Icr = ${i4(r.Icr)}, ${kk === 'aci' ? 'Ie' : 'Ief'} = ${i4(r.Ie)}; sınır ${ll}/${S.q}`, ...ek }),
    enCok(A, 'Sünme ve rötreyle artan sehim', r.son, L / sn, 'mm', { hesap: `λ = ${tr(r.lam, 2)}; ${tr(r.lam, 2)}·${tr(r.dS, 1)} (G + ${tr(kq, 2)}·Q) + kalan hareketli ${tr(Math.max(0, r.dT - r.dS), 1)} mm; sınır ${ll}/${sn}${kirik ? ', sehimden zarar görecek bölme duvarı var' : ''}` })];
}

/* Kiriş: hizmet momentleri açıklık ortasında MA, mesnetlerde ortalama Mm (üst lif çekme +). δ = 5ℓ²/(48EI)·(MA − 0,2·Mm) */
export function kirisHizmet(g, o) {
  const M = { G: n0(g.MgA), Q: n0(g.MqA), GM: n0(g.MgM), QM: n0(g.MqM) }, w = [n0(g.sg), n0(g.sq)], dolu = v => v !== '' && v != null && isFinite(+v); let not = '';
  const uc = [o.solB ? 0 : o.solK ? 1 / 16 : 1 / 11, o.sagB ? 0 : o.sagK ? 1 / 16 : 1 / 11], l2 = (o.l / 100) ** 2;
  const yak = !(M.G > 0); if (yak) {
    if (!(w[0] > 0)) return null; const a = (uc[0] + uc[1]) / 2; M.G = w[0] * l2 * (1 / 8 - a); M.Q = w[1] * l2 * (1 / 8 - a); M.GM = w[0] * l2 * a; M.QM = w[1] * l2 * a; not = `Momentler yaklaşık: mesnette ${uc.map(x => x ? 'wℓ²/' + tr(1 / x, 0) : '0').join(' ve ')}, açıklıkta wℓ²/8 − ortalaması`;
  }
  // Mesnetlerin kendi momentleri (çatlak için): girilmemişse yükten ya da iki mesnedin ortalaması
  const ucM = [1, 2].map(i => { const a = g['Mg' + i], b = g['Mq' + i]; return dolu(a) || dolu(b) ? { G: n0(a), Q: n0(b) } : yak ? { G: w[0] * l2 * uc[i - 1], Q: w[1] * l2 * uc[i - 1], not } : { G: M.GM, Q: M.QM, not: 'İki mesnedin ortalama momentiyle' }; });
  return { M, uc: ucM, not };
}
export function kirisSehim(g, ayar, u, K) {
  const o = u.ozet, kk = kod(ayar), L = o.l * 10, H = kirisHizmet(g, o); if (!H) return null; const { M, not } = H;
  const bw = n0(g.bw) * 10, h = n0(g.h) * 10, hf = g.tabla === 'yok' ? 0 : n0(g.hf) * 10, dU = h - K.acN.d, dA = h - K.acP.d;
  const mes = (x, B) => B ? null : { b: bw, h, d: x.d, As: x.As, d2: dA, As2: x.Asb }, uck = [mes(K.solN, o.solB), mes(K.sagN, o.sagB)].filter(Boolean);
  const kq = g.kq === '' || g.kq == null ? 0.3 : Math.min(1, Math.max(0, n0(g.kq))), ns = [o.solB ? 0 : o.solK ? 0 : 1, o.sagB ? 0 : o.sagK ? 0 : 1].reduce((a, b) => a + b, 0);
  const s = { L, kq, m: { b: o.bT * 10, bw, hf: o.bT > n0(g.bw) ? hf : 0, h, d: K.acP.d, As: K.acP.As, d2: dU, As2: K.acP.Asb }, uc: uck, ro2: K.acP.Asb / (bw * K.acP.d), fi: n0(g.fi) || 2.5, ecs: g.ecs === '' || g.ecs == null ? 0.4 : n0(g.ecs), kr: [0.125, 0.086, 0.063][ns],
    etki: (a, b) => ({ M: a * M.G + b * M.Q, Mu: uck.map(() => a * M.GM + b * M.QM) }), sehimI: (EI, a, b) => 5 * L * L / 48 * (a * (M.G - 0.2 * M.GM) + b * (M.Q - 0.2 * M.QM)) * 1e6 / EI };
  const r = sehimHesap(ayar, s); return { r, satir: sehimSatir(ayar, r, { L: kk === 'tr' ? o.ln * 10 : L, kirik: !!g.kirik, kq, not }) };
}
export const kirisYeter = (madde, kosul, var_, ek) => var_ ? bilgi(madde, 'Sehim', `${kosul}: hesap zorunlu değil, yük girildiği için yapıldı`, ek) : sart(madde, 'Sehim', true, `${kosul}, sehim hesabı gerekmez`, ek);
export const kirisEksik = (madde, neden, ek) => eksik(madde, 'Sehim', `${neden ? neden + '; ' : ''}sehim hesabı gerekiyor: “Sehim ve çatlak” bölümüne katsayısız yükleri girin`, ek);

/* Plak sehim katsayısı: δ = C·w·ℓkısa⁴/D. Ritz çözümü, her doğrultuda üç terim: aynı mesnetli kirişin sehim eğrisi × {1, t, t²}, t = x − ½.
   uç: 1 ankastre, 0 mafsallı; oran = ℓuzun/ℓkısa */
const BIC = { '00': [0, 1, 0, -2, 1], '10': [0, 0, 3, -5, 2], '11': [0, 0, 1, -2, 1] };
const pc = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => r[i + j] += x * y)); return r; }, pt = a => a.slice(1).map((x, i) => x * (i + 1)), pi = a => a.reduce((t, x, i) => t + x / (i + 1), 0), pd = (a, x) => a.reduceRight((t, c) => t * x + c, 0);
const eksen = u => { const f0 = BIC[u[0] && u[1] ? '11' : u[0] || u[1] ? '10' : '00'], t = [-0.5, 1], f = [f0, pc(f0, t), pc(f0, pc(t, t))], d2 = f.map(x => pt(pt(x))), K = (p, q) => p.map(a => q.map(b => pi(pc(a, b)))); return { f, A: K(d2, d2), B: K(d2, f), C: K(f, f), q: f.map(pi) }; };
const bellek = new Map();
export function plakKatsayi(oran, kisa, uzun) {
  const an = [oran.toFixed(3), ...kisa, '|', ...uzun].join(); if (bellek.has(an)) return bellek.get(an);
  const X = eksen(kisa), Y = eksen(uzun), r2 = oran * oran, ix = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => [i, j]));
  const M = ix.map(([i, j]) => [...ix.map(([k, l]) => X.A[i][k] * Y.C[j][l] + (X.B[i][k] * Y.B[l][j] + X.B[k][i] * Y.B[j][l]) / r2 + X.C[i][k] * Y.A[j][l] / (r2 * r2)), X.q[i] * Y.q[j]]), n = 9;
  for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; [M[c], M[p]] = [M[p], M[c]]; for (let i = 0; i < n; i++) if (i !== c) { const k = M[i][c] / M[c][c]; for (let j = c; j <= n; j++) M[i][j] -= k * M[c][j]; } }
  const a = M.map((s, i) => s[n] / s[i]); let en = 0;
  for (let x = 0.3; x < 0.71; x += 0.02) { const fx = X.f.map(f => pd(f, x)); for (let y = 0.3; y < 0.71; y += 0.02) { const fy = Y.f.map(f => pd(f, y)); en = Math.max(en, ix.reduce((t, [i, j], k) => t + a[k] * fx[i] * fy[j], 0)); } }
  bellek.set(an, en); return en;
}
/* Döşeme: 1 m şerit; sürekli kenar ankastre, hareketli yükün yarısı komşu açıklıklar boşken mafsallı kabul edilir */
export function dosemeSehim(g, ayar, o, M, D, sr) {
  const kk = kod(ayar), K = M.kisa, U = M.uzun, w = [25 * n0(g.h) / 100 + n0(g.g), n0(g.q)], L = (kk === 'tr' ? o.ls : Math.min(n0(g.Lx), n0(g.Ly))) * 10, h = n0(g.h) * 10, S = { x: sr.slice(0, 2).map(Number), y: sr.slice(2).map(Number) };
  const tekC = { 0: 5 / 384, 1: 1 / 185, 2: 1 / 384 }, ns = S[K][0] + S[K][1], C1 = M.tek ? tekC[ns] : plakKatsayi(M.m, S[K], S[U]), C0 = M.tek ? tekC[0] : plakKatsayi(M.m, [0, 0], [0, 0]), nu = M.tek ? 0 : 0.2;
  const ust = (i) => { const d = D[K]; return { b: 1000, h, d: d.du * 10, As: d.U, d2: h - d.d * 10, As2: d.A }; }, uck = S[K].flatMap((s, i) => s ? [ust(i)] : []), p = M.pd, top = M[K].mes.filter((_, i) => S[K][i]);
  const kq = g.kq === '' || g.kq == null ? 0.3 : Math.min(1, Math.max(0, n0(g.kq)));
  const s = { L, kq, m: { b: 1000, h, d: D[K].d * 10, As: D[K].A }, uc: uck, ro2: 0, fi: n0(g.fi) || 2.5, ecs: g.ecs === '' || g.ecs == null ? 0.4 : n0(g.ecs), kr: [0.125, 0.086, 0.063][ns],
    etki: (a, b) => { const q = (a * w[0] + b * w[1]) / p; return { M: M[K].ac * q, Mu: top.map(x => x * q) }; }, sehimI: (EI, a, b) => (C1 * (a * w[0] + b * w[1] / 2) + C0 * b * w[1] / 2) / 1e3 * 1000 * L ** 4 * (1 - nu * nu) / EI };
  const r = sehimHesap(ayar, s); return { r, satir: sehimSatir(ayar, r, { L, kirik: !!g.kirik, kq, not: M.tek ? '' : 'Plak sehim katsayısı elastik çözümden; sürekli kenar ankastre, hareketli yükün yarısında mafsallı' }) };
}
