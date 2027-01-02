import { ADET, ilkBuyuk } from '../dil.js';
import { KAYNAK } from '../kaynak.js';
/* Giriş sayfası. Ekrandaki bütün sayılar ve çizimler örnek projeden, program hangi motoru kullanıyorsa ondan hesaplanır. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { kullan, git, ui, ornekAc, yeniProje } from '../ui/depo.js';
import { Ikon, Parca, Durum, sor, useIpucu } from '../ui/parcalar.jsx';
import { TipSimge } from '../ui/TipSimge.jsx';
import { Kesit, useGen } from '../ui/Cizim.jsx';
import { Spektrum } from '../ui/Grafik.jsx';
import { DenetimSatir } from '../ui/Denetim.jsx';
import { CapBolum } from '../ui/PlanCiz.jsx';
import { Marka } from '../ui/Marka.jsx';
import { BinaIzo } from '../ui/BinaIzo.jsx';
import { ozetKart } from '../ui/BinaSonuc.jsx';
import { tanitimBina } from '../ui/binaIs.js';
import { ElBolum } from '../cikti/baski.jsx';
import { KodSec, DilSec } from '../ui/KodSec.jsx';
import { kod } from '../motor/kural.js';
import { belge, maddeler } from '../motor/belge.js';
import { malzAd } from '../motor/malzeme.js';
import { ornek } from '../motor/proje.js';
import { adCevir } from '../motor/adlar.js';
import { projeHesap, hesapla, acikPozlar, TIP, TIP_SIRA, yeniG } from '../motor/eleman.js';
import { isPaketi, paketCoz } from '../motor/cekirdek.js';
import { proDeprem } from '../motor/sismik.js';
import { tr } from '../motor/bicim.js';

const onbellek = {}, veri = k => { if (onbellek[k]) return onbellek[k]; const D = ornek(k), P = projeHesap(D), el = ad => D.elemanlar.find(e => e.ad === adCevir(ad)); return onbellek[k] = { k, D, P, el, dep: proDeprem(D).x, B: belge(D.ayar) }; };

function Hero({ V }) {
  const kap = useRef(), [yok, setYok] = useState(false), S = V.el('S101').g, K = V.el('K101').g, D1 = V.el('D101').g;
  useEffect(() => {
    let k, iptal = false; import('../ui/kahraman.js').then(m => {
      if (iptal) return; const a = V.P.ayar, uret = (tip, g) => hesapla({ id: tip, tip, ad: tip, g }, a, []).u, t = uret('temel', V.el('T1').g), s = uret('kolon', S), kx = uret('kiris', K), ky = uret('kiris', { ...K, ln: 430 }), d = uret('doseme', { ...D1, Lx: 550, Ly: 480 }), R = Math.PI / 2;
      const p = []; [[0, 0, 0], [550, 0, .12], [0, 480, .24], [550, 480, .36]].forEach(([x, y, g]) => p.push({ tip: 'temel', u: t, yer: [x, y, -60], gec: g }, { tip: 'kolon', u: s, yer: [x, y, 0], gec: g }));
      p.push({ tip: 'kiris', u: kx, yer: [25, 0, 250] }, { tip: 'kiris', u: kx, yer: [25, 480, 250], gec: .2 }, { tip: 'kiris', u: ky, yer: [0, 25, 250], don: R, gec: .1 }, { tip: 'kiris', u: ky, yer: [550, 25, 250], don: R, gec: .3 }, { tip: 'doseme', u: d, yer: [0, 0, 284] });
      const yz = (yon, b, m, q) => { const el = document.createElement('div'); el.className = 'yk3 ' + yon; el.innerHTML = '<span><b></b><small></small></span><i></i>'; const bol = s => s.replace(/-/g, '\u2060-\u2060'); /* tireden satır bölünmez */ el.querySelector('b').textContent = bol(b); el.querySelector('small').textContent = bol(m); let en = 0, ax = 0; return { p: q, el, yaz: (x, y, on) => { if (en !== innerWidth || Math.abs(x - ax) > 24) { en = innerWidth; ax = x; el.style.setProperty('--ax', Math.round(x) + 'px'); } el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.visibility = on ? '' : 'hidden'; } }; };
      try { k = new m.Kahraman(kap.current, p, [
        yz('sol', `Bindirme, orta bölgede ${2 * (S.nx + S.ny) - 4}Ø${S.cb}`, V.B.kahr.bin, [-22, -22, 128]), yz('sol', `Sarılma bölgesi, Ø${S.ce}/${S.sc}`, V.B.kahr.sar, [-22, -22, 28]),
        yz('ust', `Döşeme, Ø${D1.cax}/${D1.sax}`, V.B.kahr.dos, [235, 240, 298]), yz('alt', `Kiriş mesnedi, Ø${K.ce}/${K.sc}`, V.B.kahr.kir, [70, -15, 252])
      ], { az: matchMedia('(prefers-reduced-motion: reduce)').matches, koptu: () => setYok(true) }); if (import.meta.env.DEV) window.__k = k; } catch { setYok(true); }
    }).catch(() => setYok(true)); return () => { iptal = true; k?.kapat(); };
  }, []);
  return <div class="kahr3" ref={kap} role="img" aria-label="Dört kolonlu bir betonarme çerçevenin temel, kolon, kiriş ve döşeme donatısı">{yok && <div class="yok3"><Kesit k={V.P.H.get(V.el('S101').id).u.kesitler[0]} gen={420} yuk={420} /></div>}</div>;
}

