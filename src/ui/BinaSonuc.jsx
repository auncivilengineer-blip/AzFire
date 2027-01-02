/* Bina çözümünün sonuçları: özet, denetimler, katlar, modlar, taban kuvvetleri; seçili elemanın kuvvetleri */
import { useMemo } from 'preact/hooks';
import { n0, tr } from '../motor/bicim.js';
import { yuzde, binde } from '../dil.js';
import { oku } from '../motor/tasiyici/analiz.js';
import { geometri } from '../motor/tasiyici/geometri.js';
import { yerAdi } from '../motor/tasiyici/aktar.js';
import { SIMGE } from '../motor/sismik.js';
import { degistir, git } from './depo.js';
import { durumVek, elKuvvet, haller, halAd, sayiK, KUVVET_BAS, elAd } from './binaAd.js';
import { DurumSim, Top } from './parcalar.jsx';
import { DenetimSatir } from './Denetim.jsx';
import { Cubuklar } from './Grafik.jsx';

const SIRA = { uygunsuz: 0, uyari: 1, uygun: 2, bilgi: 3 }, pay = x => yuzde(tr(x * 100, 1)), enB = l => l.reduce((a, b) => b > a ? b : a, 0);
export const binaSatirlari = s => [...s.satir, ...(s.dep?.liste || [])].map((x, i) => [x, i]).sort((a, b) => SIRA[a[0].durum] - SIRA[b[0].durum] || a[1] - b[1]).map(a => a[0]);
/* Katların deprem kuvvetleri, kesmeleri ve ötelemeleri, alttan üste */
export function katTablo(s) {
  const d = s.dep && !s.dep.hata ? s.dep : null, V = (h, k, a) => s.hal[h] ? Math.abs(oku.kat(s.hal[h].v, s.Dz.kat[k])[a]) : null;
  return s.B.kat.map((q, k) => ({ ad: q.ad, z: s.G.z[k + 1], w: s.kutle[k].w, ...(d && { Fx: d.modal ? null : d.Fx[k], Fy: d.modal ? null : d.Fy[k], Vx: V('Ex', k, 'Vx'), Vy: V('Ey', k, 'Vy'), ox: d.hx?.oran[k], oy: d.hy?.oran[k], sx: d.hx?.sn[k], sy: d.hy?.sn[k], ex: d.eta.x[k], ey: d.eta.y[k] }) }));
}
/* Kolon ve perdelerin taban kuvvetleri; depremde X depreminin X, Y depreminin Y yönündeki kuvvetleri */
export function tabanTablo(s) {
  const G = geometri(s.B), { Dz } = s, l = []; for (const q of Dz.kolon) if (!q.k) { const e = s.B.kolon.find(c => c.no === q.no), f = h => s.hal[h] && elKuvvet(s, s.hal[h].v, 'kolon', 0, e), x = f('Ex'), y = f('Ey'); l.push({ ad: e.p, yer: yerAdi(s.B, n0(e.x), n0(e.y)), G: f('G')?.[0], Q: f('Q')?.[0], Nx: x?.[0], Vx: x?.[1], Mx: x?.[2], Ny: y?.[0], Vy: y?.[4], My: y?.[5] }); }
  for (const q of Dz.grup) if (!q.k) { const f = h => s.hal[h] && oku.grup(s.hal[h].v, q).a, x = f('Ex'), y = f('Ey'), w = q.nolar.map(n => G.kat?.[0].Pk.find(p => p.no === n)).filter(Boolean); l.push({ ad: [...new Set(w.map(p => p.p))].join(' + '), yer: w.length ? yerAdi(s.B, w[0].x1, w[0].y1, w[0].x2, w[0].y2) : '', G: f('G')?.N, Q: f('Q')?.N, Nx: x?.N, Vx: x?.Vx, Mx: x?.My, Ny: y?.N, Vy: y?.Vy, My: y?.Mx }); } return l;
}
const Kutu = ({ d, children }) => <div class={'not ' + d}><DurumSim d={d} /><div>{children}</div></div>;
export const Uyarilar = ({ l, d = 'uyari', bas }) => l?.length ? <Kutu d={d}>{bas && <b>{bas}</b>}{l.length === 1 && !bas ? l[0] : <ul class="bul">{l.slice(0, 12).map((x, i) => <li key={i}>{x}</li>)}{l.length > 12 && <li>…ve {l.length - 12} satır daha</li>}</ul>}</Kutu> : null;

