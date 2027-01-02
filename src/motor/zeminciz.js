/* Zemin kesiti: istinat duvarı, tabakalar, su düzeyi, toptan göçmenin en elverişsiz daireleri ve oturma. Ekran, rapor ve DXF aynı çizgileri kullanır. Ölçüler m; x ön ampatmanın ucundan, z temelin altından. */
const { min, max, cos, sin, PI } = Math;
const ara = (p, q, x) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]);
/* Çizgiyi x0–x1 arasında keser */
function kes(l, x0, x1) { const s = []; for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; if (q[0] < x0 || p[0] > x1) continue; if (q[0] - p[0] < 1e-9) { if (!s.length) s.push(p); s.push(q); continue; } const a = p[0] < x0 ? [x0, ara(p, q, x0)] : p, b = q[0] > x1 ? [x1, ara(p, q, x1)] : q; if (!s.length) s.push(a); s.push(b); } return s; }
/* Dairenin zeminin içinde kalan alt yayı */
const yay = d => { const aci = x => -PI / 2 + Math.asin(max(-1, min(1, (x - d.xo) / d.R))), a = aci(d.xa), b = aci(d.xb); return Array.from({ length: 61 }, (_, i) => { const t = a + (b - a) * i / 60; return [d.xo + d.R * cos(t), d.zo + d.R * sin(t)]; }); };

export function zeminCizim(z) {
  const D = [['sta', z.sta], ['dep', z.dep]].filter(d => d[1]).map(([k, d]) => ({ k, F: d.F, lim: d.lim, l: yay(d) })), N = D.flatMap(d => d.l), pay = .12 * z.H;
  const x0 = min(-.9 * z.H, ...N.map(p => p[0])) - pay, x1 = max(z.B + .9 * z.H, ...N.map(p => p[0])) + pay, on = kes(z.dolgu || z.on, x0, x1), arka = kes(z.arka, x0, x1), z0 = min(-.45 * z.H, ...z.duvar.map(p => p[1]), on[0][1] - .4 * z.H, ...N.map(p => p[1])) - pay, z1 = max(z.H, arka.at(-1)[1], ...arka.map(p => p[1])) + (z.q > 0 ? .16 : .06) * z.H;
  const yz = on.at(-1)[1], su = [], s = z.su;
  if (s) { // temelin altında tek düzey; yoksa önde ve arkada ayrı
    if (s.yas) su.push(kes(s.yas, x0, x1));
    else { const [, on1, on2, ar2, ar1] = z.duvar, h = ar1[1], yer = (p, q, v) => p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]); su.push([[x0, s.on], [s.on > h ? yer(on1, on2, s.on) : 0, s.on]], [[s.arka > h ? yer(ar1, ar2, s.arka) : z.B, s.arka], [x1, s.arka]]); }
  }
  // Öndeki zeminin üstünde duran su
  const gol = s && s.on > on[0][1] + 1e-6 ? [...su[0], ...kes(on, x0, su[0][1][0]).reverse().map(p => [p[0], min(p[1], s.on)])] : null;
  const tab = z.tab.map((t, i) => { const alt = z.tab[i + 1], k = kes(t.ust, x0, x1), ta = k.at(-1)[1], tb = alt ? alt.ust.at(-1)[1] : z0; /* ad sağ uçta, duvarın arkasında yazılır */ return { ad: t.ad, l: i ? k : null, orta: (max(z0, tb) + ta) / 2, ara: [max(z0, tb), ta], gorunur: ta > z0 && ta - max(z0, tb) > .06 * z.H }; }).filter(t => t.gorunur);
  return { kutu: [x0, z0, x1, z1], zemin: [[x0, z0], ...on, [on.at(-1)[0], yz], ...z.duvar.slice(1, 4).filter(p => p[1] > yz), ...arka, [x1, z0]], on, arka, tab, duvar: z.duvar, su, gol, D, q: z.q > 0 ? [arka[0][0], x1] : null,
    ot: z.ot ? [[0, z.ot.on * 1000], [z.B, z.ot.arka * 1000]] : null, B: z.B, H: z.H };
}
