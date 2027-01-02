/* Plan verisinden taşıyıcı sistem modeli: birleşim noktaları, kiriş parçaları, perde ağı. Kiriş ucu sırayla kolon kesitinde, perde bandında, başka kirişin ekseninde aranır. */
import { n0 } from '../bicim.js';
import { pozBul } from './veri.js';

const TOL = 0.02, YAP = 0.1, DIK = 0.7, yuv = v => Math.round(v * 1e4) / 1e4, an = (x, y) => Math.round(x * 1000) + ',' + Math.round(y * 1000);
const katta = k => e => e.a <= k && k <= e.u;

/* Çizgi eleman: uzunluk, birim vektör, noktanın çizgi üzerindeki yeri (t) ve uzaklığı (n) */
export function cizgi(e) { const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = Math.hypot(dx, dy), c = L ? dx / L : 1, s = L ? dy / L : 0; return { L, c, s, iz: (x, y) => ({ t: (x - e.x1) * c + (y - e.y1) * s, n: -(x - e.x1) * s + (y - e.y1) * c }), nk: t => [yuv(e.x1 + c * t), yuv(e.y1 + s * t)] }; }
/* Kolonun merkezi ve plandaki kenarları (m) */
export function kolonKesit(e, p) { const b = n0(p.b) / 100, h = n0(p.h) / 100; return { x: yuv(n0(e.x) + n0(e.kx) / 100), y: yuv(n0(e.y) + n0(e.ky) / 100), bx: e.don ? h : b, by: e.don ? b : h }; }
const icinde = (c, x, y, pay = TOL) => Math.abs(x - c.x) <= c.bx / 2 + pay && Math.abs(y - c.y) <= c.by / 2 + pay;

/* Aynı ileti birkaç katta çıkınca tek satır: “K3, Zemin – 3. kat: …” */
export function katBirles(B, l) {
  const g = new Map(), ad = B.kat.map(k => `, ${k.ad}: `);
  for (const x of l) { const k = ad.findIndex(a => x.includes(a)), an = k < 0 ? x : x.replace(ad[k], '\u0000'); g.has(an) ? g.get(an).add(k) : g.set(an, new Set([k])); }
  return [...g].map(([an, s]) => { const k = [...s].sort((a, b) => a - b), par = []; for (const i of k) par.length && par.at(-1)[1] === i - 1 ? par.at(-1)[1] = i : par.push([i, i]); return k[0] < 0 ? an : an.replace('\u0000', ', ' + par.map(([a, b]) => a === b ? B.kat[a].ad : `${B.kat[a].ad} – ${B.kat[b].ad}`).join(', ') + ': '); });
}

