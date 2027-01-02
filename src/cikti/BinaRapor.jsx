/* Hesap raporunun üç boyutlu bina bölümü */
import { yuzde } from '../dil.js';
import { n0, tr } from '../motor/bicim.js';
import { SIMGE } from '../motor/sismik.js';
import { RIJIT, MADDE, TIPAD, YON } from '../motor/tasiyici/veri.js';
import { katta, pozSay, altPoz } from '../motor/tasiyici/plan.js';
import { BINA_SINIR } from '../motor/belge.js';
import { PlanResim } from '../ui/BinaPlan.jsx';
import { BinaIzo } from '../ui/BinaIzo.jsx';
import { binaSatirlari, KatTablosu, ModTablosu, TabanTablosu, Denge, ozetKart } from '../ui/BinaSonuc.jsx';

const TIPLER = ['kolon', 'perde', 'kiris', 'doseme'];
/* Planı aynı olan katlar tek resimle gösterilir */
export function planGrup(B) { const m = new Map(); B.kat.forEach((q, k) => { const s = TIPLER.map(t => B[t].filter(katta(k)).map(e => e.no).join()).join('|'); m.has(s) ? m.get(s).push(k) : m.set(s, [k]); }); return [...m.values()]; }
const katAd = (B, l) => l.length > 2 && l.at(-1) - l[0] === l.length - 1 ? `${B.kat[l[0]].ad} – ${B.kat[l.at(-1)].ad}` : l.map(k => B.kat[k].ad).join(', ');
const RUZ = { yok: 'Hesaba katılmadı', ts498: 'TS 498 Çizelge 5, C = 1,2' };
export function kabuller(s, D) {
  const { B } = s, a = B.ayar, K = s.kod, f = (k, ad) => `${ad} ${tr(n0(a[k]), 2)}`;
  return [['Taban', a.taban === 'mafsal' ? 'Kolonlar mafsallı, perdeler ankastre' : 'Ankastre'], ['Deprem hesabı', a.yontem === 'modal' ? 'Mod birleştirme, CQC' : 'Eşdeğer deprem yükü'], ['Ek dışmerkezlik', '±' + yuzde('5')], ['Betonarme birim ağırlığı', `${tr(n0(a.gama), 1)} kN/m³`],
    ['Çatı yükleri g / q / kar', `${tr(n0(a.cg), 2)} / ${tr(n0(a.cq), 2)} / ${tr(n0(a.cs), 2)} kN/m²`], ['Hareketli yük katılım katsayısı n', tr(n0(a.n), 2) + (K === 'ec' ? `, çatıda ${tr(n0(a.nc), 2)}` : '')], ['Rüzgâr', RUZ[a.ruz] || `X: ${tr(n0(a.rx), 2)}, Y: ${tr(n0(a.ry), 2)} kN/m²`], ['Kirişlerde tabla', a.tabla ? 'Rijitliğe katıldı' : 'Rijitliğe katılmadı'], ['Rijit birleşim payı', n0(a.rb) ? `${tr(n0(a.rb), 2)}; kolon-kiriş kesişiminin bu payı rijit` : '0; birleşimler esnek'],
    [`Etkin rijitlik, ${MADDE[K]}`, [f('kb', 'kolon eğilme'), f('bb', 'kiriş eğilme'), ...(B.perde.length ? [f('pe', 'perde eğilme'), f('pk', 'perde kesme')] : [])].join(', ') + (K === 'aci' ? '' : ' (yalnız depremli birleşimlerde)')]];
}
const Pozlar = ({ B }) => <table class="t2"><thead><tr><th>Poz</th><th>Tür</th><th class="s">Kesit (cm)</th><th class="s">Sabit yük g</th><th class="s">Hareketli yük q</th><th>Yük</th><th class="s">Planda</th></tr></thead><tbody>{TIPLER.flatMap(t => B.poz.filter(p => p.tip === t && (pozSay(B, t, p.ad) || altPoz(B, t, p.ad))).map(p => { const y = t === 'kiris' || t === 'doseme'; return <tr key={t + p.ad}><td><b>{p.ad}</b></td><td>{TIPAD[t]}</td><td class="s">{t === 'kolon' || t === 'kiris' ? `${tr(n0(p.b), 0)} × ${tr(n0(p.h), 0)}` : tr(n0(t === 'perde' ? p.b : p.h), 0)}</td><td class="s">{y && n0(p.g) ? tr(n0(p.g), 2) : ''}</td><td class="s">{y && n0(p.q) ? tr(n0(p.q), 2) : ''}</td><td>{!n0(p.g) && !n0(p.q) ? '' : t === 'kiris' ? 'kN/m, duvar' : t === 'doseme' ? <>kN/m², kaplama{p.yon !== 'iki' && <small>{YON.find(q => q[0] === p.yon)?.[1]}</small>}</> : ''}</td><td class="s">{altPoz(B, t, p.ad) ? `${altPoz(B, t, p.ad)[1]} grubu` : pozSay(B, t, p.ad)}</td></tr>; }))}</tbody></table>;

