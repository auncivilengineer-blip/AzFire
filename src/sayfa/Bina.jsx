/* Bina: plan, kat ve pozlar, sonuçlar, 3B görünüm, elemanlara yazma */
import { useEffect, useMemo, useState } from 'preact/hooks';
import { kullan, degistir, ui, binaAc, git } from '../ui/depo.js';
import { Ikon, Sayi, Secim, Alan, Acma, Durum, DurumSim, Parca, bildir, sor } from '../ui/parcalar.jsx';
import { bos } from '../motor/proje.js';
import { kod } from '../motor/kural.js';
import { geometri } from '../motor/tasiyici/geometri.js';
import { hazirKur, sistemUydur, KURULUS } from '../motor/tasiyici/kur.js';
import { binaBasla, binaBos, binaVar, TIPAD } from '../motor/tasiyici/veri.js';
import * as Pl from '../motor/tasiyici/plan.js';
import { BinaPlan, PlanResim, elYazi } from '../ui/BinaPlan.jsx';
import { Akslar, Katlar, Ozellik, PozAlan, Pozlar, Secenek } from '../ui/BinaVeri.jsx';
import { BinaSonuc, binaSatirlari, ElKuvvet, Uyarilar } from '../ui/BinaSonuc.jsx';
import { BinaAktar } from '../ui/BinaAktar.jsx';
import Bina3B, { denetimHarita } from '../ui/Bina3B.jsx';
import { useBina } from '../ui/binaIs.js';
import { TIP_SAY } from '../ui/binaAd.js';
import { useGen } from '../ui/Cizim.jsx';

const SEK = [['plan', 'Plan'], ['veri', 'Katlar ve kesitler'], ['sonuc', 'Sonuçlar'], ['3b', '3B görünüm'], ['yaz', 'Elemanlara yaz']], is = (f, etiket = '') => degistir(D => { const y = f(D.bina); return y && y !== D.bina ? { ...D, bina: y } : D; }, etiket), katL = B => B.kat.map((q, i) => [String(i), q.ad || String(i + 1)]);

/* Başlangıç: aralıklardan hazır bina */
function Kur({ D, ornek }) {
  const K = kod(D.ayar), [o, setO] = useState(KURULUS), [r, w] = useGen(520), d = (k, v) => setO(x => ({ ...x, [k]: v })), B = useMemo(() => hazirKur(o, K), [o, K]), tam = B.kolon.length > 0 && ['kat', 'hz', 'h', 'kb', 'kh', 'bw', 'bh', 'hd'].every(k => +o[k] > 0), perdeOlur = B.x.length > 3 || B.y.length > 3;
  const koy = b => { const sis = b.kolon.length ? sistemUydur(b, D.deprem, D.ayar, K) : {}; degistir(D => ornek ? { ...bos(kod(D.ayar)), ayar: { ...D.ayar, proje: '' }, deprem: { ...D.deprem, ...sis, katlar: [] }, bina: b } : { ...D, deprem: { ...D.deprem, ...sis }, bina: b }); ui({ bs: 'plan', bk: 0 }); scrollTo(0, 0); if (ornek) bildir('Örnek projenin elemanları kaldırıldı. Geri al düğmesiyle dönebilirsiniz.'); };
  const S = ({ k, ad, br, ip }) => <Alan ad={ad} br={br} ip={ip}><Sayi v={o[k]} min={0} onV={v => d(k, v)} /></Alan>, T = ({ k, ad }) => <Alan ad={ad} br="m" ip="Aralara boşluk koyun"><input value={o[k]} inputMode="decimal" onInput={e => d(k, e.currentTarget.value)} /></Alan>;
  const ac = async () => { if (ornek || await sor('Örnek bina açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Binayı aç')) { binaAc(); ui({ bs: 'plan', bk: 0 }); git('bina'); } };
  return <div class="iki sol bkur"><section class="panel"><header><h2>Binayı kur</h2><p class="soluk">Ölçüleri girin, plan hemen çizilir. Kurduktan sonra her elemanı ayrı değiştirebilirsiniz.</p></header>
      <div class="ikili">{T({ k: 'ax', ad: 'X yönündeki açıklıklar' })}{T({ k: 'ay', ad: 'Y yönündeki açıklıklar' })}{S({ k: 'kat', ad: 'Kat sayısı' })}{S({ k: 'hz', ad: 'Zemin kat yüksekliği', br: 'm' })}{S({ k: 'h', ad: 'Öteki katların yüksekliği', br: 'm' })}{S({ k: 'hd', ad: 'Döşeme kalınlığı', br: 'cm' })}{S({ k: 'kb', ad: 'Kolon b', br: 'cm' })}{S({ k: 'kh', ad: 'Kolon h', br: 'cm' })}{S({ k: 'bw', ad: 'Kiriş b', br: 'cm' })}{S({ k: 'bh', ad: 'Kiriş h', br: 'cm' })}{S({ k: 'g', ad: 'Kaplama g', br: 'kN/m²' })}{S({ k: 'q', ad: 'Hareketli yük q', br: 'kN/m²' })}
        <Acma tam v={o.perde === 'kenar'} onV={v => d('perde', v ? 'kenar' : 'yok')} ad="Kenar akslara perde koy" ip={perdeOlur ? 'Her kenarın orta açıklığı perde olur' : 'En az üç açıklık gerekir'} />{o.perde === 'kenar' && S({ k: 'tp', ad: 'Perde kalınlığı', br: 'cm' })}</div>
      <div class="ara1"><button class="ana" disabled={!tam} onClick={() => koy(B)}>Binayı kur</button><button disabled={B.x.length < 2 || B.y.length < 2} onClick={() => koy(binaBasla(o, K))}>Yalnız aksları kur</button></div></section>
    <div class="yig"><section class="panel cizim" ref={r}>{tam ? <PlanResim B={B} k={0} w={Math.max(280, w - 24)} enY={430} /> : <p class="soluk">Açıklıkları, kat sayısını ve kesitleri girin.</p>}</section>
      <section class="panel"><p>Çalışan bir örnek görmek isterseniz altı katlı, perdeli bir betonarme bina hazır.</p><div class="ara1"><button onClick={ac}><Ikon ad="bina" b={18} />Örnek binayı aç</button></div></section></div></div>;
}

