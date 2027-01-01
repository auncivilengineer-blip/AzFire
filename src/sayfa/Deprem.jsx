import { useMemo, useState } from 'preact/hooks';
import { kullan, depremAyarla, degistir, git } from '../ui/depo.js';
import { proDeprem, sistemUyumu, sistemSun, SIMGE } from '../motor/sismik.js';
import { ZEMIN, BKS, SISTEM } from '../motor/deprem.js';
import * as ACI from '../motor/aci/deprem.js';
import * as EC from '../motor/ec/deprem.js';
import { kod, sunekAd } from '../motor/kural.js';
import { belge } from '../motor/belge.js';
import { Ikon, Sayi, Secim, Alan, Acma, DurumSim, Top, Parca } from '../ui/parcalar.jsx';
import { Spektrum, Cubuklar } from '../ui/Grafik.jsx';
import { DenetimSatir } from '../ui/Denetim.jsx';
import { tr } from '../motor/bicim.js';

const A = depremAyarla, kat = f => degistir(D => ({ ...D, deprem: { ...D.deprem, katlar: f(D.deprem.katlar) } })), katK = (i, k, v) => degistir(D => ({ ...D, deprem: { ...D.deprem, katlar: D.deprem.katlar.map((x, j) => j === i ? { ...x, [k]: v } : x) } }), 'kt' + i + k);
const S = ({ d, k, ad, br, ip, tam, yer }) => <Alan tam={tam} ad={ad} br={br} ip={ip}><Sayi v={d[k]} min={0} yer={yer} onV={v => A(k, v)} /></Alan>;
const Sec = ({ d, k, ad, l, ip, sy }) => <Alan tam ad={ad} ip={ip}><Secim v={String(d[k])} l={l} onV={v => A(k, sy ? +v : v)} /></Alan>;
const ada = (o, f) => Object.entries(o).map(([k, x]) => [k, f(k, x)]);

const YerTr = ({ d }) => <><fieldset style="padding-top:0"><legend>Yer hareketi</legend><div class="ikili"><S d={d} k="SS" ad="SS" ip="DD-2" /><S d={d} k="S1" ad="S1" ip="DD-2" /><S d={d} k="SS3" ad="SS" ip="DD-3, öteleme için" /><S d={d} k="S13" ad="S1" ip="DD-3, öteleme için" />
    <Sec d={d} k="zemin" ad="Yerel zemin sınıfı" l={ada(ZEMIN, (k, a) => `${k}, ${a}`)} /></div><p class="soluk" style="font-size:13px">Değerleri <a href="https://tdth.afad.gov.tr" target="_blank" rel="noopener">AFAD tehlike haritasından</a> parselin koordinatıyla alın.</p></fieldset>
  <fieldset><legend>Bina</legend><div class="ikili"><Sec d={d} k="bks" sy ad="Bina kullanım sınıfı" l={ada(BKS, (k, x) => `${k}, I = ${tr(x.I, 1)}, ${x.ad}`)} /><Sec d={d} k="sistem" ad="Taşıyıcı sistem" l={ada(SISTEM, (k, x) => `${k}, ${x.ad}`)} />
    {SISTEM[d.sistem].tur === 'perde' && <><S d={d} k="aw" tam ad="Perde kesme alanı At" br="m²" ip="Ct için, TBDY 4.7.3.4" /><S d={d} k="awY" tam ad="At, Y yönü" br="m²" ip="Boşsa X ile aynı" yer="X ile aynı" /></>}
    <Sec d={d} k="derz" ad="Dolgu duvar bağlantısı" l={[['bitisik', 'Çerçeveye bitişik'], ['esnek', 'Esnek derzli']]} /></div></fieldset></>;
