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
import { DIS, ElBolum } from '../cikti/baski.jsx';
import { DAYANAK } from './Yonetmelik.jsx';
import { ornek } from '../motor/proje.js';
import { projeHesap, hesapla, acikPozlar, TIP, yeniG } from '../motor/eleman.js';
import { isPaketi, paketCoz } from '../motor/cekirdek.js';
import { depremHesap } from '../motor/deprem.js';
import { tr } from '../motor/bicim.js';

let onbellek; const veri = () => { if (onbellek) return onbellek; const D = ornek(), P = projeHesap(D), el = ad => D.elemanlar.find(e => e.ad === ad); return onbellek = { D, P, el, dep: depremHesap(D.deprem) }; };
const maddeler = l => { const m = [...new Set(l.map(x => x.madde.replace(/[a-z]$/, '')))], b = o => { const s = [...new Set(m.filter(x => x.startsWith(o)).map(x => x.slice(o.length).split('.').slice(0, 2).join('.')))]; return s.length ? o + s.join(', ') : ''; }; return [b('TBDY '), b('TS 500 ')].filter(Boolean); };

function Hero({ V }) {
  const kap = useRef(), [yok, setYok] = useState(false), S = V.el('S101').g, K = V.el('K101').g, D1 = V.el('D101').g;
  useEffect(() => {
    let k, iptal = false; import('../ui/kahraman.js').then(m => {
      if (iptal) return; const a = V.P.ayar, uret = (tip, g) => hesapla({ id: tip, tip, ad: tip, g }, a, []).u, t = uret('temel', V.el('T1').g), s = uret('kolon', S), kx = uret('kiris', K), ky = uret('kiris', { ...K, ln: 430 }), d = uret('doseme', { ...D1, Lx: 550, Ly: 480 }), R = Math.PI / 2;
      const p = []; [[0, 0, 0], [550, 0, .12], [0, 480, .24], [550, 480, .36]].forEach(([x, y, g]) => p.push({ tip: 'temel', u: t, yer: [x, y, -60], gec: g }, { tip: 'kolon', u: s, yer: [x, y, 0], gec: g }));
      p.push({ tip: 'kiris', u: kx, yer: [25, 0, 250] }, { tip: 'kiris', u: kx, yer: [25, 480, 250], gec: .2 }, { tip: 'kiris', u: ky, yer: [0, 25, 250], don: R, gec: .1 }, { tip: 'kiris', u: ky, yer: [550, 25, 250], don: R, gec: .3 }, { tip: 'doseme', u: d, yer: [0, 0, 284] });
      const yz = (yon, b, m, q) => { const el = document.createElement('div'); el.className = 'yk3 ' + yon; el.innerHTML = '<span><b></b><small></small></span><i></i>'; el.querySelector('b').textContent = b; el.querySelector('small').textContent = m; return { p: q, el, yaz: (x, y, on) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.style.visibility = on ? '' : 'hidden'; } }; };
      try { k = new m.Kahraman(kap.current, p, [
        yz('sol', `Bindirme, orta bölgede ${2 * (S.nx + S.ny) - 4}Ø${S.cb}`, 'TBDY 7.3.3.1', [-22, -22, 128]), yz('sol', `Sarılma bölgesi, Ø${S.ce}/${S.sc}`, 'TBDY 7.3.4.1', [-22, -22, 28]),
        yz('ust', `Döşeme, Ø${D1.cax}/${D1.sax}`, 'TS 500 11.4', [235, 240, 298]), yz('alt', `Kiriş mesnedi, Ø${K.ce}/${K.sc}`, 'TBDY 7.4.4', [70, -15, 252])
      ], { az: matchMedia('(prefers-reduced-motion: reduce)').matches, koptu: () => setYok(true) }); if (import.meta.env.DEV) window.__k = k; } catch { setYok(true); }
    }).catch(() => setYok(true)); return () => { iptal = true; k?.kapat(); };
  }, []);
  return <div class="kahr3" ref={kap} role="img" aria-label="Dört kolonlu bir betonarme çerçevenin temel, kolon, kiriş ve döşeme donatısı">{yok && <div class="yok3"><Kesit k={V.P.H.get(V.el('S101').id).u.kesitler[0]} gen={420} yuk={420} /></div>}</div>;
}

