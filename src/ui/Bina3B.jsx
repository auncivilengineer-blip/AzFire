/* Binanın üç boyutlu görünümü: model, kuvvet diyagramları, şekil değiştirme, titreşim, denetim sonuçları */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { tr } from '../motor/bicim.js';
import { yuzde } from '../dil.js';
import { geometri } from '../motor/tasiyici/geometri.js';
import { satirHal } from '../motor/tasiyici/aktar.js';
import { aktarimListe } from './binaIs.js';
import { durumVek, DURUM_SAY, DURUM_YAZI, elKuvvet, haller, halAd, sayiK } from './binaAd.js';
import { elYazi } from './BinaPlan.jsx';
import { ui, UI } from './depo.js';
import { Acma, Durum, DurumSim, Ikon, Secim } from './parcalar.jsx';

const TUR = [['model', 'Model'], ['M', 'Moment'], ['V', 'Kesme kuvveti'], ['N', 'Normal kuvvet'], ['sekil', 'Şekil değiştirme'], ['mod', 'Titreşim'], ['denetim', 'Denetim sonucu']], ILK = { tur: 'model', hal: 'G+Q', mod: '0', kat: '', olcek: 1, doseme: true };
/* Plandaki eleman → tasarlanan eleman ve denetim sonucu; yalnız kuvvetleri bu çözümden yazılmış elemanlar. Kollu perde grubunun sonucu, kollarının tek tek sonucunun yerine geçer */
export function denetimHarita(s, D, P) { const m = new Map(), E = new Map(D.elemanlar.map(e => [e.id, e])); if (s && !s.hata?.length) for (const q of aktarimListe(s).liste) { const h = q.el && P.H.get(q.el); if (h && satirHal(q, E.get(q.el)) === 'ayni') for (const u of q.uye) if (q.tip === 'kperde' || !m.has(u)) m.set(u, { id: q.el, ad: q.ad, d: h.sonuc.sonuc }); } return m; }

