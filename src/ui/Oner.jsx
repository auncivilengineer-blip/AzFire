/* Donatı öner: seçili eleman için denetimden geçen en hafif donatı */
import { useState, useEffect, useRef } from 'preact/hooks';
import { kullan, elDegis, ui } from './depo.js';
import { Alan, Durum, Parca, Pencere, bildir } from './parcalar.jsx';
import { tr, ozetYazi } from '../motor/bicim.js';
import { yuzde } from '../dil.js';
import { oner, ONER_CAP } from '../motor/oner.js';
import { kod } from '../motor/kural.js';

/* Hesap ekranı dondurmasın: her 30 ms'de bir tarayıcıya sıra verilir */
const kanal = typeof MessageChannel === 'function' ? new MessageChannel() : null; let bekle = null; if (kanal) kanal.port1.onmessage = () => { const f = bekle; bekle = null; f && f(); };
const nefes = () => new Promise(r => { if (kanal) { bekle = r; kanal.port2.postMessage(0); } else setTimeout(r); });
const goster = (f, v) => v === '' || v == null ? '–' : !f ? String(v) : f.t === 'cap' ? 'Ø' + v : f.t === 'secim' ? (f.s.find(s => s[0] === String(v)) || [0, v])[1] : tr(+v, 2) + (f.b ? ' ' + f.b : '');

export function Oner({ el, kapat }) {
  const { D, P, UI } = kullan(), adim = UI.onerAdim || (kod(D.ayar) === 'tr' ? 1 : 2.5), cap = UI.onerCap || ONER_CAP, [s, setS] = useState(null), [o, setO] = useState(0), [h, setH] = useState(''), no = useRef(0);
  useEffect(() => {
    const n = ++no.current; setS(null); setO(0); setH('');
    const z = setTimeout(() => oner(el, P.ayar, D.elemanlar, { cap, adim, sure: 25000, nefes, iptal: () => n !== no.current, ilerle: x => n === no.current && setO(x) }).then(r => n === no.current && setS(r), e => { if (n === no.current) setH(String(e && e.message || e)); }), 250);
    return () => { no.current++; clearTimeout(z); };
  }, [adim, cap.join()]);
  const capKoy = c => { const y = cap.includes(c) ? cap.filter(x => x !== c) : ONER_CAP.filter(x => x === c || cap.includes(x)); if (y.length) ui({ onerCap: y }); };
  const fark = s && s.once.kg > 0 ? (s.sonra.kg / s.once.kg - 1) * 100 : 0, bozulan = s ? s.bag.filter(b => b.sonra > b.once) : [];
  const yaz = () => { elDegis(el.id, { g: s.g }); kapat(); bildir(`${el.ad} donatısı değişti. Geri al düğmesiyle dönebilirsiniz.`); };
  return <Pencere baslik={`Donatı öner: ${el.ad}`} kapat={kapat}>
    <p>Ölçüler ve kuvvetler sabit kalır; program çubuk sayısını, çapı ve aralığı değiştirerek denetimden geçen en hafif donatıyı arar. Her deneme bu sayfadaki denetimin aynısından geçer.</p>
    <div class="ikili"><Alan tam ad="Kullanılabilecek çaplar"><div class="capsec" role="group" aria-label="Kullanılabilecek çaplar">{ONER_CAP.map(c => <button type="button" key={c} aria-pressed={cap.includes(c)} onClick={() => capKoy(c)}>Ø{c}</button>)}</div></Alan>
      <div class="alan tam"><span class="et">Aralıklar şunun katı olsun</span><Parca ad="Aralık adımı" v={adim} l={[1, 2.5, 5].map(x => [x, tr(x, 1) + ' cm'])} onV={v => ui({ onerAdim: v })} /></div></div>
    {h ? <p class="durum uygunsuz">{h}</p> : !s ? <div class="onerb" role="status"><progress max="1" value={o || undefined} aria-label="Aranıyor" /><span class="soluk">Aranıyor…</span></div> : <>
      <div class="onero"><div><b>{tr(s.once.kg, 0)} kg</b><Durum d={s.once.sonuc.sonuc} yazi={ozetYazi(s.once.sonuc)} /></div><span aria-hidden="true">→</span><div><b>{tr(s.sonra.kg, 0)} kg</b><Durum d={s.sonra.sonuc.sonuc} yazi={ozetYazi(s.sonra.sonuc)} /></div>{s.degisen.length > 0 && <em>{fark > 0 ? '+' : '−'}{yuzde(tr(Math.abs(fark), 0))}</em>}</div>
      {s.degisen.length ? <div class="kay"><table class="onert"><thead><tr><th>Alan</th><th>Şimdi</th><th>Öneri</th></tr></thead><tbody>{s.degisen.map(d => <tr key={d.k}><td>{d.f ? <><span class="soluk">{d.f.grup}</span> {d.f.ad}</> : d.k}</td><td>{goster(d.f, d.once)}</td><td><b>{goster(d.f, d.sonra)}</b></td></tr>)}</tbody></table></div> : <p>{s.kalan.length ? 'Bu çaplarla ve bu aralık adımıyla daha iyisi bulunamadı.' : 'Bugünkü donatı bu çaplar ve aralık adımıyla bulunabilen en hafif donatı.'}</p>}
      {s.kalan.length > 0 && <div class="onern"><p><b>Donatı tek başına yetmiyor.</b> Şu maddeler bu ölçülerle sağlanamadı; kesiti, beton sınıfını ya da kuvvetleri gözden geçirin:</p><ul>{s.kalan.map(r => <li key={r.madde + r.ad}>{r.ad} <span class="soluk">({r.madde})</span></li>)}</ul></div>}
      {bozulan.length > 0 && <p class="durum uyari">Uygularsanız şu birleşimlerde sağlanmayan madde çıkar: {bozulan.map(b => b.ad).join(', ')}.</p>}
      {s.erken && <p class="soluk">Süre sınırına gelindi; o ana kadar bulunan en iyi sonuç gösteriliyor.</p>}
      <p class="soluk">Ağırlığa bindirmeler girer, kesim firesi girmez. Öneri tek elemana bakar: üstteki katla ya da komşu açıklıkla aynı çubuğu sürdürmek istiyorsanız çapları ona göre sınırlayın.</p></>}
    <div class="dalt"><button onClick={kapat}>Vazgeç</button><button class="ana" disabled={!s || !s.degisen.length} onClick={yaz}>Uygula</button></div>
  </Pencere>;
}
