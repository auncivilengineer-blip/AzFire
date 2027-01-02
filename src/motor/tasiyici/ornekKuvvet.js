/* Eleman kuvvetleri yayımlanmış iki bina, AzFire çözücüsüyle yeniden çözülür ve kuvvetler kaynağın okuduğu yerden okunur.
   1) JRC raporu EUR 25204, 2. bölüm (Eurocode 8, ETABS): mod birleştirme kuvvetleri, Şekil 2.5.7–2.5.9.
   2) FEMA 451, 6. bölüm (ASCE 7, ETABS): 12 katlı Berkeley binası. Kaynağın vermediği girdiler femaPlan başlığında yazılıdır. */
import { modelKur } from './analiz.js';
import { geometri } from './geometri.js';
import { yukKur } from './yuk.js';
import { binaBos } from './veri.js';
import { ec8Plan } from './ornekPlan.js';
import { cqc, cqcRo } from '../cozum/yapi.js';
import { hesap as depremEc } from '../ec/deprem.js';
import { varsayilan } from '../sismik.js';

/* Kaynaktan %2'den çok ayrılan satırda fark nedeni yazılır */
const nedenli = l => l.map(([ad, b, a, r, n]) => Math.abs(a / r - 1) > 0.02 ? [ad, b, a, r, n] : [ad, b, a, r]), esit = (a, b) => Math.abs(a - b) < 0.01;
/* Modelin kolonu, perde grubu ve doğrusu üzerindeki kirişi; kuvvet çubuğun uç kuvvetidir */
const kolBul = (M, x, y, k) => M.kol.find(q => q.k === k && esit(q.c.x, x) && esit(q.c.y, y)), kirBul = (M, x, y, k) => M.kir.find(q => q.k === k && esit(q.o.r.y1, y) && esit(q.o.r.y2, y) && esit(Math.min(q.o.r.x1, q.o.r.x2), x));
const kolKes = (M, q, o) => r => { const f = M.Y.uc(r, q.cub), R = M.Y.cub[q.cub].R; return f[1] * R[1][o] + f[2] * R[2][o]; }, grupK = (M, g, a, u = 'a') => r => M.Y.grup(r, g.per, g.x0, g.y0)[u][a];
const grupBul = (M, k, x, y) => M.gr.find(g => g.k === k && g.kol.some(w => { const z = w.iz(x, y); return Math.abs(z.n) < 0.05 && z.t > -0.05 && z.t < w.L + 0.05; }));

/* --- JRC binası: model ve spektrum bir kez kurulur, iki örnek birden kullanır --- */
let ec8 = null;
export function ec8Coz() {
  if (ec8) return ec8; const B = ec8Plan(), G = geometri(B), yuk = yukKur(B, G, { S: 0, nc: 0.3 }), { n: _, ...ay } = B.ayar, N = G.N, M = modelKur(B, G, yuk.kutle, 31e6, ay, new Map(), 'ec'), m = (k, i) => (i < 2 ? 1e-4 : k.w / 9.81), km = yuk.kutle.map((k, i) => ({ m: m(k, i), J: m(k, i) * k.r2 }));
  const mod = M.Y.modlar(km), { Sd } = depremEc({ ...varsayilan, eAg: 0.25, eZemin: 'B', eTip: 1, eOnem: 2, eSis: 'P1', eQ: 3, katlar: [{ ad: '1', h: 4, w: 1 }] }, { suneklik: 'sinirli' }), l = mod.filter(q => q.T > 0.02), ro = cqcRo(l.map(q => q.T)), a = T => 9.81 * Sd(T);
  return ec8 = { M, N, km, mod, l, ro, a };
}
const SAY = 'Perdeler burada kabuk eleman, kaynakta tek çubuktur; kat kesmesinin perde ile çerçeve arasındaki payı birkaç yüzde değişir', BOD = 'Zemin kat bodrum perdelerinin hemen üstündedir; bodrum kaynakta rijit kirişle bağlı çubuklarla, burada rijit kabukla modellendi',
  DIK = 'Kiriş perdenin düzlemine dik giriyor. Kaynakta perde tek çubuk olduğu için bütün genişliğiyle dönmeye direnir; kabuk modelde moment kirişin kesiti kadar bir alandan girer ve perdenin o çevresi çalışır';
