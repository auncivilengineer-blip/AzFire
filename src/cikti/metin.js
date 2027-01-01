import { tr } from '../motor/bicim.js';
const hane = (a, b) => { const m = Math.max(Math.abs(a), Math.abs(b)); return m >= 100 ? 0 : m >= 10 ? 1 : m >= 1 ? 2 : m >= .01 ? 4 : 5; };
export const karsilasMetni = x => x.deger == null ? null : `${tr(x.deger, hane(x.deger, x.sinir))} ${x.yon} ${tr(x.sinir, hane(x.deger, x.sinir))}${x.birim ? ' ' + x.birim : ''}`;
