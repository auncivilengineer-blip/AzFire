import { yuzde } from '../dil.js';
import { tr, ozetYazi } from '../motor/bicim.js';
import { karsilasMetni } from '../cikti/metin.js';
import { Durum, DurumSim } from './parcalar.jsx';
import { Etkilesim, Oranlar } from './Grafik.jsx';
import { useState } from 'preact/hooks';
import { Parca } from './parcalar.jsx';
import { belge } from '../motor/belge.js';

const SIRA = { uygunsuz: 0, uyari: 1, uygun: 2, bilgi: 3 };
export const karsilas = karsilasMetni;
export const DenetimSatir = ({ x }) => {
  const ic = [x.deger != null && x.metin, x.hesap, x.not].filter(Boolean), o = x.oran != null && isFinite(x.oran) ? x.oran : null;
  const g = <><DurumSim d={x.durum} /><span class="dna">{x.ad}<small>{x.madde}</small></span><span class="dnd">{karsilas(x) || ''}{o != null && <i class="oc" title={`Kullanım %${tr(o * 100, 0)}`}><b style={{ width: Math.min(100, o * 100) + '%' }} /></i>}</span></>;
  if (x.deger == null) return <li class={'dn ' + x.durum}><div class="dns">{g}</div><p>{x.metin}</p>{x.hesap && <p class="soluk">{x.hesap}</p>}{x.not && <p class="soluk">{x.not}</p>}</li>;
  return <li class={'dn ' + x.durum}>{ic.length ? <details open={x.durum === 'uygunsuz'}><summary class="dns">{g}</summary>{ic.map((t, i) => <p key={i}>{t}</p>)}</details> : <div class="dns">{g}</div>}</li>;
};
export function DenetimListe({ h }) {
  const s = h.sonuc, sr = h.liste.map((x, i) => [x, i]).sort((a, b) => SIRA[a[0].durum] - SIRA[b[0].durum] || a[1] - b[1]).map(a => a[0]);
  return <section class="panel dnk"><header><h2>Denetimler</h2><Durum rozet d={s.sonuc} yazi={ozetYazi(s)} /></header>
    {h.hata ? <><p>{h.hata}</p></> : <ul>{sr.map((x, i) => <DenetimSatir key={x.madde + x.ad + i} x={x} />)}</ul>}</section>;
}
const Bilgi = ({ l }) => <dl class="bl">{l.filter(x => x && x[1] != null).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;

const YukYok = () => <p class="soluk">Yük birleşimi girilince noktalar ve kullanım oranı burada çıkar.</p>;
function KolonKap({ k, h, yuk, rapor, sm }) {
  const en = k.enKotu, y0 = en && Math.abs(k.enKotu.z) > Math.abs(k.enKotu.x) ? 'h' : 'b', [y, setY] = useState(null), yn = y || y0, sn = h.liste.find(x => x.kim === 'N' || (/7\.3\.1\.2|7\.7\.1/.test(x.madde) && x.birim === 'kN')), snr = sn && (sn.lim ?? sn.sinir);
  const Mad = y => k.yonler ? (y === 'b' ? 'Mx' : 'My') : 'M' + y, E = ({ y }) => <Etkilesim yuk={yuk} ad={Mad(y)} egri={k.egri[y]} noktalar={k.noktalar.map(n => ({ ad: n.ad, N: n.N, M: y === 'b' ? n.Mb : n.Mh, disi: en.oran > 1 && n.ad === en.ad }))} enKotu={en && en.ad} sinir={snr} />;
  return <>{rapor ? <div class="rik"><E y="b" /><E y="h" /></div> : <><div class="ara1"><Parca ad="Eğilme doğrultusu" v={yn} l={[['b', k.yonler ? k.yonler[0] : 'b yönü'], ['h', k.yonler ? k.yonler[1] : 'h yönü']]} onV={setY} /></div>
    <Etkilesim yuk={yuk} ad={Mad(yn)} egri={k.egri[yn]} noktalar={k.noktalar.map(n => ({ ad: n.ad, N: n.N, M: yn === 'b' ? n.Mb : n.Mh, disi: en.oran > 1 && n.ad === en.ad }))} enKotu={en && en.ad} sinir={snr} /></>}
    {!en && <YukYok />}<Bilgi l={[en && ['En elverişsiz', en.ad], en && ['İki eksenli kullanım', yuzde(tr(en.oran * 100, 0))], ['ρ', yuzde(tr(k.ro, 2))], ...(k.kesme || []).map(v => [`${sm.Ve} / ${sm.Vr}, ${v.yon} yönü`, `${tr(v.Ve, 0)} / ${tr(v.Vr, 0)} kN`])]} /></>;
}
export function Kapasite({ el, h, ayar, yuk = 330, rapor }) {
  const k = h.kapasite; if (!k) return null; let ic, ad = 'Dayanım'; const sm = belge(ayar).sem, Or = p => <Oranlar ist={sm.Md} day={sm.Mr} {...p} />;
  if (k.genel) { const T = { V: [sm.Ve, sm.Vr], M: [sm.Md, sm.Mr], A: ['Gerekli', 'Mevcut'] }, l = k.genel.filter(t => t.satir.length); ad = k.ad || ad; ic = <>{l.map((t, i) => <Oranlar key={i} satir={t.satir} birim={t.birim} ist={T[t.tur][0]} day={T[t.tur][1]} donati={t.tur === 'A'} />)}<Bilgi l={k.bilgi || []} /></>; }
  else if (el.tip === 'kolon' || el.tip === 'kperde') { ad = 'Eksenel kuvvet ve moment'; ic = <KolonKap k={k} h={h} yuk={yuk} rapor={rapor} sm={sm} />; }
  else if (el.tip === 'perde') { const en = k.enKotu; ad = 'Eksenel kuvvet ve moment'; ic = <><Etkilesim yuk={yuk} egri={k.egri.b} noktalar={k.noktalar.map(n => ({ ad: n.ad, N: n.N, M: n.Mb, disi: en.oran > 1 && n.ad === en.ad }))} enKotu={en && en.ad} />{en ? <Bilgi l={[['En elverişsiz', en.ad], ['Kullanım', yuzde(tr(en.oran * 100, 0))], k.Vr && [`${sm.Ve} / ${sm.Vr}`, `${tr(k.Ve, 0)} / ${tr(k.Vr, 0)} kN`]]} /> : <YukYok />}</>; }
  else if (el.tip === 'kiris') { ad = 'Moment dayanımı'; const g = el.g, s = (a, Md, r) => ({ ad: a, Md: +Md || 0, Mr: r.Mr }); ic = <><Or satir={[s('Sol mesnet, üst', g.Msol, k.solN), s('Sol mesnet, alt', g.Msolp, k.solP), s('Açıklık, alt', g.Mac, k.acP), s('Sağ mesnet, üst', g.Msag, k.sagN), s('Sağ mesnet, alt', g.Msagp, k.sagP)]} /><Bilgi l={[[`Tasarım kesmesi ${sm.Ve}`, tr(k.Ve, 0) + ' kN'], ['Etkili tabla', tr(k.tablaB, 0) + ' cm']]} /></>; }
  else if (el.tip === 'doseme') { ad = 'Moment dayanımı, 1 m şerit'; const m = k.momentler; ic = <><Or satir={k.satir} birim="kNm/m" /><Bilgi l={[['Çalışma biçimi', m.tek ? 'Tek doğrultuda' : 'İki doğrultuda, m = ' + tr(m.m, 2)], ['Tasarım yükü', tr(m.pd, 1) + ' kN/m²'], m.sinir && ['Kenar durumu', m.sinir]]} /></>; }
  else if (el.tip === 'radye') { if (!k.satir.length && !k.kolon.length) return null; ic = <>{k.satir.length > 0 && <Or satir={k.satir} birim="kNm/m" />}{k.kolon.length > 0 && <><h3>Zımbalama</h3><Oranlar satir={k.kolon.map(c => ({ ad: c.ad, Md: c.V, Mr: c.Vpr, ist: sm.Vp, day: sm.Vpr }))} birim="kN" /><Oranlar satir={k.kolon.map(c => ({ ad: c.ad + ', gerilme', Md: c.tau * 1e3, Mr: c.fctd * 1e3, ist: sm.gV, day: sm.gR }))} birim="kPa" /></>}</>; }
  else if (el.tip === 'temel') { if (!k.enKotu) return null; const e = k.enKotu, B = ({ s }) => <tr><td>{s.ad}</td><td class="s">{tr(s.qmax, 0)}</td><td class="s">{tr(s.qmin, 0)}</td><td class="s">%{tr(s.temas * 100, 0)}</td></tr>;
    ad = 'Taban basıncı ve dayanım'; ic = <>{e.q.t.qmax > 0 && <Oranlar satir={[{ ad: 'Taban basıncı', Md: e.q.q ?? e.q.t.qmax, Mr: +el.g.qt, ist: sm.qo, day: sm.qt }]} birim="kPa" />}<Or satir={[{ ad: 'Eğilme, x', Md: e.Mx.M, Mr: e.Mx.r }, { ad: 'Eğilme, y', Md: e.My.M, Mr: e.My.r }]} /><Oranlar satir={[{ ad: 'Kesme, x', Md: e.Vx.V, Mr: e.Vx.r }, { ad: 'Kesme, y', Md: e.Vy.V, Mr: e.Vy.r }, e.Z && { ad: 'Zımbalama', Md: e.Z.V, Mr: e.Z.r }, e.K && { ad: 'Kayma', Md: e.K.V, Mr: e.K.r }].filter(Boolean).map(x => ({ ...x, ist: 'İstem', day: 'Dayanım' }))} birim="kN" /><table><thead><tr><th>Birleşim</th><th class="s">qmax (kPa)</th><th class="s">qmin</th><th class="s">Temas</th></tr></thead><tbody>{k.satir.map(s => <B key={s.ad} s={s} />)}</tbody></table></>; }
  else if (el.tip === 'bagkirisi') ic = k.Nb > 0 && <Oranlar satir={[{ ad: 'Eksenel basınç', Md: k.Nb, Mr: k.Nr, ist: sm.Nd, day: sm.Nr }]} birim="kN" />;
  else if (el.tip === 'dugum') { ad = 'Birleşim dayanımı'; const g = k.gk, y = Math.max(g?.y1 || 0, g?.y2 || 0); ic = <>{g && <Oranlar satir={[{ ad: `${tr(g.kat ?? 1.2, 1)} × kirişler`, Md: (g.kat ?? 1.2) * y, Mr: g.kM, ist: `${tr(g.kat ?? 1.2, 1)}·Σ${sm.Mr}, kiriş`, day: `Σ${sm.Mr}, kolon` }]} />}{k.dk && <Oranlar satir={[{ ad: 'Birleşim kesmesi', Md: k.dk.Ve, Mr: k.dk.Vr, ist: sm.Ve, day: sm.Vr }]} birim="kN" />}{k.dk && <Bilgi l={[['Etkili genişlik bj', tr(k.dk.bj, 0) + ' cm']]} />}</>; }
  return ic && <section class="panel kpk"><h2>{ad}</h2>{ic}</section>;
}
