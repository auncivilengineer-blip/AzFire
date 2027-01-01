/* Kesim planının çizimi: her satır bir kesim biçimi, çubuk gerçek oranında */
import { cm } from './parcalar.jsx';
import { tr } from '../motor/bicim.js';
import { birim } from '../motor/malzeme.js';
export const adHarita = r => { const m = new Map(); for (const k of r.kalemler) { const l = m.get(k.boy) || []; if (!l.includes(k.poz)) l.push(k.poz); m.set(k.boy, l); } return m; };
export const kisalt = l => l.length > 3 ? l.slice(0, 3).join(', ') + ' +' + (l.length - 3) : l.join(', ');
export const parcaMetni = (k, ad) => k.parcalar.map(p => `${p.adet} × ${cm(p.boy)} (${kisalt(ad.get(p.boy) || [])})`).join(' + ');
export const artanMetni = (k, r) => k.artan <= 0 ? 'artan yok' : k.artan >= r.esik ? `${cm(k.artan)} cm stoka` : `${cm(k.artan)} cm hurda`;
export const stokM = r => tr(r.stok / 1000, 2);

export function Cubuk({ k, r, ad, ver = () => ({}), enAz = 34, gen = 900 }) {
  const oran = k.stokBoy / Math.max(r.stok, k.stokBoy), l = []; let x = 0, i = 0;
  for (const p of k.parcalar) { i++; for (let j = 0; j < p.adet; j++) { x += p.boy; l.push(<span key={l.length} class={'pr' + (i % 2 ? '' : ' p2')} style={{ flex: p.boy + ' 0 0' }} {...ver(<><b>{cm(p.boy)} cm</b>{ad.get(p.boy)?.join(', ')}<br />Kesim yeri: baştan {cm(x + r.kerf * l.length)} cm</>)}>{p.boy / k.stokBoy * oran * gen > enAz ? cm(p.boy) : ''}</span>); } }
  if (k.artan > 0) { const s = k.artan >= r.esik; l.push(<span key="a" class={s ? 'pr ps' : 'pr ph'} style={{ flex: `${k.artan} 0 ${s ? 0 : '3px'}` }} {...ver(<><b>Artan {cm(k.artan)} cm</b>{s ? 'Stoka döner' : 'Hurda'}</>)}>{s && k.artan / k.stokBoy * oran * gen > enAz ? cm(k.artan) : ''}</span>); }
  return <div class="cubuk" style={{ width: oran * 100 + '%' }}>{l}</div>;
}
export function CapBolum({ r, ver, gen }) {
  const ad = adHarita(r), p = r.plan, kg = birim(r.cap) / 1000;
  if (r.kangal) return <section class="panel kpl"><header class="ara0"><h2>Ø{r.cap}</h2><span>Kangaldan kesilir, {tr(r.kangalMm / 1000, 1)} m, {tr(r.kangalMm * kg, 0)} kg</span></header></section>;
  if (!p) return <section class="panel kpl"><header class="ara0"><h2>Ø{r.cap}</h2><span class="durum uygunsuz">{r.hata}</span></header></section>;
  return <section class="panel kpl"><header class="ara0"><h2>Ø{r.cap}{' '}<span class="kpa">{tr(p.yeniCubuk, 0)} çubuk × {stokM(r)} m</span></h2>
    <span class="soluk">{tr(p.yeniCubuk * r.stok * kg, 0)} kg{p.artikMm > 0 && `, stoktan ${tr(p.artikMm / 1000, 1)} m`}, hurda %{tr(p.girenMm ? p.hurdaMm / p.girenMm * 100 : 0, 1)}<b class="kpk1">{p.kanitli ? 'Daha az çubukla olmaz' : `En iyiye en çok ${p.yeniCubuk - p.altSinir} çubuk uzak`}</b></span></header>
    <div class="ctl" aria-hidden="true">{Array.from({ length: Math.floor(r.stok / 1000) + 1 }, (_, i) => <i key={i} style={{ left: i * 1000 / r.stok * 100 + '%' }}>{i === 0 ? '0' : i % 2 === 0 || r.stok < 8000 ? i + ' m' : ''}</i>)}</div>
    <ol class="kpr">{p.kaliplar.map((k, i) => <li key={i}><b class="kpn">{tr(k.adet, 0)} ×</b><Cubuk k={k} r={r} ad={ad} ver={ver} gen={gen} /><span class="kpt">{k.kaynak === 'artik' && <b>Stoktan {k.artikId}, {cm(k.stokBoy)} cm: </b>}{parcaMetni(k, ad)}<em>{artanMetni(k, r)}</em></span></li>)}</ol></section>;
}