export function ec8Kuvvet() {
  const { M, l, ro, a } = ec8Coz(), { Y } = M, coz = l.map(q => Y.anaCoz(q.Mf)), rsa = (g, f) => cqc(l.map((q, i) => q[g] * a(q.T) * f(coz[i])), ro), kV = (x, k) => rsa('Gx', kolKes(M, kolBul(M, x, 7, k), 0)), b = (x, k, i) => { const q = kirBul(M, x, 7, k); return rsa('Gx', r => Y.uc(r, i === 11 ? q.cub.at(-1) : q.cub[0])[i]); };
  const p = (g, x, y, k, c) => rsa(g, grupK(M, grupBul(M, k, x, y), c)), N1 = (k, c) => p('Gx', 15, 3.525, k, c), W3 = (k, c) => p('Gy', 13.325, 9, k, c);
  return nedenli([...[[7, 95.3, SAY], [5, 90.87, SAY], [4, 90.27], [3, 88.14, SAY], [2, 47.73, BOD]].map(([k, r, n]) => [`C7 kolonu V, ${k - 1}. kat`, 'kN', kV(6, k), r, n]), ...[[7, 51.59, SAY], [5, 48.81], [4, 49.13], [3, 46.38, SAY], [2, 32.48, BOD]].map(([k, r, n]) => [`C8 kolonu V, ${k - 1}. kat`, 'kN', kV(12, k), r, n]),
    ...[[7, 27.38], [5, 44.25], [4, 45.57, SAY], [2, 37.49, BOD]].map(([k, r, n]) => [`C7–C8 kirişi V, ${k - 1}. kat`, 'kN', b(6, k, 1), r, n]), ...[[7, 89.49, SAY], [5, 138.81], [4, 142.95, SAY], [2, 118.91, BOD]].map(([k, r, n]) => [`C7–C8 kirişi uç momenti, ${k - 1}. kat`, 'kNm', b(6, k, 11), r, n]),
    ...[[7, 622.89, 1868.66], [5, 658.73, 2667.92], [4, 965.6, 4270.73], [3, 1368.84, 7520.03], [2, 1792.45, 14120.22]].flatMap(([k, v, m]) => [[`N1 perdesi V, ${k - 1}. kat`, 'kN', N1(k, 'Vx'), v, SAY], [`N1 perdesi M, ${k - 1}. kat tabanı`, 'kNm', N1(k, 'My'), m, SAY]]),
    ...[[7, 127, 380.99], [5, 273.48, 1131.7, '', SAY], [4, 380.26, 2108.26, '', SAY], [3, 468.73, 3381.39], [2, 199.66, 3908.3, BOD, BOD]].flatMap(([k, v, m, n, o]) => [[`W3 perdesi V, ${k - 1}. kat`, 'kN', W3(k, 'Vy'), v, n], [`W3 perdesi M, ${k - 1}. kat tabanı`, 'kNm', W3(k, 'Mx'), m, o]]),
    ['W1–C7 kirişi V, 4. kat', 'kN', b(0, 5, 1), 48.22, DIK], ['W1–C7 kirişi, perdedeki uç momenti, 4. kat', 'kNm', b(0, 5, 5), 152.32, DIK], ['W1 perdesi zayıf yönde V, 4. kat', 'kN', p('Gx', 0, 7, 5, 'Vx'), 54.74, DIK]]);
}

