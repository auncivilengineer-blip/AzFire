/* Hazır başlangıç: düzgün aks ağından bütün kolon, kiriş, döşeme ve kenar perdeleri. Konumu ve açıklığı aynı olan elemanlar aynı pozu alır */
import { onEk } from '../adlar.js';
import { binaBasla } from './veri.js';
import * as TR from '../deprem.js';
import * as ACI from '../aci/deprem.js';
import * as EC from '../ec/deprem.js';

/* Plandaki perdelere uyan taşıyıcı sistem. Seçili sistem uyuyorsa değişmez; yalnız değişen alanlar döner */
export function sistemUydur(B, d, ayar, kod) {
  const sn = ayar.suneklik, yon = y => B.perde.some(w => y ? Math.abs(w.y2 - w.y1) > Math.abs(w.x2 - w.x1) : Math.abs(w.x2 - w.x1) >= Math.abs(w.y2 - w.y1)), px = yon(0), py = yon(1), uy = (l, k, p) => l[k] && (l[k].tur !== 'cerceve') === p;
  if (kod === 'aci') { const p = px || py; return uy(ACI.SISTEM, d.uSis, p) ? {} : { uSis: p ? { yuksek: 'D3', sinirli: 'E2' }[sn] || 'F' : { yuksek: 'C5', sinirli: 'C6' }[sn] || 'C7' }; }
  if (kod === 'ec') { const p = px || py, tek = Math.min(B.x.length, B.y.length) <= 2; return uy(EC.SISTEM, d.eSis, p) ? {} : { eSis: p ? 'P1' : B.kat.length === 1 ? 'C1' : tek ? 'C2' : 'C3' }; }
  const sec = p => p ? sn === 'yuksek' ? 'A15' : 'A33' : sn === 'yuksek' ? 'A11' : 'A31', x = uy(TR.SISTEM, d.sistem, px) ? d.sistem : sec(px), y0 = d.sistemY || d.sistem, y = uy(TR.SISTEM, y0, py) ? y0 : sec(py), o = { sistem: x, sistemY: y === x ? '' : y };
  return o.sistem === d.sistem && o.sistemY === (d.sistemY || '') ? {} : o;
}

export const KURULUS = { ax: '5 5 5', ay: '5 5 5', kat: 4, hz: 3.5, h: 3, kb: 40, kh: 40, bw: 25, bh: 50, hd: 15, g: 1.5, q: 2, perde: 'yok', tp: 25 };
export function hazirKur(o, kod = 'tr') {
  const B = binaBasla(o, kod), X = B.x.map(a => a.u), Y = B.y.map(a => a.u), m = X.length - 1, n = Y.length - 1, son = B.kat.length - 1; if (!m || !n) return B;
  let no = 0; const say = {}, poz = new Map(), al = (tip, on, key, p) => { const k = tip + key; if (!poz.has(k)) { const ad = onEk(on) + (say[on] = (say[on] || 0) + 1); poz.set(k, ad); B.poz.push({ ad, tip, b: 0, h: 0, g: 0, q: 0, yon: 'iki', ...p }); } return poz.get(k); }, yv = v => Math.round(v * 1000) / 1000, uc = (i, s) => i === 0 || i === s ? 'k' : 'i';
  // Kenar akslarda orta açıklık perde olur; uçlarındaki kolonlar kalkar
  const px = o.perde === 'kenar' && m >= 3 ? Math.floor((m - 1) / 2) : -9, py = o.perde === 'kenar' && n >= 3 ? Math.floor((n - 1) / 2) : -9, pX = (i, j) => i === px && (j === 0 || j === n), pY = (i, j) => j === py && (i === 0 || i === m), dolu = (i, j) => pX(i, j) || pX(i - 1, j) || pY(i, j) || pY(i, j - 1);
  const kol = { kk: 0, ki: 1, ik: 2, ii: 3 }; for (const t of Object.keys(kol)) for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) if (uc(i, m) + uc(j, n) === t && !dolu(i, j)) B.kolon.push({ no: ++no, p: al('kolon', 'S', t === 'ki' ? 'ki' : t, { b: o.kb, h: o.kh }), x: X[i], y: Y[j], don: false, kx: 0, ky: 0, a: 0, u: son });
  const ciz = (tip, p, x1, y1, x2, y2) => B[tip].push({ no: ++no, p, x1, y1, x2, y2, m1: false, m2: false, a: 0, u: son });
  for (let j = 0; j <= n; j++) for (let i = 0; i < m; i++) { const L = yv(X[i + 1] - X[i]); if (pX(i, j)) ciz('perde', al('perde', 'P', 'x' + L, { b: o.tp }), X[i], Y[j], X[i + 1], Y[j]); else ciz('kiris', al('kiris', 'K', ['x', uc(j, n), m === 1 ? 't' : uc(i, m - 1), L, [pX(i - 1, j), pX(i + 1, j)].some(Boolean)].join(), { b: o.bw, h: o.bh }), X[i], Y[j], X[i + 1], Y[j]); }
  for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) { const L = yv(Y[j + 1] - Y[j]); if (pY(i, j)) ciz('perde', al('perde', 'P', 'y' + L, { b: o.tp }), X[i], Y[j], X[i], Y[j + 1]); else ciz('kiris', al('kiris', 'K', ['y', uc(i, m), n === 1 ? 't' : uc(j, n - 1), L, [pY(i, j - 1), pY(i, j + 1)].some(Boolean)].join(), { b: o.bw, h: o.bh }), X[i], Y[j], X[i], Y[j + 1]); }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const e = (k, s) => (k === 0 ? 1 : 0) + (k === s - 1 ? 1 : 0), Lx = yv(X[i + 1] - X[i]), Ly = yv(Y[j + 1] - Y[j]); ciz('doseme', al('doseme', 'D', [Lx, Ly, e(i, m), e(j, n)].join(), { h: o.hd, g: o.g, q: o.q }), X[i], Y[j], X[i + 1], Y[j + 1]); }
  return B;
}
