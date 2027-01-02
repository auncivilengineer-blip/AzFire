/* Kâğıda basılanlar: kesim föyü, büküm listesi, etiket, hesap raporu */
import { DIL, yuzde, kucuk } from '../dil.js';
import { render } from 'preact';
import * as A from '../motor/cekirdek.js';
import { TIP } from '../motor/eleman.js';
import { planOzeti } from '../motor/proje.js';
import { SIMGE } from '../motor/sismik.js';
import { kod, sunekAd } from '../motor/kural.js';
import { belge } from '../motor/belge.js';
import { alanlar } from '../motor/alan.js';
import { yerAd } from '../motor/adlar.js';
import { betonAd, celikAd, malzAd } from '../motor/malzeme.js';
import { tr, ozetKisa, ozetYazi } from '../motor/bicim.js';
import { Durum, DurumSim, Kroki, cm, ton, bugun } from '../ui/parcalar.jsx';
import { CapBolum, Cubuk, adHarita, parcaMetni, artanMetni, stokM } from '../ui/PlanCiz.jsx';
import { Kesit, Boykesit, Plan } from '../ui/Cizim.jsx';
import { ZeminKesit } from '../ui/ZeminCizim.jsx';
import { planTakim } from '../motor/yol.js';
import { Kapasite, karsilas } from '../ui/Denetim.jsx';
import { Spektrum, Cubuklar } from '../ui/Grafik.jsx';
import { HatCizim, AcikTablo, MesTablo } from '../ui/HatCizim.jsx';
import { hatCoz, hatMadde, MES_TUR, DUZEN } from '../motor/hat.js';
import { GOMULU, ver, dosyaAd } from './dosya.js';
import { BinaBolum } from './BinaRapor.jsx';