export function geometri(B) {
  const hata = [], uyari = [], bul = pozBul(B), N = B.kat.length, z = [0]; for (const k of B.kat) z.push(yuv(z.at(-1) + n0(k.h)));
  // Kesiti kat grubuna göre değişen eleman, kesiti aynı kalan kat aralıklarına bölünür
  const al = tip => B[tip].flatMap(e => { const l = [], a = Math.max(0, n0(e.a)), u = Math.min(N - 1, n0(e.u)); for (let k = a; k <= u; k++) { const poz = bul(tip, e.p, k); if (!poz) { hata.push(`${e.p || tip}: poz tanımı yok`); return []; } if (l.length && l.at(-1).poz === poz) l.at(-1).u = k; else l.push({ ...e, tip, poz, a: k, u: k }); } return l; });
  const K = al('kolon').map(e => ({ ...e, ...kolonKesit(e, e.poz), e0: [n0(e.x), n0(e.y)] })), P = al('perde').map(e => ({ ...e, ...cizgi(e), t: n0(e.poz.b) / 100 })), R = al('kiris').map(e => ({ ...e, ...cizgi(e), bw: n0(e.poz.b) / 100, h: n0(e.poz.h) / 100 })), S = al('doseme').map(e => ({ ...e, x1: Math.min(e.x1, e.x2), x2: Math.max(e.x1, e.x2), y1: Math.min(e.y1, e.y2), y2: Math.max(e.y1, e.y2), h: n0(e.poz.h) / 100 }));
  for (const e of P) if (!(e.L > 0.05)) hata.push(`${e.p}: perde boyu sıfır`); for (const e of R) if (!(e.L > 0.05)) hata.push(`${e.p}: kiriş boyu sıfır`);
  for (const e of K) if (!(e.bx > 0 && e.by > 0)) hata.push(`${e.p}: kolon kesiti girilmemiş`); for (const e of P) if (!(e.t > 0)) hata.push(`${e.p}: perde kalınlığı girilmemiş`); for (const e of R) if (!(e.bw > 0 && e.h > 0)) hata.push(`${e.p}: kiriş kesiti girilmemiş`); for (const e of S) if (!(e.h > 0) || !(e.x2 > e.x1 && e.y2 > e.y1)) hata.push(`${e.p}: döşeme kalınlığı ya da boyutu girilmemiş`);
  B.kat.forEach((k, i) => { if (!(n0(k.h) > 0)) hata.push(`${k.ad || i + 1}: kat yüksekliği girilmemiş`); }); if (!K.length && !P.length) hata.push('Kolon ya da perde yok'); if (hata.length) return { hata, uyari };
  const ayniKat = (a, b) => a.a <= b.u && b.a <= a.u, ust = new Map();
  for (const e of K) for (let k = e.a; k <= e.u; k++) { const s = k + '|' + an(e.x, e.y); if (ust.has(s)) hata.push(`${e.p}: ${B.kat[k].ad} katında aynı yerde ikinci kolon`); ust.set(s, e); }

  /* Perde çizgileri: uçlar, kesişmeler, kolonlar ve kirişler ağın düğüm noktası olur. Aynı doğrudaki perdeler (üst üste katlar) tek aile sayılır ve aynı noktaları kullanır */
  const bant = (w, x, y, pay = TOL) => { const q = w.iz(x, y); return Math.abs(q.n) <= w.t / 2 + pay && q.t >= -pay && q.t <= w.L + pay ? q : null; }, aile = [];
  const ekle = (f, t) => { let v = null; for (const q of f.nk) if (Math.abs(q.t - t) < YAP && (!v || Math.abs(q.t - t) < Math.abs(v.t - t))) v = q; if (!v) f.nk.push(v = { t }); return v; };
  for (const w of P) {
    let f = aile.find(f => { const p = f.w.iz(w.x1, w.y1), q = f.w.iz(w.x2, w.y2); return Math.abs(p.n) < TOL && Math.abs(q.n) < TOL && f.nk.length && Math.min(p.t, q.t) < Math.max(...f.nk.map(k => k.t)) + TOL && Math.max(p.t, q.t) > Math.min(...f.nk.map(k => k.t)) - TOL; });
    if (!f) aile.push(f = { w, nk: [], per: [] }); else for (const v of f.per) if (ayniKat(w, v) && Math.min(Math.max(v.e0.t, v.e1.t), Math.max(f.w.iz(w.x1, w.y1).t, f.w.iz(w.x2, w.y2).t)) - Math.max(Math.min(v.e0.t, v.e1.t), Math.min(f.w.iz(w.x1, w.y1).t, f.w.iz(w.x2, w.y2).t)) > YAP) hata.push(`${w.p} ile ${v.p} üst üste biniyor`);
    w.f = f; w.e0 = ekle(f, f.w.iz(w.x1, w.y1).t); w.e1 = ekle(f, f.w.iz(w.x2, w.y2).t); f.per.push(w);
  }
  // Kesişme noktası iki ailede aynı koordinata oturmalı: uca yakınsa uç kaydırılır
  const kesis = []; P.forEach((w, i) => P.forEach((v, j) => { if (j <= i || w.f === v.f) return; const d = w.c * v.s - w.s * v.c; if (Math.abs(d) < 1e-3) return; const t = ((v.x1 - w.x1) * v.s - (v.y1 - w.y1) * v.c) / d, s = ((v.x1 - w.x1) * w.s - (v.y1 - w.y1) * w.c) / d, pw = w.t / 2 + v.t / 2 + TOL; if (t >= -pw && t <= w.L + pw && s >= -pw && s <= v.L + pw) kesis.push([w, t], [v, s]); }));
  for (const [w, t] of kesis) { const tf = w.f.w.iz(...w.nk(t)).t; if (t < YAP) w.e0.t = tf; else if (t > w.L - YAP) w.e1.t = tf; else ekle(w.f, tf).t = tf; }
  const perdeBul = (x, y, olan, pay) => { let en = null; P.forEach((w, i) => { if (!olan(w)) return; const q = bant(w, x, y, pay); if (q && (!en || Math.abs(q.n) < Math.abs(en.n))) en = { i, ...q }; }); return en; };
  // Kolon düğümü: perde bandındaysa perdenin ağ noktası, değilse kolon merkezi
  for (const c of K) { const q = perdeBul(c.x, c.y, w => ayniKat({ a: w.a - 1, u: w.u + 1 }, c)); c.pr = q ? [P[q.i].f, ekle(P[q.i].f, P[q.i].f.w.iz(c.x, c.y).t)] : null; }
  // Perdeye dik saplanan kirişin iki yüzü de ağ çizgisi olur (uç momenti kirişin kesiti kadar alana yayılır)
  const dik = (w, r, v) => { const d = Math.abs(w.c * r.s - w.s * r.c); if (d > DIK) for (const y of [-1, 1]) (w.f.yan ||= []).push([v, y * r.bw / 2 / d]); };
  for (const r of R) for (const [x, y] of [[r.x1, r.y1], [r.x2, r.y2]]) { const q = perdeBul(x, y, w => ayniKat(w, r)); if (q) dik(P[q.i], r, ekle(P[q.i].f, P[q.i].f.w.iz(x, y).t)); }
  for (const w of P) for (const r of R) { if (!ayniKat(w, r)) continue; const d = w.c * r.s - w.s * r.c; if (Math.abs(d) < 0.02) continue; const t = ((r.x1 - w.x1) * r.s - (r.y1 - w.y1) * r.c) / d, s = ((r.x1 - w.x1) * w.s - (r.y1 - w.y1) * w.c) / d; if (t > -TOL && t < w.L + TOL && s > TOL && s < r.L - TOL) dik(w, r, ekle(w.f, w.f.w.iz(...w.nk(t)).t)); }
  for (const f of aile) { const b = f.nk.map(q => q.t), a0 = Math.min(...b), a1 = Math.max(...b); for (const [v, y] of f.yan || []) { const t = v.t + y; if (t > a0 + 0.05 && t < a1 - 0.05 && f.nk.every(q => Math.abs(q.t - t) > 0.05)) f.nk.push({ t }); } }
  const ag = Math.min(1, Math.max(0.2, n0(B.ayar.ag) || 0.5));
  for (const f of aile) { const l = f.nk.sort((a, b) => a.t - b.t), n = []; for (let j = 1; j < l.length; j++) { const d = l[j].t - l[j - 1].t, s = Math.max(1, Math.ceil(d / ag - 1e-6)); for (let q = 0; q < s; q++) n.push(l[j - 1].t + d * q / s); } n.push(l.at(-1).t); f.ag = n; }
  for (const w of P) { const a = Math.min(w.e0.t, w.e1.t) - 1e-6, b = Math.max(w.e0.t, w.e1.t) + 1e-6; w.nok = w.f.ag.filter(t => t > a && t < b).map(t => w.f.w.nk(t)); w.ag = w.nok.map(p => w.iz(...p).t); if (w.ag[0] > w.ag.at(-1)) { w.ag.reverse(); w.nok.reverse(); } w.Lg = w.ag.at(-1) - w.ag[0]; }
  const perdeNok = (i, t) => { const w = P[i]; let j = 0; w.ag.forEach((q, a) => { if (Math.abs(q - t) < Math.abs(w.ag[j] - t)) j = a; }); return w.nok[j]; };
  for (const c of K) { [c.nx, c.ny] = c.pr ? c.pr[0].w.nk(c.pr[1].t) : [c.x, c.y]; delete c.pr; }
  for (const w of P) { delete w.f; delete w.e0; delete w.e1; }

  /* Katlar: f = k + 1 hizasındaki kiriş parçaları */
  const kat = B.kat.map((_, k) => {
    const ic = katta(k), Kk = K.filter(ic), Ku = K.filter(katta(k + 1)), Pk = P.filter(ic), Rk = R.filter(ic).map(r => ({ r, ek: [] })), kirisler = [];
    // Kiriş üstündeki nokta: kolon, perde, başka kiriş
    const kol = (x, y) => Kk.find(c => icinde(c, x, y)) || Ku.find(c => icinde(c, x, y));
    const mes = (x, y, kim) => {
      const c = kol(x, y); if (c) return { tur: 'kolon', e: c, n: [c.nx, c.ny] };
      const q = perdeBul(x, y, ic); if (q) return { tur: 'perde', e: P[q.i], n: perdeNok(q.i, q.t) };
      let en = null; for (const o of Rk) { if (o === kim) continue; const i = o.r.iz(x, y); if (Math.abs(i.n) <= o.r.bw / 2 + TOL && i.t > TOL && i.t < o.r.L - TOL && (!en || Math.abs(i.n) < en.u)) en = { u: Math.abs(i.n), o, t: i.t }; }
      if (en) return { tur: 'kiris', e: en.o.r, n: en.o.r.nk(en.t), o: en.o, t: en.t };
      const u = Rk.find(o => o !== kim && [[o.r.x1, o.r.y1], [o.r.x2, o.r.y2]].some(p => Math.hypot(p[0] - x, p[1] - y) < TOL)); return { tur: u ? 'uc' : 'bos', n: [yuv(x), yuv(y)] };
    };
    for (const o of Rk) { o.m = [mes(o.r.x1, o.r.y1, o), mes(o.r.x2, o.r.y2, o)]; for (const m of o.m) if (m.tur === 'kiris') m.o.ek.push([m.t, m.n]); }
    { const ucta = new Map(); for (const o of Rk) for (const m of o.m) if (m.tur === 'uc') { const s = an(...m.n); ucta.has(s) ? ucta.get(s).push(o.r.p) : ucta.set(s, [o.r.p]); } for (const l of ucta.values()) uyari.push(`${[...new Set(l)].join(', ')}, ${B.kat[k].ad}: kiriş uçları kolon ya da perde olmayan bir noktada birleşiyor; kolon unutulmuş olabilir`); }
    // Ara noktalar: kesişen kirişler, kiriş üstündeki kolonlar ve perdeler
    for (const o of Rk) {
      const { r } = o; for (const v of Rk) { if (v === o || Rk.indexOf(v) < Rk.indexOf(o)) continue; const d = r.c * v.r.s - r.s * v.r.c; if (Math.abs(d) < 0.02) continue; const t = ((v.r.x1 - r.x1) * v.r.s - (v.r.y1 - r.y1) * v.r.c) / d, s = ((v.r.x1 - r.x1) * r.s - (v.r.y1 - r.y1) * r.c) / d; if (t > r.bw && t < r.L - r.bw && s > v.r.bw && s < v.r.L - v.r.bw) { const n = r.nk(t); if (kol(...n) || perdeBul(...n, ic)) continue; o.ek.push([t, n]); v.ek.push([s, n]); } }
      for (const c of new Set([...Kk, ...Ku])) { const q = r.iz(c.x, c.y), yan = Math.abs(r.s) * c.bx / 2 + Math.abs(r.c) * c.by / 2; if (Math.abs(q.n) < Math.max(yan, r.bw / 2) && q.t > 0 && q.t < r.L && !o.m.some(m => m.e === c)) { o.ek.push([q.t, [c.nx, c.ny], c]); if (Kk.includes(c)) uyari.push(`${r.p}, ${B.kat[k].ad}: kiriş ${c.p} kolonunun üstünden geçiyor; açıklıkları ayrı ayrı çizin`); else if (!Kk.some(w => Math.hypot(w.x - c.x, w.y - c.y) < 0.3)) c.saplama = true; } }
      for (const w of Pk) { const d = r.c * w.s - r.s * w.c; if (Math.abs(d) < 0.02) { const a = r.iz(w.x1, w.y1), b = r.iz(w.x2, w.y2); if (Math.abs(a.n) < w.t / 2 + TOL) { const p0 = Math.min(a.t, b.t), p1 = Math.max(a.t, b.t); if (p1 > 0.05 && p0 < r.L - 0.05) (o.kes ||= []).push([p0, p1, w]); } } else { const t = ((w.x1 - r.x1) * w.s - (w.y1 - r.y1) * w.c) / d, s = ((w.x1 - r.x1) * r.s - (w.y1 - r.y1) * r.c) / d; if (t > w.t / 2 + TOL && t < r.L - w.t / 2 - TOL && s > -TOL && s < w.L + TOL) { o.ek.push([t, perdeNok(P.indexOf(w), s), w]); uyari.push(`${r.p}, ${B.kat[k].ad}: kiriş ${w.p} perdesinin üstünden geçiyor; açıklıkları ayrı ayrı çizin`); } } }
    }
    for (const o of Rk) {
      for (const [p0, p1, w] of o.kes || []) for (const t of [p0, p1]) if (t > 1e-3 && t < o.r.L - 1e-3) o.ek.push([t, perdeNok(P.indexOf(w), w.iz(...o.r.nk(t)).t)]);
      const { r } = o, son = [[0, o.m[0].n], ...o.ek.filter(q => q[0] > 1e-6 && q[0] < r.L - 1e-6), [r.L, o.m[1].n]].sort((a, b) => a[0] - b[0]), nk = son.filter((q, i) => !i || q[0] - son[i - 1][0] > 1e-3), pr = [];
      for (let i = 1; i < nk.length; i++) { const a = nk[i - 1], b = nk[i], or = (a[0] + b[0]) / 2; if ((o.kes || []).some(q => or > q[0] - 1e-3 && or < q[1] + 1e-3)) continue; pr.push({ a: a[0], b: b[0], na: a[1], nb: b[1], ilk: i === 1, son: i === nk.length - 1 }); }
      const l = pr.filter(p => p.b - p.a > 1e-3);
      // Mesnet yüzünün eksenden uzaklığı
      const yuz = (m, uc) => { if (m.tur === 'kolon') { const q = r.iz(m.e.x, m.e.y), y = Math.min(Math.abs(r.c) > 1e-6 ? m.e.bx / 2 / Math.abs(r.c) : 1e9, Math.abs(r.s) > 1e-6 ? m.e.by / 2 / Math.abs(r.s) : 1e9); return Math.max(0, uc ? r.L - q.t + y : q.t + y); } if (m.tur === 'perde') { const d = Math.abs(r.c * m.e.s - r.s * m.e.c); return d > 0.2 ? m.e.t / 2 / d : 0; } if (m.tur === 'kiris') { const d = Math.abs(r.c * m.e.s - r.s * m.e.c); return d > 0.2 ? m.e.bw / 2 / d : 0; } return 0; };
      const s0 = l.length ? Math.max(l[0].a, l[0].ilk ? yuz(o.m[0], 0) : 0) : 0, s1 = l.length ? Math.min(l.at(-1).b, l.at(-1).son ? r.L - yuz(o.m[1], 1) : r.L) : 0;
      if (!l.length) { uyari.push(`${r.p}, ${B.kat[k].ad}: kiriş bütünüyle perde içinde, modele katılmadı`); continue; }
      if (o.m.every(m => m.tur === 'bos') && !o.ek.length) hata.push(`${r.p}, ${B.kat[k].ad}: kiriş hiçbir mesnede bağlanmıyor`); else if (o.m.some((m, i) => m.tur === 'bos' && (i ? r.m1 : r.m2))) hata.push(`${r.p}, ${B.kat[k].ad}: konsol kirişin mesnedi mafsallı olamaz`);
      kirisler.push({ r, k, par: l, m: o.m, s0, s1: Math.max(s1, s0 + 0.01) });
    }
    return { k, kirisler, Kk, Pk, Sk: S.filter(ic) };
  });
  /* Düşey süreklilik: kolon altında kolon, perde ya da kiriş olmalı */
  for (const c of K) if (c.a > 0) {
    const alt = K.find(q => q !== c && katta(c.a - 1)(q) && icinde(q, c.x, c.y)), w = P.some(q => katta(c.a - 1)(q) && bant(q, c.x, c.y)), ad = B.kat[c.a].ad; if (alt) { if (Math.hypot(alt.nx - c.nx, alt.ny - c.ny) > 1e-3) c.altD = [alt.nx, alt.ny]; continue; } if (w) { c.perdeUstu = true; continue; }
    const r = kat[c.a - 1].kirisler.find(o => { const q = o.r.iz(c.x, c.y); return Math.abs(q.n) < o.r.bw / 2 + TOL && q.t > -TOL && q.t < o.r.L + TOL; }); if (r) { c.saplama = true; uyari.push(`${c.p}, ${ad}: kolon kirişe oturuyor (B3 düzensizliği)`); } else hata.push(`${c.p}, ${ad}: kolonun altında taşıyıcı eleman yok`);
  }
  for (const w of P) if (w.a > 0 && !P.some(q => q !== w && katta(w.a - 1)(q) && Math.abs(q.iz(w.x1, w.y1).n) < TOL && Math.abs(q.iz(w.x2, w.y2).n) < TOL)) hata.push(`${w.p}, ${B.kat[w.a].ad}: perdenin altında perde yok`);
  return { hata: katBirles(B, hata), uyari: katBirles(B, uyari), K, P, R, S, kat, z, N };
}

