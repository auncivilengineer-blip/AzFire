/* Bina taşıyıcı sistemi: proje dosyasındaki veri. Uzunluk ve koordinat m, kesit cm, yük kN/m² ve kN/m.
   Katlar alttan üste sıralıdır; k numaralı katın kiriş ve döşemesi o katın tavanındadır. a, u: elemanın ilk ve son katı */
import { EN } from '../../dil.js';
export const TIPAD = { kolon: 'Kolon', perde: 'Perde', kiris: 'Kiriş', doseme: 'Döşeme' };
export const YON = [['iki', 'İki doğrultuda, 45° kuralı'], ['x', 'Yalnız X doğrultusunda'], ['y', 'Yalnız Y doğrultusunda']];
export const KOLON = { no: 0, p: '', x: 0, y: 0, don: false, kx: 0, ky: 0, a: 0, u: 0 };
export const CIZGI = { no: 0, p: '', x1: 0, y1: 0, x2: 0, y2: 0, m1: false, m2: false, a: 0, u: 0 };
export const POZ = { ad: '', tip: 'kolon', b: 30, h: 50, g: 0, q: 0, yon: 'iki' };
export const KAT = { ad: '', h: 3, gd: '', gk: '', gs: '', cati: false };
export const BINA = {
  x: [{ ad: '', u: 0 }], y: [{ ad: '', u: 0 }], kat: [KAT], poz: [POZ], kolon: [KOLON], perde: [CIZGI], kiris: [CIZGI], doseme: [CIZGI],
  ayar: { gama: 25, cg: 1.5, cq: 1.5, cs: 0.75, n: 0.3, nc: 0.3, taban: 'ankastre', yontem: 'esdeger', tabla: false, ruz: 'yok', kb: 0.7, bb: 0.35, pe: 0.5, pk: 0.5, pd: 0.25, bj: 0.1, rb: 0, ag: 0.5, rx: 0, ry: 0 }
};
const kopya = x => JSON.parse(JSON.stringify(x));
export const binaBos = () => ({ x: [], y: [], kat: [], poz: [], kolon: [], perde: [], kiris: [], doseme: [], ayar: { ...BINA.ayar } });
/* Etkin kesit rijitliği çarpanları: TBDY Tablo 4.2 · ACI 318-19 Tablo 6.6.3.1.1(a) · EN 1998-1 4.3.1(7); n: deprem ağırlığına giren hareketli yük payı (konut) */
export const RIJIT = { tr: { kb: 0.7, bb: 0.35, pe: 0.5, pk: 0.5, pd: 0.25, n: 0.3 }, aci: { kb: 0.7, bb: 0.35, pe: 0.35, pk: 1, pd: 0.35, n: 0 }, ec: { kb: 0.5, bb: 0.5, pe: 0.5, pk: 0.5, pd: 0.5, n: 0.15, nc: 0.3 } };
export const MADDE = { tr: 'TBDY Tablo 4.2', aci: 'ACI 318-19 Tablo 6.6.3.1.1(a)', ec: 'EN 1998-1 4.3.1(7)' };

