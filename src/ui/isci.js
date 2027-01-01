import { paketCoz } from '../motor/cekirdek.js';
onmessage = e => { const { no, l } = e.data; l.forEach((r, i) => { let s; try { s = paketCoz(r, 2500); } catch (h) { s = { ...r, plan: null, hata: String(h && h.message || h) }; } postMessage({ no, i, s }); }); };
