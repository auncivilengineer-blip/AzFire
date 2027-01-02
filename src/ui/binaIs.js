/* Üç boyutlu çözümün yönetimi: iş parçacığında çözülür, girdi değişmedikçe yeniden çözülmez, sonuç proje dosyasına yazılmaz.
   İşçi açılamazsa aynı hesap sayfada yapılır. */
import { useReducer, useEffect } from 'preact/hooks';
import Isci from './binaIsci.js?worker&inline';
import { EN } from '../dil.js';
import { binaCoz } from '../motor/tasiyici/analiz.js';
import { aktarimHazirla } from '../motor/tasiyici/aktar.js';
import { binaVar } from '../motor/tasiyici/veri.js';
import { oner } from '../motor/oner.js';
import { kod } from '../motor/kural.js';
import { projeHesap } from '../motor/eleman.js';
import { onerOz, onerAsama, onerBozulan } from './binaOner.js';
import { ORNEK_BINA } from '../motor/ornekBina.js';
import { ornekHesap } from '../motor/ornekler.js';
import { hazirKur, sistemUydur, KURULUS } from '../motor/tasiyici/kur.js';
import { bina } from '../motor/bina.js';
import { bos } from '../motor/proje.js';
import { proje, hesap } from './depo.js';

const yeniIsci = () => new Isci({ name: EN ? 'az-en' : 'az-tr' });
let isci = null, no = 0, z = 0, kn = [], ka = '', durum = { s: null, bek: false, ad: '', hata: '', ms: 0 }, sonS = null;
const dinle = new Set(), bekle = [], koy = o => { durum = { ...durum, ...o }; dinle.forEach(f => f()); if (!durum.bek) bekle.splice(0).forEach(f => f(durum.s)); };
/* Hesaba giren veri: proje adı, elemanların donatısı ya da çözümün kendi yazdığı deprem alanları değişince bina yeniden çözülmez */
function anahtar(D) {
  const l = [D.bina, D.ayar, D.deprem]; if (l.every((x, i) => x === kn[i])) return ka; const { proje: a, ...ay } = D.ayar, { ...dp } = D.deprem; for (const k of ['katlar', 'Tp', 'TpY', 'periyot', 'yontem', 'dbi', 'otS', 'otV', 'otVY', 'md', 'mdY', 'mt', 'mtY', 'mk', 'mkY', 'rk', ...(kod(D.ayar) === 'tr' ? ['aw', 'awY'] : kod(D.ayar) === 'ec' ? ['eAc'] : [])]) delete dp[k]; for (const k of Object.keys(ay)) if (typeof ay[k] === 'object') delete ay[k]; kn = l; return ka = JSON.stringify([D.bina, ay, dp]);
}
const sade = D => ({ ayar: D.ayar, deprem: D.deprem, bina: D.bina });
let acik = '';
function coz() {
  const D = proje(), n = ++no, t = performance.now(), bit = o => { if (n !== no) return; if (o.s) sonS = o.s; koy({ bek: false, ad: '', hata: '', ms: performance.now() - t, ...o }); }, sayfada = () => { if (n !== no) return; try { bit({ s: binaCoz(sade(D)) }); } catch (h) { bit({ s: null, hata: String(h?.message || h) }); } };
  if (isci?.dolu) { isci.terminate(); isci = null; } koy({ bek: true, ad: '' });
  try {
    isci ||= yeniIsci(); const w = isci; w.dolu = true; let ses = false;
    w.onmessage = e => { const m = e.data; if (m.no !== n) return; ses = true; if (m.ad) koy({ ad: m.ad }); if (m.s || m.hata) { w.dolu = false; m.s ? bit({ s: m.s }) : bit({ s: null, hata: m.hata }); } };
    w.onerror = e => { e.preventDefault?.(); if (isci === w) isci = null; w.terminate(); sayfada(); }; w.postMessage({ no: n, tur: 'coz', D: sade(D) });
    setTimeout(() => { if (!ses && n === no && durum.bek) { w.terminate(); if (isci === w) isci = null; sayfada(); } }, 6000);
  } catch { setTimeout(sayfada); }
}
/* gec: plan çizilirken her adımda çözüm başlatmamak için bekleme (ms) */
export function binaIste(gec = 0) {
  const D = proje(); if (!binaVar(D.bina)) { clearTimeout(z); no++; acik = ''; if (durum.s || durum.bek || durum.hata) queueMicrotask(() => koy({ s: null, bek: false, hata: '', ad: '' })); return durum; }
  const k = anahtar(D); if (k === acik) return durum; const ilk = !acik; acik = k; clearTimeout(z); durum = { ...durum, bek: true }; z = setTimeout(coz, ilk ? 0 : gec); return durum;
}
export const binaHazir = () => new Promise(r => { binaIste(0); durum.bek ? bekle.push(r) : r(durum.s); });
export function useBina() {
  const [, t] = useReducer(x => x + 1, 0); useEffect(() => { dinle.add(t); return () => dinle.delete(t); }, []); const d = binaIste(450);
  // Yeni çözüm gelene kadar eskisi solgun görünür
  return { ...d, s: d.bek ? sonS : d.s, eski: d.bek };
}
/* Yayımlanmış üç boyutlu örnekler: sayfa donmasın diye iş parçacığında, oturumda bir kez */
const tekIs = (m, sayfada) => new Promise((r, hata) => {
  const burada = () => { try { r(sayfada()); } catch (h) { hata(h); } };
  try { const w = yeniIsci(), son = f => { clearTimeout(t); w.terminate(); f(); }, t = setTimeout(() => son(burada), 20000); w.onmessage = e => { if (e.data.s) son(() => r(e.data.s)); else if (e.data.hata) son(burada); }; w.onerror = e => { e.preventDefault?.(); son(burada); }; w.postMessage({ no: 0, ...m }); } catch { setTimeout(burada); }
});
let orn = null; export const ornekBina = () => orn ||= tekIs({ tur: 'ornek' }, () => ORNEK_BINA.map(o => o.hesap())).then(l => ornekHesap(ORNEK_BINA.map((o, i) => ({ ...o, hesap: () => l[i] }))));
/* Tanıtım sayfasındaki bina: TBDY’de örnek bina, ötekilerde kenar aksları perdeli hazır bina */
const tnt = {}; export const tanitimBina = k => tnt[k] ||= (() => {
  const D = k === 'tr' ? bina() : bos(k); if (k !== 'tr') { D.bina = hazirKur({ ...KURULUS, kat: 6, perde: 'kenar' }, k); D.deprem = { ...D.deprem, ...sistemUydur(D.bina, D.deprem, D.ayar, k) }; } return tekIs({ tur: 'coz', D: sade(D) }, () => binaCoz(sade(D)));
})();
/* Aktarım listesi: aynı proje ve çözüm için bir kez kurulur */
let ak = [null, null, null]; export function aktarimListe(s, hepsi = false) { const D = proje(); if (ak[0] !== D || ak[1] !== s || ak[3] !== hepsi) ak = [D, s, aktarimHazirla(D, s, { hepsi }), hepsi]; return ak[2]; }