const Kaydir = ({ ad, br, v, onV, min, max, step = 1 }) => <label class="kydr"><span>{ad}<b>{tr(v, 0)}<small>{br}</small></b></span><input type="range" min={min} max={max} step={step} value={v} style={{ '--p': (v - min) / (max - min) }} onInput={e => onV(+e.currentTarget.value)} /></label>;
function Dene({ V }) {
  const e0 = V.el('S101'), [g, setG] = useState(e0.g), [w, gen] = useGen(420), koy = o => setG(x => ({ ...x, ...o })), h = useMemo(() => hesapla({ ...e0, id: 'd', g }, V.P.ayar, []), [g]);
  const sira = x => x.durum === 'uygunsuz' ? 10 + (x.oran || 0) : x.durum === 'uyari' ? 5 : x.oran || 0, ks = h.sonuc.uygunsuz, l = (() => { const m = new Map(); for (const x of [...h.liste].filter(x => x.durum !== 'bilgi').sort((a, b) => sira(b) - sira(a))) { const k = x.ad.replace(/, (b|h) y.*$/, ''); if (!m.has(k)) m.set(k, x); } return [...m.values()].slice(0, 7); })(), n = 2 * (g.nx + g.ny) - 4;
  return <section class="tb dene" id="dene"><div class="tbi">
    <header><h2>Bir kolonu burada deneyin</h2><p>Kaydırıcıyı oynatın, {h.liste.length} denetim yeniden hesaplanır. Sarılma bölgesi aralığını 15 cm yapınca bozulan maddeler listenin başına gelir.</p></header>
    <div class="dng">
      <div class="dnf"><Kaydir ad="Genişlik b" br="cm" v={g.b} min={30} max={80} step={5} onV={v => koy({ b: v })} /><Kaydir ad="Yükseklik h" br="cm" v={g.h} min={30} max={80} step={5} onV={v => koy({ h: v })} />
        <Kaydir ad="Bir yüzdeki çubuk" br="adet" v={g.nx} min={3} max={6} onV={v => koy({ nx: v, ny: v, cx: v - 2, cy: v - 2 })} /><div class="kydr"><span>Boyuna çap<b>{n}Ø{g.cb}</b></span><Parca ad="Boyuna çap" v={g.cb} l={[14, 16, 18, 20, 22, 26].map(c => [c, String(c)])} onV={v => koy({ cb: v })} /></div>
        <Kaydir ad="Sarılma bölgesi aralığı" br="cm" v={g.sc} min={5} max={20} onV={v => koy({ sc: v, sj: v })} /><Kaydir ad="Orta bölge aralığı" br="cm" v={g.so} min={5} max={25} onV={v => koy({ so: v })} />
        <p class="soluk">C30, B420C, en büyük N = {tr(Math.max(...g.yukler.map(y => y.N)), 0)} kN, M = {tr(Math.max(...g.yukler.flatMap(y => [y.Mb, y.Mh])), 0)} kNm.</p></div>
      <div class="dnc" ref={w}>{h.u ? <Kesit k={h.u.kesitler[0]} gen={gen - 44} yuk={430} /> : <p class="soluk">{h.hata}</p>}</div>
      <div class="dnl dnk"><header><h3>{ks ? `${ks} madde sağlanmıyor` : 'Bütün maddeler sağlanıyor'}</h3><Durum d={h.sonuc.sonuc} rozet /></header><ul>{l.map(x => <DenetimSatir key={x.ad + x.madde} x={x} />)}</ul></div></div></div></section>;
}

