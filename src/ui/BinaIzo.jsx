/* Binanın kuşbakışı çizgi görünüşü: raporda ve tanıtımda durağan resim. mod verilirse titreşim şekli, soluk çizgi ilk yeridir */
import { useMemo } from 'preact/hooks';
import { geometri } from '../motor/tasiyici/geometri.js';

// Bakış doğrultusu 3B sahneninkiyle aynı; yatay eksen sağa, düşey eksen yukarıya
const Y = [-0.8, -1.6, 0.72].map((x, _, a) => x / Math.hypot(...a)), SAG = [-Y[1], Y[0], 0].map(x => x / Math.hypot(Y[0], Y[1])), UST = [Y[1] * SAG[2] - Y[2] * SAG[1], Y[2] * SAG[0] - Y[0] * SAG[2], Y[0] * SAG[1] - Y[1] * SAG[0]];
const iz = p => [p[0] * SAG[0] + p[1] * SAG[1] + p[2] * SAG[2], -(p[0] * UST[0] + p[1] * UST[1] + p[2] * UST[2])];
/* Çizgiler: kiriş ve kolon eksenleri, perde yüzleri. uk(k): k katının [ux, uy, rz] ötelemesi; k = −1 taban */
function cizgiler(G, kutle, uk) {
  const o = { kiris: [], kolon: [], perde: [] }, z = G.z, tasi = (x, y, k) => { const [a, b, r] = uk && k >= 0 ? uk(k) : [0, 0, 0], c = kutle?.[Math.max(0, k)] || { xm: 0, ym: 0 }; return iz([x + a - r * (y - c.ym), y + b + r * (x - c.xm), z[k + 1]]); };
  for (const { k, Kk, Pk, kirisler } of G.kat) {
    for (const q of kirisler) o.kiris.push([tasi(...q.r.nk(q.s0), k), tasi(...q.r.nk(q.s1), k)]); for (const e of Kk) o.kolon.push([tasi(e.x, e.y, k - 1), tasi(e.x, e.y, k)]);
    for (const e of Pk) o.perde.push([tasi(e.x1, e.y1, k - 1), tasi(e.x2, e.y2, k - 1), tasi(e.x2, e.y2, k), tasi(e.x1, e.y1, k)]);
  }
  return o;
}
export function BinaIzo({ s, mod, w = 420, enY = 330, kat = 0.09, ad }) {
  const r = useMemo(() => {
    const G = geometri(s.B); if (!G.kat) return null; const m = mod != null && s.mod[mod], a = cizgiler(G, s.kutle), nk = [...a.kiris, ...a.kolon, ...a.perde].flat(); let b = null;
    if (m) { const en = s.kutle.reduce((t, c, k) => Math.max(t, ...s.B.x.flatMap(x => s.B.y.map(y => Math.hypot(m.fi[3 * k] - m.fi[3 * k + 2] * (y.u - c.ym), m.fi[3 * k + 1] + m.fi[3 * k + 2] * (x.u - c.xm)))), Math.hypot(m.fi[3 * k], m.fi[3 * k + 1])), 1e-9), f = kat * Math.max(G.z.at(-1), 6) / en; b = cizgiler(G, s.kutle, k => [0, 1, 2].map(i => m.fi[3 * k + i] * f)); nk.push(...[...b.kiris, ...b.kolon, ...b.perde].flat()); }
    const X = nk.map(p => p[0]), Z = nk.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Z), y1 = Math.max(...Z), ol = Math.min((w - 12) / (x1 - x0 || 1), (enY - 12) / (y1 - y0 || 1)), W = (x1 - x0) * ol + 12, H = (y1 - y0) * ol + 12, P = p => ((p[0] - x0) * ol + 6).toFixed(1) + ' ' + ((p[1] - y0) * ol + 6).toFixed(1), d = (l, kap) => l.map(q => 'M' + q.map(P).join('L') + (kap ? 'Z' : '')).join('');
    return { W, H, a: a && { kiris: d(a.kiris), kolon: d(a.kolon), perde: d(a.perde, 1) }, b: b && { kiris: d(b.kiris), kolon: d(b.kolon), perde: d(b.perde, 1) } };
  }, [s, mod, w, enY]); if (!r) return null;
  const C = ({ c, sn }) => <g class={sn}><path class="iz-p" d={c.perde} /><path class="iz-k" d={c.kiris} /><path class="iz-s" d={c.kolon} /></g>;
  return <svg class="bizo" width={r.W} height={r.H} viewBox={`0 0 ${r.W} ${r.H}`} role="img" aria-label={ad || 'Binanın üç boyutlu çizgi görünüşü'}>{r.b ? <><C c={r.a} sn="iz0" /><C c={r.b} sn="iz1" /></> : <C c={r.a} />}</svg>;
}
