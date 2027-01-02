import { useState, useMemo, useRef, useEffect } from 'preact/hooks';
import { kullan, ui, elEkle, elKopya, elSil, elDegis, gDegis, git, ornekAc } from '../ui/depo.js';
import { TIP, TIP_SIRA, hesapla } from '../motor/eleman.js';
import { SEKIL, kesimBoyu, imza } from '../motor/cekirdek.js';
import { tr, ozetYazi } from '../motor/bicim.js';
import { Ikon, Durum, DurumSim, Sayi, Secim, CapSec, Alan, Acma, Parca, Pencere, Kroki, cm, sor, bildir } from '../ui/parcalar.jsx';
import Goruntu3B from '../ui/Goruntu3B.jsx';
import { Kesit, Boykesit, Plan, useGen } from '../ui/Cizim.jsx';
import { ZeminKesit } from '../ui/ZeminCizim.jsx';
import { planTakim } from '../motor/yol.js';
import { DenetimListe, Kapasite } from '../ui/Denetim.jsx';
import { TipSimge } from '../ui/TipSimge.jsx';
import { dxfVer } from '../ui/dxfVer.js';
import { KuvvetAl } from '../ui/KuvvetAl.jsx';
import { Birlestir } from '../ui/Birlestir.jsx';
import { Oner } from '../ui/Oner.jsx';
import { KUVVET_TIP } from '../motor/kuvvet.js';
import { ONER_TIP } from '../motor/oner.js';
import { alanlar } from '../motor/alan.js';
import { yerAd } from '../motor/adlar.js';
import { malzAd } from '../motor/malzeme.js';

