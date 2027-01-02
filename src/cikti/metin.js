import { tr } from '../motor/bicim.js';
const hane = (a, b) => { const m = Math.max(Math.abs(a), Math.abs(b)); return m >= 100 ? 0 : m >= 10 ? 1 : m >= 1 ? 2 : m >= .01 ? 4 : 5; };
export function karsilasMetni(x) {
  if (x.deger == null) return null; const kal = x.durum === 'uygunsuz' || x.yon === '<'; let h = hane(x.deger, x.sinir);
  while (kal && h < 5 && tr(x.deger, h) === tr(x.sinir, h)) h++; // sağlanmayan satırda iki sayı yuvarlanınca eşit görünmesin
  return `${tr(x.deger, h)} ${x.yon} ${tr(x.sinir, h)}${x.birim ? ' ' + x.birim : ''}`;
}