const YerAci = ({ d }) => <><fieldset style="padding-top:0"><legend>Yer hareketi</legend><div class="ikili"><S d={d} k="uSs" ad="SS" ip="MCER, 0,2 s" /><S d={d} k="uS1" ad="S1" ip="MCER, 1 s" /><S d={d} k="uTL" tam ad="TL" br="s" ip="Uzun periyot geçişi, harita değeri" />
    <Sec d={d} k="uZemin" ad="Zemin sınıfı" l={ada(ACI.ZEMIN, (k, a) => `${k === 'Dv' ? 'D' : k}, ${a}`)} /></div><p class="soluk" style="font-size:13px">ABD için değerleri <a href="https://ascehazardtool.org" target="_blank" rel="noopener">ASCE tehlike aracından</a>, başka ülkelerde yerel tehlike haritasından alın.</p></fieldset>
  <fieldset><legend>Bina</legend><div class="ikili"><Sec d={d} k="uRisk" sy ad="Risk kategorisi" l={ada(ACI.RISK, (k, x) => `${x.ad}, Ie = ${tr(x.I, 2)}`)} /><Sec d={d} k="uSis" ad="Taşıyıcı sistem" ip="ASCE 7 Tablo 12.2-1" l={ada(ACI.SISTEM, (k, x) => `${x.ad}, R = ${tr(x.R, 1)}`)} />
    <Sec d={d} k="uRo" sy ad="Yedeklilik katsayısı ρ" ip="SDC D, E ve F için, 12.3.4.2" l={[['1.3', '1,3'], ['1', '1,0']]} /><Sec d={d} k="derz" ad="Bölme duvarlar ve cephe" ip="En çok 4 katlı yapılarda öteleme sınırını değiştirir" l={[['bitisik', 'Ötelemeye uyum ayrıntısı yok'], ['esnek', 'Ötelemeye uyacak ayrıntıda']]} /></div></fieldset></>;
const YerEc = ({ d, sun }) => <><fieldset style="padding-top:0"><legend>Yer hareketi</legend><div class="ikili"><S d={d} k="eAg" tam ad="agR" br="g" ip="A zemininde referans en büyük ivme" />
    <Sec d={d} k="eZemin" ad="Zemin sınıfı" l={ada(EC.ZEMIN, (k, a) => `${k}, ${a}`)} /><Sec d={d} k="eTip" sy ad="Spektrum tipi" l={[['1', 'Tip 1, büyük depremler (Ms > 5,5)'], ['2', 'Tip 2, küçük ve yakın depremler']]} /></div><p class="soluk" style="font-size:13px">agR değerini ülke ekindeki tehlike haritasından alın.</p></fieldset>
  <fieldset><legend>Bina</legend><div class="ikili"><Sec d={d} k="eOnem" sy ad="Önem sınıfı" l={ada(EC.ONEM, (k, x) => `${x.ad}, γI = ${tr(x.g, 1)}`)} /><Sec d={d} k="eSis" ad="Taşıyıcı sistem" ip="EN 1998-1 Tablo 5.1" l={ada(EC.SISTEM, (k, x) => x.ad)} />
    {EC.SISTEM[d.eSis].kw && sun !== 'normal' && <S d={d} k="eA0" tam ad="Perdelerin ortalama hw/lw oranı α0" ip="kw = (1 + α0)/3; 0,5 ile 1 arasında" />}
    {EC.SISTEM[d.eSis].tur === 'perde' && <S d={d} k="eAc" tam ad="Perdelerin etkili alanı Ac" br="m²" ip="Ct için (4.3.3.2.2); boşsa Ct = 0,050" yer="Ct = 0,050" />}
    <S d={d} k="eQ" tam ad="Kullanılacak q" ip="Boşsa izin verilen en büyük değer" yer="en büyük" />
    <Acma tam v={d.ePlan} onV={v => A('ePlan', v)} ad="Planda düzenli" /><Acma tam v={d.eDusey} onV={v => A('eDusey', v)} ad="Düşeyde düzenli" />
    <Sec d={d} k="eDolgu" ad="Taşıyıcı olmayan duvarlar" ip="Hasar sınırlaması, 4.4.3.2" l={[['gevrek', 'Gevrek, yapıya bağlı: 0,005h'], ['sunek', 'Sünek: 0,0075h'], ['ayrik', 'Ötelemeden etkilenmeyen: 0,010h']]} /></div></fieldset></>;
