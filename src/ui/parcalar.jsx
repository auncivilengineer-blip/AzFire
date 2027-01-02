import { ondalik, tarih } from '../dil.js';
import { useState, useEffect, useRef } from 'preact/hooks';
import { sayi } from '../motor/cekirdek.js';
import { tr } from '../motor/bicim.js';
import { CAPLAR } from '../motor/malzeme.js';

const YOL = {
  genel: 'M3 10.5 10 4l7 6.5M5 9v7.5h10V9M8.2 16.5v-4h3.6v4', eleman: 'M6 2.5v15M14 2.5v15M6 5h8M6 8.3h8M6 11.7h8M6 15h8', deprem: 'M1.5 10.5h3l1.6-5 2.6 10.5L11.5 4l2.2 9 1.3-2.5h3.5', donati: 'M4 4.5v9a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9M8 5h4M8 8.5h4',
  metraj: 'M3 16.5V9h3.2v7.5M8.4 16.5v-13h3.2v13M13.8 16.5v-5H17v5M2 16.5h16', kesim: 'M2 7h16v5H2zM7.5 5v9M13 5v9', stok: 'M3 13.5h14M3 16.5h14M5 10.5h10M7 7.5h6M8.5 4.5h3', rapor: 'M5 2.5h7l3.5 3.5v11.5H5zM12 2.5V6h3.5M7.5 9.5h5.5M7.5 12h5.5M7.5 14.5h3.5',
  yonetmelik: 'M10 5C8 3.6 5.5 3.4 2.5 3.6v11.8C5.5 15.2 8 15.5 10 17c2-1.5 4.5-1.8 7.5-1.6V3.6C14.5 3.4 12 3.6 10 5zM10 5v12', kilavuz: 'M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM7.8 7.8c.2-1.3 1.1-2 2.3-2 1.3 0 2.2.8 2.2 1.9 0 1.6-2.3 1.7-2.3 3.5M10 13.8v.3', ayarlar: 'M3 6h7M14 6h3M12 4v4M3 14h3M10 14h7M8 12v4',
  geri: 'M7 4 3.5 7.5 7 11M3.5 7.5H12a4.5 4.5 0 0 1 0 9H8', ileri: 'm13 4 3.5 3.5L13 11M16.5 7.5H8a4.5 4.5 0 0 0 0 9h4', ekle: 'M10 4v12M4 10h12', eksi: 'M4 10h12', bina: 'M4 17.5v-15h12v15M4 7.5h12M4 12.5h12M10 2.5v15M2 17.5h16', oynat: 'M6.5 4v12l9.5-6z', dur: 'M7 4.5v11M13 4.5v11', sil: 'M4 5.5h12M8 5.5V3.5h4v2M5.5 5.5l.7 11h7.6l.7-11M8.5 8.5v5M11.5 8.5v5', kopya: 'M7 7h9.5v9.5H7zM4 13H3.5V3.5H13V4', indir: 'M10 3v9.5M6 9l4 4 4-4M3.5 16.5h13', yazdir: 'M6 7V3h8v4M6 14H3.5V7h13v7H14M6 11.5h8V17H6z',
  hat: 'M1.5 6h17M4 6v9M10 6v9M16 6v9M2.5 15h3M8.5 15h3M14.5 15h3M4 6c2 4.5 4 4.5 6 0 2 4.5 4 4.5 6 0',
  oner: 'M9 3l1.7 4.8L15.5 9.5l-4.8 1.7L9 16l-1.7-4.8L2.5 9.5l4.8-1.7zM15.5 2.5v4M13.5 4.5h4M15.5 14v3M14 15.5h3',
  ok: 'M7.5 4.5 13 10l-5.5 5.5', asagi: 'M4.5 7.5 10 13l5.5-5.5', kapat: 'M5 5l10 10M15 5 5 15', ac: 'M2.5 15.5v-11h5l2 2h8v9z', kaydet: 'M3.5 3.5h10l3 3v10h-13zM6.5 3.5v4h6v-4M6.5 16.5v-5h7v5', dosya: 'M5 2.5h7l3.5 3.5v11.5H5zM12 2.5V6h3.5', sigdir: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4', don: 'M16 6.5A7 7 0 1 0 17 10M16.5 3v4h-4', kilit: 'M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 6 0V9'
};
export const Ikon = ({ ad, b = 20 }) => <svg width={b} height={b} viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={YOL[ad]} /></svg>;
const DY = { uygun: ['Uygun', <path d="M3.5 8.5 6.5 11.5 12.5 5" />], uygunsuz: ['Uygun değil', <path d="M4 4l8 8M12 4l-8 8" />], uyari: ['Dikkat', <path d="M8 3.5v5.5M8 12v.2" />], bilgi: ['Bilgi', <path d="M8 7v5M8 4v.2" />] };
export const DurumSim = ({ d, b = 16 }) => <svg width={b} height={b} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{DY[d][1]}</svg>;
export const Durum = ({ d, rozet, yazi }) => <span class={`durum ${d}${rozet ? ' rozet' : ''}`}><DurumSim d={d} />{yazi || DY[d][0]}</span>;

