/* Binanın yük durumları ve elemanlarındaki kuvvetler: ekranda ve raporda ortak adlar */
import { oku } from '../motor/tasiyici/analiz.js';
import { TIPAD } from '../motor/tasiyici/veri.js';
import { tr } from '../motor/bicim.js';

const HAL = { 'G+Q': 'Düşey yük, G + Q', G: 'Sabit yük G', Q: 'Hareketli yük Q', S: 'Kar S', Wx: 'Rüzgâr, X yönü', Wy: 'Rüzgâr, Y yönü', Ex: 'Deprem, X yönü', 'Ex+': 'Deprem X, +%5 dışmerkezlik', 'Ex-': 'Deprem X, −%5 dışmerkezlik', Ey: 'Deprem, Y yönü', 'Ey+': 'Deprem Y, +%5 dışmerkezlik', 'Ey-': 'Deprem Y, −%5 dışmerkezlik' };
export const halAd = h => HAL[h] || h;
/* Gösterilecek durumlar. G*, Q*: deprem birleşimlerinin etkin rijitlikli çözümü, ekranda ayrıca gösterilmez */
export const haller = (s, yerli) => Object.keys(HAL).filter(h => h === 'G+Q' ? s.hal.Q || s.hal.S : s.hal[h] && (!yerli || s.yer[h]));
/* Yük durumunun vektörü; “G+Q” düşey yüklerin toplamıdır */
export function durumVek(s, ad) {
  if (ad !== 'G+Q') return { v: s.hal[ad]?.v, yer: s.yer[ad], sp: s.hal[ad]?.sp };
  const l = ['G', 'Q', 'S'].filter(t => s.hal[t]), top = a => a.slice(1).reduce((x, y) => { y.forEach((q, i) => { x[i] += q; }); return x; }, Float64Array.from(a[0])); return { v: top(l.map(t => s.hal[t].v)), yer: top(l.map(t => s.yer[t])) };
}
export const sayiK = x => tr(x, Math.abs(x) < 99.95 ? 1 : 0);
/* Elemanın bir yük durumundaki uç kuvvetleri, binanın X ve Y doğrultularında: [[başlık, değer, grup]] */
export const KUVVET_BAS = {
  kolon: [['N (kN)', ''], ['V (kN)', 'X yönünde'], ['M alt (kNm)', 'X yönünde'], ['M üst (kNm)', 'X yönünde'], ['V (kN)', 'Y yönünde'], ['M alt (kNm)', 'Y yönünde'], ['M üst (kNm)', 'Y yönünde']],
  perde: [['N (kN)', ''], ['V (kN)', ''], ['M alt (kNm)', ''], ['M üst (kNm)', '']],
  kiris: [['M sol (kNm)', ''], ['M açıklık (kNm)', ''], ['M sağ (kNm)', ''], ['V sol (kN)', ''], ['V sağ (kN)', ''], ['T (kNm)', '']]
};
export function elKuvvet(s, v, tip, k, e) {
  const q = s.Dz[tip]?.find(x => x.k === k && x.no === e.no); if (!q || !v) return null;
  if (tip === 'kolon') { const { a, u } = oku.kolon(v, q), X = e.don ? ['Va', 'Ma'] : ['Vb', 'Mb'], Y = e.don ? ['Vb', 'Mb'] : ['Va', 'Ma']; return [a.N, a[X[0]], a[X[1]], u[X[1]], a[Y[0]], a[Y[1]], u[Y[1]]]; }
  if (tip === 'perde') { const { a, u } = oku.perde(v, q); return [a.N, a.V, a.M, u.M]; }
  const l = oku.kiris(v, q), ic = l.slice(1, -1), en = ic.length ? ic.reduce((a, b) => Math.abs(b.M) > Math.abs(a.M) && b.M * (a.M || 1) > 0 || b.M > a.M && a.M <= 0 ? b : a) : l[0]; return [l[0].M, en.M, l.at(-1).M, l[0].V, l.at(-1).V, l.reduce((a, b) => Math.abs(b.T) > Math.abs(a) ? b.T : a, 0)];
}
/* Sayılı kısa yazılar */
export const TIP_SAY = { kolon: n => `${n} kolon`, perde: n => `${n} perde`, kiris: n => `${n} kiriş`, doseme: n => `${n} döşeme` };
export const DURUM_SAY = { uygun: n => `${n} eleman uygun`, uyari: n => `${n} eleman dikkat`, uygunsuz: n => `${n} eleman uygun değil`, bilgi: n => `${n} eleman eksik veri` };
export const DURUM_YAZI = { uygun: a => `${a}: uygun`, uyari: a => `${a}: dikkat`, uygunsuz: a => `${a}: uygun değil`, bilgi: a => `${a}: eksik veri` };
export const elAd = (tip, e) => `${TIPAD[tip]} ${e.p}`;
