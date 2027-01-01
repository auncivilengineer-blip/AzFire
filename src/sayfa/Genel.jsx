import { useMemo } from 'preact/hooks';
import { kullan, ui, git, ornekAc, binaAc } from '../ui/depo.js';
import { usePlan } from '../ui/plan.js';
import { TIP } from '../motor/eleman.js';
import { proDeprem, sistemUyumu } from '../motor/sismik.js';
import { kod, sunekAd, YONETMELIK } from '../motor/kural.js';
import { belge } from '../motor/belge.js';
import { betonAd, malzAd } from '../motor/malzeme.js';
import { planOzeti } from '../motor/proje.js';
import { Ikon, Durum, DurumSim, ton, Top } from '../ui/parcalar.jsx';
import { tr, ozetKisa } from '../motor/bicim.js';
import { TipSimge } from '../ui/TipSimge.jsx';
import { maliyet } from './Metraj.jsx';

export const enBuyuk = h => (h.liste || []).filter(x => x.oran != null && isFinite(x.oran) && x.durum !== 'bilgi').reduce((a, x) => !a || x.oran > a.oran ? x : a, null);
export const Kul = ({ o }) => <span class="kul"><i><b class={o > 1.0001 ? 'k' : ''} style={{ width: Math.min(100, o * 100) + '%' }} /></i>%{tr(o * 100, 0)}</span>;
const elGit = id => { ui({ el: id }); git('elemanlar'); };

