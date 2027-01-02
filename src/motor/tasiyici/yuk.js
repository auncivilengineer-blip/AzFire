/* Döşeme yüklerinin kiriş ve perdelere dağılımı, kat ağırlıkları, kütle merkezi ve kütle atalet momenti.
   Döşemenin her noktasının yükü en yakın mesnetli kenarına gider (45° kuralı); tek doğrultuda çalışan döşemede yalnız iki karşı kenara. */
import { n0 } from '../bicim.js';
import { yukEt } from '../cozum/cubuk.js';

const TUR = ['G', 'Q', 'S'];
/* Bir kenarın mesnetleri: kenar üzerindeki [s0, s1] aralıkları ve hedef elemandaki yerleri */
function kenarMesnet(kr, hedef) {
  const l = []; for (const h of hedef) {
    const [x0, y0] = kr.p, a = h.iz(x0, y0), b = h.iz(x0 + kr.c * kr.L, y0 + kr.s * kr.L); if (Math.abs(a.n) > h.pay || Math.abs(b.n) > h.pay) continue; const y = Math.sign(b.t - a.t) || 1;
    for (const [p, q] of h.ara) { const u = (p - a.t) * y, v = (q - a.t) * y, s0 = Math.max(0, Math.min(u, v)), s1 = Math.min(kr.L, Math.max(u, v)); if (s1 - s0 > 1e-3) l.push({ s0, s1, h, t: s => a.t + y * s }); }
  }
  l.sort((a, b) => a.s0 - b.s0); const o = []; let son = 0; for (const q of l) { if (q.s1 <= son + 1e-3) continue; o.push({ ...q, s0: Math.max(q.s0, son) }); son = q.s1; } return o;
}
/* w(s) parçalı doğrusal; s0–s1 arasındaki kısmını hedefe yazar */
const koy = (m, f, kir, s0, s1, tur, q) => { const k = [s0, ...kir.filter(s => s > s0 + 1e-6 && s < s1 - 1e-6), s1]; for (let i = 1; i < k.length; i++) { const a = m.t(k[i - 1]), b = m.t(k[i]), wa = f(k[i - 1]) * q, wb = f(k[i]) * q; m.h.yuk[tur].par.push(a < b ? [a, wa, b, wb] : [b, wb, a, wa]); } };