export function ozetKart(s) {
  const d = s.dep && !s.dep.hata ? s.dep : null, W = s.kutle.reduce((a, k) => a + k.w, 0), K = d && katTablo(s), ot = K && ['x', 'y'].map(y => K.reduce((a, k) => { const o = k['o' + y], n = k['s' + y]; return o != null && n && (!a || o / n > a.r) ? { r: o / n, o, n, y, ad: k.ad } : a; }, null)).filter(Boolean).sort((a, b) => b.r - a.r)[0];
  const b = d?.beta || { x: 1, y: 1 }, Vt = d && (d.modal ? [d.Vmod.x * b.x, d.Vmod.y * b.y] : [d.Vx, d.Vy]);
  return [['Periyot X / Y', `${tr(s.Tx, 2)} / ${tr(s.Ty, 2)}`, 's', d && `Hesapta ${tr(d.TpX, 2)} ve ${tr(d.TpY, 2)} s`], ['Deprem ağırlığı', tr(W, 0), 'kN', `${s.G.N} kat, ${tr(s.G.z.at(-1), 1)} m`], d && ['Taban kesmesi X / Y', `${tr(Vt[0], 0)} / ${tr(Vt[1], 0)}`, 'kN', `Ağırlığın ${pay(Vt[0] / W)} ve ${pay(Vt[1] / W)} kadarı`], ot && ['En büyük kat ötelemesi', binde(tr(ot.o * 1000, 1)), '', `Sınır ‰${tr(ot.n * 1000, 1)}; ${ot.ad}, ${ot.y.toUpperCase()} yönü`]].filter(Boolean);
}
const KT = ({ s }) => { const l = katTablo(s), d = s.dep && !s.dep.hata, F = d && !s.dep.modal, sm = SIMGE[s.kod], o = x => x == null ? '–' : tr(x * 1000, 2), v = x => x == null ? '–' : tr(x, 0); return <div class="kay"><table class="t2 sirali"><thead><tr><th>Kat</th><th class="s">Kot (m)</th><th class="s">Ağırlık (kN)</th>{F && <><th class="s">Fx (kN)</th><th class="s">Fy (kN)</th></>}{d && <><th class="s">Vx (kN)</th><th class="s">Vy (kN)</th><th class="s">{sm.oran}, X (‰)</th><th class="s">{sm.oran}, Y (‰)</th><th class="s">{sm.eta}, X</th><th class="s">{sm.eta}, Y</th></>}</tr></thead><tbody>{[...l].reverse().map(k => <tr key={k.ad}><td>{k.ad}</td><td class="s">{tr(k.z, 2)}</td><td class="s">{tr(k.w, 0)}</td>{F && <><td class="s">{v(k.Fx)}</td><td class="s">{v(k.Fy)}</td></>}{d && <><td class="s">{v(k.Vx)}</td><td class="s">{v(k.Vy)}</td><td class="s">{o(k.ox)}</td><td class="s">{o(k.oy)}</td><td class="s">{tr(k.ex, 2)}</td><td class="s">{tr(k.ey, 2)}</td></>}</tr>)}</tbody></table></div>; };
const ModT = ({ s, n = 12 }) => { let x = 0, y = 0; return <div class="kay"><table class="t2 sirali"><thead><tr><th>Mod</th><th class="s">T (s)</th><th class="s">X kütlesi</th><th class="s">Y kütlesi</th><th class="s">Burulma</th><th class="s">X toplamı</th><th class="s">Y toplamı</th></tr></thead><tbody>{s.mod.slice(0, n).map((m, i) => { x += m.mx; y += m.my; return <tr key={i}><td>{i + 1}</td><td class="s">{tr(m.T, 3)}</td><td class="s">{pay(m.mx)}</td><td class="s">{pay(m.my)}</td><td class="s">{pay(m.mt)}</td><td class="s">{pay(x)}</td><td class="s">{pay(y)}</td></tr>; })}</tbody></table></div>; };
const TabT = ({ s }) => { const l = tabanTablo(s), d = !!s.hal.Ex, v = x => x == null ? '–' : tr(Math.abs(x) < 0.5 ? 0 : x, 0); return <div class="kay"><table class="t2 sirali"><thead><tr><th>Eleman</th><th>Yer</th><th class="s">N, G</th><th class="s">N, Q</th>{d && <><th class="s">N, EX</th><th class="s">V, EX</th><th class="s">M, EX</th><th class="s">N, EY</th><th class="s">V, EY</th><th class="s">M, EY</th></>}</tr></thead><tbody>{l.map((q, i) => <tr key={i}><td>{q.ad}</td><td>{q.yer}</td><td class="s">{v(q.G)}</td><td class="s">{v(q.Q)}</td>{d && <><td class="s">{v(q.Nx)}</td><td class="s">{v(q.Vx)}</td><td class="s">{v(q.Mx)}</td><td class="s">{v(q.Ny)}</td><td class="s">{v(q.Vy)}</td><td class="s">{v(q.My)}</td></>}</tr>)}</tbody></table></div>; };
const Denge = ({ s }) => <p class="soluk">Denge: {Object.entries(s.denge).map(([t, q]) => `${t} yükünün toplamı ${tr(q.Wm, 0)} kN, taban tepkisi ${tr(q.R, 0)} kN`).join('; ')}.</p>;