const Kaydir = ({ ad, br, v, onV, min, max, step = 1 }) => <label class="kydr"><span>{ad}<b>{tr(v, 0)}<small>{br}</small></b></span><input type="range" min={min} max={max} step={step} value={v} style={{ '--p': (v - min) / (max - min) }} onInput={e => onV(+e.currentTarget.value)} /></label>;
function Dene({ V }) {
  const e0 = V.el('S101'), [g, setG] = useState(e0.g), [w, gen] = useGen(420), koy = o => setG(x => ({ ...x, ...o })), h = useMemo(() => hesapla({ ...e0, id: 'd', g }, V.P.ayar, []), [g]);
  const sira = x => x.durum === 'uygunsuz' ? 10 + (x.oran || 0) : x.durum === 'uyari' ? 5 : x.oran || 0, ks = h.sonuc.uygunsuz, l = (() => { const m = new Map(); for (const x of [...h.liste].filter(x => x.durum !== 'bilgi').sort((a, b) => sira(b) - sira(a))) { const k = x.ad.replace(/, [bh](-| y).*$/, ''); if (!m.has(k)) m.set(k, x); } return [...m.values()].slice(0, 7); })(), n = 2 * (g.nx + g.ny) - 4;
  return <section class="tb dene" id="dene"><div class="tbi">
    <header><h2>Bir kolonu burada deneyin</h2><p>Kaydırıcıyı oynatın, {h.liste.length} denetim yeniden hesaplanır. Sarılma bölgesi aralığını 15 cm yapınca bozulan maddeler listenin başına gelir.</p></header>
    <div class="dng">
      <div class="dnf"><Kaydir ad="Genişlik b" br="cm" v={g.b} min={30} max={80} step={5} onV={v => koy({ b: v })} /><Kaydir ad="Yükseklik h" br="cm" v={g.h} min={30} max={80} step={5} onV={v => koy({ h: v })} />
        <Kaydir ad="Bir yüzdeki çubuk" br={ADET} v={g.nx} min={3} max={6} onV={v => koy({ nx: v, ny: v, cx: v - 2, cy: v - 2 })} /><div class="kydr"><span>Boyuna çap<b>{n}Ø{g.cb}</b></span><Parca ad="Boyuna çap" v={g.cb} l={[14, 16, 18, 20, 22, 26].map(c => [c, String(c)])} onV={v => koy({ cb: v })} /></div>
        <Kaydir ad="Sarılma bölgesi aralığı" br="cm" v={g.sc} min={5} max={20} onV={v => koy({ sc: v, sj: v })} /><Kaydir ad="Orta bölge aralığı" br="cm" v={g.so} min={5} max={25} onV={v => koy({ so: v })} />
        <p class="soluk">{malzAd(V.D.ayar)}, en büyük N = {tr(Math.max(...g.yukler.map(y => y.N)), 0)} kN, M = {tr(Math.max(...g.yukler.flatMap(y => [y.Mb, y.Mh])), 0)} kNm.</p></div>
      <div class="dnc" ref={w}>{h.u ? <Kesit k={h.u.kesitler[0]} gen={Math.max(160, gen - 44)} yuk={430} /> : <p class="soluk">{h.hata}</p>}</div>
      <div class="dnl dnk"><header><h3>{ks ? `${ks} madde sağlanmıyor` : 'Bütün maddeler sağlanıyor'}</h3><Durum d={h.sonuc.sonuc} rozet /></header><ul>{l.map(x => <DenetimSatir key={x.ad + x.madde} x={x} />)}</ul></div></div></div></section>;
}