function Tablo({ V }) {
  const l = useMemo(() => ['temel', 'radye', 'bagkirisi', 'kolon', 'perde', 'kperde', 'kiris', 'doseme', 'dugum'].map(t => { const e = V.D.elemanlar.find(x => x.tip === t), h = e ? V.P.H.get(e.id) : hesapla({ id: 'q', tip: t, ad: 'Q', g: yeniG(t) }, V.P.ayar, V.D.elemanlar); return { t, n: h.liste.length, m: maddeler(h.liste) }; }), []);
  return <section class="tb" id="elemanlar1"><div class="tbi"><header><h2>Dokuz eleman türü, her satırda madde numarası</h2><p>Denetim satırını açınca hesabın nasıl yapıldığı görünür. İç kuvvetleri kendi çözüm programınızdan girersiniz; kapasite tasarımı isteyen yerlerde kesme, kesit dayanımından bulunur.</p></header>
    <ul class="tpl">{l.map(x => <li key={x.t}><TipSimge t={x.t} b={56} /><div><h3>{TIP[x.t].ad}</h3><p>{TIP[x.t].ne}</p></div><p class="tpm">{x.m.map(m => <span key={m}>{m}</span>)}</p><b class="tpn">{x.n}<small>denetim</small></b></li>)}</ul></div></section>;
}

function KesimB({ V }) {
  const [r, setR] = useState(null), [ver, kutu] = useIpucu(), [w, gen] = useGen(900);
  useEffect(() => { const io = new IntersectionObserver(e => { if (!e.some(x => x.isIntersecting)) return; io.disconnect(); setTimeout(() => { const l = isPaketi(acikPozlar(V.P), V.P.ayar, V.D.stok), s = paketCoz(l.find(x => x.cap === 16), 500); setR({ ...s, tum: s.plan.kaliplar.length, plan: { ...s.plan, kaliplar: s.plan.kaliplar.slice(0, 6) } }); }); }, { rootMargin: '700px' }); io.observe(w.current); return () => io.disconnect(); }, []);
  return <section class="tb acik"><div class="tbi"><header><h2>Aynı donatı, en az çubukla kesilir</h2><p>Temelin, perdenin ve kirişin Ø16 parçaları birlikte dağıtılır. Bir elemanın artığı ötekinin parçası olur, eldeki kısa parçalar önce kullanılır.</p></header>
    <div class="kes1" ref={w}>{r && <CapBolum r={r} ver={ver} gen={gen - 100} />}{r && r.tum > 6 && <p class="soluk">Örnek projenin Ø16 planındaki {r.tum} kesim biçiminden ilk altısı.</p>}</div>{kutu}</div></section>;
}