const SIRA = TIP_SIRA;
export function EkleP({ kapat }) {
  return <Pencere baslik="Eleman ekle" kapat={kapat}><div class="tipler">{SIRA.map(t => <button key={t} onClick={() => { elEkle(t); git('elemanlar'); kapat(); }}><TipSimge t={t} /><span><b>{TIP[t].ad}</b><small>{TIP[t].ne}</small></span></button>)}</div></Pencere>;
}
function YukTablo({ el, f, kapat }) {
  const l = el.g[f.k] || [], yaz = y => gDegis(el.id, f.k, y), koy = (i, k, v) => yaz(l.map((r, j) => j === i ? { ...r, [k]: v } : r));
  const bosS = Object.fromEntries(f.sutun.map(([k, , , s]) => [k, k === 'ad' ? (f.yeni || 'Birleşim') + ' ' + (l.length + 1) : k === 'E' ? false : s === 'cap' ? 16 : s ? s[0][0] : 0])); if ('kg' in bosS) bosS.kg = 1;
  return <Pencere baslik={f.ad} kapat={kapat}>{f.ip && <p class="soluk">{f.ip}</p>}<div class="kay"><table class="yt"><thead><tr>{f.sutun.map(([k, ad, b]) => <th key={k}>{ad}{b && <span class="br"> ({b})</span>}</th>)}<th><span class="gizli">Sil</span></th></tr></thead>
    <tbody>{l.map((r, i) => <tr key={i}>{f.sutun.map(([k, ad, , s]) => <td key={k}>{k === 'E' ? <input type="checkbox" checked={!!r[k]} aria-label={ad} onChange={e => koy(i, k, e.currentTarget.checked)} /> : k === 'ad' ? <input value={r[k]} aria-label={ad} style="min-width:128px" onInput={e => koy(i, k, e.currentTarget.value)} /> : s === 'cap' ? <CapSec v={r[k]} ad={ad} onV={v => koy(i, k, v)} /> : s ? <Secim v={r[k]} l={s} ad={ad} onV={v => koy(i, k, v)} style="min-width:92px" /> : <Sayi v={r[k]} ad={ad} onV={v => koy(i, k, v)} style="min-width:72px" class="s" />}</td>)}<td><button class="yalin kare" aria-label="Satırı sil" onClick={() => yaz(l.filter((_, j) => j !== i))}><Ikon ad="sil" /></button></td></tr>)}</tbody></table></div>
    <div class="dalt"><button onClick={() => yaz([...l, { ...bosS }])}><Ikon ad="ekle" b={18} />Satır ekle</button><button class="ana" onClick={kapat}>Tamam</button></div></Pencere>;
}
function Yuk({ el, f }) {
  const [ac, setAc] = useState(false), l = el.g[f.k] || [], s = f.sutun.filter(c => c[0] !== 'ad' && c[0] !== 'E' && !c[3]).slice(0, 3);
  return <div class="tam yk"><div class="ara0"><span class="yka">{f.ad}</span><button class="yalin" onClick={() => setAc(true)}>Düzenle</button></div>
    {l.length ? <table><thead><tr><th>{f.sutun[0][1]}</th>{s.map(c => <th class="s" key={c[0]}>{c[1].split(' ').slice(0, 2).join(' ')}</th>)}</tr></thead><tbody>{l.slice(0, 6).map((r, i) => <tr key={i}><td>{r.ad}</td>{s.map(c => <td class="s" key={c[0]}>{r[c[0]] === '' || r[c[0]] == null ? '–' : tr(+r[c[0]], Math.abs(+r[c[0]]) < 100 ? 1 : 0)}</td>)}</tr>)}</tbody></table> : <p class="soluk">Satır yok.</p>}
    {ac && <YukTablo el={el} f={f} kapat={() => setAc(false)} />}</div>;
}
function Girdi({ el, f }) {
  const g = el.g, v = g[f.k], koy = x => gDegis(el.id, f.k, x);
  if (f.t === 'yuk') return <Yuk el={el} f={f} />;
  if (f.t === 'anahtar') return <Acma tam v={v} onV={koy} ad={f.ad} ip={f.ip} />;
  const s = f.s, uzun = f.t === 'secim' && (f.uzun || s.some(x => x[1].length > 13));
  return <Alan ad={f.ad} br={f.b} ip={f.ip} tam={uzun}>{f.t === 'cap' ? <CapSec v={v} onV={koy} en={f.en} ince={f.ince} /> : f.t === 'secim' ? <Secim v={v} l={s} onV={koy} /> : <Sayi v={v} yer={yerAd(f.yer) || ''} onV={koy} />}</Alan>;
}
function Form({ el, D }) {
  const [bir, setBir] = useState(false), T = TIP[el.tip], im = [...new Set([...D.elemanlar.map(e => e.imalat), ...D.pozlar.map(p => p.imalat), T.imalat].filter(Boolean))];
  return <aside class="frm" aria-label="Eleman bilgileri">
    <fieldset><legend>Eleman</legend><div class="ikili"><Alan ad="Adı"><input value={el.ad} maxLength="40" onInput={e => elDegis(el.id, { ad: e.currentTarget.value })} /></Alan>
      {!T.sayimsiz && <Alan ad="Kaç tane var"><Sayi v={el.benzer} min={0} onV={v => elDegis(el.id, { benzer: v })} /></Alan>}
      {!T.sayimsiz && <Alan tam ad="İmalat grubu"><input value={el.imalat} list="imalatlar" maxLength="80" onInput={e => elDegis(el.id, { imalat: e.currentTarget.value })} /><datalist id="imalatlar">{im.map(x => <option key={x} value={x} />)}</datalist></Alan>}</div></fieldset>
    {alanlar(el, T.mod, D.ayar, D.elemanlar).map(([ad, l]) => <fieldset key={ad}><legend>{ad}</legend><div class="ikili">{l.map(f => <Girdi key={f.k} el={el} f={f} />)}{ad === 'Tasarım etkileri' && el.tip in KUVVET_TIP && <button class="tam" onClick={() => setBir(true)}>Yalın yüklerden birleştir</button>}</div></fieldset>)}{bir && <Birlestir el={el} kapat={() => setBir(false)} />}
  </aside>;
}
function Cizimler({ u, sekme, P, el }) {
  const [r, w] = useGen(), pz = useMemo(() => { const m = new Map(P.pozlar.filter(p => p.el === el.id).map(p => [imza(p), p.poz])); return t => m.get(imza(t)); }, [P, el.id]);
  const [katS, setKat] = useState('alt'), yz = u.yuzler || [], kat = katS === 'alt' || katS === 'ust' || yz[katS] ? katS : 'alt', k = u.kesitler, dar = w < 620, g = k.length === 1 || dar ? Math.min(w, 620) : Math.floor((w - 24 * (Math.min(3, k.length) - 1)) / Math.min(3, k.length)) - 1, genis = k.some(x => x.b > x.h * 3);
  return <div ref={r} class="czk">
    {sekme === 'kesit' && <div class={'kesitler' + (genis ? ' alt' : '')}>{k.map(x => <figure key={x.ad}><Kesit k={x} gen={genis ? w : g} yuk={genis ? 250 : 420} />{k.length > 1 && <figcaption>{x.ad}</figcaption>}</figure>)}</div>}
    {sekme === 'boy' && <Boykesit u={u} ayar={P.ayar} poz={pz} gen={w} enY={u.eksen === 'z' ? 620 : 420} />}
    {sekme === 'zemin' && u.zk && <ZeminKesit z={u.zk} gen={w} />}
    {sekme === 'plan' && <><div class="ara1"><Parca ad="Donatı katı" v={kat} l={[['alt', 'Alt donatı'], ['ust', 'Üst donatı'], ...yz.map((y, i) => [i, y.kisa])]} onV={setKat} /></div>{yz[kat] ? <Plan u={yz[kat].u} ayar={P.ayar} poz={pz} gen={w} kat="ust" /> : planTakim(u, kat).length ? <Plan u={u} ayar={P.ayar} poz={pz} gen={w} kat={kat} /> : <p class="soluk">Bu elemanda {kat === 'alt' ? 'alt' : 'üst'} donatı yok.</p>}</>}
  </div>;
}
export function ElDonati({ P, id }) {
  const l = P.pozlar.filter(p => p.el === id); if (!l.length) return null; const kg = P.elm.find(e => e.id === id)?.kg || 0;
  return <section class="panel"><header class="ara0"><h2>Donatı</h2><span class="soluk">{tr(kg, 0)} kg</span></header><div class="kay"><table><thead><tr><th>Poz</th><th>Yeri</th><th>Çap</th><th>Şekil (cm)</th><th class="s">Kesim boyu</th><th class="s">Adet</th></tr></thead><tbody>
    {l.map(p => <tr key={p.id}><td><b>{p.poz}</b></td><td>{p.not.replace(/^\S+\s/, '')}</td><td>Ø{p.cap}</td><td><Kroki p={p} w={104} h={44} olcu /></td><td class="s">{cm(kesimBoyu(p, P.ayar))}</td><td class="s">{tr(p.adet, 0)}{p.benzer !== 1 && <span class="soluk"> × {tr(p.benzer, 0)}</span>}</td></tr>)}</tbody></table></div></section>;
}
export default function Elemanlar() {
  const { D, P, UI } = kullan(), [ekle, setEkle] = useState(false), [kv, setKv] = useState(false), [on, setOn] = useState(false), sec = D.elemanlar.find(e => e.id === UI.el) || D.elemanlar[0], lr = useRef();
  useEffect(() => { lr.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [sec?.id]);
  if (!sec) return <div class="bosluk"><h1>Henüz eleman yok</h1><p>Bir kolon, kiriş ya da temel ekleyin. Denetim, çizim ve donatı listesi ölçülerden çıkar.</p><div class="ara1"><button class="ana" onClick={() => setEkle(true)}>Eleman ekle</button><button onClick={ornekAc}>Örnek projeyi aç</button></div>{ekle && <EkleP kapat={() => setEkle(false)} />}</div>;
  const h = P.H.get(sec.id) || hesapla(sec, P.ayar, D.elemanlar), u = h.u, plak = !!u?.plan, gr = SIRA.map(t => [t, D.elemanlar.filter(e => e.tip === t)]).filter(x => x[1].length);
  const sekmeler = [['3b', '3B'], ['kesit', 'Kesit'], ...(sec.tip === 'dugum' ? [] : [['boy', 'Boykesit']]), ...(plak ? [['plan', 'Plan']] : []), ...(u?.zk ? [['zemin', 'Zemin']] : [])], sk = sekmeler.some(s => s[0] === UI.sekme) ? UI.sekme : '3b';
  return <div class="els">
    <nav class="ell" aria-label="Elemanlar" ref={lr}><button class="ana" onClick={() => setEkle(true)}><Ikon ad="ekle" b={18} />Eleman ekle</button><button onClick={() => setKv(true)}><Ikon ad="ac" b={18} />Kuvvet tablosu al</button>
      {gr.map(([t, l]) => <div key={t}><h3>{TIP[t].ad}</h3>{l.map(e => { const x = P.H.get(e.id); return <button key={e.id} class="elb" aria-current={e.id === sec.id} onClick={() => ui({ el: e.id })}><span class={'durum ' + x.sonuc.sonuc}><DurumSim d={x.sonuc.sonuc} /></span><span><b>{e.ad}</b><small>{TIP[t].mod.etiket(e.g)}</small></span>{!TIP[t].sayimsiz && e.benzer !== 1 && <em>×{tr(+e.benzer || 0, 0)}</em>}</button>; })}</div>)}</nav>
    <div class="elo">
      <header class="elh"><div><h1>{sec.ad}</h1><p class="soluk">{TIP[sec.tip].ad}, {TIP[sec.tip].mod.etiket(sec.g)}, {malzAd(D.ayar)}</p></div><div class="ara1">{u && ONER_TIP.has(sec.tip) && <button onClick={() => setOn(true)}><Ikon ad="oner" b={18} />Donatı öner</button>}{u && !TIP[sec.tip].sayimsiz && <button class="yalin" title="AutoCAD çizimi olarak indir" onClick={() => dxfVer(sec)}><Ikon ad="indir" b={18} />DXF</button>}<button class="yalin" onClick={() => elKopya(sec.id)}><Ikon ad="kopya" b={18} />Çoğalt</button><button class="yalin" onClick={async () => { if (await sor(`${sec.ad} silinsin mi?`, 'Eleman ve donatısı listeden çıkar. Geri al düğmesiyle dönebilirsiniz.', 'Sil')) { elSil(sec.id); bildir(sec.ad + ' silindi.'); } }}><Ikon ad="sil" b={18} />Sil</button></div></header>
      <section class="panel cizim"><div class="ara0"><Parca ad="Görünüş" v={sk} l={sekmeler} onV={v => ui({ sekme: v })} /><Durum d={h.sonuc.sonuc} rozet yazi={h.sonuc.uygunsuz || h.sonuc.eksik ? ozetYazi(h.sonuc) : 'Denetim uygun'} /></div>
        {!u ? <p class="g3hata">{h.hata}</p> : sk === '3b' ? <Goruntu3B u={u} anahtar={sec.id} /> : <Cizimler u={u} sekme={sk} P={P} el={sec} />}</section>
      {!h.hata && <div class="ikk"><DenetimListe h={h} /><div class="yig"><Kapasite el={sec} h={h} ayar={D.ayar} key={sec.id} /><ElDonati P={P} id={sec.id} /></div></div>}
      {h.hata && <DenetimListe h={h} />}
    </div>
    <Form key={sec.id} el={sec} D={D} />
    {ekle && <EkleP kapat={() => setEkle(false)} />}{kv && <KuvvetAl kapat={() => setKv(false)} />}{on && <Oner key={sec.id} el={sec} kapat={() => setOn(false)} />}
  </div>;
}
