/* Kuvvetlerin elemanlara yazılması ve ardından toplu donatı önerisi */
import { useMemo, useState } from 'preact/hooks';
import { n0, tr } from '../motor/bicim.js';
import { aktar, boyutFark, satirHal as hal } from '../motor/tasiyici/aktar.js';
import { yeniG } from '../motor/eleman.js';
import { kod } from '../motor/kural.js';
import { ONER_CAP, ONER_TIP } from '../motor/oner.js';
import { onerYaz } from './binaOner.js';
import { aktarimListe, topluBasla, topluBirak, useToplu } from './binaIs.js';
import { bildir, Alan, Durum, DurumSim, Ikon, Parca } from './parcalar.jsx';
import { degistir, git, ui } from './depo.js';
import { Uyarilar } from './BinaSonuc.jsx';
import { DURUM_SAY } from './binaAd.js';

const TB = [['kolon', 'Kolonlar'], ['perde', 'Perdeler'], ['kperde', 'Kollu perdeler'], ['kiris', 'Kirişler'], ['doseme', 'Döşemeler'], ['dugum', 'Kolon–kiriş birleşimleri'], ['temel', 'Tekil temeller']], anh = q => q.tip + '|' + q.ad, mx = (l, ...k) => Math.max(0, ...l.flatMap(r => k.map(a => Math.abs(n0(r[a])))));
const kuv = ({ tip, g, bag }) => { const y = g.yukler, f = x => tr(x, x < 99.95 ? 1 : 0); return tip === 'kolon' ? `N ${f(mx(y, 'N'))} kN, M ${f(mx(y, 'Mb', 'Mh'))} kNm, V ${f(mx(y, 'Vb', 'Vh'))} kN` : tip === 'perde' ? `N ${f(mx(y, 'N'))} kN, M ${f(mx(y, 'M'))} kNm, V ${f(mx(y, 'V'))} kN` : tip === 'kperde' ? `N ${f(mx(y, 'N'))} kN, M ${f(mx(y, 'Mx', 'My'))} kNm, V ${f(mx(y, 'Vx', 'Vy'))} kN` : tip === 'kiris' ? `M sol ${f(g.Msol)}, açıklık ${f(g.Mac)}, sağ ${f(g.Msag)} kNm; V ${f(g.Vd)} kN` : tip === 'doseme' ? `${tr(n0(g.Lx) / 100, 2)} × ${tr(n0(g.Ly) / 100, 2)} m; g ${tr(g.g, 2)}, q ${tr(g.q, 2)} kN/m²` : tip === 'temel' ? `N ${f(mx(y, 'N'))} kN` : [bag.alt, bag.ust, bag.sol, bag.sag].filter(Boolean).join(', '); };
const katYazi = (B, l) => { const a = l.map(k => B.kat[k]?.ad || k + 1); return a.length > 2 && l.at(-1) - l[0] === l.length - 1 ? `${a[0]} – ${a.at(-1)}` : a.join(', '); };

