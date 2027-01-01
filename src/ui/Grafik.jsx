/* Grafikler: tek eksen, ince çizgi, üzerine gelince değer. Yazılar mürekkep renginde, kimliği renkli işaret taşır. */
import { useState } from 'preact/hooks';
import { tr } from '../motor/bicim.js';
import { SIMGE } from '../motor/sismik.js';
import { useGen } from './Cizim.jsx';
import { useIpucu } from './parcalar.jsx';

export function adimlar(a, b, n = 5) { const h = (b - a) / n || 1, m = 10 ** Math.floor(Math.log10(h)), s = [1, 2, 2.5, 5, 10].map(x => x * m).find(x => x >= h - 1e-9), l = []; for (let x = Math.ceil(a / s - 1e-9) * s; x <= b + s * 1e-6; x += s) l.push(Math.abs(x) < s * 1e-6 ? 0 : x); return l; }
const bs = (s) => s >= 1 ? 0 : s >= .1 ? 1 : 2;

export function Etkilesim({ egri, noktalar, ad = 'M', sinir, enKotu, yuk = 330 }) {
  const [r, w] = useGen(), [ver, kutu] = useIpucu(), L = 58, B = 42, Tt = 30, R = 18, Mx = Math.max(...egri.map(p => Math.abs(p.M)), ...noktalar.map(p => Math.abs(p.M))) * 1.08 || 1, Nn = Math.min(0, ...egri.map(p => p.N), ...noktalar.map(p => p.N)) * 1.05, Nx = Math.max(...egri.map(p => p.N), ...noktalar.map(p => p.N)) * 1.05;
  const X = m => L + m / Mx * (w - L - R), Y = n => Tt + (Nx - n) / (Nx - Nn) * (yuk - Tt - B), ax = adimlar(0, Mx, Math.max(3, Math.floor(w / 110))), ay = adimlar(Nn, Nx, 6), d = 'M' + egri.map(p => X(Math.abs(p.M)).toFixed(1) + ' ' + Y(p.N).toFixed(1)).join('L');
  return <div class="gr" ref={r}><svg width={w} height={yuk} viewBox={`0 0 ${w} ${yuk}`} role="img" aria-label="Eksenel kuvvet ve moment etkileşim eğrisi">
    <g class="iz">{ax.map(x => <path key={x} d={`M${X(x)} ${Tt}V${yuk - B}`} />)}{ay.map(y => <path key={y} d={`M${L} ${Y(y)}H${w - R}`} class={y === 0 ? 'sf' : ''} />)}</g>
    <g class="ek">{ax.map(x => <text key={x} x={X(x)} y={yuk - B + 16} text-anchor="middle">{tr(x, 0)}</text>)}{ay.map(y => <text key={y} x={L - 7} y={Y(y) + 4} text-anchor="end">{tr(y, 0)}</text>)}<text x={w - R} y={yuk - 6} text-anchor="end">{ad} (kNm)</text><text x={4} y={12}>N (kN)</text></g>
    <path d={d + 'Z'} fill="var(--maviZemin)" opacity=".6" /><path d={d} fill="none" stroke="var(--mavi)" stroke-width="2" stroke-linejoin="round" />
    {sinir > 0 && <g><path d={`M${L} ${Y(sinir)}H${w - R}`} stroke="var(--soluk)" stroke-width="1.5" stroke-dasharray="5 4" /><text class="et1" x={w - R} y={Y(sinir) - 5} text-anchor="end">Eksenel basınç sınırı</text></g>}
    {noktalar.map((p, i) => { const k = p.ad === enKotu, d = p.disi; return <g key={i} {...ver(<><b>{p.ad}</b>N = {tr(p.N, 0)} kN, {ad} = {tr(Math.abs(p.M), 0)} kNm</>)}><circle cx={X(Math.abs(p.M))} cy={Y(p.N)} r="14" fill="transparent" /><circle cx={X(Math.abs(p.M))} cy={Y(p.N)} r={k ? 6 : 4.5} fill={d ? 'var(--kotu)' : 'var(--murekkep)'} stroke="var(--panel)" stroke-width="2" />{k && <text class="et1" x={X(Math.abs(p.M)) + (X(Math.abs(p.M)) > w - 120 ? -10 : 10)} text-anchor={X(Math.abs(p.M)) > w - 120 ? 'end' : 'start'} y={Y(p.N) + 4}>{p.ad}</text>}</g>; })}
  </svg>{kutu}</div>;
}

/* İstem / dayanım çubukları: çubuk istem, çentik dayanım */
export function Oranlar({ satir, birim = 'kNm', ist = 'Md', day = 'Mr', donati }) {
  const mx = Math.max(...satir.flatMap(s => [s.Md, s.Mr])) * 1.02 || 1, [ver, kutu] = useIpucu();
  return <div class="orl">{satir.map(s => { const o = s.Mr ? s.Md / s.Mr : 0, k = o > 1.0001; return <div key={s.ad} class="or1" {...ver(<><b>{s.ad}</b>{s.ist || ist} = {tr(s.Md, 1)}, {s.day || day} = {tr(s.Mr, 1)} {birim}</>)}><span class="or1a">{s.ad}</span><span class="or1b"><i style={{ width: s.Md / mx * 100 + '%', background: k ? 'var(--kotu)' : 'var(--mavi)' }} /><u style={{ left: s.Mr / mx * 100 + '%' }} /></span><span class="or1c">{tr(s.Md, 0)} / {tr(s.Mr, 0)}</span></div>; })}
    {donati ? <p class="soluk orn"><i class="k1" /> gerekli ({birim}) <u class="k2" /> mevcut</p> : <p class="soluk orn"><i class="k1" /> istem ({birim}) <u class="k2" /> dayanım</p>}{kutu}</div>;
}