/* Katın adı ve hazır kat grupları: zemin, ara katlar, çatı */
export const katAdi = i => i ? `${i}. kat` : 'Zemin', GK = { z: EN ? 'G' : 'Z', n: EN ? 'T' : 'N', c: EN ? 'R' : 'Ç' };
/* Boş plan: aralıklardan akslar, kat sayısından katlar */
export function binaBasla({ ax = '5 5 5', ay = '5 5', kat = 4, hz = 3.5, h = 3 }, kod = 'tr') {
  const B = binaBos(), ara = s => String(s).split(/[\s;+]+/).map(x => +x.replace(',', '.')).filter(x => x > 0).slice(0, 40); let t = 0;
  B.x = [0, ...ara(ax)].map((d, i) => ({ ad: String(i + 1), u: Math.round((t += d) * 1000) / 1000 })); t = 0; B.y = [0, ...ara(ay)].map((d, i) => ({ ad: harf(i), u: Math.round((t += d) * 1000) / 1000 }));
  for (let k = 0; k < Math.min(40, Math.max(1, kat)); k++) B.kat.push({ ad: katAdi(k), h: k ? h : hz, gd: k ? String(k) : GK.z, gk: k === kat - 1 ? GK.c : k ? String(k) : GK.z, gs: k === kat - 1 ? GK.c : GK.n, cati: k === kat - 1 });
  Object.assign(B.ayar, RIJIT[kod]); return B;
}
export const harf = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26] + (i > 25 ? Math.floor(i / 26) : '');
export const yeniNo = B => Math.max(0, ...['kolon', 'perde', 'kiris', 'doseme'].flatMap(t => B[t].map(e => e.no))) + 1;
export const binaVar = B => !!(B && B.kat.length && (B.kolon.length || B.perde.length));
export const binaKopya = kopya;
/* Dosyadan gelen verideki geçersiz seçimler varsayılana döner; numaralar tekildir */
export function denetleBina(B) {
  const sec = (o, k, l) => { if (!l.includes(o[k])) o[k] = l[0]; }, gor = new Set(); let n = 0; for (const t of Object.keys(TIPAD)) for (const e of B[t]) n = Math.max(n, +e.no || 0);
  sec(B.ayar, 'taban', ['ankastre', 'mafsal']); sec(B.ayar, 'yontem', ['esdeger', 'modal']); sec(B.ayar, 'ruz', ['yok', 'ts498', 'elle']); for (const p of B.poz) { sec(p, 'tip', Object.keys(TIPAD)); sec(p, 'yon', YON.map(y => y[0])); }
  B.kat = B.kat.slice(0, 60); for (const t of Object.keys(TIPAD)) for (const e of B[t]) { if (!(+e.no > 0) || gor.has(+e.no)) e.no = ++n; gor.add(+e.no); e.a = Math.max(0, +e.a || 0); e.u = Math.min(B.kat.length - 1, +e.u || 0); } return B;
}
export const GRUP = { kolon: 'gd', perde: 'gd', kiris: 'gk', doseme: 'gs' };
/* Pozun k katındaki kesiti: “S1-Z” adlı poz varsa S1 elemanlarının Z kat grubundaki kesiti ondan alınır */
export const pozBul = B => { const m = new Map(B.poz.map(p => [p.tip + '|' + p.ad, p])); return (tip, ad, k) => { const g = B.kat[k] && B.kat[k][GRUP[tip]]; return g && m.get(`${tip}|${ad}-${g}`) || m.get(`${tip}|${ad}`); }; };
/* Bir pozun elemanları hangi katlarda hangi kat grubuna düşer: { ad, tip, poz, grup, katlar, uyeler } */
export function gruplar(B) {
  const m = new Map(), bul = pozBul(B); for (const tip of ['kolon', 'perde', 'kiris', 'doseme']) for (const e of B[tip]) for (let k = Math.max(0, e.a); k <= Math.min(B.kat.length - 1, e.u); k++) {
    const poz = bul(tip, e.p, k); if (!poz) continue; const g = B.kat[k][GRUP[tip]], ad = g ? `${e.p}-${g}` : e.p, an = tip + '|' + ad; if (!m.has(an)) m.set(an, { ad, tip, p: e.p, poz, grup: g, katlar: [], uyeler: [] }); const q = m.get(an); if (!q.katlar.includes(k)) q.katlar.push(k); q.uyeler.push([k, e.no]);
  }
  const sira = new Map(B.poz.map((p, i) => [p.tip + '|' + p.ad, i])), T = ['kolon', 'perde', 'kiris', 'doseme']; for (const q of m.values()) q.katlar.sort((a, b) => a - b); return [...m.values()].sort((a, b) => T.indexOf(a.tip) - T.indexOf(b.tip) || (sira.get(a.tip + '|' + a.p) ?? 999) - (sira.get(b.tip + '|' + b.p) ?? 999) || a.katlar[0] - b.katlar[0]);
}
