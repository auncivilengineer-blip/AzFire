/* İç kuvvet tablosunu alma penceresi: tablo → sütunlar → birleşimler → elemanlar */
import { useState, useMemo } from 'preact/hooks';
import { kullan, degistir } from './depo.js';
import { Ikon, Secim, Alan, Pencere, bildir } from './parcalar.jsx';
import { tr } from '../motor/bicim.js';
import { metniAyir } from '../motor/cekirdek.js';
import { TIP } from '../motor/eleman.js';
import * as K from '../motor/kuvvet.js';
import { onEk } from '../motor/adlar.js';
import { dosyaSec, ver, dosyaAd } from '../cikti/dosya.js';

const CIFT = { kolon: [['', 'M3–V2: h yönü'], ['c', 'M3–V2: b yönü']], kperde: [['', 'M3–V2: x yönü'], ['c', 'M3–V2: y yönü']], temel: [['', 'M3–V2: x yönü'], ['c', 'M3–V2: y yönü']], perde: [['', 'M3–V2'], ['c', 'M2–V3']], kiris: [['', 'M3–V2'], ['c', 'M2–V3']] };
const SINIR = 600;

export function KuvvetAl({ kapat }) {
  const { D } = kullan(), el = D.elemanlar.filter(e => e.tip in K.KUVVET_TIP), [metin, setMetin] = useState(''), [say, setSay] = useState([]), [sec, setSec] = useState(0), [o, setO] = useState(null), [bir, setBir] = useState({}), [es, setEs] = useState({}), [yon, setYon] = useState({}), [hata, setHata] = useState('');
  const ham = say[sec]?.sat, kur = (l, i = 0) => {
    setHata(''); setSay(l); setSec(i); setBir({}); setEs({}); if (!l.length) return setO(null);
    const s = l[i].sat, q = K.kuvvetOner(s), n = Math.max(...s.map(x => x.length)); while (q.harita.length < n) q.harita.push(''); setO(q);
  };
  const temiz = s => { const n = Math.max(0, ...s.map(x => x.length)); return s.map(x => [...x, ...Array(n - x.length).fill('')]); };
  const dosya = () => dosyaSec('.xlsx,.csv,.txt', async f => { try { const m = await import('../cikti/excel.js'), l = (await m.excelSayfalar(f)).filter(s => K.kuvvetOner(s.sat).baslik >= 0); if (!l.length) throw new Error('Dosyada N, V ve M sütunları olan bir tablo bulunamadı.'); setMetin(''); kur(l); } catch (e) { kur([]); setHata(e.message || 'Dosya okunamadı.'); } });
  const sablon = async () => { try { const m = await import('../cikti/excel.js'); await ver(dosyaAd(' kuvvet tablosu.xlsx'), await m.tabloVer('Kuvvetler', K.kuvvetSablon(el))); } catch (e) { console.error(e); bildir('Şablon hazırlanamadı.'); } };
  const r = useMemo(() => ham && o && K.kuvvetSatir(ham, o), [ham, o]), bl = useMemo(() => r ? K.birlesimler(r.satir) : [], [r]), oner = useMemo(() => r ? Object.fromEntries(K.eslestir(el, r.satir).map(x => [x.id, x.kaynak ? [x.kaynak] : []])) : {}, [r, D.elemanlar]), kay = useMemo(() => r ? [...new Set(r.satir.map(K.kaynakAd))] : [], [r]);
  const b = bl.map(x => ({ ...x, ...bir[x.ad] })), kb = new Map(b.map(x => [x.ad, x])), esl = id => es[id] || oner[id] || [];
  const sonuc = useMemo(() => { if (!r) return []; const m = new Map(); for (const s of r.satir) { const q = kb.get(s.yuk); if (!q?.al) continue; const a = K.kaynakAd(s); if (!m.has(a)) m.set(a, []); m.get(a).push({ ...s, E: q.E }); } return el.map(e => { const l = esl(e.id).flatMap(k => m.get(k) || []); return l.length ? { e, ...K.kuvvetAlan(e.tip, l, { cevir: yon[e.id] === 'c' }) } : null; }).filter(Boolean); }, [r, bir, es, yon, oner]);
  const cok = sonuc.filter(s => (s.g.yukler?.length || 0) > SINIR), yaz = () => { const m = new Map(sonuc.map(s => [s.e.id, s.g])); degistir(D => ({ ...D, elemanlar: D.elemanlar.map(e => m.has(e.id) ? { ...e, g: { ...e.g, ...m.get(e.id) } } : e) })); kapat(); bildir(`${m.size} elemanın iç kuvvetleri yazıldı.`); };
  const ozet = s => s.e.tip === 'kiris' ? `Mesnet −${tr(s.g.Msol, 0)} / −${tr(s.g.Msag, 0)}, açıklık +${tr(s.g.Mac, 0)} kNm, V ${tr(s.g.Vd, 0)} kN` : `${tr(s.g.yukler.length, 0)} satır, N ${tr(Math.min(...s.g.yukler.map(y => y.N)), 0)} … ${tr(Math.max(...s.g.yukler.map(y => y.N)), 0)} kN`;
  return <Pencere baslik="Kuvvet tablosu al" kapat={kapat}><p>ETABS, SAP2000 ya da başka bir programın çubuk kuvvetleri (Element Forces) veya mesnet tepkileri tablosunu kopyalayıp yapıştırın, ya da Excel dosyasını seçin. Seçtiğiniz elemanların bugünkü kuvvetlerinin yerine geçer.</p>
    <textarea spellcheck={false} aria-label="Yapıştırma alanı" value={metin} placeholder={`Column\tOutput Case\tStation\tP\tV2\tV3\tM2\tM3\n${onEk('S')}101\tG+Q+Ex\t0\t-1850\t96\t22\t18\t142`} onInput={e => { const t = e.currentTarget.value; setMetin(t); const s = temiz(metniAyir(t)); kur(s.length ? [{ ad: '', sat: s }] : []); }} />
    <div class="ara1"><button onClick={dosya}><Ikon ad="ac" b={18} />Dosya seç (.xlsx, .csv)</button><button class="yalin" disabled={!el.length} onClick={sablon}><Ikon ad="indir" b={18} />Excel şablonu indir</button>{say.length > 1 && <Secim ad="Çalışma sayfası" v={String(sec)} l={say.map((s, i) => [String(i), s.ad])} onV={v => kur(say, +v)} />}</div>{hata && <p class="durum uygunsuz">{hata}</p>}
    {ham && o && <><div class="kay"><table><thead><tr>{o.harita.map((h, i) => <th key={i}><Secim ad={`Sütun ${i + 1}`} v={h} l={K.KALAN} style="min-width:112px" onV={v => setO({ ...o, harita: o.harita.map((x, j) => j === i ? v : v && x === v ? '' : x) })} /></th>)}</tr></thead><tbody>{ham.slice(0, 6).map((s, i) => <tr key={i} class={i === o.baslik ? 'soluk' : ''}>{s.map((x, j) => <td key={j}>{typeof x === 'number' ? tr(x, 3) : String(x)}</td>)}</tr>)}</tbody></table></div>
      <div class="ikili dortlu"><Alan ad="Kuvvet birimi"><Secim v={o.F} l={Object.entries(K.KBIRIM).map(([k, x]) => [k, x[0]])} onV={v => setO({ ...o, F: v })} /></Alan><Alan ad="Moment birimi"><Secim v={o.M} l={Object.entries(K.MBIRIM).map(([k, x]) => [k, x[0]])} onV={v => setO({ ...o, M: v })} /></Alan><Alan ad="Basınç kuvveti tabloda"><Secim v={String(o.basinc)} l={[['-1', 'Eksi işaretli'], ['1', 'Artı işaretli']]} onV={v => setO({ ...o, basinc: +v })} /></Alan><Alan ad="Ondalık ayırıcı"><Secim v={o.ond} l={[['.', 'Nokta: 1234.5'], [',', 'Virgül: 1234,5']]} onV={v => setO({ ...o, ond: v })} /></Alan></div>
      {!r.satir.length ? <p class="durum uyari">Okunabilen satır yok. Eleman adı ile N, V ya da M sütunlarını seçin.</p> : <>
        <p><b>{tr(r.satir.length, 0)} satır okundu, {tr(kay.length, 0)} eleman.</b>{r.atlanan.length > 0 && ` ${tr(r.atlanan.length, 0)} satır atlandı (${r.atlanan.slice(0, 5).join(', ')}${r.atlanan.length > 5 ? ' …' : ''}).`}</p>
        <h3>Birleşimler</h3><div class="kay kisa"><table class="yt"><thead><tr><th>Al</th><th>Birleşim</th><th>Deprem etkisi var</th></tr></thead><tbody>{b.map(x => <tr key={x.ad}><td><input type="checkbox" checked={x.al} aria-label={`${x.ad} alınsın`} onChange={e => setBir({ ...bir, [x.ad]: { ...bir[x.ad], al: e.currentTarget.checked } })} /></td><td>{x.ad}</td><td><input type="checkbox" checked={x.E} disabled={!x.al} aria-label={`${x.ad} depremli`} onChange={e => setBir({ ...bir, [x.ad]: { ...bir[x.ad], E: e.currentTarget.checked } })} /></td></tr>)}</tbody></table></div>
        <h3>Elemanlar</h3>{el.length ? <div class="kay"><table class="yt kvt"><thead><tr><th>Eleman</th><th>Tablodaki karşılığı</th><th>Yön</th><th>Yazılacak</th></tr></thead><tbody>{el.map(e => { const l = esl(e.id), s = sonuc.find(x => x.e.id === e.id), koy = v => setEs({ ...es, [e.id]: v }); return <tr key={e.id}><td><b>{e.ad}</b><small>{TIP[e.tip].ad}</small></td>
          <td><div class="ckp">{l.map(k => <button key={k} title="Çıkar" aria-label={`${k} kaynağını çıkar`} onClick={() => koy(l.filter(x => x !== k))}>{k}<span aria-hidden="true">×</span></button>)}<Secim ad={`${e.ad} için kaynak`} v="" l={[['', l.length ? 'Ekle…' : 'Seçin…'], ...kay.filter(k => !l.includes(k)).map(k => [k, k])]} onV={v => v && koy([...l, v])} /></div></td>
          <td><Secim ad={`${e.ad} yönü`} v={yon[e.id] || ''} l={CIFT[e.tip]} onV={v => setYon({ ...yon, [e.id]: v })} /></td><td>{s ? <>{ozet(s)}{s.not && <small>{s.not}</small>}</> : <span class="soluk">Değişmez</span>}</td></tr>; })}</tbody></table></div> : <p class="soluk">Projede kuvvet girilen eleman yok. Önce kolon, kiriş, perde ya da temel ekleyin.</p>}
        <p class="soluk">Bir elemana birden çok kaynak seçebilirsiniz; aynı donatıyı taşıyacak kolonlar böyle birlikte denetlenir. Kirişte mesnet ve açıklık zarfı alınır.</p></>}</>}
    {cok.length > 0 && <p class="durum uyari">{cok[0].e.ad} için {tr(cok[0].g.yukler.length, 0)} satır çok fazla. Birleşimleri azaltın (sınır {SINIR}).</p>}
    <div class="dalt"><button onClick={kapat}>Vazgeç</button><button class="ana" disabled={!sonuc.length || cok.length > 0} onClick={yaz}>{sonuc.length ? `${sonuc.length} elemana yaz` : 'Elemanlara yaz'}</button></div></Pencere>;
}
