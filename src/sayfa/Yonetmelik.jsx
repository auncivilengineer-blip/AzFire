import { useMemo, useState } from 'preact/hooks';
import { kullan, ui, git, binaAc } from '../ui/depo.js';
import { depremYon } from '../motor/deprem.js';
import { DurumSim, Parca, Durum, sor } from '../ui/parcalar.jsx';
import { tr } from '../motor/bicim.js';
import { DIS } from '../cikti/baski.jsx';
import { ornekHesap } from '../motor/ornekler.js';

export const DAYANAK = [
  ['TBDY 2018', 'Türkiye Bina Deprem Yönetmeliği', 'Resmî Gazete 18.03.2018, 30364 mükerrer. 1 Ocak 2019’dan beri yürürlükte.', 'Bölüm 2–4, 7 ve 16’nın ilgili maddeleri uygulanır.', 'https://www.resmigazete.gov.tr/eskiler/2018/03/20180318M1-2-1.pdf', 'Metni aç'],
  ['TS 500', 'Betonarme yapıların tasarım ve yapım kuralları', 'Şubat 2000. Madde 3.4 değişikliği 18.01.2015 tarihli 29240 sayılı Resmî Gazete’de.', 'Kesit hesabı, kesme, zımbalama, kenetlenme, donatı yerleşimi.', 'https://www.lexpera.com.tr/resmi-gazete/metin/RG801Y2015N29240P8', 'Değişikliği aç'],
  ['AFAD', 'Türkiye Deprem Tehlike Haritası', 'SS ve S1 değerlerinin resmî kaynağı.', 'Değerleri siz girersiniz, program haritaya bağlanmaz.', 'https://tdth.afad.gov.tr', 'Haritayı aç'],
  ['ÇŞB', 'Birim fiyat pozları 15.160.1003 ve 15.160.1004', 'Ø8–Ø12 ve Ø14–Ø28 nervürlü çelik.', 'Metrajdaki ağırlık gruplaması buna göredir; fiyatı siz girersiniz.', '', '']
];
const yuzde = x => { const s = tr(Math.abs(x), 1); return (x < 0 && s !== '0' ? '−' : '') + '%' + s; };
const hane = x => Math.abs(x) >= 1000 ? 0 : Math.abs(x) >= 100 ? 1 : Math.abs(x) >= 1 ? 2 : 4;
function Dogrulama() {
  const l = useMemo(ornekHesap, []), t = l.flatMap(o => o.satir), tut = t.filter(s => !s.not), en = Math.max(...tut.map(s => Math.abs(s.fark)));
  return <section class="panel dgr"><header><h2>Doğrulama</h2></header>
    <p>{l.length} yayımlanmış çözümlü örnek AzFire ile yeniden hesaplandı. {t.length} sonucun {tut.length} tanesi kaynakla en çok %{tr(en, 1)} farkla aynı. Kalan {t.length - tut.length} sonuçta yöntem farkı var, nedeni satırında yazılı.</p>
    {l.map(o => { const e = Math.max(...o.satir.filter(s => !s.not).map(s => Math.abs(s.fark))), n = o.satir.filter(s => s.not).length; return <details key={o.id}><summary><span class="dna">{o.ad}<small>{o.kaynak}</small></span><span class="dgf">{e < 0.05 ? 'fark yok' : 'en çok ' + yuzde(e)}{n > 0 && ` · ${n} yöntem farkı`}</span></summary>
      <p class="soluk">{o.girdi}. <a href={o.url} target="_blank" rel="noopener">Kaynağı aç</a>{o.bina && <>{' · '}<button class="ln" onClick={async () => { if (await sor('Örnek bina açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Binayı aç')) { binaAc(); git('genel'); } }}>Binayı programda aç</button></>}</p>
      <div class="kay"><table class="t2"><thead><tr><th>Büyüklük</th><th class="s">AzFire</th><th class="s">Kaynak</th><th class="s">Fark</th></tr></thead><tbody>{o.satir.map(s => <tr key={s.ad}><td class="gn">{s.ad}{s.not && <small>{s.not}</small>}</td><td class="s">{tr(s.az, hane(s.ref), true)}{s.birim && ' ' + s.birim}</td><td class="s">{tr(s.ref, hane(s.ref), true)}{s.birim && ' ' + s.birim}</td><td class="s">{yuzde(s.fark)}</td></tr>)}</tbody></table></div></details>; })}</section>;
}
export default function Yonetmelik() {
  const { D, P } = kullan(), [y, setY] = useState('hep'), dep = useMemo(() => depremYon(D.deprem), [D.deprem]);
  const l = useMemo(() => {
    const m = new Map(), koy = (ad, id, x) => { const k = x.madde, s = m.get(k) || { madde: k, adlar: new Set(), el: new Map(), d: 'bilgi' }; s.adlar.add(x.ad.replace(/, .*$/, '')); s.el.set(ad, id); const S = ['bilgi', 'uygun', 'uyari', 'uygunsuz']; if (S.indexOf(x.durum) > S.indexOf(s.d)) s.d = x.durum; m.set(k, s); };
    for (const e of D.elemanlar) for (const x of P.H.get(e.id).liste) koy(e.ad, e.id, x); for (const x of dep.liste || []) koy('Bina', null, x);
    const an = s => s.replace(/\d+/g, n => n.padStart(3, '0')); return [...m.values()].sort((a, b) => an(a.madde).localeCompare(an(b.madde), 'tr'));
  }, [D, P, dep]);
  const g = l.filter(x => y === 'hep' || (y === 'ts' ? /^TS/.test(x.madde) : /^TBDY/.test(x.madde)));
  return <><header class="sbas"><div><h1>Yönetmelik</h1><p>Programın dayandığı belgeler ve bu projede uygulanan maddeler.</p></div></header>
    <div class="yig"><section class="panel"><header><h2>Dayanaklar</h2></header><div class="kay"><table class="t2 dyt"><tbody>{DAYANAK.map(([k, ad, d, n, u, t]) => <tr key={k}><td style="white-space:nowrap"><b>{k}</b></td><td class="gn">{ad}<small>{d}</small></td><td class="gn">{n}</td><td style="white-space:nowrap">{u && <a href={u} target="_blank" rel="noopener">{t}</a>}</td></tr>)}</tbody></table></div></section>
      <div class="not bilgi"><DurumSim d="bilgi" /><div>TBDY’nin uygulama esaslarına ilişkin yeni bir tebliğ taslağı ilgili kurumlarda dolaşıyor. Resmî Gazete’de yayımlanmadığı için burada kullanılmadı. <a href="https://www.imo.org.tr/TR,215032/sosyal-mecralarda-yer-alan-yeni-tbdy-tebligi-hakkinda-duyuru.html" target="_blank" rel="noopener">İMO’nun duyurusu</a></div></div>
      <section class="panel"><header class="ara0"><h2>Bu projede uygulanan maddeler</h2><Parca ad="Belge" v={y} l={[['hep', 'Hepsi'], ['tbdy', 'TBDY'], ['ts', 'TS 500']]} onV={setY} /></header>
        {g.length ? <div class="kay"><table class="t2"><thead><tr><th>Madde</th><th>Denetim</th><th>Nerede</th><th>Sonuç</th></tr></thead><tbody>{g.map(x => <tr key={x.madde}><td style="white-space:nowrap"><b>{x.madde}</b></td><td class="gn">{[...x.adlar].slice(0, 4).join(', ')}{x.adlar.size > 4 && ` ve ${x.adlar.size - 4} denetim daha`}</td><td class="gn">{[...x.el].map(([ad, id], i) => <span key={ad}>{i > 0 && ', '}<button class="ln" onClick={() => { if (id) { ui({ el: id }); git('elemanlar'); } else git('deprem'); }}>{ad}</button></span>)}</td><td><Durum d={x.d} /></td></tr>)}</tbody></table></div> : <p class="soluk">Eleman eklenince dolar.</p>}</section>
      <Dogrulama />
      <section class="panel metinl"><h2 style="margin-top:0">Kapsam dışında kalanlar</h2><ul class="mad">{DIS.map(x => <li key={x}>{x[0].toLocaleUpperCase('tr') + x.slice(1)}</li>)}</ul><p>AzFire yerel eleman denetimi yapar. İç kuvvetleri kendi çözüm programınızdan girersiniz. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.</p></section></div></>;
}