export default function Genel() {
  const { D, P, ornek } = kullan(), plan = usePlan(), o = planOzeti(plan.sonuc), iki = useMemo(() => proDeprem(D), [D.deprem, D.ayar]), dep = iki.x, M = maliyet(D, P), n = P.den, dk = P.elm.reduce((t, x) => t + x.kg, 0);
  if (!D.elemanlar.length && !D.pozlar.length) return <div class="bosluk"><h1>Proje boş</h1><p>Önce deprem verilerini ve malzemeyi girin, sonra elemanları ekleyin. İsterseniz hazır bir projeyi açıp üzerinde deneyin.</p><div class="ara1"><button class="ana" onClick={() => git('elemanlar')}>Eleman ekle</button><button onClick={() => git('deprem')}>Deprem verileri</button><button onClick={ornekAc}>Örnek projeyi aç</button><button onClick={binaAc}>Örnek binayı aç</button></div></div>;
  const is = [];
  for (const e of D.elemanlar) { const h = P.H.get(e.id); if (h.hata) is.push(['uygunsuz', <><button class="ln" onClick={() => elGit(e.id)}>{e.ad}</button>: kesit kurulamadı</>, h.hata]); else for (const x of h.liste) if (x.durum === 'uygunsuz' || x.durum === 'uyari') is.push([x.durum, <><button class="ln" onClick={() => elGit(e.id)}>{e.ad}</button>: {x.ad}</>, x.madde]); }
  for (const x of iki.liste) if (x.durum === 'uygunsuz' || x.durum === 'uyari') is.push([x.durum, <><button class="ln" onClick={() => git('deprem')}>Deprem</button>: {x.ad}</>, x.madde]);
  if (dep.hata) is.push(['uyari', <><button class="ln" onClick={() => git('deprem')}>Deprem</button>: hesap kurulamadı</>, dep.hata]);
  if (!sistemUyumu(D)) is.push(['uyari', <><button class="ln" onClick={() => git('ayarlar')}>Süneklik düzeyi</button> ile taşıyıcı sistem uyuşmuyor</>, belge(D.ayar).uyum]);
  if (P.fazla.length) is.push(['uyari', <><button class="ln" onClick={() => git('donati')}>Donatı</button>: kesilmiş ama projede olmayan parça var</>]);
  is.sort((a, b) => (a[0] === 'uyari') - (b[0] === 'uyari'));
  return <><header class="sbas"><div><h1>{D.ayar.proje || 'Adsız proje'}</h1><p>{[D.ayar.santiye, YONETMELIK[kod(D.ayar)].ad, malzAd(D.ayar), dep.dts ? `DTS ${P.ayar.dts}` : dep.sdc ? `SDC ${dep.sdc}` : sunekAd(D.ayar)].filter(Boolean).join(', ')}{ornek && '. Ölçüler örnek içindir, denetimler gerçek hesaptır.'}</p></div><div class="ara1"><button onClick={() => git('rapor')}><Ikon ad="rapor" b={18} />Hesap raporu</button><button class="ana" onClick={() => git('elemanlar')}><Ikon ad="eleman" b={18} />Elemanlar</button></div></header>
    <div class="yig"><Top l={[['Donatı', ton(P.metraj.netKg), 'ton', `${tr(new Set(P.pozlar.map(p => p.poz)).size, 0)} poz`], ['Beton', tr(P.beton, 1), 'm³', betonAd(D.ayar)], ['Kalıp', tr(P.kalip, 0), 'm²'], ['Donatı oranı', P.beton ? tr(dk / P.beton, 0) : '–', 'kg/m³'], M.t > 0 && ['Yaklaşık maliyet', tr(M.t / 1e6, 2), `milyon ${D.ayar.para || 'TL'}`]]} />
      <div class="iki"><section class="panel"><header class="ara0"><h2>Elemanlar</h2><span class="soluk">En zorlanan denetim ve kullanım oranı</span></header>
        {D.elemanlar.length ? <div class="kay"><table class="elt"><tbody>{D.elemanlar.map(e => { const h = P.H.get(e.id), x = P.elm.find(y => y.id === e.id), b = enBuyuk(h), sz = TIP[e.tip].sayimsiz; return <tr key={e.id}><td><TipSimge t={e.tip} b={34} /></td><td><button class="ln" onClick={() => elGit(e.id)}>{e.ad}</button><small>{TIP[e.tip].ad}, {TIP[e.tip].mod.etiket(e.g)}</small></td><td class="s">{!sz && <>{tr(+e.benzer || 0, 0)} adet<small>{tr(x.kg, 0)} kg</small></>}</td><td>{b && <><Kul o={b.oran} /><small>{b.ad}</small></>}</td><td><Durum d={h.sonuc.sonuc} yazi={ozetKisa(h.sonuc)} /></td></tr>; })}</tbody></table></div> : <p class="soluk">Bu projede yalnız elle girilmiş donatı var.</p>}</section>
        <div class="yig"><section class="panel"><header class="ara0"><h2>Denetimler</h2><Durum rozet d={n.sonuc} yazi={ozetKisa(n) || 'Uygun'} /></header><p class="soluk">{tr(n.uygun, 0)} madde uygun{n.uygunsuz ? `, ${tr(n.uygunsuz, 0)} madde sağlanmıyor` : ''}{n.uyari ? `, ${tr(n.uyari, 0)} uyarı` : ''}.</p>
            {is.length > 0 && <ul class="yap" style="margin-top:8px">{is.slice(0, 8).map(([d, t, a], i) => <li key={i}><span class={'durum ' + d}><DurumSim d={d} /></span><span>{t}{a && <small>{a}</small>}</span></li>)}</ul>}{is.length > 8 && <p class="soluk" style="margin-top:8px">ve {is.length - 8} madde daha</p>}</section>
          {!dep.hata && <section class="panel"><header class="ara0"><h2>Deprem</h2><button class="ln" onClick={() => git('deprem')}>Aç</button></header><dl class="bl">{dep.kart.map(([a, b, c]) => <div key={a}><dt>{a}</dt><dd>{b}{c && ' ' + c}</dd></div>)}<div><dt>Taban kesmesi{iki.y && ' X / Y'}</dt><dd>{tr(dep.Vt, 0)}{iki.y && ` / ${tr(iki.y.Vt, 0)}`} kN</dd></div></dl></section>}
          <section class="panel"><header class="ara0"><h2>Kesim</h2><button class="ln" onClick={() => git('kesim')}>Aç</button></header>{!plan.toplam ? <p class="soluk">Kesilecek donatı yok.</p> : !plan.bitti ? <p class="soluk">Plan hesaplanıyor…</p> : <dl class="bl"><div><dt>Sipariş</dt><dd>{ton(o.yeniKg)} ton</dd></div><div><dt>Hurda</dt><dd>%{tr(o.yuzde, 1)}</dd></div></dl>}</section></div></div></div></>;
}