/* Toplu donatı önerisi: aşama aşama, birkaç iş parçacığında. ilerle({bit, top, ad}) · dönen: Map(id → öneri) */
async function topluOner(ids, { cap, adim, ilerle = () => {}, dur = () => false }) {
  const P = hesap(), D0 = proje(), D = { ayar: P.ayar, elemanlar: D0.elemanlar }, sec = new Set(ids), asama = onerAsama(D.elemanlar.filter(e => sec.has(e.id))), son = new Map(), o = { cap, adim, sure: 30000 }; let bit = 0, top = asama.reduce((t, a) => t + a.length, 0), l = D.elemanlar;
  const n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 1, top)), W = []; ilerle({ bit, top });
  try { for (let i = 0; i < n; i++) W.push(yeniIsci()); } catch { /* işçi yoksa sayfada sürer */ }
  const sor_ = (w, e) => new Promise((r, hata) => { w.onmessage = m => { const x = m.data; if (x.s) r(x.s); else if (x.hata) r({ hata: x.hata }); }; w.onerror = q => { q.preventDefault?.(); hata(new Error('isci')); }; w.postMessage({ tur: 'oner', id: e.id, o }); });
  const nefes = () => new Promise(r => setTimeout(r)), burada = async e => { try { return onerOz(await oner(l.find(x => x.id === e.id), D.ayar, l, { ...o, nefes, iptal: dur })); } catch (h) { return { hata: String(h?.message || h) }; } };
  const gozcu = setInterval(() => { if (dur()) W.forEach(w => { w.terminate(); w.birak?.(); }); }, 200);
  try {
    for (let t = 0; t < 6; t++) {
      const a = asama[t] || []; if (t) { const sira = new Set(asama.slice(t + 1).flat().map(e => e.id)), v = new Set(a.map(e => e.id)); if (son.size) for (const e of onerBozulan(P, projeHesap({ ...D0, elemanlar: l }), l, son)) if (!v.has(e.id) && !sira.has(e.id)) { a.push(e); top++; } } if (!a.length) continue;
      for (const w of W) w.postMessage({ tur: 'veri', D: { ayar: D.ayar, elemanlar: l } }); let i = 0;
      const kol = async w => { while (i < a.length && !dur()) { const e = a[i++]; let r; try { r = w ? await Promise.race([sor_(w, e), new Promise(b => { w.birak = () => b(null); })]) : await burada(e); } catch { w = null; r = await burada(e); } if (!r) return; if (r.g) { const y = son.get(e.id); son.set(e.id, !y && sec.has(e.id) ? r : { ...r, bozuldu: true, n: r.n + (y?.n || 0), once: y?.once || { ...r.once, d: P.H.get(e.id).sonuc.sonuc } }); } ilerle({ bit: ++bit, top, ad: e.ad }); } };
      await Promise.all(W.length ? W.map(kol) : [kol(null)]); if (dur()) break; l = l.map(e => son.has(e.id) ? { ...e, g: son.get(e.id).g } : e);
    }
  } finally { clearInterval(gozcu); W.forEach(w => w.terminate()); }
  return son;
}
/* Öneri sayfadan ayrılınca da sürer. son: Map; ilk: öneri başlarken elemanların hâli, o arada değişen elemana yazılmaz */
let tp = { cal: false, bit: 0, top: 0, ad: '', son: null, ilk: null, hata: '' }, tn = 0; const tdinle = new Set(), tkoy = o => { tp = { ...tp, ...o }; tdinle.forEach(f => f()); };
export async function topluBasla(ids, o) {
  const n = ++tn, ilk = new Map(proje().elemanlar.map(e => [e.id, e])); tkoy({ cal: true, bit: 0, top: ids.length, ad: '', son: null, ilk, hata: '' });
  try { const son = await topluOner(ids, { ...o, ilerle: q => n === tn && tkoy(q), dur: () => n !== tn }); if (n === tn) tkoy({ cal: false, son }); } catch (h) { if (n === tn) tkoy({ cal: false, hata: String(h?.message || h) }); }
}
export const topluBirak = () => { tn++; tkoy({ cal: false, son: null, hata: '' }); };
export function useToplu() { const [, t] = useReducer(x => x + 1, 0); useEffect(() => { tdinle.add(t); return () => tdinle.delete(t); }, []); return tp; }