function BinaB({ V }) {
  const [s, setS] = useState(null), [mod, setMod] = useState(''), [w, gen] = useGen(640);
  useEffect(() => { let dur = false; const io = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); tanitimBina(V.k).then(x => dur || setS(x), () => {}); }, { rootMargin: '900px' }); io.observe(w.current); return () => { dur = true; io.disconnect(); }; }, []);
  return <section class="tb acik" id="bina1"><div class="tbi ikit"><header><h2>Bina üç boyutlu çözülür</h2><p>Kolonları, kirişleri, perdeleri ve döşemeleri plana yerleştirin. Program yükleri dağıtır, periyotları ve deprem kuvvetlerini bulur, katları denetler, iç kuvvetleri elemanlara yazar.</p>
      <dl class="bl">{s && ozetKart(s).map(([a, b, c]) => <div key={a}><dt>{a}</dt><dd>{b}{c ? ' ' + c : ''}</dd></div>)}</dl><div class="ara1"><button onClick={() => git('bina')}>Bina sayfasını aç</button></div></header>
    <div class="bnt" ref={w}><div class="bnc">{s && <BinaIzo s={s} mod={mod === '' ? null : +mod} w={Math.max(240, gen - 8)} enY={470} kat={0.12} />}</div>{s && <><Parca ad="Görünüm" v={mod} l={[['', 'Bina'], ...s.mod.slice(0, 3).map((m, i) => [String(i), `${i + 1}. mod`])]} onV={setMod} /><p class="soluk">{mod === '' ? `${s.G.N} katlı, perdeli örnek bina.` : `T = ${tr(s.mod[mod].T, 2)} s. Soluk çizgi binanın ilk yeridir, salınım büyütülerek çizildi.`}</p></>}</div></div></section>;
}

function Tablo({ V }) {
  const l = useMemo(() => TIP_SIRA.map(t => { const e = V.D.elemanlar.find(x => x.tip === t), h = e ? V.P.H.get(e.id) : hesapla({ id: 'q', tip: t, ad: 'Q', g: yeniG(t, V.D.ayar) }, V.P.ayar, V.D.elemanlar); return { t, n: h.liste.length, m: maddeler(h.liste, V.D.ayar) }; }), []);
  return <section class="tb" id="elemanlar1"><div class="tbi"><header><h2>On beş eleman türü, her satırda madde numarası</h2><p>Denetim satırını açınca hesabın nasıl yapıldığı görünür. İç kuvvetleri program binayı çözerek bulur ya da siz kendi çözüm programınızdan girersiniz. Kapasite tasarımı isteyen yerlerde kesme, kesit dayanımından bulunur.</p></header>
    <ul class="tpl">{l.map(x => <li key={x.t}><TipSimge t={x.t} b={56} /><div><h3>{TIP[x.t].ad}</h3><p>{TIP[x.t].ne}</p></div><p class="tpm">{x.m.map(m => <span key={m}>{m}</span>)}</p><b class="tpn">{x.n}<small>denetim satırı</small></b></li>)}</ul></div></section>;
}

function KesimB({ V }) {
  const [r, setR] = useState(null), [ver, kutu] = useIpucu(), [w, gen] = useGen(900);
  useEffect(() => { const io = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); setTimeout(() => { const l = isPaketi(acikPozlar(V.P), V.P.ayar, V.D.stok), s = paketCoz(l.find(x => x.cap === 16), 500); setR({ ...s, tum: s.plan.kaliplar.length, plan: { ...s.plan, kaliplar: s.plan.kaliplar.slice(0, 6) } }); }); }, { rootMargin: '700px' }); io.observe(w.current); return () => io.disconnect(); }, []);
  return <section class="tb acik"><div class="tbi"><header><h2>Aynı donatı, en az çubukla kesilir</h2><p>Temelin, perdenin ve kirişin Ø16 parçaları birlikte dağıtılır. Bir elemanın artığı ötekinin parçası olur, eldeki kısa parçalar önce kullanılır.</p></header>
    <div class="kes1" ref={w}>{r && <CapBolum r={r} ver={ver} gen={Math.max(120, gen - 100)} />}{r && r.tum > 6 && <p class="soluk">Örnek projenin Ø16 planındaki {r.tum} kesim biçiminden ilk altısı.</p>}</div>{kutu}</div></section>;
}

