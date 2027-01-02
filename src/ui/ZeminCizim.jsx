/* Zemin kesiti: tabakalar, su, toptan göçme daireleri ve oturma */
import { tr } from '../motor/bicim.js';
import { karsilasMetni } from '../cikti/metin.js';
import { zeminCizim } from '../motor/zeminciz.js';

export function ZeminKesit({ z, gen = 760, enY = 460 }) {
  const c = zeminCizim(z), [x0, z0, x1, z1] = c.kutu, o = Math.min((gen - 4) / (x1 - x0), enY / (z1 - z0)), W = (x1 - x0) * o, H = (z1 - z0) * o, kay = (gen - W) / 2, X = x => kay + (x - x0) * o, Y = y => (z1 - y) * o, yol = l => 'M' + l.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L'), dar = gen < 520;
  const im = (x, y) => <path class="zkim" d={`M${X(x) - 6} ${Y(y) - 9}h12l-6 8.5zM${X(x) - 5} ${Y(y) + 4}h10M${X(x) - 2.5} ${Y(y) + 7}h5`} />, ad = { sta: 'Statik', dep: 'Deprem' };
  /* Tabaka adı oturma yazısının ve su işaretinin üstüne binmesin: çakışırsa tabakanın içinde boş yere kaydırılır */
  const engel = [], sag = X(x1) - 10; if (c.ot) engel.push([X(c.ot[1][0]) + 7, X(c.ot[1][0]) + 62, Y(0) + 10, Y(0) + 23]); if (c.su.length) { const s = X(x1 - .08 * (x1 - x0)), y = Y(c.su.at(-1).at(-1)[1]); engel.push([s - 7, s + 7, y - 9, y + 8]); }
  const adY = t => { const sol = sag - 7.4 * t.ad.length, ust = Y(t.ara[1]) + 13, alt = Y(t.ara[0]) - 5, m = Y(t.orta) + 4, bos = y => y >= ust && y <= alt && engel.every(e => e[1] < sol || e[0] > sag || y + 4 < e[2] || y - 11 > e[3]); for (let i = 0; i < 200; i++) for (const y of [m + i, m - i]) if (bos(y)) return y; return m; };
  return <figure class="zkf"><svg width={gen} height={H} viewBox={`0 0 ${gen} ${H}`} role="img" aria-label={`Zemin kesiti. ${c.D.map(d => `${ad[d.k]}: toptan göçme güvenliği ${tr(d.F, 2)}`).join('. ')}`}>
    <path class="zkz" d={yol(c.zemin) + 'Z'} />
    {c.gol && <path class="zkg" d={yol(c.gol) + 'Z'} />}
    {c.tab.map((t, i) => <g key={i}>{t.l && <path class="zkt" d={yol(t.l)} />}<text class="yz hl2" x={X(x1) - 10} y={adY(t)} text-anchor="end">{t.ad}</text></g>)}
    <path class="zky" d={yol(c.on)} /><path class="zky" d={yol(c.arka)} />
    {c.q && <><path class="zkq" d={Array.from({ length: Math.max(2, Math.round((c.q[1] - c.q[0]) * o / 26)) }, (_, i, n = Math.max(2, Math.round((c.q[1] - c.q[0]) * o / 26))) => { const x = c.q[0] + (c.q[1] - c.q[0]) * (i + .5) / n, e = c.arka.at(-1)[1] - c.arka[0][1], y = c.arka[0][1] + e * (x - c.arka[0][0]) / (c.arka.at(-1)[0] - c.arka[0][0]); return `M${X(x).toFixed(1)} ${(Y(y) - 17).toFixed(1)}v13m-3 -4l3 4l3 -4`; }).join('')} /></>}
    <g class="bet"><path d={yol(c.duvar) + 'Z'} /></g>
    {c.su.map((l, i) => <g key={'s' + i}><path class="zks" d={yol(l)} />{i || c.su.length === 1 ? im(x1 - .08 * (x1 - x0), l.at(-1)[1]) : im(l[0][0] + .3 * (l[1][0] - l[0][0]), l[0][1])}</g>)}
    {c.D.map(d => <path key={d.k} class={'zkd ' + d.k} d={yol(d.l)} />)}
    {c.ot && c.ot.map(([x, mm], i) => <g key={'o' + i} class="zko"><path d={`M${X(x)} ${Y(0) + 4}v15m-3.5 -5l3.5 5l3.5 -5`} /><text class="yz hl2" x={X(x) + (i ? 7 : -7)} y={Y(0) + 20} text-anchor={i ? 'start' : 'end'}>{tr(mm, 0)} mm</text></g>)}
  </svg>
    <figcaption class="lejt">{c.D.map(d => <span key={d.k}><svg width="26" height="8" aria-hidden="true"><path class={'zkd ' + d.k} d="M1 4H25" /></svg>{d.k === 'sta' ? 'Statik durumda en elverişsiz daire' : 'Depremde en elverişsiz daire'}: {karsilasMetni({ deger: d.F, sinir: d.lim, yon: d.F < d.lim ? '<' : '≥' })}</span>)}{c.su.length > 0 && <span><svg width="26" height="8" aria-hidden="true"><path class="zks" d="M1 4H25" /></svg>Su düzeyi</span>}{c.ot && !dar && <span>Oklar: ön ve arka uçta oturma</span>}</figcaption></figure>;
}
