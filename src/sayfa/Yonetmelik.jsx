import { DIL, yuzde, ilkBuyuk } from '../dil.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { kullan, ui, git, binaAc } from '../ui/depo.js';
import { proDeprem } from '../motor/sismik.js';
import { kod, YONETMELIK } from '../motor/kural.js';
import { belge } from '../motor/belge.js';
import { DurumSim, Parca, Durum, sor } from '../ui/parcalar.jsx';
import { tr } from '../motor/bicim.js';
import { ORNEKLER, ornekHesap } from '../motor/ornekler.js';
import { ornekBina } from '../ui/binaIs.js';

const fark = x => { const s = tr(Math.abs(x), 1); return (x < 0 && s !== '0' ? '−' : '') + yuzde(s); };
const hane = x => Math.abs(x) >= 1000 ? 0 : Math.abs(x) >= 100 ? 1 : Math.abs(x) >= 1 ? 2 : 4;
function Dogrulama({ kd }) {
  const kolay = useMemo(() => ornekHesap(ORNEKLER.filter(o => !o.agir)), []), [agir, setAgir] = useState(null); useEffect(() => { let var_ = true; ornekBina().then(x => var_ && setAgir(x)); return () => { var_ = false; }; }, []);
  const l = agir ? [...agir, ...kolay] : kolay, sira = [kd, ...Object.keys(YONETMELIK).filter(k => k !== kd)], t = l.flatMap(o => o.satir), tut = t.filter(s => !s.not), en = Math.max(...tut.map(s => Math.abs(s.fark)));
  return <section class="panel dgr"><header><h2>Doğrulama</h2></header>
    <p>{l.length} yayımlanmış çözümlü örnek AzFire ile yeniden hesaplandı. {t.length} sonucun {tut.length} tanesi kaynakla en çok %{tr(en, 1)} farkla aynı. Kalan {t.length - tut.length} sonuçta yöntem farkı var, nedeni satırında yazılı.</p>{!agir && <p class="soluk">Üç boyutlu bina örnekleri çözülüyor…</p>}
    {sira.map(k => <div key={k}><h3>{YONETMELIK[k].ad}</h3>{l.filter(o => o.kod === k).map(o => { const e = Math.max(...o.satir.filter(s => !s.not).map(s => Math.abs(s.fark))), n = o.satir.filter(s => s.not).length; return <details key={o.id}><summary><span class="dna">{o.ad}<small>{o.kaynak}</small></span><span class="dgf">{e < 0.05 ? 'fark yok' : `en çok ${fark(e)}`}{n > 0 && ` · ${n} yöntem farkı`}</span></summary>
      <p class="soluk">{o.girdi}. <a href={o.url} target="_blank" rel="noopener">Kaynağı aç</a>{o.bina && <>{' · '}<button class="ln" onClick={async () => { if (await sor('Örnek bina açılsın mı?', 'Ekrandaki proje kapanır. Saklamak istiyorsanız önce dosyaya kaydedin.', 'Binayı aç')) { binaAc(); git('genel'); } }}>Binayı programda aç</button></>}</p>
      <div class="kay"><table class="t2"><thead><tr><th>Büyüklük</th><th class="s">AzFire</th><th class="s">Kaynak</th><th class="s">Fark</th></tr></thead><tbody>{o.satir.map(s => <tr key={s.ad}><td class="gn">{s.ad}{s.not && <small>{s.not}</small>}</td><td class="s">{tr(s.az, hane(s.ref), true)}{s.birim && ' ' + s.birim}</td><td class="s">{tr(s.ref, hane(s.ref), true)}{s.birim && ' ' + s.birim}</td><td class="s">{fark(s.fark)}</td></tr>)}</tbody></table></div></details>; })}</div>)}</section>;
}
export default function Yonetmelik() {
  const { D, P } = kullan(), [y, setY] = useState('hep'), dep = useMemo(() => proDeprem(D), [D.deprem, D.ayar]), B = belge(D.ayar), T = kod(D.ayar) === 'tr', onek = (B.sekme.find(s => s[0] === y) || [])[2];
  const l = useMemo(() => {
    const m = new Map(), koy = (ad, id, x) => { const k = x.madde, s = m.get(k) || { madde: k, adlar: new Set(), el: new Map(), d: 'bilgi' }; s.adlar.add(x.ad.replace(/, .*$/, '')); s.el.set(ad, id); const S = ['bilgi', 'uygun', 'uyari', 'uygunsuz']; if (S.indexOf(x.durum) > S.indexOf(s.d)) s.d = x.durum; m.set(k, s); };
    for (const e of D.elemanlar) for (const x of P.H.get(e.id).liste) koy(e.ad, e.id, x); for (const x of dep.liste || []) koy('Bina', null, x);
    const an = s => s.replace(/\d+/g, n => n.padStart(3, '0')); return [...m.values()].sort((a, b) => an(a.madde).localeCompare(an(b.madde), DIL));
  }, [D, P, dep]);
  const g = l.filter(x => !onek || x.madde.startsWith(onek));
  return <><header class="sbas"><div><h1>Yönetmelik</h1><p>Bu proje {YONETMELIK[kod(D.ayar)].ad} ile denetleniyor. <button class="ln" onClick={() => git('ayarlar')}>Yönetmeliği değiştir</button></p></div></header>
    <div class="yig"><section class="panel"><header><h2>Dayanaklar</h2></header><p class="soluk">{B.giris}</p><div class="kay"><table class="t2 dyt"><tbody>{B.dayanak.map(([k, ad, d, n, u, t]) => <tr key={k}><td style="white-space:nowrap"><b>{k}</b></td><td class="gn">{ad}<small>{d}</small></td><td class="gn">{n}</td><td style="white-space:nowrap">{u && <a href={u} target="_blank" rel="noopener">{t}</a>}</td></tr>)}</tbody></table></div></section>
      {T && <div class="not bilgi"><DurumSim d="bilgi" /><div>TBDY’nin uygulama esaslarına ilişkin yeni bir tebliğ taslağı ilgili kurumlarda dolaşıyor. Resmî Gazete’de yayımlanmadığı için burada kullanılmadı. <a href="https://www.imo.org.tr/TR,215032/sosyal-mecralarda-yer-alan-yeni-tbdy-tebligi-hakkinda-duyuru.html" target="_blank" rel="noopener">İMO’nun duyurusu</a></div></div>}
      <section class="panel"><header class="ara0"><h2>Bu projede uygulanan maddeler</h2><Parca ad="Belge" v={y} l={[['hep', 'Hepsi'], ...B.sekme]} onV={setY} /></header>
        {g.length ? <div class="kay"><table class="t2"><thead><tr><th>Madde</th><th>Denetim</th><th>Nerede</th><th>Sonuç</th></tr></thead><tbody>{g.map(x => <tr key={x.madde}><td style="white-space:nowrap"><b>{x.madde}</b></td><td class="gn">{[...x.adlar].slice(0, 4).join(', ')}{x.adlar.size > 4 && ` ve ${x.adlar.size - 4} denetim daha`}</td><td class="gn">{[...x.el].map(([ad, id], i) => <span key={ad}>{i > 0 && ', '}<button class="ln" onClick={() => { if (id) { ui({ el: id }); git('elemanlar'); } else git('deprem'); }}>{ad}</button></span>)}</td><td><Durum d={x.d} /></td></tr>)}</tbody></table></div> : <p class="soluk">Eleman eklenince dolar.</p>}</section>
      <Dogrulama kd={kod(D.ayar)} />
      <section class="panel metinl"><h2 style="margin-top:0">Kapsam dışında kalanlar</h2><ul class="mad">{B.dis.map(x => <li key={x}>{ilkBuyuk(x)}</li>)}</ul><p>İç kuvvetler Bina sayfasındaki üç boyutlu çözümden gelir ya da kendi çözüm programınızdan girilir. Sonuçları denetlemek ve imzalamak proje müellifinin işidir.</p></section></div></>;
}
