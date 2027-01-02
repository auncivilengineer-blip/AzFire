/* Binanın tabloları: akslar, katlar, pozlar, hesap seçenekleri; seçili elemanın özellikleri */
import { n0, tr } from '../motor/bicim.js';
import { YON, TIPAD, RIJIT, MADDE, GRUP, pozBul } from '../motor/tasiyici/veri.js';
import * as Pl from '../motor/tasiyici/plan.js';
import { Alan, Acma, Ikon, Parca, Sayi, Secim, bildir } from './parcalar.jsx';
import { kod } from '../motor/kural.js';
import { git } from './depo.js';
import { useState } from 'preact/hooks';

/* Ad kutusu: yazı, kutudan çıkınca işlenir; kabul edilmezse eskisi döner */
export function AdKutu({ v, onV, ad, ...o }) { const [t, set] = useState(null), bit = () => { if (t != null && t.trim() !== v) onV(t.trim()); set(null); }; return <input value={t ?? v} aria-label={ad} maxLength="16" onInput={e => set(e.currentTarget.value)} onBlur={bit} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} {...o} />; }
const katL = B => B.kat.map((q, i) => [String(i), q.ad || String(i + 1)]);

/* Pozun ölçü ve yük alanları */
export function PozAlan({ B, p, is, tablo }) {
  const d = (k, v) => is(Y => Pl.pozDegis(Y, p.tip, p.ad, { [k]: v }), `poz${p.tip}${p.ad}${k}`), S = (k, ad, br) => { const s = <Sayi ad={`${p.ad} ${ad}`} v={p[k]} min={0} onV={v => d(k, v)} />; return tablo ? <td key={k}>{s}</td> : <Alan key={k} ad={ad} br={br}>{s}</Alan>; };
  return <>{p.tip !== 'doseme' && S('b', p.tip === 'perde' ? 'Kalınlık' : 'b', 'cm')}{p.tip !== 'perde' && S('h', p.tip === 'doseme' ? 'Kalınlık' : 'h', 'cm')}{p.tip === 'kiris' && <>{S('g', 'Duvar yükü g', 'kN/m')}{S('q', 'Hareketli q', 'kN/m')}</>}{p.tip === 'doseme' && <>{S('g', 'Kaplama g', 'kN/m²')}{S('q', 'Hareketli q', 'kN/m²')}</>}
    {p.tip === 'doseme' && (s => tablo ? <td>{s}</td> : <Alan tam ad="Çalışma doğrultusu">{s}</Alan>)(<Secim ad={`${p.ad} çalışma doğrultusu`} v={p.yon} l={YON} onV={v => d('yon', v)} />)}</>;
}
const BAS = { kolon: ['b (cm)', 'h (cm)'], perde: ['Kalınlık (cm)'], kiris: ['b (cm)', 'h (cm)', 'Duvar yükü g (kN/m)', 'Hareketli q (kN/m)'], doseme: ['Kalınlık (cm)', 'Kaplama g (kN/m²)', 'Hareketli q (kN/m²)', 'Çalışma doğrultusu'] };
export const POZ_AD = { kolon: 'Kolon pozları', perde: 'Perde pozları', kiris: 'Kiriş pozları', doseme: 'Döşeme pozları' };
export function Pozlar({ B, tip, is }) {
  const l = Pl.anaPozlar(B, tip), sirali = l.flatMap(p => [p, ...B.poz.filter(q => q.tip === tip && Pl.altPoz(B, tip, q.ad)?.[0] === p.ad)]), gr = [...new Set(B.kat.map(k => k[GRUP[tip]]).filter(Boolean))], adla = (p, y) => is(Y => { const s = Pl.pozAdla(Y, tip, p.ad, y); if (!s) bildir('Bu ad boş ya da başka bir pozda kullanılıyor.'); return s; });
  return <section class="panel"><header class="ara0"><h2>{POZ_AD[tip]}</h2><button onClick={() => is(Y => Pl.pozYeni(Y, tip)[0])}><Ikon ad="ekle" b={18} />Poz ekle</button></header>
    {sirali.length ? <div class="kay"><table class="girt dar"><thead><tr><th>Poz</th>{BAS[tip].map(t => <th key={t}>{t}</th>)}<th class="s">Adet</th><th><span class="gizli">İşlemler</span></th></tr></thead><tbody>{sirali.map(p => { const alt = Pl.altPoz(B, tip, p.ad), say = Pl.pozSay(B, tip, p.ad), bos_ = gr.filter(g => !B.poz.some(q => q.tip === tip && q.ad === `${p.ad}-${g}`)); return <tr key={p.ad}>
      <td>{alt ? <span class="balt">{p.ad}<small class="soluk">{alt[1]} grubunda</small></span> : <AdKutu ad="Poz adı" v={p.ad} onV={y => adla(p, y)} />}</td><PozAlan B={B} p={p} is={is} tablo /><td class="s">{alt ? '' : say}</td>
      <td class="s"><div class="bis">{!alt && B.kat.length > 1 && gr.length > 1 && <Secim ad={`${p.ad}: bir kat grubunda farklı kesit`} v="" l={[['', 'Farklı kesit…'], ...bos_.map(g => [g, `${g} grubunda`])]} onV={g => is(Y => Pl.pozGrup(Y, tip, p.ad, g))} />}<button class="yalin kare" disabled={!alt && say > 0} title={!alt && say > 0 ? 'Planda kullanılıyor' : undefined} aria-label={`${p.ad} pozunu sil`} onClick={() => is(Y => Pl.pozSil(Y, tip, p.ad))}><Ikon ad="sil" b={18} /></button></div></td></tr>; })}</tbody></table></div> : <p class="soluk">Henüz poz yok.</p>}
    {tip === 'kiris' && <p class="soluk">Kirişin öz ağırlığı eklenir. Çatı katında duvar yükü alınmaz.</p>}{tip === 'doseme' && <p class="soluk">Döşemenin öz ağırlığı eklenir. Çatı döşemesinde g ve q yerine aşağıdaki çatı yükleri kullanılır.</p>}</section>;
}
export function Akslar({ B, d, is }) {
  const l = B[d]; return <section class="panel"><header class="ara0"><h2>{d === 'x' ? 'X aksları' : 'Y aksları'}</h2><button onClick={() => is(Y => Pl.aksEkle(Y, d))}><Ikon ad="ekle" b={18} />Aks ekle</button></header>
    <div class="kay"><table class="girt dar"><thead><tr><th>Ad</th><th>{d === 'x' ? 'x (m)' : 'y (m)'}</th><th>Sonraki aksa (m)</th><th><span class="gizli">İşlemler</span></th></tr></thead><tbody>{l.map((a, i) => <tr key={i}><td><AdKutu ad="Aks adı" v={a.ad} onV={y => is(Y => y && !Y[d].some(q => q.ad === y) ? { ...Y, [d]: Y[d].map((q, j) => j === i ? { ...q, ad: y } : q) } : (bildir('Bu aks adı boş ya da kullanılıyor.'), null))} /></td>
      <td><Sayi ad={`${a.ad} aksının yeri`} v={a.u} onV={v => v !== '' && is(Y => { const u = Y[d].map(q => q.u); u[i] = v; return i && v <= u[i - 1] || i < u.length - 1 && v >= u[i + 1] ? null : Pl.aksTasi(Y, d, u); }, `aks${d}${i}`)} /></td>
      <td>{i < l.length - 1 && <Sayi ad={`${a.ad} ile ${l[i + 1].ad} arası`} v={Math.round((l[i + 1].u - a.u) * 1000) / 1000} min={0.1} onV={v => v !== '' && is(Y => Pl.aksAralik(Y, d, i, v), `ara${d}${i}`)} />}</td>
      <td class="s"><div class="bis">{i < l.length - 1 && <button class="yalin" onClick={() => is(Y => Pl.aksEkle(Y, d, i))}>Araya ekle</button>}<button class="yalin kare" aria-label={`${a.ad} aksını sil`} onClick={() => is(Y => Pl.aksSil(Y, d, i))}><Ikon ad="sil" b={18} /></button></div></td></tr>)}</tbody></table></div>
    <p class="soluk">Aralık değişince sonraki akslar ve üzerlerindeki elemanlar birlikte kayar. Yer değişince yalnız o aks ve üzerindekiler taşınır. Aks silinince elemanlar kalır.</p></section>;
}
export function Katlar({ B, is }) {
  const d = (i, k, v, e) => is(Y => ({ ...Y, kat: Y.kat.map((q, j) => j === i ? { ...q, [k]: v } : q) }), e === 0 ? '' : `kat${i}${k}`), A = (i, k, ad) => <td><AdKutu ad={ad} v={B.kat[i][k]} onV={v => d(i, k, v, 0)} /></td>;
  return <section class="panel"><header class="ara0"><div><h2>Katlar</h2><p class="soluk">Üst satır en üst kattır. Aynı gruptaki katların elemanları tek eleman olarak tasarlanır.</p></div><button onClick={() => is(Y => Pl.katEkle(Y))}><Ikon ad="ekle" b={18} />Kat ekle</button></header>
    <div class="kay"><table class="girt dar"><thead><tr><th>Kat</th><th>Yükseklik (m)</th><th>Kolon ve perde grubu</th><th>Kiriş grubu</th><th>Döşeme grubu</th><th>Çatı</th><th><span class="gizli">İşlemler</span></th></tr></thead><tbody>{B.kat.map((q, i) => i).reverse().map(i => <tr key={i}>{A(i, 'ad', 'Kat adı')}<td><Sayi ad={`${B.kat[i].ad} yüksekliği`} v={B.kat[i].h} min={0} onV={v => d(i, 'h', v)} /></td>{A(i, 'gd', 'Kolon ve perde grubu')}{A(i, 'gk', 'Kiriş grubu')}{A(i, 'gs', 'Döşeme grubu')}<td><input type="checkbox" aria-label={`${B.kat[i].ad}: tavanı çatı`} checked={B.kat[i].cati} onChange={e => d(i, 'cati', e.currentTarget.checked, 0)} /></td>
      <td class="s"><div class="bis"><button class="yalin" onClick={() => is(Y => Pl.katEkle(Y, i))}>Üstüne ekle</button><button class="yalin kare" disabled={B.kat.length < 2} aria-label={`${B.kat[i].ad} katını sil`} onClick={() => is(Y => Pl.katSil(Y, i))}><Ikon ad="sil" b={18} /></button></div></td></tr>)}</tbody></table></div></section>;
}
const RUZ = [['yok', 'Hesaba katma'], ['ts498', 'TS 498 Çizelge 5 (kapalı dikdörtgen bina, C = 1,2)'], ['elle', 'Basıncı kendim gireceğim']];
export function Secenek({ B, D, is }) {
  const a = B.ayar, K = kod(D.ayar), d = (k, v, t = 1) => is(Y => ({ ...Y, ayar: { ...Y.ayar, [k]: v } }), t ? 'bay' + k : ''), S = (k, ad, br, ip) => <Alan key={k} ad={ad} br={br} ip={ip}><Sayi v={a[k]} min={0} onV={v => d(k, v)} /></Alan>, rj = Object.keys(RIJIT[K]), farkli = rj.some(k => a[k] !== RIJIT[K][k]);
  return <><section class="panel"><header><h2>Yükler ve çözüm</h2></header><div class="ikili dortlu">{S('gama', 'Betonarme birim ağırlığı', 'kN/m³')}{S('cg', 'Çatı kaplaması g', 'kN/m²')}{S('cq', 'Çatı hareketli yükü q', 'kN/m²')}{S('cs', 'Kar yükü', 'kN/m²')}{S('n', 'Hareketli yük katılım katsayısı n', '', K === 'tr' ? 'TBDY Tablo 4.3: konut 0,3; okul, mağaza 0,6; depo 0,8' : K === 'aci' ? 'ASCE 7-16 12.7.2: depo dışında 0' : 'EN 1998-1 4.2.4: konut 0,15; depo 0,8')}{K === 'ec' && S('nc', 'Çatıda katılım katsayısı', '', 'EN 1998-1 Tablo 4.2, φ = 1: gezilen çatı 0,3; yalnız bakım için çıkılan çatı 0')}</div>
      <div class="ikili"><Alan ad="Kolonların tabanı"><Secim v={a.taban} l={[['ankastre', 'Ankastre'], ['mafsal', 'Mafsallı']]} onV={v => d('taban', v, 0)} /></Alan><Alan ad="Deprem hesabı" ip={a.yontem === 'modal' ? 'Yatay etkiler spektrumdan, modlar CQC ile birleştirilir' : 'Kat kuvvetleri kütle merkezine etkir'}><Secim v={a.yontem} l={[['esdeger', 'Eşdeğer deprem yükü'], ['modal', 'Mod birleştirme']]} onV={v => d('yontem', v, 0)} /></Alan>
        <Alan ad="Rüzgâr"><Secim v={a.ruz} l={RUZ} onV={v => d('ruz', v, 0)} /></Alan>{a.ruz === 'elle' && <>{S('rx', 'X yönünde toplam basınç', 'kN/m²')}{S('ry', 'Y yönünde toplam basınç', 'kN/m²')}</>}{S('rb', 'Rijit birleşim payı', '0–1', 'Kolon-kiriş kesişiminin rijit sayılan payı. 0: çubuklar eksenden eksene çalışır')}</div>
      <Acma v={a.tabla} onV={v => d('tabla', v, 0)} ad="Kirişlerde tablayı rijitliğe kat" ip="Kapalıyken kiriş dikdörtgen kesitle çözülür" /><p class="soluk bpay">Deprem bölgesi, zemin sınıfı, taşıyıcı sistem ve R’nin seçildiği yer: <button class="ln" onClick={() => git('deprem')}>Deprem sayfası</button>.</p></section>
    <section class="panel"><header class="ara0"><div><h2>Etkin kesit rijitlikleri</h2><p class="soluk">{K === 'aci' ? 'Bütün birleşimlerde kullanılır' : 'Yalnız depremli birleşimlerde kullanılır'} ({MADDE[K]}).</p></div>{farkli && <button onClick={() => is(Y => ({ ...Y, ayar: { ...Y.ayar, ...RIJIT[K] } }))}>Yönetmelik değerlerine dön</button>}</header>
      <div class="ikili dortlu">{S('kb', 'Kolon, eğilme')}{S('bb', 'Kiriş, eğilme')}{S('pe', 'Perde, eğilme ve eksenel')}{S('pk', 'Perde, kesme')}{S('pd', 'Perde, düzlem dışı')}{S('bj', 'Kiriş burulması')}{S('ag', 'Perde ağ boyu', 'm')}</div></section></>;
}