/* S: depremde karın payı; nc: çatı hareketli yükünün payı, verilmezse katlardaki n */
export function yukKur(B, G, { S: nS = 0.3, nc } = {}) {
  const ay = B.ayar, gama = n0(ay.gama), uyari = [], W = Array.from({ length: G.N + 1 }, () => ({ G: 0, Q: 0, S: 0 })), kut = Array.from({ length: G.N }, () => ({ m: 0, x: 0, y: 0, i: 0 })), nK = n0(ay.n), alan = [];
  const kutle = (k, w, x, y, i0) => { const q = kut[k]; if (!q || !w) return; q.m += w; q.x += w * x; q.y += w * y; q.i += w * (x * x + y * y + i0); }, pay = (t, cati) => t === 'G' ? 1 : t === 'S' ? nS : cati && nc !== undefined ? nc : nK;
  const kat = G.kat.map(({ k, kirisler, Pk, Sk }) => {
    const K = B.kat[k], yb = () => ({ G: { par: [], tek: [] }, Q: { par: [], tek: [] }, S: { par: [], tek: [] } });
    const hk = kirisler.map(o => ({ o, iz: o.r.iz, pay: Math.max(0.05, o.r.bw / 2), ara: o.par.map(p => [p.a, p.b]), yuk: yb() })), hp = Pk.map(w => ({ w, iz: w.iz, pay: Math.max(0.05, w.t / 2), ara: [[w.ag[0], w.ag.at(-1)]], yuk: yb() })), hedef = [...hk, ...hp];
    for (const s of Sk) {
      const Lx = s.x2 - s.x1, Ly = s.y2 - s.y1, A = Lx * Ly, xm = (s.x1 + s.x2) / 2, ym = (s.y1 + s.y2) / 2, q = { G: s.h * gama + n0(K.cati ? ay.cg : s.poz.g), Q: n0(K.cati ? ay.cq : s.poz.q), S: K.cati ? n0(ay.cs) : 0 }; alan.push({ k, A });
      for (const t of TUR) { W[k + 1][t] += q[t] * A; kutle(k, q[t] * A * pay(t, K.cati), xm, ym, (Lx * Lx + Ly * Ly) / 12); }
      // Kenarlar: alt, üst, sol, sağ
      const kr = [{ p: [s.x1, s.y1], c: 1, s: 0, L: Lx }, { p: [s.x1, s.y2], c: 1, s: 0, L: Lx }, { p: [s.x1, s.y1], c: 0, s: 1, L: Ly }, { p: [s.x2, s.y1], c: 0, s: 1, L: Ly }]; for (const e of kr) { e.m = kenarMesnet(e, hedef); e.var_ = e.m.reduce((t, m) => t + m.s1 - m.s0, 0) >= 0.5 * e.L; }
      let yon = s.poz.yon; if (yon === 'x' && !(kr[2].var_ || kr[3].var_) || yon === 'y' && !(kr[0].var_ || kr[1].var_)) { uyari.push(`${s.p}, ${K.ad}: döşemenin çalışma doğrultusunda mesnet yok, yükü öbür kenarlara verildi`); yon = 'iki'; } if (yon === 'x') kr[0].var_ = kr[1].var_ = false; if (yon === 'y') kr[2].var_ = kr[3].var_ = false;
      const say = kr.filter(e => e.var_).length; if (!say) { uyari.push(`${s.p}, ${K.ad}: döşemenin altında kiriş ya da perde yok, yükü taşıyıcı sisteme aktarılamadı`); continue; } if (say === 1) uyari.push(`${s.p}, ${K.ad}: döşeme tek kenarından tutulu; yükü o kenara verildi, konsol momenti kirişe aktarılmadı`);
      kr.forEach((e, i) => {
        if (!e.var_) return; const yat = i < 2, kar = kr[yat ? 1 - i : 5 - i].var_, sol = kr[yat ? 2 : 0].var_, sag = kr[yat ? 3 : 1].var_, dm = (yat ? Ly : Lx) / (kar ? 2 : 1), L = e.L, f = x => Math.max(0, Math.min(dm, sol ? x : Infinity, sag ? L - x : Infinity)), kir = [sol && dm, sag && L - dm, sol && sag && L / 2].filter(x => x > 0 && x < L).sort((a, b) => a - b);
        for (const t of TUR) if (q[t]) for (const m of e.m) koy(m, f, kir, m.s0, m.s1, t, q[t]);
        // Mesnetsiz aralık: yükü en yakın mesnet ucuna
        let u = 0; for (const [a, b] of [...e.m.map(m => { const r = [u, m.s0]; u = m.s1; return r; }), [u, L]]) { if (b - a < 1e-3) continue; const top = [], k2 = [a, ...kir.filter(x => x > a && x < b), (a + b) / 2, b].sort((p, r) => p - r); let P1 = 0, P2 = 0; for (let j = 1; j < k2.length; j++) { const p = (f(k2[j - 1]) + f(k2[j])) / 2 * (k2[j] - k2[j - 1]); if (k2[j] <= (a + b) / 2 + 1e-9) P1 += p; else P2 += p; } const sl = e.m.find(m => Math.abs(m.s1 - a) < 1e-3), sr = e.m.find(m => Math.abs(m.s0 - b) < 1e-3); for (const [P, m, s] of [[P1, sl || sr, sl ? a : b], [P2, sr || sl, sr ? b : a]]) if (P > 0) for (const t of TUR) if (q[t]) m.h.yuk[t].tek.push([m.t(s), P * q[t]]); if (b - a > 1) uyari.push(`${s.p}, ${K.ad}: döşeme kenarının ${(b - a).toFixed(2).replace('.', ',')} m’lik bölümünde mesnet yok`); }
      });
    }
    for (const h of hk) { const { r } = h.o, w = r.bw * r.h * gama, g = K.cati ? 0 : n0(r.poz.g), q = K.cati ? 0 : n0(r.poz.q); for (const [a, b] of h.ara) { const L = b - a, [x, y] = r.nk((a + b) / 2); h.yuk.G.par.push([a, w + g, b, w + g]); if (q) h.yuk.Q.par.push([a, q, b, q]); W[k + 1].G += (w + g) * L; W[k + 1].Q += q * L; kutle(k, (w + g + nK * q) * L, x, y, L * L / 12); } }
    return { kiris: hk, perde: hp };
  });
  // Düşey elemanların ağırlığı: yarısı alt, yarısı üst kata
  const dus = (k, w, x, y, i0) => { W[k].G += w / 2; W[k + 1].G += w / 2; kutle(k - 1, w / 2, x, y, i0); kutle(k, w / 2, x, y, i0); };
  for (const c of G.K) for (let k = c.a; k <= c.u; k++) dus(k, c.bx * c.by * n0(B.kat[k].h) * gama, c.x, c.y, 0);
  for (const p of G.P) for (let k = p.a; k <= p.u; k++) { const [x, y] = p.nk((p.ag[0] + p.ag.at(-1)) / 2); dus(k, p.t * p.Lg * n0(B.kat[k].h) * gama, x, y, p.Lg ** 2 / 12); }
  const km = kut.map(q => { const xm = q.m ? q.x / q.m : 0, ym = q.m ? q.y / q.m : 0; return { w: q.m, xm, ym, r2: q.m ? q.i / q.m - xm * xm - ym * ym : 0 }; });
  return { kat, W, kutle: km, uyari: [...new Set(uyari)], alan };
}
/* Yükün [a, b] aralığındaki bölümü, a’dan ölçülerek; son: b’deki tekil yük dahil */
export function kirp({ par, tek }, a, b, son) {
  const o = { par: [], tek: [] }; for (const [p, w, q, v] of par) { const s = Math.max(a, p), e = Math.min(b, q); if (e - s < 1e-9) continue; const f = t => q > p ? w + (v - w) * (t - p) / (q - p) : w; o.par.push([s - a, f(s), e - a, f(e)]); }
  for (const [t, P] of tek) if (t >= a - 1e-6 && (son ? t <= b + 1e-6 : t < b - 1e-6)) o.tek.push([Math.max(0, t - a), P]); return o;
}
/* Perde üstündeki yükün ağ noktalarına dağılımı */
export function dugumlere({ par, tek }, ag) {
  const o = ag.map(() => 0), U = ag.at(-1), sn = x => x === U ? x + 1e-7 : x; let [F0, M0] = yukEt(par, tek, ag[0] - 1e-7);
  for (let j = 1; j < ag.length; j++) { const a = j === 1 ? ag[0] - 1e-7 : ag[j - 1], b = sn(ag[j]), [F, M] = yukEt(par, tek, b), l = b - a, mb = M - M0 - F0 * l; o[j - 1] += mb / l; o[j] += F - F0 - mb / l; F0 = F; M0 = M; } return o;
}