export default function Tanitim() {
  const { D, ornek: orn } = kullan(), V = veri(), S = V.el('S101'), [w, gen] = useGen(600);
  const bak = async () => { if (orn || await sor('Örnek proje açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Örneği aç')) { if (!orn) ornekAc(); ui({ el: '' }); git('elemanlar'); } }, bosla = () => { yeniProje(); git('elemanlar'); };
  const git1 = id => e => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const dgm = orn ? <><button class="ana" onClick={bak}>Örnek projeyi aç</button><button onClick={bosla}>Boş projeyle başla</button></> : <><button class="ana" onClick={() => git('genel')}>{D.ayar.proje ? 'Projeye dön' : 'Programı aç'}</button><button onClick={bak}>Örnek projeyi aç</button></>;
  return <div class="tan">
    <header class="tust"><span class="marka"><Marka />AzFire</span><nav aria-label="Sayfa bölümleri"><a href="#dene" onClick={git1('dene')}>Deneyin</a><a href="#elemanlar1" onClick={git1('elemanlar1')}>Elemanlar</a><a href="#dayanak" onClick={git1('dayanak')}>Dayanaklar</a></nav><button onClick={() => git('genel')}>Programı aç</button></header>
    <main>
      <section class="kahr"><Hero V={V} /><div class="kahy"><h1>Kolonu girin; denetimi, donatısı ve kesim planı çıksın.</h1><p>AzFire betonarme elemanı TBDY 2018 ve TS 500’e göre denetler, donatısını üç boyutlu kurar, metrajını ve en az fireli kesim planını çıkarır.</p><div class="ara1">{dgm}</div><p class="soluk">Tarayıcıda çalışır, üyelik istemez. Projeniz bu cihazda kalır.</p></div></section>
      <Dene V={V} />
      <Tablo V={V} />
      <section class="tb acik"><div class="tbi ikit"><header><h2>Deprem yükü AFAD değerlerinden kurulur</h2><p>SS, S1 ve zemin sınıfını girin. Tasarım spektrumu, deprem tasarım sınıfı, eşdeğer deprem yükü ve göreli kat ötelemesi TBDY Bölüm 2–4’e göre hesaplanır; sınıf bütün elemanlara geçer.</p>
        <dl class="bl">{[['SDS', tr(V.dep.sp.SDS, 3)], ['Deprem tasarım sınıfı', V.dep.dts], ['Tp', tr(V.dep.Tp, 2) + ' s'], ['Taban kesmesi', tr(V.dep.Vt, 0) + ' kN']].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></header><div class="spk"><Spektrum d={V.dep} yuk={360} /></div></div></section>
      <KesimB V={V} />
      <section class="tb"><div class="tbi ikit ters"><div class="kagt" ref={w} data-theme="light" aria-hidden="true" inert><div style={{ transform: `scale(${Math.min(1, gen / 794)})` }}><ElBolum D={V.D} P={V.P} e={S} sec={{ girdi: true, cizim: true, kapasite: true, denetim: true, donati: true }} /></div></div>
        <header><h2>Rapor hesabı da gösterir</h2><p>Her eleman için girilen değerler, kesit, boykesit, dayanım eğrisi ve denetim satırları A4 sayfaya dizilir. Yazdırın ya da PDF kaydedin.</p><ul class="cik">{[['rapor', 'Hesap raporu', 'A4, seçtiğiniz eleman ve bölümlerle'], ['donati', 'Büküm listesi', 'Poz, şekil, ölçü, adet, kesim boyu'], ['kesim', 'Kesim föyü ve etiket', 'Demirciye satır satır, demete poz etiketi'], ['indir', 'Excel', 'Metraj, hakediş özeti, beton ve kalıp, denetimler, sipariş, plan'], ['indir', 'AutoCAD çizimi (DXF)', 'Boykesit, açılım, enkesit ve poz çizelgesi; gerçek ölçüde, katmanlı']].map(([k, a, b]) => <li key={k}><Ikon ad={k} b={22} /><div><b>{a}</b><small>{b}</small></div></li>)}</ul></header></div></section>
      <section class="tb acik" id="dayanak"><div class="tbi"><header><h2>Dayanaklar</h2><p>Yürürlükteki metinler esas alındı. Taslak hâlindeki uygulama esasları Resmî Gazete’de yayımlanmadığı için kullanılmadı.</p></header>
        <ul class="dyn">{DAYANAK.map(([k, ad, d, n, u, t]) => <li key={k}><h3>{k}</h3><div><b>{ad}</b><small>{d}</small></div><p>{n}</p>{u ? <a href={u} target="_blank" rel="noopener">{t}</a> : <span />}</li>)}</ul>
        <div class="dsl"><h3>Kapsam dışında kalanlar</h3><ul>{DIS.map(x => <li key={x}>{x[0].toLocaleUpperCase('tr') + x.slice(1)}</li>)}</ul></div></div></section>
      <section class="tb son"><div class="tbi"><h2>Örnek projeyle başlayın</h2><p>Temelden zemin kata {V.D.elemanlar.length} elemanı hazır bir konut; değiştirip kendi projenize çevirebilirsiniz.</p><div class="ara1">{dgm}</div></div></section>
    </main>
    <footer class="talt"><span class="marka"><Marka />AzFire</span><p>AzFire yerel eleman denetimi yapar. Sonuçları denetlemek ve imzalamak proje müellifinin işidir. Açık kaynak, MIT lisansı: <a href={KAYNAK} target="_blank" rel="noopener">GitHub</a></p></footer>
  </div>;
}
