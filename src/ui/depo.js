/* Uygulamanın durumu: proje, geri alma, saklama. Proje nesnesi değişmez; her değişiklik yeni nesne üretir. */
import { DIL, EN } from '../dil.js';
import { useReducer, useEffect } from 'preact/hooks';
import { bos, yukle, ornek } from '../motor/proje.js';
import { bina } from '../motor/bina.js';
import { projeHesap, TIP, yeniG } from '../motor/eleman.js';
import { hatAyir } from '../motor/hat.js';
import { kod, KOD_AYAR, SUNEKLIK, ILK_SUNEKLIK } from '../motor/kural.js';

const AD = 'azfire:v2', ESKI = 'azfire:v1', UIAD = 'azfire:ui';
const oku = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const yaz = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/* İlk açılışta önerilen yönetmelik: Türkçede TBDY 2018, İngilizcede tarayıcının bölgesine göre ACI ya da Eurocode */
const ILK_KOD = !EN ? 'tr' : /^(en-(GB|IE|MT|CY|SG|MY)|de|fr|it|es-ES|es$|pt-PT|nl|pl|ro|bg|cs|sk|hu|sl|hr|el|da|sv|nb|nn|no|fi|et|lv|lt)\b/i.test(navigator.language || '') ? 'ec' : 'aci';
/* ornekMi: '' kullanıcının projesi, 'ornek' ya da 'bina' dokunulmamış örnek */
let D, ornekMi = '', gec = [], gel = [], P = null, Pd = null, sonIs = '', sonT = 0, bekle = 0, kayitli = true;
export const UI = { el: '', sekme: '3b', renk: 'rol', beton: 18, haric: [], ...(oku(UIAD) || {}) };
const dinle = new Set(), haber = () => dinle.forEach(f => f());

(function basla() {
  const k = oku(AD), e = k ? null : oku(ESKI);
  try { if (k) { D = yukle(k.d || k); ornekMi = k.ornek === true ? (D.elemanlar.length > 30 ? 'bina' : 'ornek') : k.ornek || ''; if (ornekMi && (k.dil || 'tr') !== DIL) D = ornekMi === 'bina' ? bina() : ornek(kod(D.ayar)); } else if (e && (e.pozlar || (e.d && e.d.pozlar))) D = yukle(e.pozlar ? e : e.d); } catch { D = null; }
  if (!D) { D = ornek(ILK_KOD); ornekMi = 'ornek'; }
})();
const sakla = () => { clearTimeout(bekle); bekle = 0; kayitli = yaz(AD, { d: D, ornek: ornekMi, dil: DIL }); };
addEventListener('pagehide', () => bekle && sakla()); addEventListener('visibilitychange', () => document.hidden && bekle && sakla());

/* is: aynı alana art arda yazılanlar tek geri alma adımı olur */
export function degistir(f, is = '') {
  const y = typeof f === 'function' ? f(D) : f; if (!y || y === D) return;
  const t = Date.now(); if (!is || is !== sonIs || t - sonT > 1500) { gec.push(D); if (gec.length > 100) gec.shift(); }
  sonIs = is; sonT = t; gel = []; D = y; ornekMi = ''; clearTimeout(bekle); bekle = setTimeout(sakla, 300); haber();
}
const gez = (a, b) => { if (!a.length) return; b.push(D); D = a.pop(); sonIs = ''; clearTimeout(bekle); bekle = setTimeout(sakla, 300); haber(); };
export const geriAl = () => gez(gec, gel), yinele = () => gez(gel, gec);
export function projeAc(y, ornekse = '') { gec.push(D); gel = []; D = y; sonIs = ''; ornekMi = ornekse; UI.el = ''; UI.haric = []; sakla(); yaz(UIAD, UI); haber(); }
const secK = k => KOD_AYAR[k] ? k : kod(D.ayar);
export const yeniProje = k => projeAc(bos(secK(k))), ornekAc = k => projeAc(ornek(secK(k)), 'ornek'), binaAc = () => projeAc(bina(), 'bina');
export function ui(o) { Object.assign(UI, o); yaz(UIAD, UI); haber(); }

export const proje = () => D;
export const hesap = () => { if (Pd !== D) { P = projeHesap(D); Pd = D; } return P; };
export function kullan() {
  const [, t] = useReducer(x => x + 1, 0);
  useEffect(() => { dinle.add(t); return () => dinle.delete(t); }, []);
  return { D, UI, ornek: ornekMi, geri: gec.length, ileri: gel.length, kayitli, get P() { return hesap(); } };
}