export function BinaSonuc({ s, D }) {
  const l = useMemo(() => binaSatirlari(s), [s]), d = s.dep && !s.dep.hata ? s.dep : null, K = d && katTablo(s), sm = SIMGE[s.kod], cok = y => s.kod === 'tr' && d && s.dep.sis[y] === 'birlikte' && s.dep.pay[y][0] > 0.75 * s.dep.pay[y][1], gec = ['x', 'y'].filter(cok), dx = D.deprem.sistem, dy = D.deprem.sistemY || dx, A = (y, v) => degistir(D => ({ ...D, deprem: { ...D.deprem, ...(y === 'x' ? { sistem: v, sistemY: dy } : { sistemY: v }) } }));
  const ot = y => <section class="panel"><header><h2>{y === 'x' ? 'Kat ötelemesi, X yönü' : 'Kat ötelemesi, Y yönü'}</h2></header><Cubuklar birim="‰" on={2} sinir={enB(K.map(k => (k['s' + y] || 0) * 1000))} sinirAd={`sınır ‰${tr(enB(K.map(k => (k['s' + y] || 0) * 1000)), 1)}`} l={[...K].reverse().map(k => ({ ad: k.ad, v: (k['o' + y] || 0) * 1000, kotu: k['s' + y] && k['o' + y] > k['s' + y], ac: <>{sm.oran} = {binde(tr(k['o' + y] * 1000, 2))}<br />{sm.eta} = {tr(k['e' + y], 2)}</> }))} /></section>;
  return <div class="yig"><Top l={ozetKart(s)} />
    {s.dep?.hata && <Kutu d="uyari">Deprem hesabı yapılamadı: {s.dep.hata}. <button class="ln" onClick={() => git('deprem')}>Deprem sayfası</button></Kutu>}<Uyarilar l={s.uyari} />
    {gec.map(y => ({ x: dx, y: dy }[y] === 'A15') && <Kutu key={y} d="uyari">{y === 'x' ? 'X' : 'Y'} yönünde perdeler devrilme momentinin {pay(d.pay[y][0] / d.pay[y][1])} kadarını taşıyor; %75’i aşınca çerçeveli perdeli sistem (A15) sayılmaz. <button class="ln" onClick={() => A(y, 'A13')}>Bu yönde perdeli sistem A13, R = 6 ile hesapla</button></Kutu>)}
    <section class="panel dnk"><header><h2>Bina denetimleri</h2></header><ul>{l.map((x, i) => <DenetimSatir key={x.madde + x.ad + i} x={x} />)}</ul></section>
    <section class="panel"><header><h2>Katlar</h2>{d && <p class="soluk">{d.modal ? 'Kesmeler mod birleştirmeden, öteleme en elverişsiz dışmerkezlikten.' : 'Kuvvetler eşdeğer deprem yükünden, öteleme en elverişsiz dışmerkezlikten.'}</p>}</header><KT s={s} /></section>
    {d && K.some(k => k.ox != null) && <div class="iki es">{ot('x')}{ot('y')}</div>}
    <section class="panel"><details><summary>Titreşim modları</summary><ModT s={s} /></details></section>
    <section class="panel"><details><summary>Taban kuvvetleri, kN ve kNm</summary><p class="soluk">EX satırları X yönündeki, EY satırları Y yönündeki kesme ve momenttir. Kollu perdede kuvvetler grubun ağırlık merkezindedir. N basınçta artıdır.</p><TabT s={s} /><Denge s={s} /></details></section>
  </div>;
}

/* Seçili elemanın yük durumlarındaki kuvvetleri */
export function ElKuvvet({ s, tip, e, k, bag }) {
  if (tip === 'doseme') return <p class="soluk">Döşeme yükü kirişlere ve perdelere dağıtılır. Döşemenin kendi momentleri, elemanlara yazıldıktan sonra Elemanlar sayfasında hesaplanır.</p>;
  const B = KUVVET_BAS[tip], l = haller(s).map(h => [h, elKuvvet(s, durumVek(s, h).v, tip, k, e)]).filter(x => x[1]); if (!l.length) return <p class="soluk">Bu eleman son çözümde yok.</p>;
  return <div class="elk"><h3>{elAd(tip, e)}, {s.B.kat[k]?.ad}</h3><div class="kay"><table class="t2 elkt"><thead><tr><th>Yük durumu</th>{B.map(([a, b], i) => <th class="s" key={i}>{a}{b && <small>{b}</small>}</th>)}</tr></thead><tbody>{l.map(([h, q]) => <tr key={h}><td>{halAd(h)}</td>{q.map((x, i) => <td class="s" key={i}>{sayiK(Math.abs(x) < 0.05 ? 0 : x)}</td>)}</tr>)}</tbody></table></div>
    <p class="soluk">{tip === 'kiris' ? 'Açıklık momenti artı, mesnet momenti eksi işaretlidir.' : 'N basınçta artıdır.'} Kuvvetler katsayısızdır.</p>{bag}</div>;
}
export { KT as KatTablosu, ModT as ModTablosu, TabT as TabanTablosu, Denge };