/* Birbirine değen perdeler bir grup olur. Dönen: [{ nok: [[x, y]], par, mer, kol: [perde] }] */
export function perdeGrup(Pk) {
  const m = new Map(), kok = Pk.map((_, i) => i), bul = i => kok[i] === i ? i : (kok[i] = bul(kok[i])); Pk.forEach((w, i) => w.nok.forEach(p => { const s = an(...p); if (m.has(s)) kok[bul(i)] = bul(m.get(s)); else m.set(s, i); }));
  const g = new Map(); Pk.forEach((w, i) => { const b = bul(i); if (!g.has(b)) g.set(b, []); g.get(b).push(w); });
  return [...g.values()].map(kol => { const yer = new Map(), nok = [], par = [], no = p => { const s = an(...p); if (!yer.has(s)) { yer.set(s, nok.length); nok.push(p); } return yer.get(s); }; kol.forEach((w, i) => { for (let j = 1; j < w.nok.length; j++) { const p = no(w.nok[j - 1]), q = no(w.nok[j]); if (p !== q && !par.some(s => s.p === p && s.q === q || s.p === q && s.q === p)) par.push({ p, q, t: w.t, kol: i }); } }); return { nok, par, kol, mer: kol.map(w => { const [x, y] = w.nk((w.ag[0] + w.ag.at(-1)) / 2); return { x, y, dx: w.c, dy: w.s }; }) }; });
}
/* Perde grubuna dik saplanan kiriş uçlarının kapladığı ağ şeritleri: [[şerit no, yarım kiriş yüksekliği]…]. Aynı noktada kirişin doğrultusunda perde varsa momenti o taşır */
export function yamaBul(g, kirisler, H) {
  const l = new Map(); for (const o of kirisler) o.par.forEach((p, j) => { for (const [n, mafsal] of [[p.na, o.r.m1 && !j], [p.nb, o.r.m2 && j === o.par.length - 1]]) {
    if (mafsal) continue; const s = an(...n), kol = g.kol.map((w, i) => ({ w, i, d: Math.abs(o.r.c * w.s - o.r.s * w.c) })).filter(q => q.w.nok.some(a => an(...a) === s)); if (kol.some(q => q.d <= DIK)) continue;
    for (const { w, i, d } of kol) { const t0 = w.iz(...n).t, b = o.r.bw / 2 / d + 0.05; g.par.forEach((q, a) => { if (q.kol === i && [q.p, q.q].every(u => Math.abs(w.iz(...g.nok[u]).t - t0) < b)) l.set(a, Math.max(l.get(a) || 0, Math.min(0.35 * H, o.r.h / 2))); }); }
  } }); return [...l];
}
export { an, katta };
export const bantta = (w, x, y) => { const q = w.iz(x, y); return Math.abs(q.n) <= w.t / 2 + TOL && q.t >= -TOL && q.t <= w.L + TOL; };

