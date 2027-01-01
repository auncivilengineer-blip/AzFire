/* Kesit, boykesit ve plan çizimleri. Boykesit ile plan, 3B'deki aynı çubuk yollarının izdüşümüdür. */
import { kucuk } from '../dil.js';
import { useRef, useState, useLayoutEffect } from 'preact/hooks';
import { kesimBoyu } from '../motor/cekirdek.js';
import { tr } from '../motor/bicim.js';
import { ROL } from './rol.js';
import { useIpucu } from './parcalar.jsx';
import { dikKesen, planTakim } from '../motor/yol.js';

export function useGen(ilk = 640) { const r = useRef(), [w, set] = useState(ilk); useLayoutEffect(() => { const e = r.current; if (!e) return; const f = () => e.clientWidth && set(e.clientWidth); f(); const o = new ResizeObserver(f); o.observe(e); return () => o.disconnect(); }, []); return [r, w]; }
const b1 = x => tr(x, 1);
/* Ölçü çizgisi: uçlarda eğik çentik. yatay: y sabit, dikey: x sabit */
export function Olcu({ x1, y1, x2, y2, t, alt, kucuk, sag }) {
  const d = Math.abs(x2 - x1) < .01, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, c = 4;
  return <g class="olc"><path d={`M${x1} ${y1}L${x2} ${y2}M${x1 - c} ${y1 + c}l${2 * c} ${-2 * c}M${x2 - c} ${y2 + c}l${2 * c} ${-2 * c}`} />
    {d ? <text x={mx + (sag ? 15 : -6)} y={my} text-anchor="middle" transform={`rotate(-90 ${mx + (sag ? 15 : -6)} ${my})`} class={kucuk ? 'k' : ''}>{t}</text> : <text x={mx} y={alt ? my + 15 : my - 6} text-anchor="middle" class={kucuk ? 'k' : ''}>{t}</text>}</g>;
}
const renk = r => `var(--r-${r})`;

