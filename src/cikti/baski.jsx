/* Kâğıda basılanlar: kesim föyü, büküm listesi, etiket, hesap raporu */
import { render } from 'preact';
import * as A from '../motor/cekirdek.js';
import { TIP } from '../motor/eleman.js';
import { planOzeti } from '../motor/proje.js';
import { ZEMIN, SISTEM, BKS } from '../motor/deprem.js';
import { tr, ozetKisa, ozetYazi } from '../motor/bicim.js';
import { Durum, DurumSim, Kroki, cm, ton, bugun } from '../ui/parcalar.jsx';
import { CapBolum, Cubuk, adHarita, parcaMetni, artanMetni, stokM } from '../ui/PlanCiz.jsx';
import { Kesit, Boykesit, Plan } from '../ui/Cizim.jsx';
import { Kapasite, karsilas } from '../ui/Denetim.jsx';
import { Spektrum, Cubuklar } from '../ui/Grafik.jsx';
import { GOMULU, ver, dosyaAd } from './dosya.js';

const stiller = () => [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
export async function yazdir(ic, ad) {
  const k = document.getElementById('baski'); render(null, k); k.className = 'olc'; render(ic, k);
  await new Promise(r => setTimeout(r, 160)); await document.fonts?.ready; k.className = '';
  const t = dosyaAd('-' + ad);
  if (GOMULU) return ver(t + '.html', new Blob([`<!DOCTYPE html><html lang="tr" data-theme="light"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${t.replace(/[<&]/g, '')}</title><style>${stiller()}\n#baski{display:block;max-width:182mm;margin:20px auto}</style><body><div id="baski">${k.innerHTML}</div><script>print()<\/script></body></html>`], { type: 'text/html' }));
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
const DenTablo = ({ l }) => <table class="dt"><thead><tr><th>Madde</th><th>Denetim</th><th class="s">Hesap ve sınır</th><th class="s">Kullanım</th><th>Sonuç</th></tr></thead><tbody>{l.map((x, i) => <tr key={i}><td>{x.madde}</td><td>{x.ad}{[x.metin, x.hesap, x.not].filter(Boolean).map((t, j) => <small key={j}>{t}</small>)}</td><td class="s">{karsilas(x) || ''}</td><td class="s">{x.oran != null && isFinite(x.oran) ? '%' + tr(x.oran * 100, 0) : ''}</td><td><Durum d={x.durum} /></td></tr>)}</tbody></table>;
function girdiMetni(f, g, D) {
  const v = g[f.k]; if (f.t === 'cap') return 'Ø' + v; if (f.t === 'anahtar') return v ? 'Evet' : 'Hayır';
  if (f.t === 'secim') { const s = typeof f.s === 'function' ? f.s({ elemanlar: D.elemanlar }) : f.s; return (s.find(x => String(x[0]) === String(v)) || ['', '–'])[1]; }
  return v === '' || v == null ? (f.yer || '–') : `${typeof v === 'number' ? tr(v, 3) : v}${f.b ? ' ' + f.b : ''}`;
}
export function ElBolum({ D, P, e, sec }) {
  const h = P.H.get(e.id), T = TIP[e.tip], u = h.u, l = P.pozlar.filter(p => p.el === e.id), x = P.elm.find(y => y.id === e.id), al = T.mod.alanlar.map(([, f]) => f).flat().filter(f => !f.kosul || f.kosul(e.g)), yk = al.filter(f => f.t === 'yuk' && (e.g[f.k] || []).length), pozBul = t => l.find(p => p.cap === t.cap && p.sekil === t.sekil && p.a === t.a && p.b === t.b && p.c === t.c)?.poz;
  return <div class="kagit rp"><Ust D={D} t={`${e.ad}, ${T.ad.toLocaleLowerCase('tr')}`} ek={T.sayimsiz ? '' : `${tr(+e.benzer || 0, 0)} adet`} />
    <div class="ara0"><p>{T.mod.etiket(e.g)}, {D.ayar.beton}/{D.ayar.celik}, süneklik düzeyi {D.ayar.suneklik === 'yuksek' ? 'yüksek' : 'sınırlı'}{!T.sayimsiz && x.beton > 0 && `. Biri ${tr(u.beton, 2)} m³ beton, ${tr(x.kg / (+e.benzer || 1), 1)} kg donatı.`}</p><Durum d={h.sonuc.sonuc} rozet yazi={ozetYazi(h.sonuc)} /></div>
    {sec.girdi && <><h3>Girilen değerler</h3><div class="gir gr">{T.mod.alanlar.map(([g, l]) => [g, l.filter(f => f.t !== 'yuk' && (!f.kosul || f.kosul(e.g)))]).filter(x => x[1].length).map(([g, l]) => <section key={g}><h4>{g}</h4><dl>{l.map(f => <div key={f.k}><dt>{f.ad}</dt><dd>{girdiMetni(f, e.g, D)}</dd></div>)}</dl></section>)}</div>{yk.map(f => <div class="bol" key={f.k}><h3>{f.ad}</h3><table><thead><tr>{f.sutun.map(([k, ad, b]) => <th key={k} class={k === 'ad' ? '' : 's'}>{ad}{b && ` (${b})`}</th>)}</tr></thead><tbody>{e.g[f.k].map((r, i) => <tr key={i}>{f.sutun.map(([k, , , s]) => <td key={k} class={k === 'ad' ? '' : 's'}>{k === 'ad' ? r[k] : k === 'E' ? (r[k] ? 'Evet' : 'Hayır') : s === 'cap' ? 'Ø' + r[k] : s ? (s.find(y => String(y[0]) === String(r[k])) || [])[1] : tr(+r[k], 2)}</td>)}</tr>)}</tbody></table></div>)}</>}
    {h.hata ? <p>{h.hata}</p> : <>
      {sec.cizim && <div class="bol"><h3>Kesit</h3><div class="kesitler">{u.kesitler.map(k => <figure key={k.ad}><Kesit k={k} gen={k.b > k.h * 3 ? 640 : u.kesitler.length > 1 ? 210 : 330} yuk={k.b > k.h * 3 ? 170 : 250} />{u.kesitler.length > 1 && <figcaption>{k.ad}</figcaption>}</figure>)}</div></div>}
      {sec.cizim && e.tip !== 'dugum' && <div class="bol"><h3>Boykesit</h3><Boykesit u={u} ayar={P.ayar} poz={pozBul} gen={660} enY={u.eksen === 'z' ? 400 : 260} /></div>}
      {sec.cizim && u.plan && ['alt', 'ust'].filter(k => u.takimlar.some(t => t.yer.length && (k === 'alt') === /^alt [xy]/.test(t.ad))).map(k => <div class="bol" key={k}><h3>{k === 'alt' ? 'Alt' : 'Üst'} donatı planı</h3><Plan u={u} ayar={P.ayar} poz={pozBul} gen={660} enY={Math.max(u.plan.Lx, u.plan.Ly) > 1000 ? 540 : 350} kat={k} /></div>)}
      {sec.kapasite && <div class="bol"><Kapasite el={e} h={h} yuk={250} rapor /></div>}
      {sec.denetim && <><h3>Denetimler</h3><DenTablo l={h.liste} /></>}
      {sec.donati && l.length > 0 && <><h3>Donatı</h3><table class="t2"><thead><tr><th>Poz</th><th>Yeri</th><th>Çap</th><th>Şekil (cm)</th><th class="s">Kesim boyu (cm)</th><th class="s">Birinde</th><th class="s">Toplam</th><th class="s">kg</th></tr></thead><tbody>{l.map(p => { const y = A.pozHesap(p, P.ayar); return <tr key={p.id}><td><b>{p.poz}</b></td><td>{p.not.slice(e.ad.length + 1)}</td><td>Ø{p.cap}</td><td><Kroki p={p} w={104} h={42} olcu /></td><td class="s">{cm(y.L)}</td><td class="s">{tr(p.adet, 0)}</td><td class="s">{tr(y.adet, 0)}</td><td class="s">{tr(y.netKg, 1)}</td></tr>; })}</tbody></table></>}</>}
  </div>;
}
export const DIS = ['Taşıyıcı sistemin üç boyutlu çözümlemesi (iç kuvvetler çözüm programından girilir)', 'A2, A3, B1 ve B3 türü düzensizliklerin denetimi (burulma ve yumuşak kat denetlenir)', 'T, I ve kutu kesitli perdenin tek kesit olarak çözümü, perdede burulma momenti', 'yüksek binalar, yalıtımlı binalar, önüretimli ve öngermeli sistemler', 'kazıklı temel, şev, istinat duvarı ve sıvılaşma hesabı', 'merdiven, konsol, kısa konsol ve asmolen döşeme', 'burulma donatısı ve sehim hesabı', 'mevcut binaların değerlendirilmesi ve güçlendirme'];
export function RaporBelge({ D, P, dep: ikiDep, sec, sonuc }) {
  const dep = ikiDep.x, dy = ikiDep.y, xy = f => dy ? `X: ${f(dep)}, Y: ${f(dy)}` : f(dep), el = D.elemanlar.filter(e => !sec.haric.includes(e.id)), d = D.deprem, m = P.metraj;
  return <>
    <div class="kagit rp"><Ust D={D} t="Betonarme hesap raporu" />
      <h2>Dayanaklar</h2><p>Türkiye Bina Deprem Yönetmeliği (TBDY 2018, Resmî Gazete 18.03.2018, 30364 mükerrer) ve TS 500 (Şubat 2000). Her denetim satırında dayandığı madde yazar. Yalnız rapordaki elemanlar ve maddeler denetlenmiştir.</p>
      <h2>Malzeme ve kabuller</h2><dl class="gir">{[['Beton', D.ayar.beton], ['Donatı çeliği', D.ayar.celik], ['Beton malzeme katsayısı γmc', tr(+D.ayar.gammaC, 2)], ['Süneklik düzeyi', D.ayar.suneklik === 'yuksek' ? 'Yüksek' : 'Sınırlı'], ['Deprem tasarım sınıfı', P.ayar.dts], ['En büyük agrega', D.ayar.agrega + ' mm'], ['Çubuk boyu', tr(D.ayar.stokBoy / 100, 2) + ' m'], ['Boyların yuvarlanması', D.ayar.yuvarla + ' cm']].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <h2>Özet</h2><table><thead><tr><th>Eleman</th><th>Tür</th><th>Kesit</th><th class="s">Adet</th><th class="s">Beton (m³)</th><th class="s">Kalıp (m²)</th><th class="s">Donatı (kg)</th><th>Denetim</th></tr></thead><tbody>{el.map(e => { const x = P.elm.find(y => y.id === e.id), h = P.H.get(e.id), n = TIP[e.tip].sayimsiz; return <tr key={e.id}><td><b>{e.ad}</b></td><td>{TIP[e.tip].ad}</td><td>{TIP[e.tip].mod.etiket(e.g)}</td><td class="s">{n ? '' : tr(+e.benzer || 0, 0)}</td><td class="s">{n ? '' : tr(x.beton, 2)}</td><td class="s">{n ? '' : tr(x.kalip, 1)}</td><td class="s">{n ? '' : tr(x.kg, 0)}</td><td><Durum d={h.sonuc.sonuc} yazi={ozetKisa(h.sonuc)} /></td></tr>; })}</tbody></table>
      {sec.metraj && m.cap.length > 0 && <div class="bol"><h2>Donatı metrajı, bütün proje</h2><table><thead><tr><th>Çap</th><th class="s">Boy (m)</th><th class="s">kg/m</th><th class="s">Ağırlık (kg)</th><th>ÇŞB pozu</th></tr></thead><tbody>{m.cap.map(c => <tr key={c.cap}><td>Ø{c.cap}</td><td class="s">{tr(c.metre, 1)}</td><td class="s">{tr(c.netKg / c.metre, 3)}</td><td class="s">{tr(c.netKg, 0)}</td><td>{A.pozNo(c.cap)}</td></tr>)}</tbody><tfoot><tr><td>Toplam</td><td /><td /><td class="s">{tr(m.netKg, 0)}</td><td /></tr></tfoot></table></div>}
      <h2>Kapsam dışında kalanlar</h2><p>{DIS.join('; ')}. Sonuçları proje müelliflerinin denetlemesi gerekir.</p></div>
    {sec.deprem && dep.kat && <div class="kagit rp"><Ust D={D} t="Deprem hesabı" />
      <dl class="gir">{[['SS / S1 (DD-2)', `${tr(d.SS, 3)} / ${tr(d.S1, 3)}`], ['Yerel zemin sınıfı', `${d.zemin}, ${ZEMIN[d.zemin]}`], ['FS / F1', `${tr(dep.sp.fs, 3)} / ${tr(dep.sp.f1, 3)}`], ['SDS / SD1', `${tr(dep.sp.SDS, 3)} / ${tr(dep.sp.SD1, 3)}`], ['Bina kullanım sınıfı', `${d.bks}, I = ${tr(BKS[d.bks].I, 1)}`], ['Deprem tasarım sınıfı', dep.dts], ['Bina yükseklik sınıfı', `${dep.bys}, HN = ${tr(dep.HN, 2)} m`], ['Taşıyıcı sistem', `${d.sistem}, ${SISTEM[d.sistem].ad}`], ['R / D', `${dep.R} / ${tr(dep.D, 1)}`], ['Hâkim periyot Tp', xy(h => `${tr(h.Tp, 3)} s`)], ['SaR(Tp)', xy(h => `${tr(h.SaR, 4)} g`)], ['Taban kesmesi Vt', xy(h => `${tr(h.Vt, 0)} kN`)]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <div class="bol"><h3>Tasarım spektrumu{dy && ', X yönü'}</h3><Spektrum d={dep} yuk={270} /></div><div class="bol"><h3>Kat kuvvetleri{dy && ', X yönü'}</h3><KatTablo dep={dep} /></div>{dy && <div class="bol"><h3>Kat kuvvetleri, Y yönü</h3><KatTablo dep={dy} /></div>}<h3>Denetimler</h3><DenTablo l={ikiDep.liste} /></div>}
    {el.map(e => <ElBolum key={e.id} D={D} P={P} e={e} sec={sec} />)}
    {sec.kesim && sonuc && sonuc.length > 0 && <div class="kagit rp"><Ust D={D} t="Kesim planı" />{sonuc.map(r => <CapBolum key={r.cap} r={r} gen={600} />)}</div>}
  </>;
}
export const KatTablo = ({ dep }) => <table><thead><tr><th>Kat</th><th class="s">H (m)</th><th class="s">w (kN)</th><th class="s">Fi (kN)</th><th class="s">Vi (kN)</th><th class="s">u₁ / u₂ (mm)</th><th class="s">λ·δ/h</th><th class="s">ηbi</th></tr></thead><tbody>{[...dep.kat].reverse().map(k => <tr key={k.i}><td>{k.ad}</td><td class="s">{tr(k.H, 2)}</td><td class="s">{tr(k.w, 0)}</td><td class="s">{tr(k.F, 0)}</td><td class="s">{tr(k.V, 0)}</td><td class="s">{k.d === '' || k.d == null ? '–' : tr(k.d, 1)}{k.eta != null && ` / ${tr(k.d2, 1)}`}</td><td class="s">{k.oran == null ? '–' : tr(k.oran, 5)}</td><td class="s">{k.eta == null ? '–' : tr(k.eta, 2)}</td></tr>)}</tbody></table>;