/* Kiriş ve perdelerin çevrelediği dikdörtgen döşeme alanları (k katının tavanında) */
export function dosemeBul(B, k) {
  const ic = katta(k), l = [...B.kiris, ...B.perde].filter(ic), uy = [...new Set(l.flatMap(e => [e.y1, e.y2].map(yuv)))].sort((a, b) => a - b), ux = [...new Set(l.flatMap(e => [e.x1, e.x2].map(yuv)))].sort((a, b) => a - b), nx = ux.length - 1, ny = uy.length - 1; if (nx < 1 || ny < 1) return { alan: [], kalan: 0 };
  const yat = l.filter(e => Math.abs(e.y1 - e.y2) < TOL), dus = l.filter(e => Math.abs(e.x1 - e.x2) < TOL), var_ = (d, s, a, b, x, y) => d.some(e => Math.abs(e[s + '1'] - x) < TOL && Math.min(e[y + '1'], e[y + '2']) <= (a + b) / 2 && Math.max(e[y + '1'], e[y + '2']) >= (a + b) / 2);
  const H = (i, j) => var_(yat, 'y', ux[i], ux[i + 1], uy[j], 'x'), V = (i, j) => var_(dus, 'x', uy[j], uy[j + 1], ux[i], 'y'), gor = new Set(), alan = []; let kalan = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (gor.has(i * ny + j)) continue; const q = [[i, j]], g = []; gor.add(i * ny + j); let dis = false;
    const git = (a, b, d) => { if (d) return; if (a < 0 || b < 0 || a >= nx || b >= ny) { dis = true; return; } if (!gor.has(a * ny + b)) { gor.add(a * ny + b); q.push([a, b]); } };
    while (q.length) { const [a, b] = q.pop(); g.push([a, b]); git(a - 1, b, V(a, b)); git(a + 1, b, V(a + 1, b)); git(a, b - 1, H(a, b)); git(a, b + 1, H(a, b + 1)); }
    if (dis) continue; const x0 = Math.min(...g.map(c => c[0])), x1 = Math.max(...g.map(c => c[0])), y0 = Math.min(...g.map(c => c[1])), y1 = Math.max(...g.map(c => c[1])); if (g.length !== (x1 - x0 + 1) * (y1 - y0 + 1)) { kalan++; continue; } alan.push({ x1: ux[x0], y1: uy[y0], x2: ux[x1 + 1], y2: uy[y1 + 1] });
  }
  return { alan, kalan };
}