const goster = v => v === '' || v == null ? '' : typeof v === 'number' ? ondalik(String(Math.round(v * 1e6) / 1e6)) : String(v);
/* Sayı kutusu: virgül ya da nokta kabul eder; geçersiz yazı projeye işlenmez */
export function Sayi({ v, onV, yer, id, ad, min, ...o }) {
  const [t, setT] = useState(null), hatali = t != null && t.trim() !== '' && !isFinite(sayi(t));
  return <input id={id} inputMode="decimal" autoComplete="off" value={t ?? goster(v)} placeholder={yer} aria-label={ad} aria-invalid={hatali || undefined}
    onFocus={e => e.currentTarget.select()} onInput={e => { const x = e.currentTarget.value; setT(x); if (x.trim() === '') onV(''); else { const n = sayi(x); if (isFinite(n) && (min == null || n >= min)) onV(n); } }}
    onBlur={() => setT(null)} onKeyDown={e => { if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && isFinite(+v) && v !== '') { e.preventDefault(); const y = Math.round((+v + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1)) * 1e4) / 1e4; if (min != null && y < min) return; setT(null); onV(y); } }} {...o} />;
}
export const Secim = ({ v, l, onV, ad, ...o }) => <select value={v} aria-label={ad} onChange={e => onV(e.currentTarget.value)} {...o}>{l.map(([k, t]) => <option value={k} key={k}>{t}</option>)}</select>;
export const CapSec = ({ v, onV, en = 0, ince, ad }) => <Secim ad={ad} v={String(v)} onV={x => onV(+x)} l={CAPLAR.filter(c => c === +v || (c >= Math.max(en, ince ? 6 : 8) && c <= (ince ? 16 : 32) && ![6, 24, 25, 30].includes(c))).map(c => [String(c), 'Ø' + c])} />;
export const Alan = ({ ad, br, ip, tam, children }) => <label class={'alan' + (tam ? ' tam' : '')}><span class="et">{ad}{br && <span class="br">{br}</span>}</span>{children}{ip && <span class="ip">{ip}</span>}</label>;
export const Acma = ({ v, onV, ad, ip, tam }) => <label class={'acma' + (tam ? ' tam' : '')}><input type="checkbox" checked={!!v} onChange={e => onV(e.currentTarget.checked)} /><span>{ad}{ip && <small>{ip}</small>}</span></label>;
export const Parca = ({ v, l, onV, ad }) => <div class="parca" role="group" aria-label={ad}>{l.map(([k, t]) => <button type="button" key={k} aria-pressed={k === v} onClick={() => onV(k)}>{t}</button>)}</div>;

/* Bildirim ve onay penceresi: her yerden çağrılır, kökte bir kez çizilir */
let bildirF = () => {}, sorF = () => {};
export const bildir = t => bildirF(t);
export const sor = (baslik, metin, evet) => new Promise(r => sorF({ baslik, metin, evet, r }));
export function Haberci() {
  const [m, setM] = useState(''), [s, setS] = useState(null), z = useRef(0);
  useEffect(() => { bildirF = t => { setM(t); clearTimeout(z.current); z.current = setTimeout(() => setM(''), 4500); }; sorF = setS; }, []);
  const bit = v => { s.r(v); setS(null); };
  return <><div role="status" aria-live="polite">{m && <div class="bildirim">{m}</div>}</div>
    {s && <Pencere dar baslik={s.baslik} kapat={() => bit(false)}><p>{s.metin}</p><div class="dalt"><button onClick={() => bit(false)}>Vazgeç</button><button class="ana" onClick={() => bit(true)}>{s.evet}</button></div></Pencere>}</>;
}
export function Pencere({ baslik, kapat, dar, children }) {
  const r = useRef();
  useEffect(() => { const d = r.current; if (!d.open) d.showModal(); return () => d.open && d.close(); }, []);
  return <dialog ref={r} class={dar ? 'dar' : ''} aria-label={baslik} onCancel={e => { e.preventDefault(); kapat(); }} onClick={e => e.target === r.current && kapat()}>
    <div class="dbas"><h2>{baslik}</h2><button class="yalin kare" aria-label="Kapat" onClick={kapat}><Ikon ad="kapat" /></button></div><div class="dic">{children}</div></dialog>;
}
/* Üzerine gelince açılan kutu */
export function useIpucu() {
  const [i, set] = useState(null);
  const ver = ic => ({ onPointerMove: e => set({ x: e.clientX, y: e.clientY, ic }), onPointerLeave: () => set(null) });
  const kutu = i && <div class="ipucu" style={{ left: Math.min(i.x + 14, innerWidth - 230) + 'px', top: (i.y > innerHeight - 110 ? i.y - 70 : i.y + 14) + 'px' }}>{i.ic}</div>;
  return [ver, kutu, set];
}
export const ton = kg => tr(kg / 1000, 2, true);
export const cm = mm => tr(mm / 10, mm % 10 ? 1 : 0);
export const bugun = () => tarih();