function Grup({ ad, l, H, E, is, sec, koy, s }) {
  const n = l.filter(sec).length, t = k => l.filter(q => is.get(q) === k).length, oz = [[t('ayni'), n => `${n} yazılı`], [t('farkli'), n => `${n} güncellenecek`], [t('yeni'), n => `${n} yeni`]].filter(x => x[0]).map(([n, f]) => f(n)).join(', '); return <details class="bgr" open={l.length <= 6}><summary><input type="checkbox" aria-label={`${ad}: hepsini seç`} checked={n === l.length} ref={r => { if (r) r.indeterminate = n > 0 && n < l.length; }} onClick={e => e.stopPropagation()} onChange={e => koy(l, e.currentTarget.checked)} /><b>{ad}</b><span class="soluk">{l.length} eleman, {n} seçili ({oz})</span></summary>
    <div class="kay"><table class="t2"><thead><tr><th><span class="gizli">Seç</span></th><th>Eleman</th><th>Katlar</th><th>En büyük tasarım kuvvetleri</th><th>Durum</th></tr></thead><tbody>{l.map(q => { const el = q.el && E.get(q.el), h = is.get(q), f = el ? boyutFark(q, el) : []; return <tr key={anh(q)}><td><input type="checkbox" aria-label={`${q.ad} yazılsın`} checked={sec(q)} onChange={e => koy([q], e.currentTarget.checked)} /></td>
      <td><b>{q.ad}</b><small>{q.tip === 'dugum' ? q.yer : `${q.adet} adet`}</small></td><td>{katYazi(s.B, q.katlar)}</td><td class="gn">{kuv(q)}{f.length > 0 && <small>Ölçüsü değişir: {f.map(([k, a, b]) => `${k} ${a === '' || a == null ? '–' : a} → ${b}`).join(', ')}</small>}{q.uyari.map(u => <small key={u}>{u}</small>)}</td>
      <td>{h === 'ayni' ? <Durum d={H.get(q.el)?.sonuc.sonuc || 'bilgi'} /> : <span class="soluk">{h === 'yeni' ? 'Yeni eleman' : 'Güncellenecek'}</span>}</td></tr>; })}</tbody></table></div></details>;
}
export function BinaAktar({ s, D, P, UI, eski }) {
  const A = useMemo(() => aktarimListe(s), [s, D]), [el, setEl] = useState(new Map()), E = useMemo(() => new Map(D.elemanlar.map(e => [e.id, e])), [D.elemanlar]), is = useMemo(() => new Map(A.liste.map(q => [q, hal(q, q.el && E.get(q.el))])), [A, E]);
  const sec = q => el.get(anh(q)) ?? q.sec, koy = (l, v) => setEl(m => { const y = new Map(m); l.forEach(q => y.set(anh(q), v)); return y; }), yaz = A.liste.filter(q => sec(q) && is.get(q) !== 'ayni'), yeni = yaz.filter(q => is.get(q) === 'yeni').length, say = { uygun: 0, uyari: 0, uygunsuz: 0, bilgi: 0 }, bagli = A.liste.filter(q => is.get(q) === 'ayni'), per = new Set(A.liste.filter(q => q.tip === 'kperde' && q.el).flatMap(q => q.uye)), cift = A.liste.filter(q => q.tip === 'perde' && q.el && q.uye.some(u => per.has(u))); for (const q of bagli) say[P.H.get(q.el)?.sonuc.sonuc || 'bilgi']++;
  const uygula = () => { const n = yaz.length; degistir(D => { const y = JSON.parse(JSON.stringify(D)); aktar(y, s, yaz, yeniG); return y; }); bildir(`${n} elemana yazıldı. Geri al düğmesiyle dönebilirsiniz.`); };
  const ciftSil = () => { const x = new Set(cift.map(q => q.el)); degistir(D => ({ ...D, elemanlar: D.elemanlar.filter(e => !x.has(e.id)) })); bildir(`${x.size} perde silindi. Geri al düğmesiyle dönebilirsiniz.`); };
  return <div class="yig">
    <section class="panel"><header class="ara0"><div><h2>Kuvvetleri elemanlara yaz</h2><p class="soluk">Aynı kesitli ve aynı gruptaki elemanlar tek eleman olur; her birine en elverişsiz birleşimler gider. Var olan elemanın ölçü ve kuvvetleri değişir, donatısı kalır.</p></div><button class="ana" disabled={!yaz.length || eski} onClick={uygula}>{yaz.length ? yeni === yaz.length ? `${yeni} yeni eleman oluştur` : `Seçilen ${yaz.length} elemana yaz` : 'Hepsi yazıldı'}</button></header>
      <p class="soluk">{tr(A.sayac.top, 0)} birleşim ve kesit denendi, {tr(A.sayac.sec, 0)} tanesi elemanlara gidiyor. Birleşimin adı elemanın yük satırında yazar.</p><Uyarilar l={A.uyari} />
      {cift.length > 0 && <div class="not uyari"><DurumSim d="uyari" /><div>{cift.map(q => q.ad).join(', ')}: bu perdeler kollu perdenin parçası olarak da yazıldı, metrajda iki kez sayılır. <button class="ln" onClick={ciftSil}>Tek tek yazılmış olanları sil</button></div></div>}
      {TB.map(([t, ad]) => { const l = A.liste.filter(q => q.tip === t); return l.length > 0 && <Grup key={t} ad={ad} l={l} s={s} H={P.H} E={E} is={is} sec={sec} koy={koy} />; })}</section>
    {bagli.length > 0 && <TopluOner D={D} P={P} UI={UI} l={bagli} say={say} />}</div>;
}