export default function Tanitim() {
  const { D, ornek: orn } = kullan(), V = veri(kod(D.ayar)), S = V.el('S101'), [w, gen] = useGen(600);
  const bak = async () => { if (orn || await sor('Örnek proje açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Örneği aç')) { if (!orn) ornekAc(); ui({ el: '' }); git('elemanlar'); } }, bosla = () => { yeniProje(); git('elemanlar'); };
  const git1 = id => e => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const dgm = orn ? <><button class="ana" onClick={bak}>Örnek projeyi aç</button><button onClick={bosla}>Boş projeyle başla</button></> : <><button class="ana" onClick={() => git('genel')}>{D.ayar.proje ? 'Projeye dön' : 'Programı aç'}</button><button onClick={bak}>Örnek projeyi aç</button></>;
  return <div class="tan">
    <header class="tust"><span class="marka"><Marka />AzFire</span><nav aria-label="Sayfa bölümleri"><a href="#dene" onClick={git1('dene')}>Deneyin</a><a href="#bina1" onClick={git1('bina1')}>Bina</a><a href="#elemanlar1" onClick={git1('elemanlar1')}>Elemanlar</a><a href="#dayanak" onClick={git1('dayanak')}>Dayanaklar</a></nav><DilSec /><button onClick={() => git('genel')}>Programı aç</button></header>
    <main>
      <section class="kahr"><Hero V={V} key={V.k} /><div class="kahy"><h1>Kolonu girin; denetimi, donatısı ve kesim planı çıksın.</h1><p>AzFire betonarme binayı üç boyutlu çözer, elemanlarını seçtiğiniz yönetmeliğe göre denetler, donatısını kurar, metrajını ve en az fireli kesim planını çıkarır.</p><KodSec ince ayar={D.ayar} /><div class="ara1">{dgm}</div><p class="soluk">Tarayıcıda çalışır, üyelik istemez. Projeniz bu cihazda kalır.</p></div></section>
      <Dene V={V} key={'d' + V.k} />
      <BinaB V={V} key={'b' + V.k} />
      <Tablo V={V} key={'t' + V.k} />
      <section class="tb acik"><div class="tbi ikit"><header><h2>{V.B.depB}</h2><p>{V.B.depP}</p>
        <dl class="bl">{[...V.dep.kart.map(([a, b, c]) => [a, b + (c ? ' ' + c : '')]), ['Taban kesmesi', tr(V.dep.Vt, 0) + ' kN']].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></header><div class="spk"><Spektrum d={V.dep} yuk={360} /></div></div></section>
      <KesimB V={V} key={'k' + V.k} />
      <section class="tb"><div class="tbi ikit ters"><div class="kagt" ref={w} data-theme="light" aria-hidden="true" inert><div style={{ transform: `scale(${Math.min(1, gen / 794)})` }}><ElBolum D={V.D} P={V.P} e={S} sec={{ girdi: true, cizim: true, kapasite: true, denetim: true, donati: true }} /></div></div>
        <header><h2>Rapor hesabı da gösterir</h2><p>Her eleman için girilen değerler, kesit, boykesit, dayanım eğrisi ve denetim satırları A4 sayfaya dizilir. Yazdırın ya da PDF kaydedin.</p><ul class="cik">{[['rapor', 'Hesap raporu', 'A4, seçtiğiniz eleman ve bölümlerle'], ['donati', 'Büküm listesi', 'Poz, şekil, ölçü, adet, kesim boyu'], ['kesim', 'Kesim föyü ve etiket', 'Demirciye satır satır, demete poz etiketi'], ['indir', 'Excel', 'Metraj, hakediş özeti, beton ve kalıp, denetimler, sipariş, plan'], ['indir', 'AutoCAD çizimi (DXF)', 'Boykesit, açılım, enkesit ve poz çizelgesi; gerçek ölçüde, katmanlı']].map(([k, a, b]) => <li key={a}><Ikon ad={k} b={22} /><div><b>{a}</b><small>{b}</small></div></li>)}</ul></header></div></section>
      <section class="tb acik" id="dayanak"><div class="tbi"><header><h2>Dayanaklar</h2><p>{V.B.giris}</p></header>
        <ul class="dyn">{V.B.dayanak.map(([k, ad, d, n, u, t]) => <li key={k}><h3>{k}</h3><div><b>{ad}</b><small>{d}</small></div><p>{n}</p>{u ? <a href={u} target="_blank" rel="noopener">{t}</a> : <span />}</li>)}</ul>
        <div class="dsl"><h3>Kapsam dışında kalanlar</h3><ul>{V.B.dis.map(x => <li key={x}>{ilkBuyuk(x)}</li>)}</ul></div></div></section>
      <section class="tb son"><div class="tbi"><h2>Örnek projeyle başlayın</h2><p>Temelden zemin kata {V.D.elemanlar.length} elemanı hazır bir konut; değiştirip kendi projenize çevirebilirsiniz.</p><div class="ara1">{dgm}</div></div></section>
    </main>
    <footer class="talt"><span class="marka"><Marka />AzFire</span><p>AzFire proje müellifinin denetiminin yerine geçmez. Sonuçları denetlemek ve imzalamak proje müellifinin işidir. Açık kaynak, MIT lisansı: <a href={KAYNAK} target="_blank" rel="noopener">GitHub</a></p></footer>
  </div>;
}