export default function Bina3B({ B, s, eski, sec, setSec, hr: harita }) {
  const kap = useRef(), S = useRef(), v0 = useRef(), ilk = useRef(''), bas = useRef(null), [hata, setHata] = useState(''), [ip, setIp] = useState(null), [oyn, setOyn] = useState(false), [en, setEn] = useState(0);
  const g = { ...ILK, ...(UI.b3 || {}) }, koy = o => ui({ b3: { ...g, ...o } }), var_ = !!s && !s.hata?.length, tur = var_ ? g.tur : 'model', hl = var_ ? haller(s, tur === 'sekil') : [], hal = tur === 'mod' ? String(Math.min(+g.mod || 0, s.mod.length - 1)) : hl.includes(g.hal) ? g.hal : hl[0], Bg = var_ && tur !== 'model' ? s.B : B;
  const G = useMemo(() => geometri(Bg), [Bg]), kat = g.kat === '' || +g.kat >= Bg.kat.length ? null : +g.kat, hr = tur === 'denetim' ? harita : null, bul = (t, k, e) => hr?.get(`${t}|${k}|${e.no}`), vek = useMemo(() => var_ && hal && 'MVN'.includes(tur) ? durumVek(s, hal).v : null, [s, tur, hal]), sekil = tur === 'sekil' || tur === 'mod', sp = var_ && 'MVN'.includes(tur) && s.hal[hal]?.sp;
  v0.current = G.kat ? { G, s, tur, hal, kat, olcek: g.olcek, doseme: g.doseme, sec, renk: (t, k, e) => bul(t, k, e)?.d } : null;
  const kurNow = sig => { const q = S.current; if (!q || !v0.current) return; q.kur(v0.current, sig); setEn(sekil ? q.enSehim || 0 : 0); };
  useEffect(() => {
    let iptal = false, tema;
    import('./binaSahne.js').then(m => {
      if (iptal) return; try { S.current = new m.BinaSahne(kap.current, { yaz: sayiK, koptu: () => setHata('Ekran kartı bağlantısı koptu. Sayfayı yenileyin.') }); } catch { setHata('Bu tarayıcıda WebGL kapalı. Plan ve sonuç tabloları çalışır.'); return; }
      kurNow(true); const yenile = () => S.current && v0.current && S.current.kur(v0.current, false), mq = matchMedia('(prefers-color-scheme: dark)'), mo = new MutationObserver(yenile); mq.addEventListener('change', yenile); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); tema = () => { mq.removeEventListener('change', yenile); mo.disconnect(); };
    }).catch(() => setHata('3B bölümü yüklenemedi. Sayfayı yenileyin.'));
    return () => { iptal = true; tema?.(); S.current?.kapat(); S.current = null; };
  }, []);
  const yr = JSON.stringify([kat, G.z?.at(-1), Bg.x.length, Bg.y.length]); useEffect(() => { const sig = ilk.current !== yr; ilk.current = yr; if (sekil === false) setOyn(false); kurNow(sig); if (sekil && oyn) S.current?.oynat(true); }, [G, s, tur, hal, kat, g.doseme, sec, hr]);
  useEffect(() => { S.current?.oynat(oyn && sekil); }, [oyn]);
  useEffect(() => { if (!S.current) return; if (sekil) S.current.olcekle(g.olcek); else if ('MVN'.includes(tur)) kurNow(false); }, [g.olcek]);
  const bak = e => { const t = S.current?.sec(e.clientX, e.clientY), r = kap.current.getBoundingClientRect(); setIp(t ? { x: e.clientX - r.left, y: e.clientY - r.top, t } : null); return t; };
  const birak = e => { const b = bas.current; bas.current = null; if (!b || Math.hypot(e.clientX - b[0], e.clientY - b[1]) > 6) return; const t = e.pointerType === 'touch' ? bak(e) : S.current?.sec(e.clientX, e.clientY), no = t?.e.no; setSec(no == null || sec.size === 1 && sec.has(no) ? new Set() : new Set([no]), t ? t.k : null); };
  const kuv = (t, k, e) => { const q = t !== 'doseme' && vek && elKuvvet(s, vek, t, k, e); if (!q) return null; const y = tur === 'N' ? t === 'kiris' ? [] : [['N', q[0], 'kN']] : t === 'kiris' ? tur === 'M' ? [['Sol', q[0], 'kNm'], ['Açıklık', q[1], 'kNm'], ['Sağ', q[2], 'kNm']] : [['Sol', q[3], 'kN'], ['Sağ', q[4], 'kN']] : t === 'perde' ? tur === 'M' ? [['Alt', q[2], 'kNm'], ['Üst', q[3], 'kNm']] : [['V', q[1], 'kN']] : tur === 'M' ? [['X yönü, alt', q[2], 'kNm'], ['X yönü, üst', q[3], 'kNm'], ['Y yönü, alt', q[5], 'kNm'], ['Y yönü, üst', q[6], 'kNm']] : [['X yönü', q[1], 'kN'], ['Y yönü', q[4], 'kN']]; return y.map(([a, d, b]) => <span key={a}>{a}: {sayiK(d)} {b}<br /></span>); };
  const ipu = ip && Bg.kat[ip.t.k] && (() => { const { tip, k, e } = ip.t, d = bul(tip, k, e); return <><b>{elYazi(Bg, tip, e, k)}</b>{Bg.kat[k].ad}<br />{kuv(tip, k, e)}{tur === 'denetim' && tip !== 'doseme' && (d ? DURUM_YAZI[d.d](d.ad) : 'Bu çözümün kuvvetleri yazılmadı')}</>; })();
  const say = hr && (() => { const o = { uygun: 0, uyari: 0, uygunsuz: 0 }, ids = new Map(); for (const q of hr.values()) ids.set(q.id, q.d); for (const d of ids.values()) if (d in o) o[d]++; return o; })(), md = tur === 'mod' && s.mod[+hal], H = G.z?.at(-1) || 1;
  return <div class="g3 b3">
    <div class="b3ust"><label>Göster<Secim ad="Gösterilecek sonuç" v={tur} l={var_ ? TUR : TUR.slice(0, 1)} onV={v => { setIp(null); koy({ tur: v }); }} /></label>
      {tur === 'mod' ? <label>Titreşim modu<Secim ad="Titreşim modu" v={hal} l={s.mod.slice(0, 12).map((m, i) => [String(i), `${i + 1}. mod, T = ${tr(m.T, 2)} s`])} onV={v => koy({ mod: v })} /></label> : (tur === 'sekil' || 'MVN'.includes(tur)) && <label>Yük durumu<Secim ad="Yük durumu" v={hal} l={hl.map(h => [h, halAd(h)])} onV={v => koy({ hal: v })} /></label>}
      <label>Kat<Secim ad="Gösterilecek kat" v={g.kat === '' || kat == null ? '' : String(kat)} l={[['', 'Bütün katlar'], ...Bg.kat.map((k, i) => [String(i), k.ad])]} onV={v => koy({ kat: v })} /></label></div>
    <div class={'g3kap' + (eski ? ' eski' : '')} ref={kap} onPointerDown={e => { setIp(null); if (!e.button) bas.current = [e.clientX, e.clientY]; }} onPointerMove={e => { if (e.pointerType !== 'touch' && !e.buttons && S.current) bak(e); }} onPointerUp={birak} onPointerLeave={() => setIp(null)} role="img" aria-label="Binanın üç boyutlu görünüşü. Sürükleyerek döndürün, tekerlekle yaklaşın, elemana tıklayarak seçin.">
      {!hata && <button class="yalin kare g3sg" aria-label="Görünüşü sığdır" title="Görünüşü sığdır" onClick={() => S.current?.sigdir()}><Ikon ad="sigdir" /></button>}
      {hata && <p class="g3hata">{hata}</p>}
      {ipu && <div class="g3ip" style={{ left: Math.min(ip.x + 14, (kap.current?.clientWidth || 600) - 210) + 'px', top: ip.y + 14 + 'px' }}>{ipu}</div>}
    </div>
    <div class="g3alt"><div class="lejt b3lej">
      {tur === 'M' && <span><i style="background:var(--r-boyuna)" />Moment, çekme yüzüne çizilir</span>}{tur === 'V' && <span><i style="background:var(--r-etriye)" />Kesme kuvveti</span>}
      {tur === 'N' && <><span><i style="background:var(--r-boyuna)" />Basınç</span><span><i style="background:var(--r-etriye)" />Çekme</span></>}{'MVN'.includes(tur) && Bg.perde.length > 0 && <span class="soluk">Perdelerin ölçeği ayrıdır</span>}
      {tur === 'sekil' && en > 0 && <span>En büyük yerdeğiştirme {tr(en * 1000, 1)} mm, {tr(0.07 * H / en * g.olcek, 0)} kat büyütülmüş</span>}
      {md && <span>Katılan kütle: X {yuzde(tr(md.mx * 100, 1))}, Y {yuzde(tr(md.my * 100, 1))}, burulma {yuzde(tr(md.mt * 100, 1))}</span>}
      {say && <>{['uygun', 'uyari', 'uygunsuz'].filter(d => say[d]).map(d => <span key={d}><Durum d={d} yazi={DURUM_SAY[d](say[d])} /></span>)}<span class="soluk">{hr.size ? 'Gri: bu çözümün kuvvetleri yazılmamış' : 'Bu çözümün kuvvetleri henüz elemanlara yazılmadı'}</span></>}</div>
      {sekil && <button onClick={() => setOyn(!oyn)}><Ikon ad={oyn ? 'dur' : 'oynat'} b={18} />{oyn ? 'Durdur' : 'Hareketi oynat'}</button>}
      {(sekil || 'MVN'.includes(tur)) && <label class="kay1">Ölçek<input type="range" min="0.2" max="3" step="0.1" style={{ '--p': (g.olcek - 0.2) / 2.8 }} value={g.olcek} onInput={e => koy({ olcek: +e.currentTarget.value })} /></label>}
      <Acma v={g.doseme} onV={v => koy({ doseme: v })} ad="Döşemeler" /></div>
    {sp && <p class="soluk b3not">Mod birleştirmede deprem kuvvetleri modların karesel birleşimidir; büyüklükleri gösterilir, yönleri yoktur.</p>}
    {tur === 'sekil' && s.dep?.modal && <p class="soluk b3not">Mod birleştirmede deprem için tek bir şekil değiştirme yoktur; deprem hareketi için Titreşim seçeneğine bakın.</p>}
    {tur === 'sekil' && /^E/.test(hal) && <p class="soluk b3not">Yerdeğiştirmeler azaltılmış deprem kuvvetleri altındadır.</p>}
    {!var_ && !eski && <p class="soluk b3not"><DurumSim d="bilgi" /> Bina çözülünce kuvvetler, şekil değiştirme ve titreşim burada seçilir.</p>}
  </div>;
}