export function Kesit({ k, gen = 420, yuk = 330, olcu = true }) {
  const [ver, kutu] = useIpucu(), D = !!k.daire, tb = k.tabla ? Math.min(60, Math.max(26, k.b)) : 0, W = k.b + tb * 2 * (k.tablaYon === 'L' ? .5 : 1), Hh = k.h + (k.ust ? 34 : 0), pay = olcu ? 46 : 10;
  const o = Math.max(.2, Math.min((gen - pay - (olcu ? 16 : 10)) / W, (yuk - pay - 14) / Hh)), cx = pay + (gen - pay - 14) / 2, top = 12 + (k.ust ? 34 * o : 0), X = x => cx + x * o, Y = y => top + (k.h / 2 - y) * o, H = top + k.h * o + (olcu ? 34 : 10);
  const x0 = X(-k.b / 2), x1 = X(k.b / 2), y0 = Y(k.h / 2), y1 = Y(-k.h / 2), st = c => Math.max(1.4, c / 10 * o);
  const etr = (e, i) => { const c = st(e.cap), r = Math.max(3, 3 * e.cap / 10 * o), d = e.cap / 20 * o; if (e.daire) return <circle key={i} cx={X(0)} cy={Y(0)} r={e.daire / 2 * o - d} fill="none" stroke={renk('etriye')} stroke-width={c} />;
    const a = X(e.x - e.a / 2) + d, b = Y(e.y + e.b / 2) + d, u = Math.min(9 * o * e.cap / 10 + 2, 26); return <g key={i} fill="none" stroke={renk('etriye')} stroke-width={c} stroke-linecap="round"><rect x={a} y={b} width={e.a * o - 2 * d} height={e.b * o - 2 * d} rx={r} /><path d={`M${a + r * .293} ${b + r * 1.707}l${u} ${u}M${a + r * 1.707} ${b + r * .293}l${u} ${u}`} /></g>; };
  const say = {}; k.cubuk.forEach(c => { const a = c.rol + c.cap; (say[a] ||= { ...c, n: 0 }).n++; });
  return <div class="cz"><svg width={gen} height={H} viewBox={`0 0 ${gen} ${H}`} role="img" aria-label={`${k.ad}: ${b1(k.b)} × ${b1(k.h)} cm, ${Object.values(say).map(s => s.n + 'Ø' + s.cap).join(', ')}`}>
    <g class="bet">{k.ust && <path d={`M${X(-k.ust.b / 2)} ${y0}V${y0 - 34 * o}M${X(k.ust.b / 2)} ${y0}V${y0 - 34 * o}`} class="km" />}
      {D ? <circle cx={X(0)} cy={Y(0)} r={k.b / 2 * o} /> : k.tabla ? <path d={k.tablaYon === 'L' ? `M${x0} ${y1}V${y0}H${x1 + tb * o}V${y0 + k.tabla * o}H${x1}V${y1}Z` : `M${x0} ${y1}V${y0 + k.tabla * o}H${x0 - tb * o}V${y0}H${x1 + tb * o}V${y0 + k.tabla * o}H${x1}V${y1}Z`} /> : k.poly ? <path fill-rule="evenodd" d={[k.poly, ...(k.bosluk || [])].map(q => 'M' + q.map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z').join('')} /> : <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} />}</g>
    {k.yatayYol && <g fill="none" stroke={renk('yatay')} stroke-width={st(k.yatayYol.cap)} stroke-linecap="round" stroke-linejoin="round">{k.yatayYol.yol.map((p, i) => <path key={i} d={'M' + p.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L')} />)}</g>}
    {k.yatay && <g fill="none" stroke={renk('yatay')} stroke-width={st(k.yatay.cap)} stroke-linecap="round">{[1, -1].map(s => <path key={s} d={`M${X(-k.yatay.x) + 2} ${Y(s * k.yatay.y)}H${X(k.yatay.x) - 2}`} />)}</g>}
    {[k.hat, k.hat2].map((q, i) => q && <path key={'h' + i} fill="none" stroke={renk('boyuna')} stroke-width={st(q.cap)} stroke-linecap="round" stroke-linejoin="round" d={`M${X(-q.x)} ${Y(q.y + (q.gn || 0))}V${Y(q.y)}H${X(q.x)}V${Y(q.y + (q.gn || 0))}`} />)}
    {k.ciroz.map((c, i) => { const dik = Math.abs(c.x2 - c.x1) < .01, L = Math.min(8 * c.cap / 10 * o + 2, 22), xa = X(c.x1), ya = Y(c.y1), xb = X(c.x2), yb = Y(c.y2); return <path key={i} fill="none" stroke={renk('ciroz')} stroke-width={st(c.cap)} stroke-linecap="round" stroke-linejoin="round" d={dik ? `M${xa + L * .8} ${ya - L * .8}L${xa} ${ya}L${xb} ${yb}l${L * .8} ${L * .8}` : `M${xa + L * .8} ${ya + L * .8}L${xa} ${ya}L${xb} ${yb}l${-L * .8} ${L * .8}`} />; })}
    {k.etriye.map(etr)}
    {k.cubuk.map((c, i) => <circle key={i} cx={X(c.x)} cy={Y(c.y)} r={Math.max(2.4, c.cap / 20 * o)} fill={renk(c.rol)} stroke="var(--panel)" stroke-width="1" {...ver(<><b>{say[c.rol + c.cap].n}Ø{c.cap} {kucuk(ROL[c.rol])}</b>Bu kesitte</>)} />)}
    {olcu && <><Olcu x1={x0} x2={x1} y1={y1 + 14} y2={y1 + 14} t={D ? 'Ø ' + b1(k.b) : b1(k.b)} alt /><Olcu x1={Math.min(x0, X(-W / 2)) - 14} x2={Math.min(x0, X(-W / 2)) - 14} y1={y1} y2={y0} t={b1(k.h)} />{k.tabla && <Olcu x1={X(W / 2) + 0} x2={X(W / 2) + 0} y1={y0 + k.tabla * o} y2={y0} t={b1(k.tabla)} kucuk />}{k.kalin && k.kalin.map(([a, b, c, d, t], i) => <Olcu key={i} x1={X(a)} y1={Y(b)} x2={X(c)} y2={Y(d)} t={b1(t)} kucuk />)}</>}
  </svg>{kutu}</div>;
}

/* Bir takımdaki aralık (cm), eşit aralıklıysa */
const araliklar = t => { const d = new Set(), e = [0, 1, 2].find(i => new Set(t.yer.map(y => Math.round(y[i] * 10))).size > 1); if (e == null) return ''; const v = [...new Set(t.yer.map(y => Math.round(y[e] * 100) / 100))].sort((a, b) => a - b); for (let i = 1; i < v.length; i++) d.add(Math.round((v[i] - v[i - 1]) * 10) / 10); const l = [...d]; return v.length > 2 && Math.max(...l) - Math.min(...l) < .35 ? b1(Math.max(...l)) : ''; };
const dMetni = (t, ayar) => { const a = t.rol === 'montaj' ? '' : araliklar(t); let L = ''; if (!t.ornek) try { L = ` L=${b1(kesimBoyu(t, ayar) / 10)}`; } catch { /* boy yok */ } return `${a ? '' : t.yer.length}Ø${t.cap}${a ? '/' + a : ''}${L}`; };

export function Boykesit({ u, ayar, poz, gen = 760, enY = 520 }) {
  // u.kir = [üst, alt]: uzun kazıkta bu aralık atlanır, çizim kısalır; ölçü yazıları gerçek boyu söyler
  const kr = u.kir, KB = 16, f = z => !kr || z >= kr[0] ? z : z <= kr[1] ? z + kr[0] - kr[1] - KB : null;
  const dik = u.eksen === 'z', gv = u.govde.map(b => b.tip === 'silindir' ? { a0: (b.x || 0) - b.r, a1: (b.x || 0) + b.r, z0: f(b.z), z1: b.z + b.dz, komsu: b.komsu, dar: true } : { a0: b.x, a1: b.x + b.dx, z0: b.z, z1: b.z + b.dz, komsu: b.komsu, poly: b.poly });
  let A0 = 1e9, A1 = -1e9, Z0 = 1e9, Z1 = -1e9; const gor = new Set(), cz = [];
  for (const t of u.takimlar) for (const q of t.yer) for (const p of t.varyant[q[3] || 0]) {
    const n = u.nokta && dikKesen(p, q); if (n) { const k = t.rol + n.map(v => Math.round(v * 2)).join(); if (!gor.has(k)) { gor.add(k); cz.push({ n, t }); } continue; }
    const l = []; for (const n of p) { const zz = f(n[2] + q[2]); if (zz === null) continue; const s = [Math.round((n[0] + q[0]) * 10) / 10, Math.round(zz * 10) / 10], e = l.at(-1); if (!e || Math.abs(e[0] - s[0]) + Math.abs(e[1] - s[1]) > .15) l.push(s); }
    if (l.length < 2) continue; const k = t.rol + l.join(); if (gor.has(k)) continue; gor.add(k); cz.push({ l, t }); for (const [a, z] of l) { A0 = Math.min(A0, a); A1 = Math.max(A1, a); Z0 = Math.min(Z0, z); Z1 = Math.max(Z1, z); }
  }
  for (const g of gv) { A0 = Math.min(A0, g.a0); A1 = Math.max(A1, g.a1); Z0 = Math.min(Z0, g.z0); Z1 = Math.max(Z1, g.z1); }
  const OL = (u.olcu || []).map(([a, b, c, d, ...k]) => [a, f(b), c, f(d), ...k]), ol = OL.length > 0; for (const [a, b, c, d] of [...OL, ...(u.zemin || []).map(l => l.flat())]) { A0 = Math.min(A0, a, c); A1 = Math.max(A1, a, c); Z0 = Math.min(Z0, b, d); Z1 = Math.max(Z1, b, d); }
  const yazili = OL.some(k => k[5]), sol = dik ? 20 : yazili ? 84 : ol ? 26 : 16, sagP = dik ? Math.min(230, gen * .42) : ol ? 26 : 16, ustP = ol ? 24 : 16, altP = dik ? 20 : u.bolgeler.length ? 62 : ol ? 26 : 16, o = Math.min((gen - sol - sagP) / (A1 - A0), (enY - altP - ustP) / (Z1 - Z0)), H = (Z1 - Z0) * o + altP + ustP, kay = Math.max(0, ((gen - sol - sagP) - (A1 - A0) * o) / 2) * (dik ? .6 : 1), X = a => sol + kay + (a - A0) * o, Y = z => ustP + (Z1 - z) * o;
  const ce = u.takimlar.find(t => t.rol === 'etriye')?.cap, sagX = X(A1) + 14, altY = Y(Z0) + 16, sira = { boyuna: 2, filiz: 3, ilave: 4 }; cz.sort((a, b) => (sira[a.t.rol] || 0) - (sira[b.t.rol] || 0));
  const dar = u.bolgeler.some(b => !dik && (b.son - b.bas) * o < 74);
  return <svg width={gen} height={H} viewBox={`0 0 ${gen} ${H}`} class="bk" role="img" aria-label="Boykesit">
    <g class="bet">{gv.map((g, i) => g.poly ? <path key={i} class={g.komsu ? 'komsu' : ''} d={'M' + g.poly.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L') + 'Z'} /> : <rect key={i} class={g.komsu ? 'komsu' : ''} x={X(g.a0)} y={Y(g.z1)} width={(g.a1 - g.a0) * o} height={(g.z1 - g.z0) * o} />)}</g>
    {(u.zemin || []).map((l, i) => <path key={'z' + i} class="zem" d={'M' + l.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')} />)}
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">{cz.map(({ l, t, n }, i) => n ? <circle key={i} cx={X(n[0])} cy={Y(n[1])} r={Math.max(1.6, t.cap / 20 * o)} fill={renk(t.rol)} /> : <path key={i} d={'M' + l.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')} stroke={renk(t.rol)} stroke-width={Math.max(t.rol === 'etriye' || t.rol === 'ciroz' ? 1.1 : 1.7, t.cap / 10 * o * .9)} stroke-dasharray={t.hayalet ? '5 4' : undefined} opacity={t.hayalet ? .55 : t.rol === 'ciroz' ? .8 : 1} />)}</g>
    {kr && gv.filter(g => g.dar).map((g, i) => { const a = X(g.a0) - 5, b = X(g.a1) + 5, y = Y(kr[0]), e = y + KB * o, k = (b - a) / 4, z = Math.min(5, KB * o / 3); return <g key={'k' + i}><path class="kir" d={`M${a} ${y}l${k} ${-z}l${k} ${2 * z}l${k} ${-2 * z}l${k} ${z}V${e}l${-k} ${-z}l${-k} ${2 * z}l${-k} ${-2 * z}l${-k} ${z}Z`} /><path class="kirc" d={`M${a} ${y}l${k} ${-z}l${k} ${2 * z}l${k} ${-2 * z}l${k} ${z}M${b} ${e}l${-k} ${-z}l${-k} ${2 * z}l${-k} ${-2 * z}l${-k} ${z}`} /></g>; })}
    {OL.map(([a, b, c, d, ters, t], i) => { const dus = Math.abs(c - a) < .01, iki = dus && !ters && t?.split(', '); return <g key={'o' + i}><Olcu x1={X(a)} y1={Y(b)} x2={X(c)} y2={Y(d)} t={iki ? '' : t || b1(dus ? Math.abs(d - b) : Math.abs(c - a))} alt={ters} sag={ters} />{iki && iki.map((s, j) => <text key={j} class="yz" text-anchor="end" x={X(a) - 8} y={(Y(b) + Y(d)) / 2 + 4 + (j - (iki.length - 1) / 2) * 14}>{s}</text>)}</g>; })}
    {u.bolgeler.map((b, i) => dik ? <g key={i}><Olcu x1={sagX} x2={sagX} y1={Y(b.bas)} y2={Y(b.son)} t="" />{(b.son - b.bas) * o > 15 && <text class="yz" x={sagX + 10} y={Y((b.bas + b.son) / 2) + ((b.son - b.bas) * o > 34 ? -3 : 4)}>Ø{ce}/{b1(b.s)}, {b1(b.son - b.bas)} cm{(b.son - b.bas) * o > 34 && <tspan class="sl" x={sagX + 10} dy="16">{b.ad}</tspan>}</text>}</g>
      : <g key={i}><Olcu x1={X(b.bas)} x2={X(b.son)} y1={altY} y2={altY} t="" /><text class="yz" x={(X(b.bas) + X(b.son)) / 2} y={altY + 17} text-anchor="middle">Ø{ce}/{b1(b.s)}{!dar && <tspan class="sl" x={(X(b.bas) + X(b.son)) / 2} dy="16">{b1(b.son - b.bas)} cm</tspan>}</text></g>)}
  </svg>;
}

/* Döşeme, radye, temel: her takımdan bir çubuk yatırılmış çizilir, ötekiler ince */
export function Plan({ u, ayar, poz, gen = 760, enY = 560, kat }) {
  const p = u.plan, tm = p.temel, x0 = p.x0 ?? (tm && p.cx ? -p.Lx / 2 : 0), y0 = p.y0 ?? (tm && p.cy ? -p.Ly / 2 : 0), ek = p.ek ?? (tm ? 0 : p.bk / 2), pay = 44, o = Math.min((gen - pay - 20) / (p.Lx + 2 * ek), (enY - pay - 20) / (p.Ly + 2 * ek)), kay = (gen - pay - 20 - (p.Lx + 2 * ek) * o) / 2, X = x => pay + kay + (x - x0 + ek) * o, Y = y => 16 + (p.Ly + ek - (y - y0)) * o, H = (p.Ly + 2 * ek) * o + pay + 16;
  const l = planTakim(u, kat).sort((a, b) => (b.rol === 'montaj') - (a.rol === 'montaj')), kutu = [], degen = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const yat = p.duz ? 0 : 1; // kırık çubuk planda izdüşümüyle çizilir, yana yatırılmaz
  return <svg width={gen} height={H} viewBox={`0 0 ${gen} ${H}`} class="bk" role="img" aria-label="Donatı planı">
    <g class="bet">{u.govde.filter(b => b.tip !== 'silindir').sort((a, b) => (a.komsu ? 1 : 0) - (b.komsu ? 1 : 0)).map((b, i) => <rect key={i} class={b.komsu ? 'komsu' : ''} x={X(b.x)} y={Y(b.y + b.dy)} width={b.dx * o} height={b.dy * o} />)}{u.govde.filter(b => b.tip === 'silindir' && b.x !== undefined).map((b, i) => <path key={'s' + i} class="hat" d={`M${X(b.x - b.r)} ${Y(b.y)}a${b.r * o} ${b.r * o} 0 1 0 ${2 * b.r * o} 0a${b.r * o} ${b.r * o} 0 1 0 ${-2 * b.r * o} 0`} />)}{p.hat && <path class="hat" d={p.hat.map(([a, b, c, d]) => `M${X(a).toFixed(1)} ${Y(b).toFixed(1)}L${X(c).toFixed(1)} ${Y(d).toFixed(1)}`).join('')} />}</g>
    {l.map((t, ti) => {
      const P = t.varyant[0][0], xy = Math.abs(P.at(-1)[0] - P[0][0]) + Math.max(...P.map(q => q[0])) - Math.min(...P.map(q => q[0])) > 1, a0 = P[Math.floor(P.length / 2)], w = Math.max(2, t.cap / 10 * o), yz = (poz?.(t) ? poz(t) + ' ' : '') + dMetni(t, ayar), ters = (/^(alt|bottom)/.test(t.ad) ? 1 : -1) * yat, zz = xy ? P.reduce((m, n) => /^(alt|bottom)/.test(t.ad) ? Math.min(m, n[2]) : Math.max(m, n[2]), a0[2]) : P.reduce((m, n) => /^(alt|bottom)/.test(t.ad) ? Math.min(m, n[2]) : Math.max(m, n[2]), a0[2]);
      const dene = (f, h) => { const q = t.yer[Math.min(t.yer.length - 1, Math.floor(t.yer.length * f))], nokta = P.map(n => xy ? [X(n[0] + q[0]), Y(n[1] + q[1] + (n[2] - zz) * ters)] : [X(n[0] + q[0] - (n[2] - zz) * ters), Y(n[1] + q[1])]), uz = xy ? [Math.min(...nokta.map(n => n[0])), Math.max(...nokta.map(n => n[0]))] : [Math.min(...nokta.map(n => n[1])), Math.max(...nokta.map(n => n[1]))], ort = h > 1 ? uz[1] + yz.length * 3.4 + 6 : h < 0 ? uz[0] - yz.length * 3.4 - 6 : uz[0] + (uz[1] - uz[0]) * h, sx = xy ? ort : nokta[Math.floor(nokta.length / 2)][0], sy = xy ? nokta[Math.floor(nokta.length / 2)][1] : ort, en = yz.length * 3.4, r = xy ? [sx - en, sy - w / 2 - 18, sx + en, sy] : [sx - w / 2 - 18, sy - en, sx, sy + en]; return { nokta, sx, sy, r, c: xy ? [uz[0], sy - w / 2, uz[1], sy + w / 2] : [sx - w / 2, uz[0], sx + w / 2, uz[1]] }; };
      // Etiket, çizim sınırı içinde, önceki etiketlere ve kalın çubuklara değmeyen ilk yere konur
      const sn = [X(x0) - ek * o, 16, X(x0 + p.Lx) + ek * o, H - 44], ic = d => d.r[0] >= sn[0] && d.r[2] <= sn[2] && d.r[1] >= sn[1] && d.r[3] <= sn[3] && (xy ? d.sy > sn[1] && d.sy < sn[3] : d.sx > sn[0] && d.sx < sn[2]);
      const ilk = [.36, .3, .66, .72, .5, .5][ti % 6], ceza = d => (ic(d) ? 0 : 3) + kutu.reduce((n, q) => n + (degen(d.r, q.r) ? 2 : 0) + (degen(d.r, q.c) ? 1 : 0) + (degen(d.c, q.r) ? 1 : 0), 0);
      let k = null, en = Infinity; for (const f of [ilk, .5, .15, .85, .4, .6, .33, .67, .25, .75, .2, .8, .45, .55, .1, .9, .05, .95]) { for (const h of [.5, .2, .8, .35, .65, .1, .9, 2, -1]) { const d = dene(f, h), c = ceza(d); if (c < en) { en = c; k = d; } if (!c) break; } if (!en) break; }
      kutu.push(k); const { nokta, sx, sy } = k;
      return <g key={ti}><g fill="none" stroke={renk(t.rol)} stroke-width="1" opacity=".3"><path d={t.yer.map(q => 'M' + t.varyant[q[3] || 0][0].map(n => X(n[0] + q[0]).toFixed(1) + ' ' + Y(n[1] + q[1]).toFixed(1)).join('L')).join('')} /></g>
        <path d={'M' + nokta.map(n => n[0].toFixed(1) + ' ' + n[1].toFixed(1)).join('L')} fill="none" stroke={renk(t.rol)} stroke-width={w} stroke-linejoin="round" stroke-linecap="round" />
        <text class="yz hl" text-anchor="middle" x={sx} y={sy - w / 2 - 5} transform={xy ? undefined : `rotate(-90 ${sx} ${sy}) translate(0 0)`}>{yz}</text></g>;
    })}
    {(p.zx || [x0, x0 + p.Lx]).slice(1).map((b, i) => { const a = (p.zx || [x0])[i]; return <Olcu key={'z' + i} x1={X(a)} x2={X(b)} y1={H - 26} y2={H - 26} t={b1(b - a)} alt />; })}<Olcu x1={X(x0) - ek * o - 16} x2={X(x0) - ek * o - 16} y1={Y(y0)} y2={Y(y0 + p.Ly)} t={b1(p.Ly)} />
  </svg>;
}