/* Seçili elemanların özellikleri */
export function Ozellik({ B, k, sec, setSec, is }) {
  const l = [...sec].map(no => Pl.elBul(B, no)).filter(Boolean); if (!l.length) return null; const t = l[0].tip, tek = l.every(x => x.tip === t), e = l[0].e, bir = l.length === 1, ort = a => l.every(x => x.e[a] === e[a]) ? e[a] : '', d = (o, et) => is(Y => Pl.elDegis(Y, [...sec], o), et ? 'el' + [...sec].join() + et : ''), S = (a, ad, br, ip) => <Alan key={a} ad={ad} br={br} ip={ip}><Sayi v={ort(a)} yer={ort(a) === '' ? 'farklı' : ''} onV={v => d({ [a]: v === '' ? 0 : v }, a)} /></Alan>, kl = katL(B), p = tek && ort('p') ? B.poz.find(q => q.tip === t && q.ad === e.p) : null, q = bir && pozBul(B)(t, e.p, k);
  return <><header class="ara0"><h2>{bir ? `${TIPAD[t]} ${e.p}` : `${l.length} eleman seçili`}</h2><button class="yalin kare" aria-label="Seçimi bırak" onClick={() => setSec(new Set())}><Ikon ad="kapat" b={18} /></button></header>
    <div class="ikili">{tek && <Alan tam ad="Poz"><Secim v={ort('p')} l={[...(ort('p') === '' ? [['', 'Farklı pozlar']] : []), ...Pl.anaPozlar(B, t).map(x => [x.ad, x.ad])]} onV={v => v && d({ p: v })} /></Alan>}
      <Alan ad="İlk kat"><Secim v={String(ort('a'))} l={[...(ort('a') === '' ? [['', 'Farklı']] : []), ...kl]} onV={v => v !== '' && is(Y => Pl.elDegis(Y, [...sec], x => ({ a: +v, u: Math.max(+v, x.u) })))} /></Alan><Alan ad="Son kat"><Secim v={String(ort('u'))} l={[...(ort('u') === '' ? [['', 'Farklı']] : []), ...kl]} onV={v => v !== '' && is(Y => Pl.elDegis(Y, [...sec], x => ({ u: +v, a: Math.min(+v, x.a) })))} /></Alan>
      {tek && t === 'kolon' && <>{bir && S('x', 'x', 'm')}{bir && S('y', 'y', 'm')}{S('kx', 'X’e kaydır', 'cm')}{S('ky', 'Y’ye kaydır', 'cm')}<Acma tam v={l.every(x => x.e.don)} onV={v => d({ don: v })} ad="Kesiti 90° çevir" ip="Kapalıyken b X’e, h Y’ye paraleldir" /></>}
      {bir && t !== 'kolon' && <>{S('x1', 'x1', 'm')}{S('y1', 'y1', 'm')}{S('x2', 'x2', 'm')}{S('y2', 'y2', 'm')}</>}
      {tek && t === 'kiris' && <><Acma tam v={l.every(x => x.e.m1)} onV={v => d({ m1: v })} ad="Başlangıç ucu mafsallı" /><Acma tam v={l.every(x => x.e.m2)} onV={v => d({ m2: v })} ad="Bitiş ucu mafsallı" /></>}</div>
    {p && <fieldset><legend>{e.p} kesiti <span class="br">pozun bütün elemanları</span></legend><div class="ikili"><PozAlan B={B} p={p} is={is} /></div>{q && q !== p && <p class="soluk">Bu katta {q.ad} kesiti geçerli: {n0(q.b) ? tr(n0(q.b), 0) : ''}{n0(q.b) && n0(q.h) ? ' × ' : ''}{n0(q.h) ? tr(n0(q.h), 0) : ''} cm.</p>}</fieldset>}
    <div class="ara1">{tek && ort('p') && <button onClick={() => setSec(new Set(B[t].filter(x => x.p === e.p).map(x => x.no)))}>{e.p} elemanlarının hepsini seç</button>}<button onClick={() => { is(Y => Pl.elSil(Y, [...sec])); setSec(new Set()); }}><Ikon ad="sil" b={18} />Sil</button></div></>;
}
