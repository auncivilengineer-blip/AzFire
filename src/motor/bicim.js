/* Sayı biçimleri: ondalık ayırıcı dile göre, gereksiz sıfır yok. */
import { YEREL } from '../dil.js';
const nf = new Map();
export function tr(x, n = 1, sabit = false) {
  if (x == null || !isFinite(x)) return '–';
  const k = n + (sabit ? 's' : '');
  if (!nf.has(k)) nf.set(k, new Intl.NumberFormat(YEREL, { maximumFractionDigits: n, minimumFractionDigits: sabit ? n : 0 }));
  const s = nf.get(k).format(x);
  return s === '-0' ? '0' : s;
}
export const n0 = v => { const x = +v; return isFinite(x) ? x : 0; };

/* Denetim satırı üreticileri. durum: 'uygun' | 'uygunsuz' | 'uyari' | 'bilgi' */
const TOL = 1e-6;
export function enAz(madde, ad, deger, sinir, birim = '', ek = {}) {
  const ok = deger >= sinir - Math.max(TOL, Math.abs(sinir) * 1e-6);
  return { madde, ad, deger, sinir, birim, yon: '≥', durum: ok ? 'uygun' : 'uygunsuz', ...ek };
}
export function enCok(madde, ad, deger, sinir, birim = '', ek = {}) {
  const ok = deger <= sinir + Math.max(TOL, Math.abs(sinir) * 1e-6);
  return { madde, ad, deger, sinir, birim, yon: '≤', durum: ok ? 'uygun' : 'uygunsuz', ...ek };
}
// Dayanım denetimi: oran = istem / dayanım
export function dayanim(madde, ad, istem, kapasite, birim = '', ek = {}) {
  const oran = kapasite > 0 ? istem / kapasite : Infinity;
  return { madde, ad, deger: istem, sinir: kapasite, birim, yon: '≤', oran, durum: oran <= 1 + TOL ? 'uygun' : 'uygunsuz', ...ek };
}
export const sart = (madde, ad, ok, metin, ek = {}) => ({ madde, ad, metin, durum: ok ? 'uygun' : 'uygunsuz', ...ek });
export const uyari = (madde, ad, metin, ek = {}) => ({ madde, ad, metin, durum: 'uyari', ...ek });
export const bilgi = (madde, ad, metin, ek = {}) => ({ madde, ad, metin, durum: 'bilgi', ...ek });

/* Veri girilmediği için yapılamayan denetim: eleman 'uygun' görünmesin diye uyarı sayılır */
export const eksik = (madde, ad, metin, ek = {}) => ({ madde, ad, metin, durum: 'uyari', eksik: true, ...ek });

export function denetimOzeti(liste) {
  const o = { uygun: 0, uygunsuz: 0, uyari: 0, bilgi: 0, eksik: 0 };
  for (const x of liste) { o[x.durum]++; if (x.eksik) o.eksik++; }
  o.sonuc = o.uygunsuz ? 'uygunsuz' : o.uyari ? 'uyari' : 'uygun';
  return o;
}
export const ozetYazi = s => s.uygunsuz ? `${s.uygunsuz} madde sağlanmıyor` : s.eksik ? 'Veri eksik, denetim tamamlanmadı' : s.uyari ? `Uygun, ${s.uyari} uyarı var` : `${s.uygun} madde uygun`;
export const ozetKisa = s => s.uygunsuz ? `${s.uygunsuz} sağlanmıyor` : s.eksik ? 'Veri eksik' : undefined;
/* Adı silinmiş yük satırları da raporda ayırt edilir */
export const adli = l => (l || []).map((y, i) => y.ad ? y : { ...y, ad: `Satır ${i + 1}` });