const TUST = { tr: x => `Üst sınır 1,4·TpA = ${tr(1.4 * x.TpA, 3)} s`, aci: x => `Üst sınır Cu·Ta = ${tr(x.cu * x.TpA, 3)} s`, ec: x => `Yaklaşık formül ${tr(x.TpA, 3)} s` };
const KATNOT = {
  tr: 'u: azaltılmış deprem yükü altında, ±%5 ek dışmerkezlikle çözümden okunan kat yerdeğiştirmesi. u₁ bir kenarda, u₂ karşı kenarda; ikisi birlikte burulma düzensizliğini verir. w: g + n·q ağırlığı.',
  aci: 'u: tasarım deprem kuvvetleri altında, ±%5 ek dışmerkezlikle çözümden okunan elastik kat yerdeğiştirmesi δxe; program Cd/Ie ile büyütür. u₁ bir kenarda, u₂ karşı kenarda. w: etkin sismik ağırlık (12.7.2).',
  ec: 'u: tasarım spektrumu altında, ±%5 ek dışmerkezlikle çözümden okunan kat yerdeğiştirmesi de; program q ile çarpar. u₁ bir kenarda, u₂ karşı kenarda. w: G + ψE·Q ağırlığı.'
};
export default function Deprem() {
  const { D } = kullan(), d = D.deprem, K = kod(D.ayar), sm = SIMGE[K], iki = useMemo(() => proDeprem(D), [d, D.ayar]), [yon, setYon] = useState('x'), h = iki[yon] || iki.x, ust = h.kat && [...h.kat].reverse(), ot = h.kat && h.ot, Y = { tr: YerTr, aci: YerAci, ec: YerEc }[K], w = iki.x.W, pay = x => `%${tr(x.Vt / w * 100, 1)}`;
  return <><header class="sbas"><div><h1>Deprem</h1><p>{belge(D.ayar).deprem}</p></div>{iki.y && <Parca ad="Deprem doğrultusu" v={yon} l={[['x', 'X yönü'], ['y', 'Y yönü']]} onV={setYon} />}</header>
    <div class="iki sol"><aside class="panel" aria-label="Deprem verileri"><Y d={d} sun={D.ayar.suneklik} />
      <fieldset style="padding-bottom:0"><legend>Hâkim periyot</legend><div class="ikili"><Alan tam ad="Nereden alınsın"><Secim v={d.periyot === 'elle' ? 'elle' : 'ampirik'} l={[['elle', 'Çözüm programından'], ['ampirik', 'Ampirik formül']]} onV={v => A('periyot', v)} /></Alan>{d.periyot === 'elle' && <><S d={d} k="Tp" ad={`${sm.T}, X yönü`} br="s" ip={iki.x.TpA && TUST[K](iki.x)} /><S d={d} k="TpY" ad={`${sm.T}, Y yönü`} br="s" ip="Boşsa X ile aynı" yer="X ile aynı" /></>}</div></fieldset></aside>
    <div class="yig">
      {!sistemUyumu(D) && <div class="not uyari"><DurumSim d="uyari" /><div>Seçilen sistemin süneklik düzeyi {sunekAd({ ...D.ayar, suneklik: sistemSun(D).sun })}, elemanlar ise {sunekAd(D.ayar)} düzeye göre denetleniyor. <button class="ln" onClick={() => git('ayarlar')}>Ayarlardan</button> eşitleyin.</div></div>}
      {K === 'tr' && D.ayar.dts && D.ayar.dts !== 'oto' && D.ayar.dts !== h.dts && <div class="not uyari"><DurumSim d="uyari" /><div>Elemanlar elle seçilen DTS {D.ayar.dts} ile denetleniyor; buradaki veriler DTS {h.dts} veriyor.</div></div>}
      {h.hata ? <div class="not uygunsuz"><DurumSim d="uygunsuz" /><div>{h.hata}</div></div> : <>
        <Top l={[...h.kart, iki.y ? ['Taban kesmesi X / Y', `${tr(iki.x.Vt, 0)} / ${tr(iki.y.Vt, 0)}`, 'kN', `Ağırlığın ${pay(iki.x)} ve ${pay(iki.y)} kadarı`] : ['Taban kesmesi', tr(h.Vt, 0), 'kN', `Ağırlığın ${pay(h)} kadarı`]]} />
        <section class="panel"><header><h2>Tasarım spektrumu</h2></header><Spektrum d={h} /></section></>}
      <section class="panel"><header class="ara0"><div><h2>Katlar</h2><p class="soluk">{KATNOT[K]}</p></div><button onClick={() => kat(l => [...l, { ad: `${l.length}. kat`, h: l.at(-1)?.h || 3, w: l.at(-1)?.w || 0, d: '', d2: '', dy: '', dy2: '' }])}><Ikon ad="ekle" b={18} />Kat ekle</button></header>
        <div class="kay"><table class="girt dar"><thead><tr><th>Kat</th><th>h (m)</th><th>w (kN)</th><th>u₁, X (mm)</th><th>u₂, X (mm)</th><th>u₁, Y (mm)</th><th>u₂, Y (mm)</th><th class="s">H (m)</th><th class="s">Fi (kN)</th><th class="s">Vi (kN)</th><th class="s">{sm.oran}</th><th class="s">{sm.eta}</th><th><span class="gizli">Sil</span></th></tr></thead><tbody>{[...d.katlar.keys()].reverse().map(i => { const k = d.katlar[i], r = h.kat?.filter(x => +x.h > 0)[d.katlar.slice(0, i).filter(x => +x.h > 0).length], v = +k.h > 0 ? r : null; return <tr key={i}><td><input aria-label="Kat adı" value={k.ad} maxLength="30" style="min-width:76px" onInput={e => katK(i, 'ad', e.currentTarget.value)} /></td><td><Sayi ad="Kat yüksekliği" v={k.h} min={0} onV={x => katK(i, 'h', x)} /></td><td><Sayi ad="Kat ağırlığı" v={k.w} min={0} onV={x => katK(i, 'w', x)} /></td><td><Sayi ad="Yerdeğiştirme, X yönü, bir kenar" v={k.d ?? ''} yer="–" onV={x => katK(i, 'd', x)} /></td><td><Sayi ad="Yerdeğiştirme, X yönü, karşı kenar" v={k.d2 ?? ''} yer="–" onV={x => katK(i, 'd2', x)} /></td><td><Sayi ad="Yerdeğiştirme, Y yönü, bir kenar" v={k.dy ?? ''} yer="–" onV={x => katK(i, 'dy', x)} /></td><td><Sayi ad="Yerdeğiştirme, Y yönü, karşı kenar" v={k.dy2 ?? ''} yer="–" onV={x => katK(i, 'dy2', x)} /></td><td class="s">{v ? tr(v.H, 2) : '–'}</td><td class="s">{v ? tr(v.F, 0) : '–'}</td><td class="s">{v ? tr(v.V, 0) : '–'}</td><td class="s">{v?.oran != null ? tr(v.oran, 5) : '–'}</td><td class="s">{v?.eta != null ? tr(v.eta, 2) : '–'}</td><td><button class="yalin kare" aria-label={`${k.ad} satırını sil`} onClick={() => kat(l => l.filter((_, j) => j !== i))}><Ikon ad="sil" /></button></td></tr>; })}</tbody></table></div></section>
      {K !== 'ec' && (iki.x.kat?.some(k => k.eta > 1.2) || iki.y?.kat?.some(k => k.eta > 1.2)) && <Acma v={d.dbi} onV={v => A('dbi', v)} ad={K === 'aci' ? 'İç kuvvetler, ek dışmerkezliği Ax ile büyütülmüş çözümden alındı' : 'İç kuvvetler, ek dışmerkezliği Dbi ile büyütülmüş çözümden alındı'} />}
      {h.kat && !h.hata && <div class="iki es"><section class="panel"><header><h2>Kat kuvvetleri Fi</h2></header><Cubuklar birim="kN" on={0} l={ust.map(k => ({ ad: k.ad, v: k.F, ac: <>Fi = {tr(k.F, 0)} kN<br />Vi = {tr(k.V, 0)} kN</> }))} /></section>
        <section class="panel"><header><h2>Göreli kat ötelemesi {sm.oran}</h2></header>{ot ? <Cubuklar birim="binde" on={2} sinir={h.kat[0].ot * 1000} sinirAd={`sınır ‰${tr(h.kat[0].ot * 1000, 1)}`} l={ust.map(k => ({ ad: k.ad, v: k.oran * 1000, kotu: k.oran > k.ot, ac: <>{sm.oran} = {tr(k.oran, 5)}<br />δ = {tr(k.del, 1)} mm</> }))} /> : <p class="soluk">{K === 'tr' ? 'Kat yerdeğiştirmeleri u ve DD-3 değerleri girilince çizilir.' : 'Kat yerdeğiştirmeleri u girilince çizilir.'}</p>}</section></div>}
      {iki.liste.length > 0 && <section class="panel dnk"><header><h2>Denetimler</h2></header><ul>{iki.liste.map((x, i) => <DenetimSatir key={i} x={x} />)}</ul></section>}
    </div></div></>;
}
