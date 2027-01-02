import { kucuk } from '../dil.js';
import { useState, useMemo } from 'preact/hooks';
import { kullan, git } from '../ui/depo.js';
import { usePlan, planAcik } from '../ui/plan.js';
import { proDeprem } from '../motor/sismik.js';
import { TIP } from '../motor/eleman.js';
import { Ikon, Acma } from '../ui/parcalar.jsx';
import { RaporBelge, yazdir, Foy, Bukum, Etiket } from '../cikti/baski.jsx';
import { excelVer } from '../ui/excelVer.js';
import { dxfVer } from '../ui/dxfVer.js';
import { binaVar } from '../motor/tasiyici/veri.js';
import { useBina } from '../ui/binaIs.js';

const BOL = [['bina', 'Üç boyutlu bina çözümü'], ['deprem', 'Deprem hesabı'], ['hat', 'Kiriş hatları'], ['girdi', 'Girilen değerler'], ['cizim', 'Kesit, boykesit, plan'], ['kapasite', 'Dayanım grafikleri'], ['denetim', 'Denetim satırları'], ['donati', 'Eleman donatısı'], ['metraj', 'Donatı metrajı'], ['kesim', 'Kesim planı']];
let son = { bina: true, deprem: true, hat: true, girdi: true, cizim: true, kapasite: true, denetim: true, donati: true, metraj: true, kesim: false, haric: [] };
export default function Rapor() {
  const { D, P } = kullan(), plan = usePlan(), b = useBina(), bv = binaVar(D.bina), [s, setS] = useState(son), koy = o => { son = { ...s, ...o }; setS(son); }, dep = useMemo(() => proDeprem(D), [D.deprem, D.ayar]);
  const belge = <RaporBelge D={D} P={P} dep={dep} sec={s} sonuc={plan.sonuc} bina={bv && !b.eski ? b.s : null} />, bekle = s.kesim && !plan.bitti || bv && s.bina && b.bek;
  if (!D.elemanlar.length && !P.pozlar.length && !bv) return <div class="bosluk"><h1>Rapora girecek bir şey yok</h1><p>Eleman ekleyince hesap raporu, çizimleri ve denetim satırlarıyla burada oluşur.</p><button class="ana" onClick={() => git('elemanlar')}>Elemanlara git</button></div>;
  return <><header class="sbas"><div><h1>Rapor</h1><p>Aşağıdaki sayfalar yazıcıda da aynı çıkar. PDF için yazdırma penceresinde “PDF olarak kaydet” seçin.</p></div><button class="ana" disabled={bekle} onClick={() => yazdir(belge, 'hesap-raporu')}><Ikon ad="yazdir" b={18} />Yazdır ya da PDF</button></header>
    <div class="rpl"><aside class="panel"><fieldset style="padding-top:0"><legend>Bölümler</legend>{BOL.filter(q => q[0] !== 'bina' || bv).map(([k, ad]) => <Acma key={k} v={s[k]} ad={ad} onV={v => koy({ [k]: v })} />)}</fieldset>
      {D.elemanlar.length > 0 && <fieldset><legend>Elemanlar</legend>{D.elemanlar.map(e => <Acma key={e.id} v={!s.haric.includes(e.id)} ad={<>{e.ad} <span class="soluk">{kucuk(TIP[e.tip].ad)}</span></>} onV={v => koy({ haric: v ? s.haric.filter(x => x !== e.id) : [...s.haric, e.id] })} />)}</fieldset>}
      <fieldset style="padding-bottom:0"><legend>Şantiye çıktıları</legend><div class="dosyaP"><button onClick={() => yazdir(<Bukum D={D} P={P} l={P.pozlar} />, 'bukum-listesi')}><Ikon ad="donati" />Büküm listesi</button><button disabled={!plan.bitti || !plan.toplam} onClick={() => yazdir(<Foy D={D} sonuc={plan.sonuc} />, 'kesim-foyu')}><Ikon ad="kesim" />Kesim föyü</button><button disabled={!plan.toplam} onClick={() => yazdir(<Etiket D={D} P={P} l={planAcik()} />, 'etiket')}><Ikon ad="stok" />Etiketler, 70 × 42,4 mm</button><button onClick={excelVer}><Ikon ad="indir" />Excel dosyası</button><button disabled={!D.elemanlar.length} onClick={() => dxfVer()}><Ikon ad="indir" />AutoCAD çizimleri (DXF)</button></div></fieldset></aside>
      <div class="masa" data-theme="light">{bv && s.bina && b.bek && <p class="soluk" role="status">Bina çözülüyor; sonuçları hazır olunca rapora eklenir.</p>}{belge}</div></div></>;
}
