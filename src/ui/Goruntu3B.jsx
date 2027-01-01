import { YEREL } from '../dil.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { kullan, ui } from './depo.js';
import { Ikon, Parca, cm } from './parcalar.jsx';
import { ROL } from './rol.js';
import { kesimBoyu } from '../motor/cekirdek.js';

/* Görünen ölçüler: kutunun üç kenarı */
function olculer(S, M, u, bicim) {
  const b = u.govde.find(x => !x.komsu), l = [], yaz = []; if (!b) return;
  const ekle = (p, q, kay, t) => { const o = M.olcuCizgisi(p, q, kay, Math.max(2, S.R * .012)); l.push(...o.cizgi); const el = document.createElement('span'); el.className = 'olcu3'; el.textContent = t; yaz.push({ p: o.orta, el }); };
  const k = S.R * .11;
  if (b.tip === 'silindir') { ekle([-b.r, 0, b.z], [b.r, 0, b.z], [0, -b.r - k, 0], 'Ø ' + bicim(b.r * 2)); ekle([b.r, 0, b.z], [b.r, 0, b.z + b.dz], [k, 0, 0], bicim(b.dz)); }
  else { ekle([b.x, b.y, b.z], [b.x + b.dx, b.y, b.z], [0, -k, 0], bicim(b.dx)); ekle([b.x + b.dx, b.y, b.z], [b.x + b.dx, b.y + b.dy, b.z], [k, 0, 0], bicim(b.dy)); ekle([b.x + b.dx, b.y, b.z], [b.x + b.dx, b.y, b.z + b.dz], [k * .7, -k * .7, 0], bicim(b.dz)); }
  S.olcuCiz(l); S.yazilar(yaz);
}
const bic = x => (Math.round(x * 10) / 10).toLocaleString(YEREL);

export default function Goruntu3B({ u, anahtar }) {
  const { UI, P } = kullan(), kap = useRef(), S = useRef(), M = useRef(), [hata, setHata] = useState(''), [ip, setIp] = useState(null), [kes, setKes] = useState(1), [gizli, setGizli] = useState(() => new Set()), son = useRef('');
  const roller = [...new Set(u.takimlar.filter(t => t.yer.length).map(t => t.rol))], u0 = useRef(u); u0.current = u;
  useEffect(() => {
    let iptal = false, tema;
    import('./sahne3b.js').then(m => {
      if (iptal) return; M.current = m; try { S.current = new m.Sahne(kap.current, { beton: UI.beton / 100, celik: UI.renk === 'celik', koptu: () => setHata('Ekran kartı bağlantısı koptu. Sayfayı yenileyin.') }); } catch { setHata('Bu tarayıcıda WebGL kapalı. Kesit ve boykesit çizimleri çalışır.'); return; }
      kurNow(true); const yenile = () => kurNow(false); const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', yenile); const mo = new MutationObserver(yenile); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); tema = () => { mq.removeEventListener('change', yenile); mo.disconnect(); };
    }).catch(() => setHata('3B bölümü yüklenemedi. Sayfayı yenileyin.'));
    return () => { iptal = true; tema?.(); S.current?.kapat(); S.current = null; };
  }, []);
  const kurNow = sig => { const s = S.current; if (!s) return; s.o.celik = UI.renk === 'celik'; s.vur = undefined; s.kur([{ u: u0.current }], sig); olculer(s, M.current, u0.current, bic); s.gizle(gizli); };
  useEffect(() => { const yeni = son.current !== anahtar; son.current = anahtar; if (yeni) setKes(1); if (S.current) { if (yeni) S.current.kesOran = null, S.current.duzlem.constant = 1e6; kurNow(yeni); } }, [u, UI.renk]);
  useEffect(() => { S.current?.gizle(gizli); }, [gizli]);
  const isaret = e => { if (e.pointerType === 'touch' || e.buttons || !S.current) return; const t = S.current.sec(e.clientX, e.clientY); if (!t) return setIp(null); const r = kap.current.getBoundingClientRect(); setIp({ x: e.clientX - r.left, y: e.clientY - r.top, t }); };
  const dokun = e => { if (e.pointerType !== 'touch' || !S.current) return; const t = S.current.sec(e.clientX, e.clientY), r = kap.current.getBoundingClientRect(); setIp(t ? { x: e.clientX - r.left, y: e.clientY - r.top, t } : null); };
  const boy = t => { try { return !t.ornek && cm(kesimBoyu(t, P.ayar)); } catch { return ''; } };
  return <div class="g3">
    <div class="g3kap" ref={kap} onPointerMove={isaret} onPointerUp={dokun} onPointerLeave={() => { setIp(null); S.current?.vurgula(null); }} role="img" aria-label="Donatının üç boyutlu görünüşü. Sürükleyerek döndürün, tekerlekle yaklaşın.">
      {!hata && <button class="yalin kare g3sg" aria-label="Görünüşü sığdır" title="Görünüşü sığdır" onClick={() => S.current?.sigdir()}><Ikon ad="sigdir" /></button>}
      {hata && <p class="g3hata">{hata}</p>}
      {ip && <div class="g3ip" style={{ left: Math.min(ip.x + 14, (kap.current?.clientWidth || 600) - 190) + 'px', top: ip.y + 14 + 'px' }}><b>{ip.t.ad}</b>{ip.t.ornek ? 'Ø' + ip.t.cap : `${ip.t.yer.length}Ø${ip.t.cap}`}{boy(ip.t) && `, kesim boyu ${boy(ip.t)} cm`}{ip.t.hayalet && ', bu elemanda sayılmaz'}</div>}
    </div>
    <div class="g3alt">
      <div class="lej" role="group" aria-label="Donatı türleri">{roller.map(r => <button key={r} aria-pressed={!gizli.has(r)} onClick={() => setGizli(g => { const y = new Set(g); y.has(r) ? y.delete(r) : y.add(r); return y; })}><i style={{ background: UI.renk === 'celik' ? 'var(--soluk)' : `var(--r-${r})` }} />{ROL[r]}</button>)}</div>
      <label class="kay1">Beton<input type="range" min="0" max="70" style={{ '--p': UI.beton / 70 }} value={UI.beton} onInput={e => { const v = +e.currentTarget.value; ui({ beton: v }); S.current?.beton(v / 100); }} /></label>
      <label class="kay1">Kes<input type="range" min="2" max="100" style={{ '--p': (kes * 100 - 2) / 98 }} value={kes * 100} onInput={e => { const v = +e.currentTarget.value / 100; setKes(v); S.current?.kes(v); }} /></label>
      <Parca ad="Renk" v={UI.renk} l={[['rol', 'Türe göre'], ['celik', 'Çelik']]} onV={v => ui({ renk: v })} />
    </div></div>;
}