const TOP_KG = l => l.reduce((t, x) => t + x, 0);
function TopluOner({ D, P, UI, l, say }) {
  const t = useToplu(), adim = UI.onerAdim || (kod(D.ayar) === 'tr' ? 1 : 2.5), cap = UI.onerCap || ONER_CAP, [hep, setHep] = useState(false), uy = l.filter(q => ONER_TIP.has(q.tip)), bozuk = uy.filter(q => P.H.get(q.el)?.sonuc.sonuc === 'uygunsuz'), ids = (hep ? uy : bozuk).map(q => q.el);
  const capKoy = c => { const y = cap.includes(c) ? cap.filter(x => x !== c) : ONER_CAP.filter(x => x === c || cap.includes(x)); if (y.length) ui({ onerCap: y }); };
  const son = t.son && [...t.son].map(([id, r]) => ({ id, r, e: D.elemanlar.find(e => e.id === id) })).filter(x => x.e), gec = son?.filter(x => x.e === t.ilk.get(x.id)), deg = gec?.filter(x => x.r.n > 0) || [], kg = k => TOP_KG(deg.map(x => x.r[k].kg * n0(x.e.benzer || 1)));
  const uygula = () => { const m = new Map(deg.map(x => [x.id, x.r])), n = m.size; degistir(D => onerYaz(D, m)); topluBirak(); bildir(`${n} elemanın donatısı değişti. Geri al düğmesiyle dönebilirsiniz.`); };
  return <section class="panel"><header class="ara0"><div><h2>Donatıları öner</h2><p class="lejt">{Object.keys(DURUM_SAY).filter(d => say[d]).map(d => <Durum key={d} d={d} yazi={DURUM_SAY[d](say[d])} />)}</p></div><button onClick={() => git('elemanlar')}>Elemanları aç</button></header>
    {t.cal ? <div class="onerb" role="status"><progress max={t.top || 1} value={t.bit} aria-label="Donatılar aranıyor" /><span class="soluk">{t.bit} / {t.top}{t.ad && `, ${t.ad}`}</span><button onClick={topluBirak}>Durdur</button></div> : son ? <>
      <div class="onero"><div><b>{tr(kg('once'), 0)} kg</b><span class="soluk">{son.filter(x => x.r.once.d === 'uygunsuz').length} eleman uygun değil</span></div><span aria-hidden="true">→</span><div><b>{tr(kg('sonra'), 0)} kg</b><span class="soluk">{son.filter(x => x.r.sonra.d === 'uygunsuz').length} eleman uygun değil</span></div></div>
      <div class="kay"><table class="t2"><thead><tr><th>Eleman</th><th>Bugünkü</th><th>Öneri</th><th class="s">Donatı (kg)</th><th>Donatıyla sağlanamayan</th></tr></thead><tbody>{son.map(({ id, r, e }) => <tr key={id}><td><button class="ln" onClick={() => { ui({ el: id }); git('elemanlar'); }}>{e.ad}</button></td><td><Durum d={r.once.d} /></td><td>{r.n ? <Durum d={r.sonra.d} /> : <span class="soluk">Değişmedi</span>}</td><td class="s">{tr(r.once.kg, 0)}{r.n > 0 && ` → ${tr(r.sonra.kg, 0)}`}</td><td class="gn">{r.kalan.map(k => `${k.ad} (${k.madde})`).join('; ')}{r.erken && <small>Süre sınırına gelindi</small>}{r.bozuldu && <small>Bağlı elemanın donatısı değiştiği için yeniden arandı</small>}</td></tr>)}</tbody></table></div>
      {gec.length < son.length && <p class="soluk">{son.length - gec.length} eleman arama sürerken değişti; onlara yazılmaz.</p>}{son.some(x => x.r.kalan.length) && <p class="soluk">Son sütundaki maddeler için kesiti, beton sınıfını ya da yerleşimi değiştirin, sonra binayı yeniden yazın.</p>}
      <div class="dalt"><button onClick={topluBirak}>Vazgeç</button><button class="ana" disabled={!deg.length} onClick={uygula}>{deg.length ? `${deg.length} elemana uygula` : 'Değişecek donatı yok'}</button></div></> : <>
      <p>Program, her eleman için denetimden geçen en hafif donatıyı arar. Önce kirişler ve döşemeler, sonra kolon ve perdeler hesaplanır; kollu perdeler birkaç dakika sürebilir.</p>{t.hata && <p class="durum uygunsuz">{t.hata}</p>}
      <div class="ikili"><Alan tam ad="Kullanılabilecek çaplar"><div class="capsec" role="group" aria-label="Kullanılabilecek çaplar">{ONER_CAP.map(c => <button type="button" key={c} aria-pressed={cap.includes(c)} onClick={() => capKoy(c)}>Ø{c}</button>)}</div></Alan>
        <div class="alan"><span class="et">Aralıklar şunun katı olsun</span><Parca ad="Aralık adımı" v={adim} l={[1, 2.5, 5].map(x => [x, tr(x, 1) + ' cm'])} onV={v => ui({ onerAdim: v })} /></div><div class="alan"><span class="et">Aranacak elemanlar</span><Parca ad="Aranacak elemanlar" v={hep} l={[[false, `Uygun olmayan ${bozuk.length}`], [true, `Hepsi, ${uy.length}`]]} onV={setHep} /></div></div>
      <button class="ana" disabled={!ids.length} onClick={() => topluBasla(ids, { cap, adim })}><Ikon ad="oner" b={18} />{ids.length ? `${ids.length} elemana donatı öner` : 'Uygun olmayan eleman yok'}</button></>}</section>;
}