/* Büküm krokisi */
export function Kroki({ p, w = 58, h = 30, olcu }) {
  const m = olcu ? 14 : 4, x0 = m, x1 = w - m, y0 = olcu ? 13 : 4, y1 = h - (olcu ? 6 : 4), o = k => p[k] ? tr(+p[k], 1) : k, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const T = (x, y, s, an = 'middle') => olcu && <text x={x} y={y} text-anchor={an} fill="currentColor" stroke="none" font-size="11">{s}</text>; let g;
  if (p.sekil === 'L') g = <><path d={`M${x0} ${y1 - 1}V${y0 + 2}H${x1}`} />{T(mx, y0 - 2, o('a'))}{T(x0 + 4, y1 - 1, o('b'), 'start')}</>;
  else if (p.sekil === 'U') g = <><path d={`M${x0} ${y1 - 1}V${y0 + 2}H${x1}V${y1 - 1}`} />{T(mx, y0 - 2, o('a'))}{T(x0 + 4, y1 - 1, o('b'), 'start')}{T(x1 - 4, y1 - 1, o('c'), 'end')}</>;
  else if (p.sekil === 'ETR') { const or = Math.max(.45, Math.min(2.6, (+p.a || 1) / (+p.b || 1.6))), H = y1 - y0, W = Math.min(x1 - x0, H * or), l = mx - W / 2; g = <><path d={`M${l + 8} ${y0 + 9}L${l} ${y0 + 1}M${l + 11} ${y0 + 6}L${l + 4} ${y0}`} /><rect x={l} y={y0} width={W} height={H} rx="2.5" />{T(mx, y0 - 3, o('a'))}{T(l + W + 4, my + 4, o('b'), 'start')}</>; }
  else if (p.sekil === 'CEMBER') { const R = (y1 - y0) / 2; g = <><circle cx={mx} cy={my} r={R} /><path d={`M${mx - 1} ${my - R}l-5 7M${mx + 1} ${my - R}l5 7`} />{T(mx + R + 4, my + 4, 'D ' + o('a'), 'start')}</>; }
  else if (p.sekil === 'SPIRAL') { const W = (x1 - x0) * (olcu ? .6 : 1), n = 5, a = W / (n + .6), yo = olcu ? y0 + 3 : y0 + 1; g = <><path d={`M${x0 + 2} ${y1}` + Array.from({ length: n }, (_, i) => `C${x0 + i * a} ${yo - 4} ${x0 + (i + 1.1) * a} ${yo - 4} ${x0 + (i + .9) * a} ${my}S${x0 + (i + .5) * a} ${y1 + 4} ${x0 + (i + 1) * a + 2} ${y1}`).join('')} />{T(x0 + W + 8, y0 + 7, 'Ø ' + o('a') + ' / ' + o('b'), 'start')}{T(x0 + W + 8, y1, 'L = ' + o('c'), 'start')}</>; }
  else if (p.sekil === 'CIROZ') g = <><path d={`M${x0 + 8} ${my + 8}L${x0 + 1} ${my + 2}Q${x0} ${my} ${x0 + 3} ${my}H${x1 - 3}Q${x1} ${my} ${x1 - 1} ${my + 2}L${x1 - 8} ${my + 8}`} />{T(mx, my - 4, o('a'))}</>;
  else if (p.sekil === 'KIRIK') { const W = x1 - x0, A = +p.a > 0, C = +p.c > 0, xa = x0 + (A ? W * .28 : 0), xc = x1 - (C ? W * .28 : 0), yA = y1 - (olcu ? 2 : 1), yC = y0 + 2; g = <><path d={`M${x0} ${yA}H${xa}L${xc} ${yC}H${x1}`} />{A && T((x0 + xa) / 2, yA - 4, o('a'))}{T((xa + xc) / 2 - 5, (yA + yC) / 2 - 2, o('b'), 'end')}{C && T((xc + x1) / 2, yC - 4, o('c'))}{T(x1, yA, 'd ' + o('d'), 'end')}</>; }
  else if (p.sekil === 'OZEL') g = <><path d={`M${x0} ${y1 - 2}h${(x1 - x0) * .22}L${x0 + (x1 - x0) * .4} ${y0 + 2}h${(x1 - x0) * .6}`} />{T(mx, y0 - 2, 'L = ' + o('a'))}</>;
  else g = <><path d={`M${x0} ${my}H${x1}`} />{T(mx, my - 5, o('a'))}</>;
  return <svg class="kroki" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" stroke="currentColor" stroke-width={olcu ? 2 : 1.7} stroke-linejoin="round" aria-hidden="true">{g}</svg>;
}
/* Sayfa başındaki büyük sayılar: [ad, değer, birim, açıklama] */
export const Top = ({ l }) => <dl class="top">{l.filter(Boolean).map(([a, b, c, d]) => <div key={a}><dt>{a}</dt><dd>{b}{c && <small>{c}</small>}</dd>{d && <p>{d}</p>}</div>)}</dl>;