export function Spektrum({ d, yuk = 320 }) {
  const [r, w] = useGen(), [x0, setX] = useState(null), L = 46, B = 40, Tt = 26, R = 14, TX = 4, sm = SIMGE[d.kod || 'tr'], tp = d.sp.tepe ?? d.sp.SDS, my = tp * 1.12, X = t => L + t / TX * (w - L - R), Y = a => Tt + (my - a) / my * (yuk - Tt - B);
  const T = [...new Set([...Array.from({ length: 161 }, (_, i) => i * TX / 160), d.sp.TA, d.sp.TB])].sort((a, b) => a - b), yol = f => 'M' + T.map(t => X(t).toFixed(1) + ' ' + Y(f(t)).toFixed(1)).join('L'), e = d.sp.Sae, s = d.Sd || (t => d.sp.Sae(t) / d.Ra(t)), azAd = d.kod === 'ec' ? `${sm.sad} (q = ${tr(d.q, 2)})` : `${sm.sad} (R = ${tr(d.R, 1)}, ${d.kod === 'aci' ? 'Ie' : 'I'} = ${tr(d.I, 2)})`, ay = adimlar(0, my, 5), ha = x0 != null ? Math.max(0, Math.min(TX, (x0 - L) / (w - L - R) * TX)) : null;
  return <div class="gr" ref={r} onPointerMove={v => setX(v.clientX - v.currentTarget.getBoundingClientRect().left)} onPointerLeave={() => setX(null)}><svg width={w} height={yuk} viewBox={`0 0 ${w} ${yuk}`} role="img" aria-label="Yatay elastik ve azaltılmış tasarım spektrumu">
    <g class="iz">{ay.map(y => <path key={y} d={`M${L} ${Y(y)}H${w - R}`} class={y === 0 ? 'sf' : ''} />)}</g><g class="ek">{ay.map(y => <text key={y} x={L - 7} y={Y(y) + 4} text-anchor="end">{tr(y, 2)}</text>)}{[0, 1, 2, 3, 4].map(t => <text key={t} x={X(t)} y={yuk - B + 16} text-anchor="middle">{t}</text>)}<text x={w - R} y={yuk - 6} text-anchor="end">T (s)</text><text x={4} y={12}>S (g)</text></g>
    <path d={yol(e)} fill="none" stroke="var(--r-boyuna)" stroke-width="2" /><path d={yol(s)} fill="none" stroke="var(--r-etriye)" stroke-width="2" />
    <text class="et1" x={X(d.sp.TB) + 10} y={Y(tp) + 4}>{sm.el}</text>{yuk > 300 && <text class="et1" x={X(2.1)} y={Y(s(2.1)) - 8}>{sm.az}</text>}
    <g><path d={`M${X(d.Tp)} ${Y(0)}V${Y(e(d.Tp))}`} stroke="var(--murekkep)" stroke-width="1.5" stroke-dasharray="4 4" /><circle cx={X(d.Tp)} cy={Y(e(d.Tp))} r="5" fill="var(--r-boyuna)" stroke="var(--panel)" stroke-width="2" /><circle cx={X(d.Tp)} cy={Y(d.SaR)} r="5" fill="var(--r-etriye)" stroke="var(--panel)" stroke-width="2" /><text class="et1" x={X(d.Tp) + 9} y={e(d.Tp) > tp * .8 ? Y((e(d.Tp) + d.SaR) / 2) : Y(e(d.Tp)) + 1}>{sm.T} = {tr(d.Tp, 2)} s</text></g>
    {ha != null && <g pointer-events="none"><path d={`M${X(ha)} ${Tt}V${yuk - B}`} stroke="var(--soluk)" /><circle cx={X(ha)} cy={Y(e(ha))} r="4" fill="var(--r-boyuna)" /><circle cx={X(ha)} cy={Y(s(ha))} r="4" fill="var(--r-etriye)" /></g>}
  </svg><div class="lejt"><span><i style="background:var(--r-boyuna)" />{d.kod === 'aci' ? 'Tasarım' : 'Elastik'}{ha != null && <b>{tr(e(ha), 3)} g</b>}</span><span><i style="background:var(--r-etriye)" />{azAd}{ha != null && <b>{tr(s(ha), 3)} g</b>}</span>{ha != null && <span>T = {tr(ha, 2)} s</span>}</div></div>;
}

/* Yatay çubuklar: kat kuvveti, öteleme, çap ağırlığı */
export function Cubuklar({ l, sinir, sinirAd, birim, on = 1, renk = 'var(--r-boyuna)' }) {
  const mx = Math.max(...l.map(x => x.v), sinir || 0) * 1.02 || 1, [ver, kutu] = useIpucu();
  return <div class="cbl">{l.map(x => <div class="cb1" key={x.ad} {...ver(<><b>{x.ad}</b>{x.ac || `${tr(x.v, on)} ${birim}`}</>)}><span>{x.ad}</span><span class="cb1y"><i style={{ width: x.v / mx * 100 + '%', background: x.kotu ? 'var(--kotu)' : renk }} />{sinir ? <u style={{ left: sinir / mx * 100 + '%' }} /> : null}</span><span class="s">{tr(x.v, on)}</span></div>)}
    <p class="soluk orn">{birim}{sinir ? <> <u class="k2" /> {sinirAd}</> : null}</p>{kutu}</div>;
}
