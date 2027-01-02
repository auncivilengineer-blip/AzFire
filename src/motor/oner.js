/* Donatı öner: ölçüsü, yükü ve ayrıntı seçimleri verilmiş elemanda denetimden geçen en hafif donatı.
   Ayrı bir tasarım formülü yoktur; her deneme programın kendi denetiminden geçer, öneri de o denetimin sonucudur.
   Çubuk sayısı, çap ve aralık kümeleri sırayla taranır: küme içinde hafiften ağıra gidilir, sağlayan ilk takım alınır,
   ağırlığı %2 içinde kalanlardan çubuğu az olan seçilir. Kümeler birbirini etkilediği için seçim değişmeyene kadar dönülür. */
import { TIP, hesapla, elemanPoz, yeniG } from './eleman.js';
import { pozHesap, dogrula } from './cekirdek.js';
import { alanlar } from './alan.js';
import { n0 } from './bicim.js';

export const ONER_CAP = [8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32];
export const ONER_TIP = new Set(['kolon', 'kiris', 'perde', 'kperde', 'doseme', 'temel', 'radye', 'kazikli', 'bagkirisi', 'asmolen', 'merdiven', 'balkon', 'kkonsol', 'istinat']);

const say = (a, b, s = 1) => { const r = []; for (let x = a; x <= b + 1e-9; x += s) r.push(Math.round(x * 100) / 100); return r; };
const carp = (...l) => l.reduce((r, s) => r.flatMap(x => s.map(y => [...x, y])), [[]]);
const yakin = v => [-1, 0, 1, 2].map(x => n0(v) + x).filter(x => x >= 0);
/* Kümeler: k alan adları, s(g) denenecek değer takımları */
function kumeler(tip, g0, o) {
  const cap = (a, b) => { const l = o.cap.filter(c => c >= a && c <= b); return l.length ? l : ONER_CAP.filter(c => c >= a && c <= b); }, ar = (a, b) => say(Math.ceil(a / o.adim - 1e-9) * o.adim, b, o.adim);
  const izgara = (c, s, c1, c2, a = 8, b = 30) => ({ k: [c, s], s: () => carp(cap(c1, c2), ar(a, b)) }), sig = (x, en = 5, ust = 12) => Math.max(2, Math.min(ust, Math.floor((x - 9) / en) + 1));
  if (tip === 'kolon') {
    const dik = g0.kesit !== 'daire', et = cap(8, 14), b = n0(g0.b), h = n0(g0.h);
    return { ana: 0, bol: g => ({ ce: et[Math.min(1, et.length - 1)], cx: n0(g.nx) - 2, cy: n0(g.ny) - 2, sc: 7, so: 8, sj: 7 }), l: [
      // Çubuk sayısı değişince çirozlar da değişir: her çubuk ya da bir çubuk atlanarak tutulmuş
      dik ? { k: ['nx', 'ny', 'cb', 'cx', 'cy'], s: g => carp(say(2, sig(b)), say(2, sig(h)), cap(14, 32)).flatMap(v => [[g.cx, g.cy], [v[0] - 2, v[1] - 2], [(v[0] - 1) >> 1, (v[1] - 1) >> 1]].filter(c => n0(c[0]) <= v[0] - 2 && n0(c[1]) <= v[1] - 2).map(c => [...v, ...c])) } : { k: ['n', 'cb'], s: () => carp(say(6, Math.max(6, Math.min(30, Math.floor(Math.PI * (n0(g0.D) - 10) / 6)))), cap(14, 32)) },
      dik ? { k: ['ce', 'cx', 'cy', 'sc'], s: g => carp(et, say(0, Math.max(0, n0(g.nx) - 2)), say(0, Math.max(0, n0(g.ny) - 2)), ar(5, 20)) } : { k: ['ce', 'sc'], s: () => carp(et, ar(3, 20)) },
      { k: ['so'], s: () => carp(ar(5, 25)) }, { k: ['sj'], s: () => carp(ar(5, 20)) }] };
  }
  if (tip === 'kiris') {
    const cb = cap(12, 28), en = sig(n0(g0.bw), 4, 9), alt = c => cb.filter(x => x <= c).slice(-2);
    return { kilit: { k: ['ca', 'cu'], s: cb.map(c => [c, c]) }, l: [
      { k: ['na', 'ca', 'nia', 'cia'], s: g => carp(say(2, en), cb).flatMap(([n, c]) => [[n, c, 0, g.cia], ...carp(say(1, Math.min(5, en)), alt(c)).map(([m, d]) => [n, c, m, d])]) },
      { k: ['nu', 'cu', 'nis', 'nid', 'ci'], s: g => carp(say(2, Math.min(5, en)), cb).flatMap(([n, c]) => [[n, c, 0, 0, g.ci], ...carp(say(0, Math.min(6, en)), say(0, Math.min(6, en)), alt(c)).filter(x => x[0] || x[1]).map(x => [n, c, ...x])]) },
      { k: ['ce', 'kol', 'sc'], s: () => carp(cap(8, 14), ['2', '3', '4'], ar(5, 25)) }, { k: ['so'], s: () => carp(ar(5, 30)) },
      { k: ['ng', 'cg'], s: g => [[0, g.cg], ...carp(say(2, 12, 2), cap(10, 18))] },
      // Mesnette alt donatı üsttekinin yarısından az olamaz: ikisi ayrı ayrı denenince artırılamayan çubuklar birlikte denenir
      { k: ['na', 'nia', 'nis', 'nid'], s: g => carp(yakin(g.na).filter(x => x > 1 && x <= en), [...new Set([0, n0(g.nia)])], yakin(g.nis), yakin(g.nid)) }] };
  }
  if (tip === 'perde' || tip === 'kperde') {
    const cu = cap(12, 32);
    return { kilit: { k: ['cu'], s: cu.map(c => [c]) }, l: [
      tip === 'perde' ? { k: ['nu', 'cu'], s: () => carp(say(4, 30, 2), cu) } : { k: ['nu', 'nek', 'cu'], s: () => carp(say(4, 20, 2), say(1, 5), cu) },
      izgara('cd', 'sd', 8, 20, 10), izgara('cy', 'sy', 8, 20, 8), { k: ['ce', 'cuc', 'se'], s: () => carp(cap(8, 14), say(0, 8), ar(5, 20)) },
      { k: ['cc', 'cm2'], s: () => carp(cap(8, 12), [4, 5, 6, 8, 10, 12.5, 15, 18, 20, 25]) }] };
  }
  if (tip === 'doseme') return { l: [['cax', 'sax'], ['cay', 'say'], ['cux', 'sux'], ['cuy', 'suy']].map(([c, s]) => izgara(c, s, 8, 16)) };
  if (tip === 'temel') return { l: [izgara('cax', 'sax', 10, 28), izgara('cay', 'say', 10, 28), ...(g0.ustVar ? [izgara('cu', 'su', 8, 20)] : [])] };
  if (tip === 'radye') return { l: [['ax', 'asx'], ['ay', 'asy'], ['ux', 'usx'], ['uy', 'usy']].map(([c, s]) => izgara(c, s, 10, 32)) };
  if (tip === 'bagkirisi') return { l: [{ k: ['nu', 'na', 'cb'], s: () => carp(say(2, 8), say(2, 8), cap(12, 25)) }, izgara('ce', 's', 8, 12, 5)] };
  if (tip === 'asmolen') { const n = g0.et ? [2, 3] : [1, 2, 3]; return { l: [{ k: ['na', 'ca'], s: () => carp(n, cap(8, 22)) }, { k: ['nu', 'cu'], s: () => carp(n, cap(8, 22)) }, ...(g0.et ? [izgara('ce', 'se', 6, 10)] : []), izgara('ch', 'sh', 6, 10, 10)] }; }
  if (tip === 'merdiven') return { l: [izgara('ca', 'sa', 8, 18), izgara('cd', 'sd', 8, 12), izgara('cu', 'su', 8, 18)] };
  if (tip === 'balkon') return { l: [izgara('cu', 'su', 8, 18), izgara('cd', 'sd', 8, 12), ...(g0.alt ? [izgara('ca', 'sa', 8, 12)] : [])] };
  if (tip === 'kkonsol') return { l: [{ k: ['n1', 'c1', 'sira'], s: () => carp(say(2, 10), cap(10, 28), ['1', '2']).filter(x => x[2] === '1' || x[0] > 3) }, { k: ['ne', 'ce'], s: () => carp(say(2, 9), cap(8, 14)) }, { k: ['nv', 'cv'], s: g => [[0, g.cv], ...carp(say(1, 8), cap(8, 14))] }, { k: ['cm'], s: () => carp(cap(10, 22)) }] };
  if (tip === 'istinat') return { l: [...[['cv', 'sv', 28], ['cax', 'sax', 25], ['cux', 'sux', 28], ['cay', 'say', 20], ['cuy', 'suy', 20], ['cf', 'sf', 16], ['ch', 'sh', 16]].map(([c, s, x]) => izgara(c, s, 8, x)), ...(g0.dis ? [izgara('cd', 'sd', 8, 20)] : [])] };
  if (tip === 'kazikli') return { l: [izgara('cax', 'sax', 12, 32), izgara('cay', 'say', 12, 32), ...(g0.ustVar ? [izgara('cu', 'su', 10, 20)] : []), { k: ['np', 'cp'], s: () => carp(say(5, 24), cap(12, 32)) }, { k: ['cs', 'ss'], s: () => carp(cap(8, 16), ar(4, 25)) }, { k: ['sn'], s: () => carp(ar(5, 30)) }] };
  return null;
}

