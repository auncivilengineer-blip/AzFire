/* Dil: sayfa açılırken bir kez seçilir. Sıra: adresteki ?lang=en, son seçim, tarayıcının dili.
   Metinler kaynakta Türkçe yazılır; İngilizcesi dil/en/*.json sözlüğünden derlemede eklenir (arac/dil.mjs). */
const AD = 'azfire:dil', var2 = d => d === 'tr' || d === 'en';
const sec = () => {
  if (typeof document === 'undefined') return globalThis.process?.env?.AZ_DIL === 'en' || globalThis.name === 'az-en' ? 'en' : 'tr'; // iş parçacığına dil adıyla verilir
  try { const q = new URLSearchParams(location.search), d = (q.get('lang') || q.get('dil') || '').slice(0, 2).toLowerCase(); if (var2(d)) { localStorage.setItem(AD, d); return d; } } catch { /* saklama kapalı olabilir */ }
  try { const d = localStorage.getItem(AD); if (var2(d)) return d; } catch { /* saklama kapalı olabilir */ }
  return /^tr\b/i.test(navigator.language || 'tr') ? 'tr' : 'en';
};
export const DIL = sec(), EN = DIL === 'en', YEREL = EN ? 'en-US' : 'tr-TR';
if (EN && typeof document !== 'undefined') {
  document.documentElement.lang = 'en'; document.title = 'AzFire reinforced concrete workshop';
  document.querySelector('meta[name=description]')?.setAttribute('content', 'Checks reinforced concrete members to ACI 318-19, Eurocode 2 and 8 or TBDY 2018, draws the reinforcement in 3D, and produces the bar schedule and a low-waste cutting plan.');
}

/* Sayfa o dilde yeniden açılır; adresteki dil kalıcı seçimin önüne geçmesin diye silinir */
export function dilSec(d) {
  try { localStorage.setItem(AD, d); } catch { /* saklama kapalıysa adresten taşınır */ }
  const u = new URL(location.href); u.searchParams.delete('dil'); u.searchParams.delete('lang');
  try { if (localStorage.getItem(AD) !== d) u.searchParams.set('lang', d); } catch { u.searchParams.set('lang', d); }
  if (u.href === location.href || u.href.split('#')[0] === location.href.split('#')[0]) location.reload(); else location.replace(u.href);
}

/* Çeviri derleyicisinin çağırdığı iki işlev: {0}, {1}… yerlerine değer koyar; ikincisi JSX parçaları için dizi döndürür.
   {0|s}: İngilizce çoğul eki; 0. değer 1 ise boş, değilse "s" */
const YER = /\{(\d+)(?:\|([^}]*))?\}/, ic = v => v && typeof v === 'object' ? ic(Array.isArray(v) ? v[0] : v.props?.children) : String(v), cogul = (v, e) => ic(v) === '1' ? '' : e;
export const doldur = (s, ...a) => s.replace(new RegExp(YER, 'g'), (_, i, e) => e === undefined ? a[i] : cogul(a[i], e));
const bol = new Map();
export const dizi = (s, ...a) => { let p = bol.get(s); if (!p) bol.set(s, p = s.split(YER)); return p.map((x, i) => i % 3 === 0 ? x : i % 3 === 1 ? (p[i + 1] === undefined ? a[x] : cogul(a[x], p[i + 1])) : null); };

export const kucuk = s => s.toLocaleLowerCase(DIL), buyuk = s => s.toLocaleUpperCase(DIL), ilkBuyuk = s => s ? buyuk(s[0]) + s.slice(1) : s;
export const tarih = (d = new Date()) => EN ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : d.toLocaleDateString('tr-TR');
/* Kutuda gösterilen sayı: gruplama yok, yalnız ondalık ayırıcı dile göre */
export const ondalik = s => EN ? s : s.replace('.', ',');
/* Yüzde işareti Türkçede önde, İngilizcede arkada */
export const yuzde = s => EN ? s + '%' : '%' + s, binde = s => EN ? s + '‰' : '‰' + s;
/* "adet" aynı zamanda sütun adı olduğu için sözlükte değil, burada */
export const ADET = EN ? 'pcs' : 'adet';
