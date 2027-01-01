/* Kesim planı: iş parçacığında çözülür, girdi değişmedikçe yeniden hesaplanmaz. İşçi açılamazsa aynı hesap sayfada yapılır. */
import { useReducer, useEffect } from 'preact/hooks';
import Isci from './isci.js?worker&inline';
import { isPaketi, paketCoz } from '../motor/cekirdek.js';
import { acikPozlar } from '../motor/eleman.js';
import { hesap, proje, UI } from './depo.js';

let isci = null, no = 0, anahtar = '', acik = [], plan = { bitti: true, sonuc: [], toplam: 0 };
const dinle = new Set(), bekle = [], haber = () => { dinle.forEach(f => f()); if (plan.bitti) bekle.splice(0).forEach(f => f(plan)); };
const kapat = () => { isci?.terminate(); isci = null; };
const koy = (n, i, s) => { if (n !== no) return; const l = [...plan.ham]; l[i] = s; const sonuc = l.filter(Boolean); plan = { ...plan, ham: l, sonuc, bitti: sonuc.length === plan.toplam }; if (plan.bitti) kapat(); haber(); };
function sayfada(n, l) { let i = plan.ham.findIndex(x => !x); const f = () => { if (n !== no || i < 0 || i >= l.length) return; let s; try { s = paketCoz(l[i], 1200); } catch (h) { s = { ...l[i], plan: null, hata: String(h?.message || h) }; } koy(n, i++, s); setTimeout(f); }; setTimeout(f); }
export function planIste() {
  const P = hesap(), D = proje(), a = acikPozlar(P, new Set(UI.haric)), l = isPaketi(a, P.ayar, D.stok), k = JSON.stringify(l);
  acik = a; if (k === anahtar) return plan;
  anahtar = k; const n = ++no; kapat(); plan = { bitti: !l.length, sonuc: [], ham: Array(l.length).fill(null), toplam: l.length };
  if (!l.length) { queueMicrotask(haber); return plan; }
  try { isci = new Isci(); let ses = false; isci.onmessage = e => { ses = true; koy(e.data.no, e.data.i, e.data.s); }; isci.onerror = e => { e.preventDefault?.(); if (n === no) { kapat(); sayfada(n, l); } }; isci.postMessage({ no: n, l }); setTimeout(() => { if (!ses && n === no && !plan.bitti && isci) { kapat(); sayfada(n, l); } }, 6000); }
  catch { sayfada(n, l); }
  return plan;
}
export const planAcik = () => acik;
export const planHazir = () => new Promise(r => { planIste(); plan.bitti ? r(plan) : bekle.push(r); });
export function usePlan() { const [, t] = useReducer(x => x + 1, 0); useEffect(() => { dinle.add(t); return () => dinle.delete(t); }, []); return planIste(); }