/* Yerleştirme aracının seçenekleri */
function Arac({ B, arac, poz, setPoz, p, ara, setAra, don, setDon, k, doldur }) {
  const l = Pl.anaPozlar(B, arac), q = B.poz.find(x => x.tip === arac && x.ad === p), yeni = () => { let ad; is(Y => { const [y, a] = Pl.pozYeni(Y, arac); ad = a; return y; }); if (ad) setPoz({ ...poz, [arac]: ad }); };
  return <><h2>{{ kolon: 'Kolon ekle', perde: 'Perde ekle', kiris: 'Kiriş ekle', doseme: 'Döşeme ekle' }[arac]}</h2>
    <div class="ikili"><Alan tam ad="Poz" ip="Aynı kesitteki elemanlar aynı pozu alır"><div class="bpz">{l.length ? <Secim ad="Poz" v={p} l={l.map(x => [x.ad, x.ad])} onV={v => setPoz({ ...poz, [arac]: v })} /> : <span class="soluk">İlk eklemede oluşur</span>}<button onClick={yeni}>Yeni poz</button></div></Alan>{q && <PozAlan B={B} p={q} is={is} />}
      {B.kat.length > 1 && <Alan tam ad="Hangi katlara"><Secim v={ara} l={[['hepsi', 'Bütün katlar'], ['bu', `Yalnız ${B.kat[k].ad}`], ['ust', `${B.kat[k].ad} ve üstü`]]} onV={setAra} /></Alan>}{arac === 'kolon' && <Acma tam v={don} onV={setDon} ad="Kesiti 90° çevir" ip="Kapalıyken b X’e, h Y’ye paraleldir" />}</div>
    {arac === 'doseme' && <button onClick={doldur}>Boş gözlerin hepsini doldur</button>}{arac === 'perde' && <p class="soluk">Kollu perdenin her kolunu ayrı çizin; değen kollar tek perde olarak çözülür.</p>}{arac === 'kiris' && <p class="soluk">Kirişi kolondan kolona çizin. Uzun çizilen kiriş aradaki kolonlarda bölünür.</p>}</>;
}
/* Seçili elemanın çözümdeki kuvvetleri ve tasarlanan elemanı */
function Secili({ B, s, sec, k, hr }) {
  const q = sec.size === 1 ? Pl.elBul(B, [...sec][0]) : null; if (!q || !s || s.hata?.length || !s.B[q.tip].some(e => e.no === q.e.no)) return null; const kk = Math.min(q.e.u, Math.max(q.e.a, k)), e = s.B[q.tip].find(x => x.no === q.e.no), d = hr?.get(`${q.tip}|${kk}|${e.no}`);
  return <ElKuvvet s={s} tip={q.tip} e={e} k={kk} bag={d && <p><button class="ln" onClick={() => { ui({ el: d.id }); git('elemanlar'); }}>{d.ad} elemanını aç</button> <Durum d={d.d} /></p>} />;
}
function Plan({ B, s, k, sec, setSec, hr, yazili }) {
  const { UI } = kullan(), [arac, setArac] = useState('sec'), [poz, setPoz] = useState({}), [ara, setAra] = useState('hepsi'), [don, setDon] = useState(false), g = useMemo(() => geometri(B), [B]), son = B.kat.length - 1, [a, u] = ara === 'hepsi' ? [0, son] : ara === 'bu' ? [k, k] : [k, son], l = arac === 'sec' ? [] : Pl.anaPozlar(B, arac), p = l.some(x => x.ad === poz[arac]) ? poz[arac] : l[0]?.ad, denet = yazili && UI.bd;
  const koy = f => is(Y => { let y = Y, q = p; if (!q) [y, q] = Pl.pozYeni(Y, arac); return f(y, q); }), nokta = (x, y) => koy((Y, q) => arac === 'kolon' ? Pl.kolonKoy(Y, q, x, y, a, u, don) : Pl.dosemeKoy(Y, k, q, x, y, a, u) || (bildir('Bu nokta kiriş ya da perdeyle çevrili bir gözün içinde değil.'), null));
  const doldur = () => koy((Y, q) => { const [y, n] = Pl.dosemeDoldur(Y, k, q, a, u); bildir(n ? `${n} döşeme eklendi.` : 'Kiriş ve perdelerle çevrili boş göz yok.'); return n ? y : null; });
  useEffect(() => { const f = e => { if ((e.key === 'Delete' || e.key === 'Backspace') && sec.size && !e.target.closest?.('input,select,textarea,dialog')) { e.preventDefault(); is(Y => Pl.elSil(Y, [...sec])); setSec(new Set()); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [sec]);
  return <div class="iki"><section class="panel cizim"><div class="ara0"><Parca ad="Çizim aracı" v={arac} l={[['sec', 'Seç'], ...Pl.TIP.map(t => [t, TIPAD[t]])]} onV={v => { setArac(v); if (v !== 'sec') setSec(new Set()); }} />{yazili && <Acma v={!!UI.bd} onV={v => ui({ bd: v })} ad="Denetim sonucunu boya" />}</div>
      <BinaPlan B={B} k={k} arac={arac} sec={sec} setSec={setSec} nokta={nokta} cizgiKoy={(x1, y1, x2, y2) => koy((Y, q) => Pl.cizgiKoy(Y, arac, q, x1, y1, x2, y2, a, u))} renk={denet ? (t, e) => 'd-' + (hr.get(`${t}|${k}|${e.no}`)?.d || 'yok') : undefined} />
      <Uyarilar l={B.kolon.length + B.perde.length ? g.hata : []} d="uygunsuz" bas="Çözüm için düzeltilmesi gerekenler" /><Uyarilar l={g.uyari} /></section>
    <aside class="panel byan">{arac !== 'sec' ? <Arac {...{ B, arac, poz, setPoz, p, ara, setAra, don, setDon, k, doldur }} /> : sec.size ? <><Ozellik B={B} k={k} sec={sec} setSec={setSec} is={is} /><Secili B={B} s={s} sec={sec} k={k} hr={hr} /></> : <><h2>{B.kat[k].ad}</h2><p class="soluk">{Pl.TIP.map(t => TIP_SAY[t](B[t].filter(Pl.katta(k)).length)).join(', ')}</p><p>Değiştirmek için planda bir elemana tıklayın. Yeni eleman için yukarıdan türünü seçin.</p><p class="soluk">Kirişler ve döşemeler katın tavanındadır. Bir eleman birden çok katta sürebilir; ilk ve son katı seçince görünür.</p></>}</aside></div>;
}
const Bekle = ({ b, eski }) => <div class="panel bosluk">{b.bek ? <><h2>Bina çözülüyor</h2><p class="soluk" role="status">{b.ad || 'Hazırlanıyor'}</p></> : <><h2>Henüz çözüm yok</h2><Uyarilar d="uygunsuz" l={b.hata ? [b.hata] : b.s?.hata || ['Plana kolon ya da perde ekleyin.']} /><button onClick={() => ui({ bs: 'plan' })}>Plana dön</button></>}</div>;

export default function Bina() {
  const { D, P, UI, ornek } = kullan(), B = D.bina, b = useBina(), [sec, setS] = useState(new Set()), sekme = UI.bs || 'plan', k = Math.min(Math.max(0, UI.bk || 0), B.kat.length - 1), s = b.s && !b.s.hata?.length ? b.s : null, setSec = (x, kk) => { setS(x); if (kk != null && kk !== k) ui({ bk: kk }); };
  const hr = useMemo(() => s ? denetimHarita(s, D, P) : null, [s, D, P]), yazili = !!hr?.size, uy = s ? binaSatirlari(s).filter(x => x.durum === 'uygunsuz').length : 0;
  useEffect(() => { document.querySelector('.bsek [aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }, [sekme]);
  useEffect(() => { if (sec.size && [...sec].some(no => !Pl.elBul(B, no))) setS(new Set([...sec].filter(no => Pl.elBul(B, no)))); }, [B]);
  const bas = (sag) => <header class="sbas"><div><h1>Bina</h1><p>Binanın tamamını üç boyutlu çözer: düşey yük, deprem ve rüzgâr kuvvetlerini bulur, elemanlara yazar.</p></div>{sag}</header>;
  if (!B.kat.length) return <>{bas()}<Kur D={D} ornek={ornek} /></>;
  const sifirla = async () => { if (await sor('Plan silinsin mi?', 'Akslar, katlar ve bina elemanları silinir. Elemanlar sayfasındaki elemanlar kalır.', 'Planı sil')) { degistir(D => ({ ...D, bina: binaBos(), deprem: { ...D.deprem, yontem: '', md: '', mdY: '', mt: '', mtY: '', mk: '', mkY: '', rk: '' } })); setS(new Set()); } };
  const durum = <div class="bdr" role="status">{b.bek ? <span class="soluk">Çözülüyor{b.ad && `: ${b.ad}`}…</span> : b.hata || b.s?.hata?.length ? <Durum d="uygunsuz" yazi="Çözülemedi" /> : !binaVar(B) ? <span class="soluk">Kolon ya da perde bekleniyor</span> : s && <Durum d={uy ? 'uygunsuz' : s.uyari.length || s.dep?.hata || s.satir.concat(s.dep?.liste || []).some(x => x.durum === 'uyari') ? 'uyari' : 'uygun'} yazi={uy ? `${uy} bina denetimi sağlanmıyor` : s.dep?.hata ? 'Çözüldü, deprem hesabı eksik' : s.uyari.length ? `Bina çözüldü, ${s.uyari.length} uyarı var` : 'Bina çözüldü'} />}</div>;
  return <>{bas(durum)}<div class="yig">
    <div class="ara0 bsek"><Parca ad="Bina bölümleri" v={sekme} l={SEK} onV={v => ui({ bs: v })} />{sekme === 'plan' && <label class="bkts">Kat<Secim ad="Kat" v={String(k)} l={katL(B)} onV={v => ui({ bk: +v })} /></label>}</div>
    {sekme === 'plan' ? <Plan B={B} s={s} k={k} sec={sec} setSec={setSec} hr={hr} yazili={yazili} /> : sekme === 'veri' ? <><div class="iki es"><Akslar B={B} d="x" is={is} /><Akslar B={B} d="y" is={is} /></div><Katlar B={B} is={is} />{Pl.TIP.map(t => <Pozlar key={t} B={B} tip={t} is={is} />)}<Secenek B={B} D={D} is={is} /><div class="ara1"><button onClick={sifirla}><Ikon ad="sil" b={18} />Planı sil ve baştan başla</button></div></>
      : sekme === '3b' ? <div class="iki"><section class="panel cizim"><Bina3B B={B} s={s} eski={b.eski} sec={sec} setSec={setSec} hr={hr} /></section><aside class="panel byan">{sec.size === 1 && Pl.elBul(B, [...sec][0]) ? (q => <><h2>{elYazi(B, q.tip, q.e, Math.min(q.e.u, Math.max(q.e.a, k)))}</h2><Secili B={B} s={s} sec={sec} k={k} hr={hr} /><button onClick={() => ui({ bs: 'plan', bk: Math.min(q.e.u, Math.max(q.e.a, k)) })}>Planda göster</button></>)(Pl.elBul(B, [...sec][0])) : <><h2>Kuvvetler</h2><p>Bir elemana tıklayın; bütün yük durumlarındaki kuvvetleri burada görünür.</p><p class="soluk">Sürükleyince döner, tekerlekle yaklaşır, sağ tuşla kayar.</p></>}</aside></div>
      : !s ? <Bekle b={b} /> : <div class={b.eski ? 'eski' : ''}>{sekme === 'sonuc' ? <BinaSonuc s={s} D={D} /> : <BinaAktar s={s} D={D} P={P} UI={UI} eski={b.eski} />}</div>}
  </div></>;
}