/* --- FEMA 451 binası. Kaynaktan: geometri, kesitler, 4.000 psi hafif beton, alt iki katın perdesi 6.000 psi, kat kütleleri, deprem kuvvetleri, 4 inç döşemeden gelen tabla, %50 rijit birleşim (rb = 0,5).
   Kaynağın çerçeve kesmesi şekli (6-7, 6-8) burulmasızdır ve toplamı kat kuvvetini %16–19 aşar; bu yüzden çerçeveler kat kesmesindeki payla karşılaştırılır. Kiriş, kolon ve perde tasarım kuvvetleri %5 burulma ve %30 dik yön ile okunur.
   Kaynak vermediği için seçilen: E = 33·w^1,5·√f'c (w = 115 pcf) = 2.574 ksi; guseli kirişlerin eşdeğer derinliği, kaynağın anlattığı kuralla (iki uçta eşit dönmede aynı rijitlik) 24,82 ve 24,44 inç; perde 16 inç; bodrum perdesi 18 inç --- */
const FT = 0.3048, IN = 0.0254, KIP = 4.4482216, KI = KIP * IN, EL = 33 * 115 ** 1.5 * Math.sqrt(4000) * 6.894757, EN6 = 57000 * Math.sqrt(6000) * 6.894757;
function femaPlan() {
  const B = binaBos(), X = [0, 20, 40, 60, 80, 100], c = v => v * 2.54; let no = 0; B.x = X.map((u, i) => ({ ad: 'AaBCcD'[i], u: u * FT })); B.y = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ ad: i + 1 + '', u: 30 * i * FT }));
  for (let k = 0; k < 13; k++) B.kat.push({ ad: k ? k + '' : 'B', h: (k > 1 ? 12.5 : k ? 18 : 15) * FT, gd: k < 2 ? 'a' : 'u', gk: 'n', gs: 'n', cati: false });
  for (const [ad, tip, b, h] of [['C', 'kolon', 30, 30], ['W', 'perde', 16, 0], ['W-a', 'perde', 16 * EN6 / EL, 0], ['BW', 'perde', 18, 0], ['G', 'kiris', 22.5, 32], ['H40', 'kiris', 22.5, 24.82], ['H20', 'kiris', 22.5, 24.44], ['GR', 'kiris', 22.5, 20], ['D', 'doseme', 0, 4]]) B.poz.push({ ad, tip, b: c(b), h: c(h), g: 0, q: 0, yon: 'iki' });
  const ciz = (t, p, x1, y1, x2, y2, a = 0, u = 12) => B[t].push({ no: ++no, p, x1: x1 * FT, y1: y1 * FT, x2: x2 * FT, y2: y2 * FT, m1: false, m2: false, a, u });
  for (let i = 0; i < 8; i++) { const y = 30 * i, dis = i % 7 === 0; for (const x of X) if (dis || x !== 20 && x !== 80) B.kolon.push({ no: ++no, p: 'C', x: x * FT, y: y * FT, don: false, kx: 0, ky: 0, a: 0, u: 12 });
    if (dis) for (let x = 0; x < 100; x += 20) { ciz('kiris', 'G', x, y, x + 20, y, 1); ciz('perde', 'BW', x, y, x + 20, y, 0, 0); } else { ciz('kiris', 'H40', 0, y, 40, y); ciz('kiris', 'H40', 60, y, 100, y); ciz(i > 1 && i < 6 ? 'perde' : 'kiris', i > 1 && i < 6 ? 'W' : 'H20', 40, y, 60, y); }
    if (i < 7) { for (const x of [0, 40, 60, 100]) { const d = x % 100 === 0; ciz('kiris', !d && i % 6 === 0 ? 'GR' : 'G', x, y, x, y + 30, d ? 1 : 0); if (d) ciz('perde', 'BW', x, y, x, y + 30, 0, 0); } for (const [a, b] of [[0, 40], [40, 60], [60, 100]]) ciz('doseme', 'D', a, y, b, y + 30); } }
  Object.assign(B.ayar, { tabla: true, bj: 1, ag: 1, rb: 0.5 }); return B;
}
const FN = [330.9, 311.9, 264.6, 220.7, 180.4, 143.8, 110.9, 81.8, 56.8, 35.9, 19.3, 7.8], FE = [350.6, 342.8, 302.5, 263.7, 226.3, 190.5, 156.5, 124.3, 94.2, 66.5, 41.6, 21];
export function femaKuvvet() {
  const B = femaPlan(), G = geometri(B), N = G.N, kutle = B.kat.map(() => ({ xm: 50 * FT, ym: 105 * FT })), M = modelKur(B, G, kutle, EL, { kb: 1, bb: 1, pe: 1, pk: 1, pd: 1 }, new Map(), 'aci'), { Y } = M, mB = KIP / IN;
  const km = kutle.map((_, k) => ({ m: [1e-3, 8.201, 7.896, 7.202][k > 11 ? 3 : Math.min(k, 2)] * mB, J: [1, 5324e3, 5126e3, 4675e3][k > 11 ? 3 : Math.min(k, 2)] * KIP * IN })), mod = Y.modlar(km), T = (a, b, c) => mod.filter(q => q[a] > 0.0035 && q[a] > q[b] && q[a] > q[c]).map(q => q.T), Tx = T('mx', 'my', 'md'), Ty = T('my', 'mx', 'md'), Tz = T('md', 'mx', 'my');
  // Kat kuvvetleri; burulma: boyun %5'i, E-W'de 10,5 ft ve N-S'de 5 ft
  const kuv = (e, n, te, tn) => { const f = new Float64Array(3 * N); FE.forEach((v, i) => { const k = 12 - i; f[3 * k] = e * v * KIP; f[3 * k + 1] = n * FN[i] * KIP; f[3 * k + 2] = (te * v * 10.5 + tn * FN[i] * 5) * KIP * FT; }); return Y.anaCoz(f); }, rE = kuv(1, 0, 0, 0), rN = kuv(0, 0.725, 0, 0), ot = (r, k, o) => 2 * Math.abs(Y.ot(r, k)[o]) / IN;
  const kes = (r, k, c) => { const y = 30 * (c - 1) * FT; let s = 0; for (const q of M.kol) if (q.k === k && esit(q.c.y, y)) s += kolKes(M, q, 0)(r); for (const g of M.gr) if (g.k === k && esit(g.y0, y)) s += grupK(M, g, 'Vx')(r); return s / KIP; }, C8 = [1, 2, 3, 4, 5, 6, 7, 8], top = l => l.reduce((a, b) => a + b, 0);
  const pay = (k, c) => 100 * kes(rE, k, c) / top(C8.map(c => kes(rE, k, c))), dev = c => top(FE.map((_, i) => kes(rE, 12 - i, c) * (i === 11 ? 18 : 12.5))), kp = (v, i) => Math.round(5000 * v[i] / (v[0] + v[1] + 2 * v[2])) / 100;
  const HAL = [[1, 0.3, 1, 0.3], [1, -0.3, 1, -0.3], [1, 0.3, -1, -0.3], [1, -0.3, -1, 0.3], [1, 0.3, 1, -0.3], [1, 0.3, -1, 0.3]].map(a => kuv(...a)), enb = f => Math.max(...HAL.map(f));
  const mom = (x, j) => { const q = kirBul(M, x * FT, 0, 4), c = q.cub[0], s = [q.o.s0, q.o.s1][j] - q.u[0][0]; return enb(r => Math.abs(Y.kesit(r, c, s, Y.uc(r, c)).M3)) / KI; }, kN = (x, y) => enb(r => Math.abs(Y.uc(r, kolBul(M, x * FT, y * FT, 4).cub)[0])) / KIP;
  const P = M.gr.find(g => g.k === 1 && g.kol[0].p === 'W' && esit(g.y0, 60 * FT)), uc = [40, 60].map(x => kolBul(M, x * FT, 60 * FT, 1)), pM = enb(r => Math.abs(grupK(M, P, 'My')(r) + (Y.uc(r, uc[1].cub)[0] - Y.uc(r, uc[0].cub)[0]) * 10 * FT)) / KI, pV = enb(r => Math.abs(grupK(M, P, 'Vx')(r) + kolKes(M, uc[0], 0)(r) + kolKes(M, uc[1], 0)(r))) / KIP;
  const RIJ = 'Kaynak perdeyi bir yerde 16, tasarımda 12 inç alıyor; guseli kirişin eşdeğer derinliğini de vermiyor. Perde 12 inç ve hafif beton, kiriş 28 ve 32 inç alınınca çerçevelerin payı ve perde momenti %4 içinde tutuyor', ALT = 'Alt katların ötelemesi perde kalınlığına ve bodrumun kaynakta yazılmayan rijitliğine bağlı', YN = 'Küçük fark; kaynak elastisite modülünü yazmıyor', DUZ = 'Bu yöndeki kirişler 3–6. aks perdelerine dik giriyor; kaynak perdenin düzlem dışı rijitliğini nasıl aldığını yazmıyor';
  return nedenli([...[1.77, 0.581, 0.336, 0.23, 0.171].map((r, i) => [`Periyot, K-G ${i + 1}. mod`, 's', Ty[i], r, DUZ]), ['Periyot, D-B 1. mod', 's', Tx[0], 1.4], ['Periyot, D-B 2. mod', 's', Tx[1], 0.365, RIJ], ['Periyot, D-B 3. mod', 's', Tx[2], 0.135, RIJ], ['Periyot, burulma 1. mod', 's', Tz[0], 1.27], ['Periyot, burulma 2. mod', 's', Tz[1], 0.394], ['Periyot, burulma 3. mod', 's', Tz[2], 0.21, RIJ],
    ['Çatı ötelemesi, D-B', 'inç', ot(rE, 12, 0), 4.36], ['6. kat ötelemesi, D-B', 'inç', ot(rE, 6, 0), 2.22, RIJ], ['1. kat ötelemesi, D-B', 'inç', ot(rE, 1, 0), 0.362, ALT], ['Çatı ötelemesi, K-G', 'inç', ot(rN, 12, 1), 3.64, YN], ['6. kat ötelemesi, K-G', 'inç', ot(rN, 6, 1), 2.393], ['1. kat ötelemesi, K-G', 'inç', ot(rN, 1, 1), 0.618, ALT],
    ...[[0, 0, 'A–A′ kirişi, A ucu', 4457, RIJ], [0, 1, 'A–A′ kirişi, A′ ucu', 3988, RIJ], [20, 0, 'A′–B kirişi, A′ ucu', 4708, RIJ], [20, 1, 'A′–B kirişi, B ucu', 4635, RIJ], [40, 0, 'B–C kirişi, B ucu', 4515], [40, 1, 'B–C kirişi, C ucu', 4515]].map(([x, j, ad, r, n]) => [`${ad}, deprem M`, 'in·kip', mom(x, j), r, n]),
    ...[[9, [274.6, 110.8, 171.2]], [7, [310.3, 126.2, 268.5]], [5, [321.5, 131.5, 344.6]], [3, [293.2, 119.9, 413.8]], [1, [148.2, 52.9, 537.5]]].flatMap(([k, v]) => [1, 3].map(c => [`${c}. aks çerçevesinin kat kesmesindeki payı, ${k}. kat`, '%', pay(k, c), kp(v, c - 1), RIJ])),
    ...[1, 2, 3].map(c => [`${c}. aks çerçevesinin devrilme momentindeki payı`, '%', 100 * dev(c) / top(C8.map(dev)), kp([41743, 16914, 42548], c - 1), RIJ]),
    ['A′1 kolonu N, 4. kat', 'kip', kN(20, 0), 84, RIJ], ['A3 kolonu N, 4. kat', 'kip', kN(0, 60), 129, RIJ], ['3. aks perdesi V, 1. kat', 'kip', pV, 539, RIJ], ['3. aks perdesi M, 1. kat tabanı', 'in·kip', pM, 273043, RIJ]]);
}