/* dn: denetim tablosu bileşeni; var_: başka bölümde basılan satırlar, burada yinelenmez */
export function BinaBolum({ s, D, Ust, Den, var_ = [] }) {
  const { B } = s, d = s.dep && !s.dep.hata ? s.dep : null, im = x => x.madde + '|' + x.ad + '|' + x.durum + '|' + (x.deger ?? x.metin), v = new Set(var_.map(im)), l = binaSatirlari(s).filter(x => !v.has(im(x))), gr = planGrup(B), sm = SIMGE[s.kod], md = s.mod.slice(0, 3);
  return <><div class="kagit rp"><Ust D={D} t="Üç boyutlu bina çözümü" />
    <p>Kolon ve kirişler eksenden eksene çubuk, perdeler kabuk elemanlarla modellendi. Uç kuvvetleri mesnet yüzünde okunur. Döşemeler kendi düzleminde rijit diyaframdır, düşey yükleri kiriş ve perdelere dağıtılır. Hesap doğrusal elastiktir.</p>
    <dl class="gir">{[...ozetKart(s).map(([a, b, c]) => [a, c ? `${b} ${c}` : b]), ...kabuller(s, D)].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
    <div class="bol ortala"><h3>Taşıyıcı sistem</h3><BinaIzo s={s} w={600} enY={400} /></div>
    {gr.map(g => <div class="bol" key={g[0]}><h3>{gr.length > 1 ? `Kat planı, ${katAd(B, g)}` : 'Kat planı, bütün katlar'}</h3><PlanResim B={B} k={g[0]} w={660} enY={gr.length > 2 ? 330 : 430} /></div>)}
    <div class="bol"><h3>Kesitler ve yükler</h3><Pozlar B={B} /></div></div>
    <div class="kagit rp"><Ust D={D} t="Üç boyutlu bina çözümü, sonuçlar" />
      {s.dep?.hata && <p>Deprem hesabı yapılamadı: {s.dep.hata}.</p>}{s.uyari.length > 0 && <div class="bol"><h3>Modelle ilgili uyarılar</h3><ul>{s.uyari.map(u => <li key={u}>{u}</li>)}</ul></div>}
      <div class="bol"><h3>Katlar</h3><KatTablosu s={s} />{d && <p class="soluk">{d.modal ? 'Kesmeler mod birleştirmeden' : 'Kuvvetler eşdeğer deprem yükünden'}, {sm.oran} ve {sm.eta} ±%5 dışmerkezlikli yüklemelerin en elverişsizinden.</p>}</div>
      <div class="bol"><h3>Titreşim modları</h3><div class="bmod">{md.map((m, i) => <figure key={i}><BinaIzo s={s} mod={i} w={205} enY={190} ad={`${i + 1}. mod şekli`} /><figcaption>{i + 1}. mod, T = {tr(m.T, 3)} s</figcaption></figure>)}</div><ModTablosu s={s} /></div>
      <div class="bol"><h3>Taban kuvvetleri, kN ve kNm</h3><p class="soluk">EX satırları X yönündeki, EY satırları Y yönündeki kesme ve momenttir. Kollu perdede kuvvetler grubun ağırlık merkezindedir. N basınçta artıdır.</p><TabanTablosu s={s} /><Denge s={s} /></div>
      {l.length > 0 && <><h3>Bina denetimleri</h3><Den l={l} /></>}
      <p class="soluk">Çözümün kapsamı dışında kalanlar: {BINA_SINIR[s.kod].join('; ')}.</p></div></>;
}
