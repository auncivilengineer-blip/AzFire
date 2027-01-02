import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import './stil/yazi.css';
import './stil/temel.css';
import './stil/uygulama.css';
import './stil/tanitim.css';
import './stil/sayfa.css';
import './stil/bina.css';
import './stil/baski.css';
import { kullan, nerede, git, geriAl, yinele, ayarla, ornekAc, binaAc, yeniProje, projeAc, proje } from './ui/depo.js';
import { EN } from './dil.js';
import { Ikon, Haberci, bildir, sor, Pencere } from './ui/parcalar.jsx';
import { yukle } from './motor/proje.js';
import { ver, dosyaSec, dosyaAd } from './cikti/dosya.js';
import { Marka } from './ui/Marka.jsx';
import { DilSec } from './ui/KodSec.jsx';
import Tanitim from './sayfa/Tanitim.jsx';
import Genel from './sayfa/Genel.jsx';
import Elemanlar from './sayfa/Elemanlar.jsx';
import Bina from './sayfa/Bina.jsx';
import Hat from './sayfa/Hat.jsx';
import Deprem from './sayfa/Deprem.jsx';
import Donati from './sayfa/Donati.jsx';
import Metraj from './sayfa/Metraj.jsx';
import Kesim from './sayfa/Kesim.jsx';
import Stok from './sayfa/Stok.jsx';
import Rapor from './sayfa/Rapor.jsx';
import Yonetmelik from './sayfa/Yonetmelik.jsx';
import Kilavuz from './sayfa/Kilavuz.jsx';
import Ayarlar from './sayfa/Ayarlar.jsx';

const SAYFA = { genel: ['Genel', Genel], elemanlar: ['Elemanlar', Elemanlar, 'eleman'], bina: ['Bina', Bina], hat: ['Kiriş hattı', Hat], deprem: ['Deprem', Deprem], donati: [EN ? 'Rebar' : 'Donatı', Donati], metraj: ['Metraj', Metraj], kesim: ['Kesim', Kesim], stok: ['Stok', Stok], rapor: ['Rapor', Rapor], yonetmelik: ['Yönetmelik', Yonetmelik], kilavuz: ['Kılavuz', Kilavuz], ayarlar: ['Ayarlar', Ayarlar] };

export const kaydet = () => ver(dosyaAd('.azfire.json'), new Blob([JSON.stringify(proje())], { type: 'application/json' }));
export const ac = () => dosyaSec('.json', async f => { try { projeAc(yukle(await f.text())); git('genel'); bildir('Proje açıldı.'); } catch (e) { bildir(e instanceof SyntaxError ? 'Dosya okunamadı. AzFire’dan kaydedilmiş .azfire.json dosyasını seçin.' : e.message); } });

function DosyaP({ kapat, ornek }) {
  const is = f => async () => { kapat(); await f(); };
  return <Pencere dar baslik="Proje dosyası" kapat={kapat}><div class="dosyaP">
    <button onClick={is(kaydet)}><Ikon ad="kaydet" /><span><b>Dosyaya kaydet</b><small>.azfire.json, başka bilgisayarda açılır</small></span></button>
    <button onClick={is(ac)}><Ikon ad="ac" /><span><b>Dosyadan aç</b><small>Eski AzFire dosyaları da okunur</small></span></button>
    <button onClick={is(async () => { if (ornek || !proje().elemanlar.length && !proje().pozlar.length || await sor('Yeni proje başlatılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Yeni proje')) { yeniProje(); git('elemanlar'); } })}><Ikon ad="dosya" /><span><b>Yeni proje</b><small>Boş başlar</small></span></button>
    <button onClick={is(async () => { if (ornek || await sor('Örnek proje açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Örneği aç')) { ornekAc(); git('genel'); } })}><Ikon ad="eleman" /><span><b>Örnek proje</b><small>On elemanlı küçük bir konut</small></span></button>
    <button onClick={is(async () => { if (ornek || await sor('Örnek bina açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Binayı aç')) { binaAc(); git('genel'); } })}><Ikon ad="yonetmelik" /><span><b>Örnek bina</b><small>TBDY 2018 ile altı kat; planı, üç boyutlu çözümü ve elemanlarıyla</small></span></button></div></Pencere>;
}
function Kabuk() {
  const { D, geri, ileri, ornek, kayitli } = kullan(), s = nerede(), [dos, setDos] = useState(false);
  useEffect(() => {
    const f = e => { if (!(e.ctrlKey || e.metaKey) || e.altKey) return; const k = e.key.toLowerCase(), yazi = /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'checkbox';
      if (k === 's') { e.preventDefault(); kaydet(); } else if (k === 'z' && !yazi) { e.preventDefault(); e.shiftKey ? yinele() : geriAl(); } else if (k === 'y' && !yazi) { e.preventDefault(); yinele(); } };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
  useEffect(() => { document.documentElement.dataset.sayfa = s; document.querySelector('.ray [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [s]);
  if (s === 'tanitim') return <><Tanitim /><Haberci /></>;
  const S = SAYFA[s][1];
  return <div class="kabuk">
    <a class="atla" href="#icerik" onClick={e => { e.preventDefault(); document.getElementById('icerik').focus(); }}>İçeriğe geç</a>
    <header class="ust"><button class="marka" onClick={() => git('tanitim')} aria-label="AzFire tanıtım sayfası"><Marka />AzFire</button>
      <input class="pad" value={D.ayar.proje} placeholder="Proje adı" aria-label="Proje adı" maxLength="80" onInput={e => ayarla('proje', e.currentTarget.value)} />
      {ornek && <span class="ornk">Örnek proje</span>}{!kayitli && <span class="ornk uy">Tarayıcı saklamıyor, dosyaya kaydedin</span>}
      <div class="sag ara1"><DilSec /><button class="yalin kare" disabled={!geri} onClick={geriAl} aria-label="Geri al" title="Geri al (Ctrl+Z)"><Ikon ad="geri" /></button><button class="yalin kare" disabled={!ileri} onClick={yinele} aria-label="Yinele" title="Yinele (Ctrl+Y)"><Ikon ad="ileri" /></button><button onClick={() => setDos(true)}><Ikon ad="dosya" b={18} />Dosya</button></div></header>
    <nav class="ray" aria-label="Bölümler">{Object.entries(SAYFA).map(([k, [ad, , ik]]) => <a key={k} href={'#' + k} aria-current={k === s ? 'page' : undefined} onClick={e => { e.preventDefault(); git(k); }}><Ikon ad={ik || k} b={22} />{ad}</a>)}</nav>
    <main id="icerik" tabIndex="-1" class={'sy-' + s}><S key={s} /></main>
    {dos && <DosyaP kapat={() => setDos(false)} ornek={ornek} />}<Haberci /></div>;
}
render(<Kabuk />, document.getElementById('kok'));
if (!__TEK__ && 'serviceWorker' in navigator && location.protocol === 'https:' && window.top === window && !window.claude) navigator.serviceWorker.register('./sw.js').catch(() => {});

if (import.meta.env.DEV) import('./ui/depo.js').then(m => { window.__depo = m; });