const stiller = () => [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
export async function yazdir(ic, ad) {
  const k = document.getElementById('baski'); render(null, k); k.className = 'olc'; render(ic, k);
  await new Promise(r => setTimeout(r, 160)); await document.fonts?.ready; k.className = '';
  const t = dosyaAd('-' + ad);
  if (GOMULU) return ver(t + '.html', new Blob([`<!DOCTYPE html><html lang="${DIL}" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t.replace(/[<&]/g, '')}</title><style>${stiller()}\n#baski{display:block;max-width:182mm;margin:20px auto}</style><body><div id="baski">${k.innerHTML}</div><script>print()<\/script></body></html>`], { type: 'text/html' }));
  const e = document.title; document.title = t; window.print(); document.title = e;
}
const Ust = ({ D, t, ek }) => <div class="ust1"><div><h1>{t}</h1><p>{[D.ayar.proje, D.ayar.santiye].filter(Boolean).join(', ')}</p></div><div><p>{ek}</p><p>{bugun()}</p>{D.ayar.hazirlayan && <p>{D.ayar.hazirlayan}</p>}</div></div>;

export function Foy({ D, sonuc, no, tarih }) {
  const o = planOzeti(sonuc);
  return <div class="kagit rp"><Ust D={D} t="Kesim föyü" ek={no ? `Parti ${no}, ${tarih}` : ''} /><p>Yeni çubuk {tr(o.yeni, 0)} adet, {ton(o.yeniKg)} ton. Ölçüler cm. {tr(+D.ayar.esik, 0)} cm ve üstü artan parçayı ayırın, etiketleyip stoğa koyun.</p><div class="foy">
    {sonuc.map(r => { if (r.kangal) return <section class="kpl" key={r.cap}><h2>Ø{r.cap}, kangal, {tr(r.kangalMm / 1000, 1)} m</h2><p>{r.kalemler.map(k => `${tr(k.adet, 0)} × ${cm(k.boy)} (${k.poz})`).join(', ')}</p></section>; if (!r.plan) return null; const ad = adHarita(r);
      return <section class="kpl" key={r.cap}><header><h2>Ø{r.cap}{' '}<span class="kpa">{tr(r.plan.yeniCubuk, 0)} çubuk × {stokM(r)} m</span></h2></header><ol class="kpr">{r.plan.kaliplar.map((k, i) => <li key={i}><b class="kpn">{tr(k.adet, 0)} ×</b><Cubuk k={k} r={r} ad={ad} enAz={24} gen={600} /><span class="tik" /><span class="kpt">{k.kaynak === 'artik' && <b>Stoktan {k.artikId}, {cm(k.stokBoy)} cm: </b>}{parcaMetni(k, ad)}<em>{artanMetni(k, r)}</em></span></li>)}</ol></section>; })}</div>
    <div class="imza"><div>Kesen</div><div>Kontrol eden</div></div></div>;
}
export const Bukum = ({ D, P, l }) => <div class="kagit rp"><Ust D={D} t="Büküm listesi" /><p>Ölçüler dıştan dışa, cm. Etriye ve çiroz kancaları 135°. İç büküm çapı boyunada {tr(+P.ayar.icCapBoyuna, 1)}φ, etriyede {tr(+P.ayar.icCapEtriye, 1)}φ.</p><table class="t2"><thead><tr><th>Poz</th><th>Çap</th><th>Şekil</th><th class="s">Kesim boyu</th><th class="s">Adet</th><th>Yeri</th></tr></thead><tbody>
  {l.filter(p => !A.dogrula(p).length).map(p => { const h = A.pozHesap(p, P.ayar); return <tr key={p.id}><td><b>{p.poz}</b></td><td><b>Ø{p.cap}</b></td><td><Kroki p={p} w={140} h={46} olcu /></td><td class="s"><b>{cm(h.L)}</b>{h.parca.length > 1 && <small>{h.parca.map(cm).join(' + ')}</small>}</td><td class="s"><b>{tr(h.adet, 0)}</b><small>{tr(+p.adet, 0)} × {tr(+p.benzer || 1, 0)}</small></td><td>{p.not}<small>{p.imalat || 'Genel'}</small></td></tr>; })}</tbody></table></div>;
export const Etiket = ({ D, P, l }) => <div class="etks">{l.map(p => { const h = A.pozHesap(p, P.ayar); return <div key={p.id}><div class="e1"><span>{p.poz}</span><span>Ø{p.cap}</span></div><div class="e2"><Kroki p={p} w={118} h={56} olcu /><div><b>{tr(h.adet, 0)}</b> adet<br />L = <b>{cm(h.L)}</b></div></div><div class="e3"><span>{p.not || p.imalat || 'Genel'}</span><span>{(D.ayar.proje || '').slice(0, 24)}</span></div></div>; })}</div>;

/* ---------- Hesap raporu ---------- */
const DenTablo = ({ l }) => <table class="dt"><thead><tr><th>Madde</th><th>Denetim</th><th class="s">Hesap ve sınır</th><th class="s">Kullanım</th><th>Sonuç</th></tr></thead><tbody>{l.map((x, i) => <tr key={i}><td>{x.madde}</td><td>{x.ad}{[x.metin, x.hesap, x.not].filter(Boolean).map((t, j) => <small key={j}>{t}</small>)}</td><td class="s">{karsilas(x) || ''}</td><td class="s">{x.oran != null && isFinite(x.oran) ? yuzde(tr(x.oran * 100, 0)) : ''}</td><td><Durum d={x.durum} /></td></tr>)}</tbody></table>;
function girdiMetni(f, g) {
  const v = g[f.k]; if (f.t === 'cap') return 'Ø' + v; if (f.t === 'anahtar') return v ? 'Evet' : 'Hayır';
  if (f.t === 'secim') return (f.s.find(x => String(x[0]) === String(v)) || ['', '–'])[1];
  return v === '' || v == null ? (yerAd(f.yer) || '–') : `${typeof v === 'number' ? tr(v, 3) : v}${f.b ? ' ' + f.b : ''}`;
}
export function ElBolum({ D, P, e, sec }) {
  const h = P.H.get(e.id), T = TIP[e.tip], u = h.u, l = P.pozlar.filter(p => p.el === e.id), x = P.elm.find(y => y.id === e.id), grp = alanlar(e, T.mod, D.ayar, D.elemanlar), al = grp.flatMap(([, f]) => f), yk = al.filter(f => f.t === 'yuk' && (e.g[f.k] || []).length), pozBul = t => l.find(p => A.imza(p) === A.imza(t))?.poz;
  return <div class="kagit rp"><Ust D={D} t={`${e.ad}, ${kucuk(T.ad)}`} ek={T.sayimsiz ? '' : `${tr(+e.benzer || 0, 0)} adet`} />
    <div class="ara0"><p>{T.mod.etiket(e.g)}, {malzAd(D.ayar)}, süneklik düzeyi: {sunekAd(D.ayar)}{!T.sayimsiz && x.beton > 0 && `. Biri ${tr(u.beton, 2)} m³ beton, ${tr(x.kg / (+e.benzer || 1), 1)} kg donatı.`}</p><Durum d={h.sonuc.sonuc} rozet yazi={ozetYazi(h.sonuc)} /></div>
    {sec.girdi && <><h3>Girilen değerler</h3><div class="gir gr">{grp.map(([g, l]) => [g, l.filter(f => f.t !== 'yuk')]).filter(x => x[1].length).map(([g, l]) => <section key={g}><h4>{g}</h4><dl>{l.map(f => <div key={f.k}><dt>{f.ad}</dt><dd>{girdiMetni(f, e.g)}</dd></div>)}</dl></section>)}</div>{yk.map(f => <div class="bol" key={f.k}><h3>{f.ad}</h3><table><thead><tr>{f.sutun.map(([k, ad, b]) => <th key={k} class={k === 'ad' ? '' : 's'}>{ad}{b && ` (${b})`}</th>)}</tr></thead><tbody>{e.g[f.k].map((r, i) => <tr key={i}>{f.sutun.map(([k, , , s]) => <td key={k} class={k === 'ad' ? '' : 's'}>{k === 'ad' ? r[k] : k === 'E' ? (r[k] ? 'Evet' : 'Hayır') : s === 'cap' ? 'Ø' + r[k] : s ? (s.find(y => String(y[0]) === String(r[k])) || [])[1] : r[k] === '' || r[k] == null ? '–' : tr(+r[k], 2)}</td>)}</tr>)}</tbody></table></div>)}</>}
    {h.hata ? <p>{h.hata}</p> : <>
      {sec.cizim && <div class="bol"><h3>Kesit</h3><div class="kesitler">{u.kesitler.map(k => <figure key={k.ad}><Kesit k={k} gen={k.b > k.h * 3 ? 640 : u.kesitler.length > 1 ? 210 : 330} yuk={k.b > k.h * 3 ? 170 : 250} />{u.kesitler.length > 1 && <figcaption>{k.ad}</figcaption>}</figure>)}</div></div>}
      {sec.cizim && e.tip !== 'dugum' && <div class="bol"><h3>Boykesit</h3><Boykesit u={u} ayar={P.ayar} poz={pozBul} gen={660} enY={u.eksen === 'z' ? 400 : 260} /></div>}
      {sec.cizim && u.plan && ['alt', 'ust'].filter(k => planTakim(u, k).length).map(k => <div class="bol" key={k}><h3>{k === 'alt' ? 'Alt' : 'Üst'} donatı planı</h3><Plan u={u} ayar={P.ayar} poz={pozBul} gen={660} enY={Math.max(u.plan.Lx, u.plan.Ly) > 1000 ? 540 : 350} kat={k} /></div>)}
      {sec.cizim && u.zk && <div class="bol"><h3>Zemin kesiti, toptan göçme ve oturma</h3><ZeminKesit z={u.zk} gen={660} enY={330} /></div>}
      {sec.cizim && (u.yuzler || []).map(y => <div class="bol" key={y.ad}><h3>{y.ad}</h3><Plan u={y.u} ayar={P.ayar} poz={pozBul} gen={660} enY={Math.max(y.u.plan.Lx, y.u.plan.Ly) > 1000 ? 540 : 350} kat="ust" /></div>)}
      {sec.kapasite && <div class="bol"><Kapasite el={e} h={h} ayar={D.ayar} yuk={250} rapor /></div>}
      {sec.denetim && <><h3>Denetimler</h3><DenTablo l={h.liste} /></>}
      {sec.donati && l.length > 0 && <><h3>Donatı</h3><table class="t2"><thead><tr><th>Poz</th><th>Yeri</th><th>Çap</th><th>Şekil (cm)</th><th class="s">Kesim boyu (cm)</th><th class="s">Birinde</th><th class="s">Toplam</th><th class="s">kg</th></tr></thead><tbody>{l.map(p => { const y = A.pozHesap(p, P.ayar); return <tr key={p.id}><td><b>{p.poz}</b></td><td>{p.not.slice(e.ad.length + 1)}</td><td>Ø{p.cap}</td><td><Kroki p={p} w={104} h={42} olcu /></td><td class="s">{cm(y.L)}</td><td class="s">{tr(p.adet, 0)}</td><td class="s">{tr(y.adet, 0)}</td><td class="s">{tr(y.netKg, 1)}</td></tr>; })}</tbody></table></>}</>}
  </div>;
}
/* Kiriş hattı: girilen yükler ve mesnetler, çizim, sonuçlar */
const YERI = { d: y => `${tr(+y.b || 0, 2)} m ${+y.yan === 1 ? 'bir yandan' : 'iki yandan'}`, p: y => `soldan ${tr(+y.a || 0, 2)} m`, k: y => `${tr(+y.a || 0, 2)} – ${y.b === '' ? 'L' : tr(+y.b, 2)} m` }, YAD = { d: 'döşeme', p: 'tekil', k: 'yayılı' }, YBR = { d: 'kN/m²', p: 'kN', k: 'kN/m' };
function HatBolum({ D, hat }) {
  const c = hatCoz(hat, D), ad = (l, k) => l.find(x => x[0] === k)?.[1] || '';
  return <div class="kagit rp"><Ust D={D} t={`Kiriş hattı, ${hat.ad}`} />{c.hata ? <p>{c.hata}</p> : <>
    <p>Doğrusal elastik çözüm, brüt kesit, çökmeyen mesnet; yeniden dağıtım yapılmadı. Hareketli yük düzeni: {ad(DUZEN, hat.duzen)}. {hat.duzelt ? 'Mesnet momentleri mesnet genişliğiyle düzeltildi.' : 'Mesnet momentleri eksende alındı.'} Dayanak: {hatMadde(c.kk)}; birleşimler {c.bir.map(b => b.ad).join(', ')}.</p>
    <table class="t2"><thead><tr><th>Açıklık</th><th class="s">L (m)</th><th class="s">b × h (cm)</th><th class="s">g (kN/m)</th><th class="s">q (kN/m)</th><th>Ek yükler (g + q)</th></tr></thead><tbody>{c.acik.map((a, i) => <tr key={i}><td><b>{a.ad}</b></td><td class="s">{tr(a.L, 2)}</td><td class="s">{tr(a.K.bw, 0)} × {tr(a.K.h, 0)}{a.K.b > a.K.bw && <small>tabla {tr(a.K.b, 0)}</small>}</td><td class="s">{tr(a.g, 2)}{a.oz > 0 && <small>öz ağırlık {tr(a.oz, 2)}</small>}</td><td class="s">{tr(+hat.ac[i].q || 0, 2)}</td><td>{hat.ac[i].yuk.map((y, j) => <div key={j}>{YAD[y.t]}, {YERI[y.t](y)}: {tr(+y.g || 0, 2)} + {tr(+y.q || 0, 2)} {YBR[y.t]}</div>)}</td></tr>)}</tbody></table>
    <div class="bol"><h3>Moment ve kesme zarfı</h3><HatCizim c={c} dar /></div>
    <div class="bol"><h3>Açıklık sonuçları</h3><AcikTablo c={c} /></div><div class="bol"><h3>Mesnet tepkileri</h3><MesTablo c={c} /><p class="soluk">{hat.mes.map((m, i) => `${i + 1}: ${kucuk(ad(MES_TUR, m.t))}${m.t === 'kolon' ? ` (alt ${m.ab}×${m.ah}, ${tr(+m.aL || 0, 2)} m${c.mes[i].ust ? `; üst ${m.ub}×${m.uh}, ${tr(+m.uL || 0, 2)} m` : ''})` : ''}`).join('; ')}</p></div>
    {c.uyari.map(u => <p key={u}>{u}</p>)}</>}</div>;
}
export function RaporBelge({ D, P, dep: ikiDep, sec, sonuc, bina }) {
  const dep = ikiDep.x, dy = ikiDep.y, xy = f => dy ? `X: ${f(dep)}, Y: ${f(dy)}` : f(dep), el = D.elemanlar.filter(e => !sec.haric.includes(e.id)), m = P.metraj, k0 = kod(D.ayar), T = k0 === 'tr', B = belge(D.ayar), sm = SIMGE[k0];
  return <>
    <div class="kagit rp"><Ust D={D} t="Betonarme hesap raporu" />
      <h2>Dayanaklar</h2><p>{B.rapor} Her denetim satırında dayandığı madde yazar. Yalnız rapordaki elemanlar ve maddeler denetlenmiştir.</p>
      <h2>Malzeme ve kabuller</h2><dl class="gir">{[['Beton', betonAd(D.ayar)], ['Donatı çeliği', celikAd(D.ayar)], T && ['Beton malzeme katsayısı γmc', tr(+D.ayar.gammaC, 2)], k0 === 'ec' && ['γc / αcc', `${tr(+D.ayar.gammaC, 2)} / ${tr(+D.ayar.alfacc, 2)}`], ['Süneklik düzeyi', sunekAd(D.ayar)], T && ['Deprem tasarım sınıfı', P.ayar.dts], ['En büyük agrega', D.ayar.agrega + ' mm'], ['Çubuk boyu', tr(D.ayar.stokBoy / 100, 2) + ' m'], ['Boyların yuvarlanması', D.ayar.yuvarla + ' cm']].filter(Boolean).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <h2>Özet</h2><table><thead><tr><th>Eleman</th><th>Tür</th><th>Kesit</th><th class="s">Adet</th><th class="s">Beton (m³)</th><th class="s">Kalıp (m²)</th><th class="s">Donatı (kg)</th><th>Denetim</th></tr></thead><tbody>{el.map(e => { const x = P.elm.find(y => y.id === e.id), h = P.H.get(e.id), n = TIP[e.tip].sayimsiz; return <tr key={e.id}><td><b>{e.ad}</b></td><td>{TIP[e.tip].ad}</td><td>{TIP[e.tip].mod.etiket(e.g)}</td><td class="s">{n ? '' : tr(+e.benzer || 0, 0)}</td><td class="s">{n ? '' : tr(x.beton, 2)}</td><td class="s">{n ? '' : tr(x.kalip, 1)}</td><td class="s">{n ? '' : tr(x.kg, 0)}</td><td><Durum d={h.sonuc.sonuc} yazi={ozetKisa(h.sonuc)} /></td></tr>; })}</tbody></table>
      {sec.metraj && m.cap.length > 0 && <div class="bol"><h2>Donatı metrajı, bütün proje</h2><table><thead><tr><th>Çap</th><th class="s">Boy (m)</th><th class="s">kg/m</th><th class="s">Ağırlık (kg)</th>{T && <th>ÇŞB pozu</th>}</tr></thead><tbody>{m.cap.map(c => <tr key={c.cap}><td>Ø{c.cap}</td><td class="s">{tr(c.metre, 1)}</td><td class="s">{tr(c.netKg / c.metre, 3)}</td><td class="s">{tr(c.netKg, 0)}</td>{T && <td>{A.pozNo(c.cap)}</td>}</tr>)}</tbody><tfoot><tr><td>Toplam</td><td /><td /><td class="s">{tr(m.netKg, 0)}</td>{T && <td />}</tr></tfoot></table></div>}
      <h2>Kapsam dışında kalanlar</h2><p>{B.dis.join('; ')}. Sonuçları proje müelliflerinin denetlemesi gerekir.</p></div>
    {sec.bina && bina && !bina.hata?.length && <BinaBolum s={bina} D={D} Ust={Ust} Den={DenTablo} var_={sec.deprem && dep.kat ? ikiDep.liste : []} />}
    {sec.deprem && dep.kat && <div class="kagit rp"><Ust D={D} t="Deprem hesabı" />
      <dl class="gir">{[...dep.girdi, [`Hâkim periyot ${sm.T}`, xy(h => `${tr(h.Tp, 3)} s`)], [sm.S, xy(h => `${tr(h.SaR, 4)}${k0 === 'aci' ? '' : ' g'}`)], [`Taban kesmesi ${sm.V}`, xy(h => `${tr(h.Vt, 0)} kN`)]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <div class="bol"><h3>Tasarım spektrumu{dy && ', X yönü'}</h3><Spektrum d={dep} yuk={270} /></div><div class="bol"><h3>Kat kuvvetleri{dy && ', X yönü'}</h3><KatTablo dep={dep} sm={sm} /></div>{dy && <div class="bol"><h3>Kat kuvvetleri, Y yönü</h3><KatTablo dep={dy} sm={sm} /></div>}<h3>Denetimler</h3><DenTablo l={ikiDep.liste} /></div>}
    {sec.hat && (D.hatlar || []).map(h => <HatBolum key={h.id} D={D} hat={h} />)}
    {el.map(e => <ElBolum key={e.id} D={D} P={P} e={e} sec={sec} />)}
    {sec.kesim && sonuc && sonuc.length > 0 && <div class="kagit rp"><Ust D={D} t="Kesim planı" />{sonuc.map(r => <CapBolum key={r.cap} r={r} gen={600} />)}</div>}
  </>;
}
export const KatTablo = ({ dep, sm }) => <table><thead><tr><th>Kat</th><th class="s">H (m)</th><th class="s">w (kN)</th><th class="s">Fi (kN)</th><th class="s">Vi (kN)</th><th class="s">u₁ / u₂ (mm)</th><th class="s">{sm.oran}</th><th class="s">{sm.eta}</th></tr></thead><tbody>{[...dep.kat].reverse().map(k => <tr key={k.i}><td>{k.ad}</td><td class="s">{tr(k.H, 2)}</td><td class="s">{tr(k.w, 0)}</td><td class="s">{tr(k.F, 0)}</td><td class="s">{tr(k.V, 0)}</td><td class="s">{k.d === '' || k.d == null ? '–' : tr(k.d, 1)}{k.eta != null && ` / ${tr(k.d2, 1)}`}</td><td class="s">{k.oran == null ? '–' : tr(k.oran, 5)}</td><td class="s">{k.eta == null ? '–' : tr(k.eta, 2)}</td></tr>)}</tbody></table>;
