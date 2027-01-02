/* Kat planı: çizim ve üzerinde düzenleme. Ekranda X sağa, Y yukarıya; birim m */
import { useRef, useState, useEffect, useMemo } from 'preact/hooks';
import { tr, n0 } from '../motor/bicim.js';
import { cizgi, kolonKesit } from '../motor/tasiyici/geometri.js';
import { pozBul, TIPAD } from '../motor/tasiyici/veri.js';
import { katta, tutun, noktadaki } from '../motor/tasiyici/plan.js';
import { useGen } from './Cizim.jsx';
import { Ikon } from './parcalar.jsx';

const SN = { kolon: 'p-kol', perde: 'p-per', kiris: 'p-kir', doseme: 'p-dos' }, PL = 54, PB = 54, PS = 16, mm = l => [Math.min(...l), Math.max(...l)];
export function planKutu(B) {
  const X = [...B.x.map(a => a.u), ...B.kolon.map(c => n0(c.x)), ...['perde', 'kiris', 'doseme'].flatMap(t => B[t].flatMap(e => [e.x1, e.x2]))], Y = [...B.y.map(a => a.u), ...B.kolon.map(c => n0(c.y)), ...['perde', 'kiris', 'doseme'].flatMap(t => B[t].flatMap(e => [e.y1, e.y2]))];
  const [x0, x1] = X.length ? mm(X) : [0, 10], [y0, y1] = Y.length ? mm(Y) : [0, 10], p = 0.7; return { x0: x0 - p, x1: Math.max(x1, x0 + 1) + p, y0: y0 - p, y1: Math.max(y1, y0 + 1) + p };
}
const serit = (e, b, X, Y) => { const q = cizgi(e), a = -q.s * b / 2, c = q.c * b / 2; return 'M' + [[e.x1 + a, e.y1 + c], [e.x2 + a, e.y2 + c], [e.x2 - a, e.y2 - c], [e.x1 - a, e.y1 - c]].map(([x, y]) => X(x).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L') + 'Z'; };

/* Planın çizimi; ol: px/m. renk(tip, e): elemana sınıf ekler */
export function PlanCiz({ B, k, ol, X, Y, sec, renk = () => '', yazi = true }) {
  const bul = pozBul(B), ic = katta(k), sn = (t, e) => SN[t] + (sec?.has(e.no) ? ' sc' : '') + ' ' + renk(t, e), K = t => B[t].filter(ic), x0 = X(mm(B.x.length ? B.x.map(a => a.u) : [0])[0]) - 38, yA = Y(mm(B.y.length ? B.y.map(a => a.u) : [0])[0]) + 38, xS = Math.max(...(B.x.length ? B.x.map(a => X(a.u)) : [0])) + 12, yU = Math.min(...(B.y.length ? B.y.map(a => Y(a.u)) : [0])) - 12;
  const orta = e => [(X(e.x1) + X(e.x2)) / 2, (Y(e.y1) + Y(e.y2)) / 2];
  return <>
    <g class="bdos">{K('doseme').map(e => { const [x, y] = [Math.min(X(e.x1), X(e.x2)), Math.min(Y(e.y1), Y(e.y2))], w = Math.abs(X(e.x2) - X(e.x1)), h = Math.abs(Y(e.y2) - Y(e.y1)), p = bul('doseme', e.p, k), [ox, oy] = orta(e), b = Math.min(13, w * 0.16, h * 0.16); return <g key={e.no} class={sn('doseme', e)}><rect x={x} y={y} width={w} height={h} />{yazi && w > 34 && h > 26 && <><text x={ox} y={oy - b - 3} text-anchor="middle">{e.p}</text><path class="yn" d={[p?.yon !== 'y' && `M${ox - b} ${oy + 4}h${2 * b}`, p?.yon !== 'x' && `M${ox} ${oy + 4 - b}v${2 * b}`].filter(Boolean).join('')} /></>}</g>; })}</g>
    <g class="baks">{B.x.map(a => <g key={'x' + a.ad}><path d={`M${X(a.u)} ${yU}V${yA - 9}`} /><circle cx={X(a.u)} cy={yA} r="10" /><text x={X(a.u)} y={yA + 4.5} text-anchor="middle">{a.ad}</text></g>)}{B.y.map(a => <g key={'y' + a.ad}><path d={`M${xS} ${Y(a.u)}H${x0 + 9}`} /><circle cx={x0} cy={Y(a.u)} r="10" /><text x={x0} y={Y(a.u) + 4.5} text-anchor="middle">{a.ad}</text></g>)}</g>
    <g>{K('kiris').map(e => { const p = bul('kiris', e.p, k), b = Math.max(0.06, n0(p?.b) / 100), [ox, oy] = orta(e), L = Math.hypot(X(e.x2) - X(e.x1), Y(e.y2) - Y(e.y1)), dik = Math.abs(e.x2 - e.x1) < Math.abs(e.y2 - e.y1), r = b * ol / 2; return <g key={e.no} class={sn('kiris', e)}><path d={serit(e, b, X, Y)} />{[e.m1 && [e.x1, e.y1, e.x2, e.y2], e.m2 && [e.x2, e.y2, e.x1, e.y1]].filter(Boolean).map(([a, c, d, f], i) => { const u = Math.hypot(d - a, f - c) || 1, m = Math.min(0.45, u / 4); return <circle key={i} class="mf" cx={X(a + (d - a) / u * m)} cy={Y(c + (f - c) / u * m)} r="4" />; })}{yazi && L > 44 && <text class="hl" x={ox} y={oy} dy={-r - 4} text-anchor="middle" transform={dik ? `rotate(-90 ${ox} ${oy})` : undefined}>{e.p}</text>}</g>; })}</g>
    <g>{K('perde').map(e => { const p = bul('perde', e.p, k), b = Math.max(0.1, n0(p?.b) / 100), [ox, oy] = orta(e), dik = Math.abs(e.x2 - e.x1) < Math.abs(e.y2 - e.y1); return <g key={e.no} class={sn('perde', e)}><path d={serit(e, b, X, Y)} />{yazi && <text class="hl" x={ox} y={oy} dy={-b * ol / 2 - 4} text-anchor="middle" transform={dik ? `rotate(-90 ${ox} ${oy})` : undefined}>{e.p}</text>}</g>; })}
      {K('kolon').map(e => { const p = bul('kolon', e.p, k), q = kolonKesit(e, p || { b: 30, h: 30 }); return <g key={e.no} class={sn('kolon', e)}><rect x={X(q.x - q.bx / 2)} y={Y(q.y + q.by / 2)} width={q.bx * ol} height={q.by * ol} />{yazi && <text class="hl" x={X(q.x + q.bx / 2) + 4} y={Y(q.y - q.by / 2) + 12}>{e.p}</text>}</g>; })}</g></>;
}
/* Yerleşim: genişliğe ve yüksekliğe sığan ölçek */
export function planOlcek(B, w, enY = 560, zm = 1) { const q = planKutu(B), ol = Math.max(4, Math.min((w - PL - PS) / (q.x1 - q.x0), enY / (q.y1 - q.y0))) * zm, W = Math.max(zm > 1 ? 0 : w, (q.x1 - q.x0) * ol + PL + PS), H = (q.y1 - q.y0) * ol + PB + PS, kay = PL + Math.max(0, (W - PL - PS - (q.x1 - q.x0) * ol) / 2); return { ol, W, H, X: x => kay + (x - q.x0) * ol, Y: y => PS + (q.y1 - y) * ol, geri: (px, py) => [q.x0 + (px - kay) / ol, q.y1 - (py - PS) / ol] }; }
export function PlanResim({ B, k, w = 640, enY = 460, renk }) { const o = planOlcek(B, w, enY); return <svg class="bpln" width={o.W} height={o.H} viewBox={`0 0 ${o.W} ${o.H}`} role="img" aria-label={`Kat planı: ${B.kat[k]?.ad ?? ''}`}><PlanCiz B={B} k={k} ol={o.ol} X={o.X} Y={o.Y} renk={renk} /></svg>; }

export const elYazi = (B, tip, e, k) => { const p = pozBul(B)(tip, e.p, k); if (!p) return e.p; const L = tip === 'kolon' ? 0 : Math.hypot(e.x2 - e.x1, e.y2 - e.y1); return tip === 'kolon' ? `${TIPAD.kolon} ${e.p}, ${n0(p.b)} × ${n0(p.h)} cm` : tip === 'perde' ? `${TIPAD.perde} ${e.p}, ${tr(n0(p.b), 0)} cm kalınlık, ${tr(L, 2)} m` : tip === 'kiris' ? `${TIPAD.kiris} ${e.p}, ${n0(p.b)} × ${n0(p.h)} cm, ${tr(L, 2)} m` : `${TIPAD.doseme} ${e.p}, ${n0(p.h)} cm, ${tr(Math.abs(e.x2 - e.x1), 2)} × ${tr(Math.abs(e.y2 - e.y1), 2)} m`; };

/* Düzenleyici. arac: 'sec' ya da eleman türü. cizgi(x1,y1,x2,y2), nokta(x,y): yeni eleman; setSec(Set) */
export function BinaPlan({ B, k, arac, sec, setSec, nokta, cizgiKoy, renk }) {
  const [r, w] = useGen(900), [zm, setZ] = useState(1), [im, setIm] = useState(null), [bas, setBas] = useState(null), [kt, setKt] = useState(null), bs = useRef(null), svg = useRef(), dar = w < 560;
  const o = useMemo(() => planOlcek(B, w, dar ? 420 : 560, zm), [B, w, zm]), cizer = arac === 'kiris' || arac === 'perde';
  useEffect(() => { setBas(null); }, [arac, k]);
  useEffect(() => { const f = e => { if (e.key === 'Escape') { setBas(null); setKt(null); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const yer = e => { const b = svg.current.getBoundingClientRect(); return o.geri(e.clientX - b.left, e.clientY - b.top); }, tol = (e) => Math.max(0.08, (e.pointerType === 'touch' ? 22 : 13) / o.ol);
  const oynat = e => { const [x, y] = yer(e), b = bs.current; if (arac === 'sec') { if (b && b.fare && Math.hypot(e.clientX - b.cx, e.clientY - b.cy) > 6) { setKt([b.x, b.y, x, y]); setIm(null); } else setIm({ x, y, el: noktadaki(B, k, x, y, tol(e) / 2) }); } else if (arac === 'doseme') setIm({ x, y, el: noktadaki(B, k, x, y, 0.01) }); else setIm(tutun(B, k, x, y, tol(e))); };
  const basla = e => { if (e.button) return; const [x, y] = yer(e); bs.current = { x, y, cx: e.clientX, cy: e.clientY, fare: e.pointerType === 'mouse' }; if (e.pointerType === 'mouse') svg.current.setPointerCapture?.(e.pointerId); };
  const birak = e => {
    const b = bs.current; bs.current = null; if (!b) return; const [x, y] = yer(e), ek = e.shiftKey || e.ctrlKey || e.metaKey;
    if (kt) { const [a, c] = [mm([kt[0], kt[2]]), mm([kt[1], kt[3]])], ic = (p, q) => p >= a[0] && p <= a[1] && q >= c[0] && q <= c[1], s = new Set(ek ? sec : []); for (const t of ['kolon', 'perde', 'kiris', 'doseme']) for (const q of B[t]) if (katta(k)(q) && (t === 'kolon' ? ic(n0(q.x), n0(q.y)) : ic(q.x1, q.y1) && ic(q.x2, q.y2))) s.add(q.no); setKt(null); return setSec(s); }
    if (Math.hypot(e.clientX - b.cx, e.clientY - b.cy) > 9) return;
    if (arac === 'sec') { const q = noktadaki(B, k, x, y, tol(e)); if (!q) return ek || setSec(new Set()); const s = new Set(ek || e.pointerType === 'touch' && sec.size ? sec : []); s.has(q.e.no) ? s.delete(q.e.no) : s.add(q.e.no); return setSec(s); }
    const s = arac === 'doseme' ? { x, y } : tutun(B, k, x, y, tol(e)); if (!cizer) return nokta(s.x, s.y); if (!bas) return setBas(s); if (Math.hypot(s.x - bas.x, s.y - bas.y) < 0.05) return setBas(null); cizgiKoy(bas.x, bas.y, s.x, s.y); setBas(null);
  };
  const durum = arac === 'sec' ? im?.el ? elYazi(B, im.el.tip, im.el.e, k) : 'Elemana tıklayın; birden çok eleman için Shift’e basın ya da çerçeve çizin' : arac === 'doseme' ? 'Kiriş ve perdelerle çevrili göze tıklayın' : im ? `x = ${tr(im.x, 2)} m, y = ${tr(im.y, 2)} m${im.ad ? ` (${im.ad})` : ''}${bas ? `, boy ${tr(Math.hypot(im.x - bas.x, im.y - bas.y), 2)} m` : ''}` : cizer ? bas ? 'Bitiş noktasına tıklayın' : 'Başlangıç noktasına tıklayın' : 'Kolonun yerine tıklayın';
  const s = im && arac !== 'sec' && arac !== 'doseme' ? im : null;
  return <div class="bped"><div class="bpk" ref={r}><svg ref={svg} class={'bpln a-' + arac} width={o.W} height={o.H} viewBox={`0 0 ${o.W} ${o.H}`} role="application" aria-label={`Kat planı: ${B.kat[k]?.ad ?? ''}`} onPointerMove={oynat} onPointerDown={basla} onPointerUp={birak} onPointerCancel={() => { bs.current = null; setKt(null); }} onPointerLeave={() => setIm(null)}>
    <PlanCiz B={B} k={k} ol={o.ol} X={o.X} Y={o.Y} sec={sec} renk={renk} />
    {bas && <g class="bciz"><circle cx={o.X(bas.x)} cy={o.Y(bas.y)} r="5" />{s && <path d={`M${o.X(bas.x)} ${o.Y(bas.y)}L${o.X(s.x)} ${o.Y(s.y)}`} />}</g>}
    {s && <g class="btut"><path d={`M${o.X(s.x) - 9} ${o.Y(s.y)}h18M${o.X(s.x)} ${o.Y(s.y) - 9}v18`} />{s.tur !== 'ag' && <circle cx={o.X(s.x)} cy={o.Y(s.y)} r="7" />}</g>}
    {kt && <rect class="bkut" x={Math.min(o.X(kt[0]), o.X(kt[2]))} y={Math.min(o.Y(kt[1]), o.Y(kt[3]))} width={Math.abs(o.X(kt[2]) - o.X(kt[0]))} height={Math.abs(o.Y(kt[3]) - o.Y(kt[1]))} />}</svg></div>
    <div class="bpa"><span role="status">{durum}</span><div class="ara1"><button class="yalin kare" aria-label="Planı küçült" disabled={zm <= 1} onClick={() => setZ(z => Math.max(1, z / 1.5))}><Ikon ad="eksi" b={18} /></button><button class="yalin kare" aria-label="Planı büyüt" disabled={zm > 4} onClick={() => setZ(z => z * 1.5)}><Ikon ad="ekle" b={18} /></button></div></div></div>;
}