/* Yönetmelik değişince örnek proje o yönetmeliğin örneğiyle değişir; kullanıcının projesinde ölçüler kalır, malzeme ve katsayılar değişir */
export function kodSec(k) {
  if (!KOD_AYAR[k] || k === kod(D.ayar)) return; if (ornekMi) return ornekAc(k);
  degistir(D => ({ ...D, ayar: { ...D.ayar, ...KOD_AYAR[k], yonetmelik: k, suneklik: D.elemanlar.length && SUNEKLIK[k].some(s => s[0] === D.ayar.suneklik) ? D.ayar.suneklik : ILK_SUNEKLIK[k] } }));
}
/* Sık yapılan değişiklikler */
export const ayarla = (k, v) => degistir(D => ({ ...D, ayar: { ...D.ayar, [k]: v } }), 'ayar.' + k);
export const depremAyarla = (k, v) => degistir(D => ({ ...D, deprem: { ...D.deprem, [k]: v } }), 'dep.' + k);
export const elDegis = (id, o, is) => degistir(D => ({ ...D, elemanlar: D.elemanlar.map(e => e.id === id ? { ...e, ...o } : e) }), is || id + Object.keys(o));
export const gDegis = (id, k, v) => degistir(D => ({ ...D, elemanlar: D.elemanlar.map(e => e.id === id ? { ...e, g: { ...e.g, [k]: v } } : e) }), id + '.' + k);
const ad1 = (l, on) => { let n = 1; const v = l.map(e => (e.ad.match(/^([^\d]*)(\d+)$/) || [])).filter(m => m[1] === on).map(m => +m[2]); if (v.length) n = Math.max(...v) + 1; else n = on === 'T' || on === 'R' ? 1 : 101; return on + n; };
export function elEkle(tip) {
  const id = 'e' + D.sayac.el, ad = ad1(D.elemanlar, TIP[tip].on), ayni = [...D.elemanlar].reverse().find(e => e.tip === tip); let g = yeniG(tip, D.ayar);
  if (tip === 'dugum') { const b = t => D.elemanlar.find(e => e.tip === t)?.id || ''; g = { ...g, alt: b('kolon'), ust: D.elemanlar.filter(e => e.tip === 'kolon')[1]?.id || b('kolon'), sol: b('kiris'), sag: b('kiris') }; }
  degistir(D => ({ ...D, sayac: { ...D.sayac, el: D.sayac.el + 1 }, elemanlar: [...D.elemanlar, { id, tip, ad, imalat: ayni ? ayni.imalat : TIP[tip].imalat, benzer: 1, g }] })); ui({ el: id }); return id;
}
export function elKopya(id) {
  const e = D.elemanlar.find(x => x.id === id), y = 'e' + D.sayac.el, i = D.elemanlar.indexOf(e), on = (e.ad.match(/^[^\d]*/) || [''])[0]; const l = [...D.elemanlar]; l.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(e)), id: y, ad: /\d$/.test(e.ad) ? ad1(D.elemanlar, on) : e.ad + ' (2)' });
  degistir(D => ({ ...D, sayac: { ...D.sayac, el: D.sayac.el + 1 }, elemanlar: l })); ui({ el: y });
}
export function elSil(id) { const i = D.elemanlar.findIndex(e => e.id === id), l = D.elemanlar.filter(e => e.id !== id); degistir(D => ({ ...D, elemanlar: l, hatlar: hatAyir(D, id) })); ui({ el: (l[i] || l[i - 1] || {}).id || '' }); }
export const hatDegis = (id, f, is) => degistir(D => ({ ...D, hatlar: (D.hatlar || []).map(h => h.id === id ? { ...h, ...(typeof f === 'function' ? f(h) : f) } : h) }), is ? id + is : '');
export function hatEkle(h) { const n = Math.max(0, ...(D.hatlar || []).map(x => +x.id.slice(1) || 0)) + 1, id = 'h' + n; degistir(D => ({ ...D, hatlar: [...(D.hatlar || []), { ...h, id, ad: h.ad || 'KH' + n }] })); ui({ hat: id }); return id; }
export function pozEkle(liste) { degistir(D => { let n = D.sayac.id; const y = liste.map(p => ({ poz: '', imalat: '', not: '', cap: 12, sekil: 'DUZ', a: '', b: '', c: '', adet: '', benzer: 1, ...p, id: n++ })); return { ...D, sayac: { ...D.sayac, id: n }, pozlar: [...D.pozlar, ...y] }; }); }
export const pozDegis = (id, k, v) => degistir(D => ({ ...D, pozlar: D.pozlar.map(p => p.id === id ? { ...p, [k]: v } : p) }), 'p' + id + k);

/* Sayfa adresi: #elemanlar gibi */
export const SAYFALAR = ['tanitim', 'genel', 'elemanlar', 'bina', 'hat', 'deprem', 'donati', 'metraj', 'kesim', 'stok', 'rapor', 'yonetmelik', 'kilavuz', 'ayarlar'];
let sayfa = (() => { const h = location.hash.slice(1); return SAYFALAR.includes(h) ? h : UI.acildi ? 'genel' : 'tanitim'; })();
export const git = s => { if (s === sayfa) return; sayfa = s; if (s !== 'tanitim') { UI.acildi = true; yaz(UIAD, UI); } try { history.pushState(null, '', '#' + s); } catch { location.hash = s; } haber(); scrollTo(0, 0); };
addEventListener('popstate', () => { const h = location.hash.slice(1); if (SAYFALAR.includes(h) && h !== sayfa) { sayfa = h; haber(); } });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (SAYFALAR.includes(h) && h !== sayfa) { sayfa = h; haber(); scrollTo(0, 0); } });
export const nerede = () => sayfa;