/* Sağlanmayan satırın büyüklüğü: aradığı değerden ne kadar uzakta */
const kes = x => 0.01 + Math.min(10, x > 0 ? x : 0);
export function satirCeza(r) {
  if (r.durum !== 'uygunsuz') return 0; if (r.oran != null) return kes(r.oran - 1);
  if (typeof r.deger === 'number' && typeof r.sinir === 'number') { const s = Math.abs(r.sinir) || 1, f = r.yon === '≥' ? r.sinir - r.deger : r.deger - r.sinir; return isFinite(f) ? kes(f / s) : 10; }
  return 1;
}
const iz = r => r.madde + '|' + r.ad;

/* o: { cap: kullanılabilir çaplar, adim: aralık adımı (cm), sure: süre sınırı (ms), nefes: araya girme, ilerle(oran), iptal() } */
export async function oner(el, ayar, elemanlar, o_ = {}) {
  const o = { cap: ONER_CAP, adim: 1, sure: 20000, ...o_ }, T = TIP[el.tip], K = kumeler(el.tip, el.g, o); if (!K) return null;
  const gorunen = new Set(alanlar(el, T.mod, ayar, elemanlar).flatMap(([, l]) => l.map(f => f.k))), A = K.l.filter(x => x.k.every(k => gorunen.has(k))), bas = performance.now(); let son = bas, is = 0;
  const kimlik = g => A.map(x => x.k.map(k => g[k])).join(), B = elemanlar.filter(e => e.id !== el.id && e.tip === 'dugum' && T.mod && (TIP.dugum.mod.bagli || []).some(k => e.g[k] === el.id)), AG = new Map(), DG = new Map(), BG = new Map();
  const yerli = g => elemanlar.map(e => e.id === el.id ? { ...e, g } : e), ust = T.mod.katli ? elemanlar.filter(x => x.tip === el.tip && x.id !== el.id && x.g.alt === el.id) : [];
  const nefes = async () => { const t = performance.now(); if (t - son < 28) return t - bas > o.sure; if (o.iptal && o.iptal()) throw new Error('iptal'); if (o.nefes) await o.nefes(); son = performance.now(); return son - bas > o.sure; };
  // Ağırlık: yalnız çubuklar kurulur, denetim yapılmaz
  const agirlik = g => { const k = kimlik(g); let r = AG.get(k); if (!r) { try { r = tart({ ...el, g, benzer: 1 }, { u: T.mod.uret(g, ayar, { elemanlar, ayar, ust }) }, ayar); } catch { r = { kg: Infinity, adet: Infinity }; } AG.set(k, r); } return r; };
  const ceza = g => { const k = kimlik(g); let r = DG.get(k); if (!r) { is++; const h = hesapla({ ...el, g }, ayar, elemanlar), l = h.liste; r = { h: null, t: 0, uy: 0, satir: [] }; if (h.hata) r.t = 1e6; for (const x of l) { const c = satirCeza(x); if (c) { r.t += c; r.satir.push([iz(x), c]); } else if (x.durum === 'uyari') r.uy++; } DG.set(k, r); } return r; };
  const bagCeza = g => { if (!B.length) return 0; const k = kimlik(g); let r = BG.get(k); if (r == null) { const l = yerli(g); r = B.reduce((t, e) => t + hesapla({ ...e, g: { ...e.g } }, ayar, l).liste.reduce((s, x) => s + satirCeza(x), 0), 0); BG.set(k, r); } return r; };
  const uy0 = (x => x.t >= 1e6 ? 99 : x.uy)(ceza(el.g));
  let disi = null, pay = 0; // disi: bu kesitte donatıyla giderilemeyen satırlar
  const kendi = g => { const r = ceza(g); let t = 0.005 * Math.max(0, r.uy - uy0), d = 0; for (const [i, c] of r.satir) if (disi && disi.has(i)) d += c; else t += c; return t + Math.max(0, d - pay) + (r.t >= 1e6 ? 1e6 : 0); };
  const toplam = g => kendi(g) + bagCeza(g);
  // Donatı istenen çaplara ve aralık adımına uyuyor mu? Ağırlığı değiştirmeyen çap kullanılmıyor demektir
  const ALN = new Map(alanlar(el, T.mod, ayar, elemanlar).flatMap(([, l]) => l.map(f => [f.k, f]))), uyar = (g, k_ = A.flatMap(x => x.k)) => k_.every(k => {
    const f = ALN.get(k), d = n0(g[k]); if (f.b === 'cm') return Math.abs(d / o.adim - Math.round(d / o.adim)) < 1e-6; if (f.t !== 'cap' || o.cap.includes(d)) return true;
    return agirlik({ ...g, [k]: d + 2 }).kg === agirlik(g).kg;
  });

  async function sec(g, x, kilit, tam) {
    let l = x.s(g).map(v => Object.fromEntries(x.k.map((k, i) => [k, v[i]]))).filter(c => !kilit || Object.keys(kilit).every(k => !(k in c) || c[k] === kilit[k])).map(c => ({ ...g, ...c }));
    const w = []; for (const c of l) { const a = agirlik(c); if (isFinite(a.kg)) w.push({ g: c, ...a }); if (await nefes()) break; } if (!w.length) return g; w.sort((a, b) => a.kg - b.kg || a.adet - b.adet);
    // Kümenin ulaşabildiği en iyi durum: ağırlığa yayılmış örneklerden
    let hedef = uyar(g, x.k) ? toplam(g) : Infinity; const n = w.length, orn = new Set(); for (let i = 1; i <= 14; i++) orn.add(Math.min(n - 1, Math.floor(n * i / 14)));
    let t0 = performance.now(), m0 = is; const p = []; for (const i of [...orn].reverse()) { const t = toplam(w[i].g); p.push([i, t]); if (t < hedef) hedef = t; if (await nefes()) return g; }
    // Örnekler eldekinden kötüyse dar bir aralık kaçırılmıştır: bütün takımlara bakılır
    if (tam || hedef > toplam(g) + 1e-9) for (let i = n - 1; i >= 0 && hedef > 0; i--) { const t = toplam(w[i].g); p.push([i, t]); if (t < hedef) hedef = t; if (await nefes()) return g; }
    const ms = (performance.now() - t0) / Math.max(1, is - m0), eps = 1e-9 + hedef * 1e-6, olur = c => kendi(c) <= hedef + eps && toplam(c) <= hedef + eps; let i0 = 0;
    if (n * ms > 700) { const ilk = p.filter(q => q[1] <= hedef + eps).map(q => q[0]).sort((a, b) => a - b)[0]; if (ilk != null) { let ba = 0, bb = ilk; while (bb - ba > 1) { const c = (ba + bb) >> 1; if (olur(w[c].g)) bb = c; else ba = c; if (await nefes()) break; } i0 = Math.max(0, bb - Math.max(10, Math.round(500 / ms))); } }
    for (let i = i0; i < n; i++) { if (olur(w[i].g)) { let en = w[i]; for (let j = i + 1; j < n && w[j].kg <= w[i].kg * 1.02; j++) if (w[j].adet < en.adet && olur(w[j].g)) en = w[j]; return en.g; } if (await nefes()) return g; }
    return g;
  }
  async function in_(g, kilit, tur = 6, kume = A) {
    let once = ''; const gor = new Set(); let en = g, enT = uyar(g) ? toplam(g) : Infinity, enW = agirlik(g).kg;
    for (let i = 0; i < tur; i++) {
      for (const x of kume) g = await sec(g, x, kilit);
      const t = toplam(g), w = agirlik(g).kg; if (t < enT - 1e-9 || (t <= enT + 1e-9 && w < enW - 1e-9)) { en = g; enT = t; enW = w; }
      const k = kimlik(g); if (gor.has(k) || k === once) break; gor.add(k); once = k; if (performance.now() - bas > o.sure) break;
    }
    return { g: en, t: enT, kg: enW };
  }
  const iyi = (a, b) => !b || a.t < b.t - 1e-9 || (a.t <= b.t + 1e-9 && a.kg < b.kg - 1e-9) ? a : b, kl = K.kilit ? K.kilit.s : []; let en = null, adim = 0; const top = kl.length + 1, ilerle = () => o.ilerle && o.ilerle(Math.min(0.97, ++adim / (top + 1)), en);
  // Başlangıç: eldeki donatı ya da programın ilk değerleri, hangisi denetime yakınsa
  const ilk = yeniG(el.tip, ayar), bg = { ...el.g, ...Object.fromEntries(A.flatMap(x => x.k).map(k => [k, ilk[k]])) }, g0 = toplam(bg) < toplam(el.g) - 1e-9 && isFinite(agirlik(bg).kg) ? bg : el.g;
  // Boyuna donatının tutan en hafif takımları için öteki kümeler ayrı ayrı çözülür: çok ince çubuk sık etriye isteyebilir
  if (K.ana != null && A.includes(K.l[K.ana])) {
    const x = K.l[K.ana], ic = A.filter(y => y !== x), gor = new Set(), w = [];
    for (const v of x.s(g0)) { const c = { ...g0, ...Object.fromEntries(x.k.map((k, i) => [k, v[i]])) }; Object.assign(c, K.bol(c)); const k = kimlik(c); if (gor.has(k)) continue; gor.add(k); const a = agirlik(c); if (isFinite(a.kg)) w.push({ g: c, ...a }); if (await nefes()) break; }
    w.sort((a, b) => a.kg - b.kg); let hedef = Infinity; const l = [], M = 12; for (let i = 1; i <= 16; i++) hedef = Math.min(hedef, toplam(w[Math.min(w.length - 1, Math.floor(w.length * i / 16))].g));
    for (const q of w) { if (l.length >= M || (l.length && q.kg > l[0].kg * 1.3)) break; if (toplam(q.g) <= hedef + 1e-6) l.push(q.g); if (await nefes()) break; }
    for (const [i, g] of l.entries()) { en = iyi(await in_(g, null, 4, ic), en); o.ilerle && o.ilerle(0.1 + 0.8 * (i + 1) / l.length, en); if (await nefes()) break; }
  }
  for (const v of kl) { const kilit = Object.fromEntries(K.kilit.k.map((k, i) => [k, v[i]])); en = iyi(await in_({ ...g0, ...kilit }, kilit), en); ilerle(); if (performance.now() - bas > o.sure * 0.8) break; }
  en = iyi(await in_(en ? en.g : g0), en); ilerle();
  const kalanlar = g => ceza(g).satir.filter(([, c]) => c).map(x => x[0]);
  if (en.t > 0.01 && en.t < 1e6) {
    // Önce her küme eksiksiz taranır; yine kalan satırlar sabit sayılır, geri kalan için yeniden hafifletilir
    let g = en.g; for (let i = 0; i < 2; i++) { const k = kimlik(g); for (const x of A) g = await sec(g, x, null, true); if (kimlik(g) === k) break; }
    en = iyi(await in_(g), en);
    const r = ceza(en.g); disi = new Set(r.satir.map(x => x[0])); pay = r.satir.reduce((t, x) => t + x[1], 0) * 1.1; const y = await in_(en.g); if (kalanlar(y.g).every(k => disi.has(k))) en = y;
  }
  // Mevcut donatı da sağlıyorsa, daha hafifse ve istenen çap ile aralık adımına uyuyorsa o kalır
  const ms = toplam(el.g), mk = agirlik(el.g);
  if (uyar(el.g) && ms <= toplam(en.g) + 1e-9 && mk.kg <= en.kg + 1e-9) en = { g: el.g, t: ms, kg: mk.kg };
  const h1 = hesapla(el, ayar, elemanlar), h2 = hesapla({ ...el, g: en.g }, ayar, elemanlar), y2 = yerli(en.g), ad = new Map(alanlar({ ...el, g: en.g }, T.mod, ayar, elemanlar).flatMap(([b, l]) => l.map(f => [f.k, { ...f, grup: b }])));
  const degisen = A.flatMap(x => x.k).filter((k, i, l) => l.indexOf(k) === i && String(el.g[k]) !== String(en.g[k])).map(k => ({ k, f: ad.get(k), once: el.g[k], sonra: en.g[k] }));
  const bag = B.map(e => [e, hesapla(e, ayar, elemanlar), hesapla({ ...e, g: { ...e.g } }, ayar, y2)]).map(([e, a, b]) => ({ ad: e.ad, once: a.sonuc.uygunsuz, sonra: b.sonuc.uygunsuz }));
  return { g: en.g, degisen, once: { ...agirlik(el.g), sonuc: h1.sonuc, hata: h1.hata }, sonra: { ...agirlik(en.g), sonuc: h2.sonuc }, kalan: h2.liste.filter(r => r.durum === 'uygunsuz'), bag, deneme: is, sure: performance.now() - bas, erken: performance.now() - bas > o.sure };
}
function tart(el, h, ayar) { let kg = 0, adet = 0; for (const p of elemanPoz(el, h)) { if (dogrula(p).length) return { kg: Infinity, adet: Infinity }; kg += pozHesap(p, ayar).netKg; adet += p.adet; } return { kg, adet }; }
