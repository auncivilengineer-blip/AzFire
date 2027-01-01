import { yuzde } from '../dil.js';
import { useState } from 'preact/hooks';
import { kullan, ui, degistir, proje, git } from '../ui/depo.js';
import { usePlan, planAcik } from '../ui/plan.js';
import { CapBolum } from '../ui/PlanCiz.jsx';
import { planOzeti, partiIsle } from '../motor/proje.js';
import { useGen } from '../ui/Cizim.jsx';
import { Ikon, sor, bildir, ton, useIpucu, bugun, Top } from '../ui/parcalar.jsx';
import { tr } from '../motor/bicim.js';
import { yazdir, Foy, Etiket } from '../cikti/baski.jsx';

export default function Kesim() {
  const { D, P, UI } = kullan(), plan = usePlan(), [ver, kutu] = useIpucu(), [r, w] = useGen(900), s = plan.sonuc, o = planOzeti(s), im = [...new Set(P.pozlar.filter(p => p.top > 0).map(p => p.imalat || 'Genel'))], h = new Set(UI.haric), acik = planAcik();
  const kaldi = im.map(i => [i, P.pozlar.filter(p => (p.imalat || 'Genel') === i).reduce((t, p) => t + p.kalan, 0)]);
  const kesildi = async () => {
    const S = plan.sonuc, dus = S.flatMap(x => x.plan ? x.plan.kaliplar.filter(k => k.kaynak === 'artik') : []).reduce((t, k) => t + k.adet, 0), yeni = S.flatMap(x => x.plan ? x.plan.kaliplar.filter(k => k.artan >= x.esik) : []).reduce((t, k) => t + k.adet, 0);
    if (!await sor('Plan kesildi olarak işlensin mi?', `${ton(o.net)} ton donatı kesilmiş sayılır. ${dus ? `Stoktan ${tr(dus, 0)} parça düşülür. ` : ''}${yeni ? `${tr(yeni, 0)} artık parça stoğa girer. ` : ''}Stok sayfasından son kesim geri alınabilir.`, 'Kesildi olarak işle')) return;
    const no = proje().sayac.parti; degistir(partiIsle(proje(), acik, S, bugun())); bildir(`Parti ${no} işlendi, artıklar stoğa girdi.`);
  };
  return <><header class="sbas"><div><h1>Kesim planı</h1><p>Aynı çaptaki bütün pozlar birlikte dağıtılır; önce stoktaki artıklar denenir, sonra yeni çubuk açılır.</p></div>
    {s.length > 0 && <div class="ara1"><button disabled={!plan.bitti} onClick={() => yazdir(<Foy D={D} sonuc={plan.sonuc} />, 'kesim-foyu')}><Ikon ad="yazdir" b={18} />Föy</button><button onClick={() => yazdir(<Etiket D={D} P={P} l={acik} />, 'etiket')}><Ikon ad="yazdir" b={18} />Etiket</button><button class="ana" disabled={!plan.bitti || !s.some(x => x.plan || x.kangal)} onClick={kesildi}>Kesildi olarak işle</button></div>}</header>
    <div class="yig" ref={r}>
      {im.length > 0 && <section class="panel"><header class="ara0"><h2>Plana girecek imalatlar</h2></header><div class="sec1">{kaldi.map(([i, n]) => <label class="acma" key={i}><input type="checkbox" checked={!h.has(i) && n > 0} disabled={!n} onChange={e => ui({ haric: e.currentTarget.checked ? UI.haric.filter(x => x !== i) : [...UI.haric, i] })} /><span>{i}{!n && <small>Hepsi kesildi</small>}</span></label>)}</div></section>}
      {!plan.toplam ? <section class="panel bosluk"><h2>Kesilecek donatı yok</h2><p>{P.pozlar.length ? 'Listedeki pozların hepsi kesilmiş ya da planın dışında bırakılmış.' : 'Eleman ekleyin ya da donatı listesini Excel’den alın, plan kendiliğinden çıkar.'}</p><button onClick={() => git(P.pozlar.length ? 'donati' : 'elemanlar')}>{P.pozlar.length ? 'Donatı listesine git' : 'Elemanlara git'}</button></section> : <>
        {!plan.bitti && <div role="status"><p>Kesim planı hesaplanıyor, {plan.toplam} çaptan {s.length} tanesi hazır.</p><div class="ilr"><b style={{ width: s.length / plan.toplam * 100 + '%' }} /></div></div>}
        {plan.bitti && <Top l={[['Sipariş', ton(o.yeniKg), 'ton', `${tr(o.yeni, 0)} çubuk${o.kangal ? ` ve ${ton(o.kangal)} ton kangal` : ''}`], ['Hurda', yuzde(tr(o.yuzde, 1)), '', `${tr(o.hurda, 0)} kg`], ['Stoğa dönecek', tr(o.donen, 0), 'kg', `${tr(+D.ayar.esik, 0)} cm ve üstü parçalar`], o.artik > 0 && ['Stoktan kullanılan', tr(o.artik, 0), 'kg', 'Bu kadar az demir alınır'], ['Birlikte kesmenin farkı', tr(Math.max(0, o.kazanc), 0), 'kg', `Her poz kendi çubuğundan kesilseydi ${ton(o.pozPozKg)} ton gerekirdi`]]} />}
        <div class="lejt"><span><i class="kare" style="background:color-mix(in oklab, var(--r-boyuna) 45%, var(--panel))" />Kesilen parça, cm</span><span><i class="kare pr ps" />Stoğa dönen artık</span><span><i class="kare" style="background:var(--murekkep)" />Hurda</span></div>
        {s.map(x => <CapBolum key={x.cap} r={x} ver={ver} gen={w - 110} />)}</>}
    </div>{kutu}</>;
}
