/* Yalın yüklerden birleşim: ortak çizelge ve tek elemanın penceresi */
import { useState, useMemo } from 'preact/hooks';
import { kullan, elDegis } from './depo.js';
import { Ikon, Secim, Sayi, Alan, Pencere, bildir } from './parcalar.jsx';
import { tr, n0 } from '../motor/bicim.js';
import { kod } from '../motor/kural.js';
import * as B from '../motor/birlesim.js';
import { kuvvetAlan } from '../motor/kuvvet.js';

/* Yönetmeliğin ürettiği birleşimler; kutudaki işaret kalkınca o birleşim kullanılmaz */
export function BirlesimCizelge({ D, liste, kapali, setKapali, psi, setPsi }) {
  const K = kod(D.ayar), o = B.birlesimAyar(D), k = x => [['G', 'G'], ['Q', 'Q'], ['S', 'S'], ['W', 'W'], ['Ex', 'Ex'], ['Ey', 'Ey']].filter(([a]) => x.k[a]).map(([a, ad]) => `${ad} ${/^E|^W/.test(a) ? '±' : ''}${tr(x.k[a], 3)}`).join(', ');
  return <>{K === 'ec' && <div class="ikili dortlu"><Alan ad="Hareketli yük sınıfı"><Secim v={psi} l={Object.entries(B.PSI).map(([a, x]) => [a, x[0]])} onV={setPsi} /></Alan></div>}
    <div class="kay kisa"><table class="yt"><thead><tr><th>Al</th><th>Birleşim</th><th>Katsayılar</th><th>Madde</th></tr></thead><tbody>{liste.map(x => <tr key={x.ad}><td><input type="checkbox" checked={!kapali[x.ad]} aria-label={`${x.ad} alınsın`} onChange={e => setKapali({ ...kapali, [x.ad]: !e.currentTarget.checked })} /></td><td>{x.ad}</td><td>{k(x)}</td><td>{x.madde}</td></tr>)}</tbody></table></div>
    {liste.some(x => x.E) && <p class="soluk">{K === 'tr' ? <>Düşey deprem etkisi G katsayısının içindedir: 0,3·Ez = 0,2·SDS·G, SDS = {tr(o.SDS, 3)} (Deprem sayfasından).</> : K === 'aci' ? <>Ev = 0,2·SDS·D, D katsayısının içindedir; SDS = {tr(o.SDS, 3)}, ρ = {tr(o.ro, 2)} (Deprem sayfasından).</> : <>Düşey deprem etkisi eklenmez; avg &gt; 0,25g ise EN 1998-1 4.3.3.5.2’deki elemanlar için ayrıca hesaplayın.</>}</p>}</>;
}
const M = [['Msol', 'Sol mesnet M', 'kNm'], ['Mac', 'Açıklık M', 'kNm'], ['Msag', 'Sağ mesnet M', 'kNm'], ['V', 'V', 'kN'], ['T', 'T', 'kNm']];
const XY = [['N', 'N', 'kN'], ['Mx', 'M (x yönü)', 'kNm'], ['My', 'M (y yönü)', 'kNm'], ['Vx', 'Vx', 'kN'], ['Vy', 'Vy', 'kN']];
const SUT = { kolon: [['N', 'N', 'kN'], ['Mb', 'Mb', 'kNm'], ['Mh', 'Mh', 'kNm'], ['Vb', 'Vb', 'kN'], ['Vh', 'Vh', 'kN']], perde: [['N', 'N', 'kN'], ['M', 'M', 'kNm'], ['V', 'V', 'kN']], kperde: XY, temel: XY, kiris: M };
const ILK = [['G', 'G'], ['Q', 'Q'], ['Ex', 'Ex'], ['Ey', 'Ey']];
export const yalinBos = () => ILK.map(([ad, tur]) => ({ ad, tur }));
/* Penceredeki satırlardan kuvvet kayıtları */
export function yalinSatir(tip, l) {
  const o = { el: 'e', kat: '', no: '', tur: '', E: false };
  return l.filter(r => r.tur).flatMap((r, i) => {
    const t = { ...o, ad: r.ad + '|' + i, yuk: r.ad + '|' + i, kon: NaN, N: n0(r.N), Va: 0, Vb: 0, Ma: 0, Mb: 0 };
    if (tip === 'kiris') return [[0, 'Msol', 1], [0.5, 'Mac', 0], [1, 'Msag', -1]].map(([kon, k, s]) => ({ ...t, kon, N: 0, Ma: n0(r[k]), Va: s * n0(r.V), T: n0(r.T) }));
    return [tip === 'kolon' ? { ...t, Ma: n0(r.Mh), Mb: n0(r.Mb), Va: n0(r.Vh), Vb: n0(r.Vb) } : tip === 'perde' ? { ...t, Ma: n0(r.M), Va: n0(r.V) } : { ...t, Ma: n0(r.Mx), Mb: n0(r.My), Va: n0(r.Vx), Vb: n0(r.Vy) }];
  });
}
export function Birlestir({ el, kapat }) {
  const { D } = kullan(), [l, setL] = useState(() => el.yalin?.length ? el.yalin : yalinBos()), [kapali, setKapali] = useState({}), [psi, setPsi] = useState('A'), sut = SUT[el.tip];
  const koy = (i, k, v) => setL(l.map((r, j) => j === i ? { ...r, [k]: v } : r)), dolu = l.filter(r => r.tur && sut.some(([k]) => n0(r[k])));
  const s = useMemo(() => {
    const ls = B.birlesimListe(D.ayar, dolu.map(r => r.tur), { ...B.birlesimAyar(D), psi }), satir = yalinSatir(el.tip, dolu), turler = Object.fromEntries(dolu.map((r, i) => [r.ad + '|' + i, r.tur]));
    const secili = ls.filter(x => !kapali[x.ad]), g = secili.length && dolu.length ? B.yalinAlan(el.tip, satir, turler, secili, new Set(Object.keys(turler).filter(k => /^E/.test(turler[k])))) : null; return { ls, g };
  }, [l, kapali, psi, D.ayar, D.deprem]);
  const G = dolu.some(r => r.tur === 'G'), y = s.g?.g.yukler, ozet = !s.g ? '' : y ? `${tr(y.length, 0)} satır, N ${tr(Math.min(...y.map(q => q.N)), 0)} … ${tr(Math.max(...y.map(q => q.N)), 0)} kN` : `Mesnet −${tr(s.g.g.Msol, 0)} / −${tr(s.g.g.Msag, 0)}, açıklık +${tr(s.g.g.Mac, 0)} kNm, V ${tr(s.g.g.Vd, 0)} kN` + (n0(s.g.g.Td) ? `, T ${tr(n0(s.g.g.Td), 1)} kNm` : '');
  const yaz = () => { elDegis(el.id, { yalin: l, g: { ...el.g, ...s.g.g } }); kapat(); bildir(`${el.ad} için birleşimler yazıldı.`); };
  return <Pencere baslik="Yalın yüklerden birleştir" kapat={kapat}><p>Çözümleme sonuçlarını yük yük girin; program seçilen yönetmeliğin katsayılarıyla birleştirir ve elemanın bugünkü kuvvetlerinin yerine yazar. Katsayıyla çarpılmamış değer girin.</p>
    <div class="kay"><table class="yt"><thead><tr><th>Yük</th><th>Türü</th>{sut.map(([k, ad, b]) => <th key={k}>{ad}<span class="br"> ({b})</span></th>)}<th><span class="gizli">Sil</span></th></tr></thead><tbody>{l.map((r, i) => <tr key={i}><td><input value={r.ad} aria-label="Yük" style="min-width:84px" onInput={e => koy(i, 'ad', e.currentTarget.value)} /></td><td><Secim ad="Türü" v={r.tur} l={B.YUKTUR} onV={v => koy(i, 'tur', v)} style="min-width:158px" /></td>{sut.map(([k, ad]) => <td key={k}><Sayi v={r[k] ?? ''} ad={ad} onV={v => koy(i, k, v)} style="min-width:72px" class="s" /></td>)}<td><button class="yalin kare" aria-label="Satırı sil" onClick={() => setL(l.filter((_, j) => j !== i))}><Ikon ad="sil" /></button></td></tr>)}</tbody></table></div>
    <div class="ara1"><button onClick={() => setL([...l, { ad: 'Q2', tur: 'Q' }])}><Ikon ad="ekle" b={18} />Satır ekle</button></div>
    <p class="soluk">{el.tip === 'kiris' ? 'Mesnet momentini üst lif çekmede eksi, açıklık momentini alt lif çekmede artı yazın.' : 'Eksenel kuvvette basınç artıdır.'} Deprem ve rüzgâr değerleri iki işaretle de alınır. Aynı türde birden çok sabit ya da hareketli yük toplanır; deprem yükleri birbirinin seçeneğidir.</p>
    {dolu.length > 0 && <><h3>Birleşimler</h3><BirlesimCizelge D={D} liste={s.ls} kapali={kapali} setKapali={setKapali} psi={psi} setPsi={setPsi} />{!G ? <p class="durum uyari">Sabit yük satırı boş.</p> : s.g && <p><b>Yazılacak:</b> {ozet}</p>}</>}
    <div class="dalt"><button onClick={kapat}>Vazgeç</button><button class="ana" disabled={!G || !s.g} onClick={yaz}>Birleştir ve yaz</button></div></Pencere>;
}
