/* AzFire çekirdeği: kesim boyu, metraj, kesim planı ve tablo aktarımı.
   Tarayıcıda, Web Worker'da ve Node testlerinde aynı dosya çalışır.
   İç birim milimetre (tam sayı), kullanıcı ölçüleri santimetredir. */
import { BIRIM, birim, bindirme, yukari } from './malzeme.js';
import { kancaDuz } from './kural.js';
import { EN } from '../dil.js';

export const SEKIL = {
  DUZ:   { ad: 'Düz',            olcu: ['a'],           kisa: 'Düz çubuk' },
  L:     { ad: 'L (tek gönye)',  olcu: ['a', 'b'],      kisa: 'Tek ucu 90° gönyeli' },
  U:     { ad: 'U (çift gönye)', olcu: ['a', 'b', 'c'], kisa: 'İki ucu 90° gönyeli' },
  ETR:   { ad: 'Etriye',         olcu: ['a', 'b'],      kisa: 'Kapalı etriye, 135° kanca' },
  CIROZ: { ad: 'Çiroz',          olcu: ['a'],           kisa: 'İki ucu 135° kancalı' },
  CEMBER:{ ad: 'Çember etriye',  olcu: ['a'],           kisa: 'Dairesel etriye (a: dış çap), 135° kanca' },
  KIRIK: { ad: 'Kırık (merdiven)', olcu: ['a', 'b', 'c', 'd'], ist: ['a', 'c'], kisa: 'Eğik kol b, uçlarda yatay a ve c; d: eğik kolun yükselmesi' },
  SPIRAL:{ ad: 'Spiral',         olcu: ['a', 'b', 'c'], ist: ['c'], kisa: 'Sürekli helis; a: dış çap, b: adım, c: çubuğun toplam boyu' },
  OZEL:  { ad: 'Özel (hazır boy)', olcu: ['a'],         kisa: 'Boyu projeden alınmış özel şekil' }
};

// Aynı çap, şekil ve ölçü aynı pozdur. d yalnız kırık çubukta yazılır; eski kayıtlardaki kimlikler değişmesin diye öteki şekillere eklenmez
export const imza = p => [p.cap, p.sekil, p.a, p.b, p.c, ...(p.sekil === 'KIRIK' ? [p.d] : [])].join('|');

export const VARSAYILAN = {
  proje: '', santiye: '', hazirlayan: '',
  yonetmelik: 'tr',     // 'tr' TBDY 2018 + TS 500, 'aci' ACI 318-19 + ASCE 7-16, 'ec' EN 1992-1-1 + EN 1998-1
  beton: 'C30', celik: 'B420C', gammaC: 1.5,
  alfacc: 1,            // EN 1992-1-1 3.1.6, yalnız Eurocode
  suneklik: 'yuksek',   // 'yuksek', 'sinirli' ya da (ACI, EC) 'normal'
  agrega: 22,           // mm, en büyük agrega çapı
  stokBoy: 1200,        // cm
  kerf: 0,              // mm, makas/giyotin için 0
  esik: 100,            // cm, bu boydan uzun artan parça stoka döner
  alfa1: 1.5,           // TS 500: α1 = 1 + 0,5r
  bukumPayi: true,      // büküm kısalmasını düş
  yuvarla: 1,           // cm
  icCapBoyuna: 6,       // φ katı
  icCapEtriye: 5,       // φ katı (TBDY 2018 7.2.8)
  para: 'TL',           // birim fiyatların para birimi, yalnız yazı
  fiyat: 0,             // donatı, TL/ton
  fiyatBeton: 0,        // TL/m³
  fiyatKalip: 0,        // TL/m²
  stokBoyCap: {},       // çapa özel çubuk boyu, cm
  kangal: {},           // çap -> true: kangaldan kesilir, plan yapılmaz
  bindirmeCap: {}       // çap -> cm, elle girilen bindirme boyu
};

/* ---------- Kesim boyu ---------- */
// Dıştan dışa ölçülerin toplamından, her 90° büküm için düşülecek boy (mm)
export function dusum90(cap, icCap) {
  const R = icCap * cap / 2;
  return 2 * (R + cap) - Math.PI / 2 * (R + cap / 2);
}
// Ölçüleri çubuk ekseninde, kırılma noktasına kadar alınan kolların toplamından bir kırılmada düşülecek boy (mm). aci: dönüş açısı
export const dusumKirik = (cap, icCap, aci) => { const R = icCap * cap / 2 + cap / 2; return 2 * R * Math.tan(aci / 2) - R * aci; };
// 135° kancanın düz ucu yönetmeliğe göre değişir (kural.js)
export { kancaDuz };
export function kanca135(cap, icCap, ayar) {
  const R = icCap * cap / 2;
  return 0.75 * Math.PI * (R + cap / 2) + kancaDuz(cap, ayar);
}
export function kesimBoyu(p, ayar) {
  const mm = v => (+v || 0) * 10, cap = +p.cap;
  const a = mm(p.a), b = mm(p.b), c = mm(p.c);
  const d = ayar.bukumPayi !== false;
  const dB = d ? dusum90(cap, ayar.icCapBoyuna || 6) : 0;
  const icE = ayar.icCapEtriye || 5, dE = d ? dusum90(cap, icE) : 0;
  const uc = kanca135(cap, icE, ayar) - (d ? icE * cap / 2 + cap : 0);
  let L;
  switch (p.sekil) {
    case 'L':     L = a + b - dB; break;
    case 'U':     L = a + b + c - 2 * dB; break;
    case 'ETR':   L = 2 * (a + b) - 3 * dE + 2 * uc; break;
    case 'CIROZ': L = a + 2 * uc; break;
    case 'CEMBER': L = Math.PI * (a - cap) + 2 * kanca135(cap, icE, ayar); break;
    case 'SPIRAL': L = c; break;
    case 'KIRIK': L = a + b + c - ((a > 0) + (c > 0)) * (d && b > 0 ? dusumKirik(cap, ayar.icCapBoyuna || 6, Math.asin(Math.min(1, mm(p.d) / b))) : 0); break;
    default:      L = a;
  }
  const adim = (ayar.yuvarla || 1) * 10;
  return Math.max(0, Math.round(yukari(Math.round(L * 1000) / 1000, adim)));
}

export const stokMm = (cap, ayar) => Math.round(((ayar.stokBoyCap && +ayar.stokBoyCap[cap]) || ayar.stokBoy || 1200) * 10);
export const adetToplam = p => Math.max(0, Math.round((+p.adet || 0) * (p.benzer === '' || p.benzer == null ? 1 : +p.benzer || 0)));

// Çubuk boyunu aşan donatıyı bindirmeli parçalara böler. Son parça 2ℓ0'dan kısa kalmaz.
export function parcala(L, S, l0) {
  if (L <= S) return [L];
  if (l0 * 2 >= S) return null;
  const n = Math.ceil((L - l0) / (S - l0) - 1e-9);
  const p = Array(n - 1).fill(S);
  let son = L + (n - 1) * l0 - (n - 1) * S;
  if (son < 2 * l0) { const ek = 2 * l0 - son; p[n - 2] -= ek; son += ek; }
  p.push(son);
  return p;
}

// Tek poz için bütün türetilmiş değerler
export function pozHesap(p, ayar) {
  const cap = +p.cap, L = kesimBoyu(p, ayar), adet = adetToplam(p), S = stokMm(cap, ayar);
  const kangal = !!(ayar.kangal && ayar.kangal[cap]);
  const l0 = Math.round(bindirme(cap, ayar) * 10);
  const uyari = [];
  let parca = [L];
  if (!kangal && L > S) {
    parca = parcala(L, S, l0) || [L];
    if (cap > 30) uyari.push('Ø' + cap + ' bindirmeli eklenemez; manşon ya da kaynak detayı gerekir.');
    else uyari.push(parca.length + ' parçaya bölündü, ' + (parca.length - 1) + ' ek × ' + l0 / 10 + ' cm bindirme.');
  }
  const ekMm = parca.reduce((s, x) => s + x, 0) - L;
  const kg = birim(cap) / 1000;
  return { L, adet, S, kangal, parca, ekMm, uyari, netKg: L * adet * kg, ekKg: ekMm * adet * kg, kg: (L + ekMm) * adet * kg };
}

export function dogrula(p) {
  const h = [];
  if (!BIRIM[+p.cap]) h.push('Çap seçin');
  if (!SEKIL[p.sekil]) h.push('Şekil seçin');
  else for (const o of SEKIL[p.sekil].olcu) if (!(+p[o] > 0) && !SEKIL[p.sekil].ist?.includes(o)) h.push(o + ' ölçüsü eksik');
  if (p.sekil === 'KIRIK' && +p.d >= +p.b && +p.b > 0) h.push('d, b’den küçük olmalı');
  if (!(+p.adet > 0)) h.push('Adet eksik');
  return h;
}

/* ---------- Metraj ---------- */
export function metraj(pozlar, ayar) {
  const cap = {}, imalat = {};
  let net = 0, ek = 0;
  for (const p of pozlar) {
    if (dogrula(p).length) continue;
    const h = pozHesap(p, ayar), c = +p.cap;
    const r = cap[c] || (cap[c] = { cap: c, metre: 0, netKg: 0, ekKg: 0, adet: 0 });
    r.metre += (h.L * h.adet) / 1000; r.netKg += h.netKg; r.ekKg += h.ekKg; r.adet += h.adet;
    const ad = p.imalat || 'Genel';
    const m = imalat[ad] || (imalat[ad] = { ad, netKg: 0, ekKg: 0, cap: {} });
    m.netKg += h.netKg; m.ekKg += h.ekKg; m.cap[c] = (m.cap[c] || 0) + h.netKg;
    net += h.netKg; ek += h.ekKg;
  }
  return { cap: Object.values(cap).sort((a, b) => a.cap - b.cap), imalat: Object.values(imalat), netKg: net, ekKg: ek };
}
export const pozNo = cap => cap >= 8 && cap <= 12 ? '15.160.1003' : cap >= 14 && cap <= 28 ? '15.160.1004' : '';

/* ---------- Kesim optimizasyonu ---------- */
const obeb = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };

// Sınırlı sırt çantası: Σ len·k ≤ cap, k ≤ ust; Σ deger·k en büyük
export function sirtCantasi(len, ust, deger, cap) {
  const m = len.length;
  let f = new Float64Array(cap + 1);
  const sec = new Array(m);
  for (let i = 0; i < m; i++) {
    const l = len[i], v = deger[i], k = Math.min(ust[i], Math.floor(cap / l));
    if (!(v > 1e-12) || k < 1) { sec[i] = null; continue; }
    const cnt = new Uint16Array(cap + 1), g = Float64Array.from(f);
    if (k >= Math.floor(cap / l)) {
      for (let c = l; c <= cap; c++) { const t = g[c - l] + v; if (t > g[c] + 1e-12) { g[c] = t; cnt[c] = cnt[c - l] + 1; } }
    } else {
      for (let c = l; c <= cap; c++) for (let j = 1, w = l; j <= k && w <= c; j++, w += l) {
        const t = f[c - w] + j * v; if (t > g[c] + 1e-12) { g[c] = t; cnt[c] = j; }
      }
    }
    f = g; sec[i] = cnt;
  }
  const a = new Array(m).fill(0); let c = cap;
  for (let i = m - 1; i >= 0; i--) if (sec[i]) { a[i] = sec[i][c]; c -= a[i] * len[i]; }
  return { deger: f[cap], a };
}

// Sütun üretimi ile doğrusal gevşetme. Farley sınırı sayesinde alt sınır erken durulsa da geçerlidir.
function lp(len, d, cap, bitis) {
  const m = len.length, B = [], X = [], Binv = [];
  for (let i = 0; i < m; i++) {
    const k = Math.min(d[i], Math.floor(cap / len[i])), a = new Array(m).fill(0); a[i] = k;
    B.push(a); X.push(d[i] / k);
    Binv.push(new Float64Array(m)); Binv[i][i] = 1 / k;
  }
  let alt = 0;
  for (let it = 0; it < 4000; it++) {
    const y = new Float64Array(m);
    for (let i = 0; i < m; i++) { const r = Binv[i]; for (let j = 0; j < m; j++) y[j] += r[j]; }
    let z = 0; for (let j = 0; j < m; j++) z += y[j] * d[j];
    const s = sirtCantasi(len, d, y, cap);
    alt = Math.max(alt, z / Math.max(1, s.deger));
    if (s.deger <= 1 + 1e-7) break;
    const u = new Float64Array(m);
    for (let i = 0; i < m; i++) { const r = Binv[i]; let t = 0; for (let j = 0; j < m; j++) if (s.a[j]) t += r[j] * s.a[j]; u[i] = t; }
    let q = -1, en = Infinity;
    for (let i = 0; i < m; i++) if (u[i] > 1e-9) { const t = X[i] / u[i]; if (t < en - 1e-12) { en = t; q = i; } }
    if (q < 0) break;
    const pr = Binv[q], pv = u[q];
    for (let j = 0; j < m; j++) pr[j] /= pv;
    for (let i = 0; i < m; i++) if (i !== q && Math.abs(u[i]) > 1e-14) {
      const r = Binv[i], t = u[i]; for (let j = 0; j < m; j++) r[j] -= t * pr[j];
      X[i] = Math.max(0, X[i] - en * t);
    }
    X[q] = en; B[q] = s.a;
    if ((it & 7) === 7 && Date.now() > bitis) break;
  }
  return { B, X, alt };
}

const kopya = a => a.slice();
const toplam = a => a.reduce((s, x) => s + x, 0);

function ekle(plan, a, n) {
  const k = a.join(); const v = plan.get(k);
  if (v) v.n += n; else plan.set(k, { a: kopya(a), n });
}
// Sıfır talepli boyları atarak alt problemi çözer, sonucu tam boyutlu kalıba geri açar
function daralt(len, d) {
  const ix = []; for (let i = 0; i < d.length; i++) if (d[i] > 0) ix.push(i);
  return { ix, len: ix.map(i => len[i]), d: ix.map(i => d[i]), ac: a => { const t = new Array(len.length).fill(0); ix.forEach((i, j) => { t[i] = a[j]; }); return t; } };
}

// LP çözümünü aşağı yuvarlayıp kalanı yeniden çözerek tam sayılı plana iner
function dalis(len, d0, cap, bitis) {
  const plan = new Map(), taban = new Map(); let d = kopya(d0), alt = 0, ilk = true, kalan = null;
  while (toplam(d) > 0) {
    const s = daralt(len, d);
    if (!ilk && Date.now() > bitis) { sirali(len, d, cap, len.map(x => x)).forEach(v => ekle(plan, v.a, v.n)); break; }
    const r = lp(s.len, s.d, cap, bitis);
    if (ilk) alt = Math.ceil(r.alt - 1e-6);
    let oldu = false, en = -1, enV = -1;
    r.X.forEach((x, i) => {
      const n = Math.floor(x + 1e-7);
      if (n >= 1) { const a = s.ac(r.B[i]); if (uygula(d, a, n)) { ekle(plan, a, n); oldu = true; } }
      const dolu = r.B[i].reduce((t, k, j) => t + k * s.len[j], 0) / cap, v = (x - Math.floor(x + 1e-7)) + dolu * 0.3;
      if (v > enV) { enV = v; en = i; }
    });
    if (ilk) { kalan = kopya(d); plan.forEach((v, k) => taban.set(k, { a: v.a, n: v.n })); ilk = false; }
    if (!oldu) {
      const a = s.ac(r.B[en]).map((k, i) => Math.min(k, d[i]));
      doldur(len, d, cap, a); uygula(d, a, 1); ekle(plan, a, 1);
    }
  }
  return { plan, alt, kalan, taban };
}
function uygula(d, a, n) {
  for (let i = 0; i < d.length; i++) if (a[i] * n > d[i]) return false;
  for (let i = 0; i < d.length; i++) d[i] -= a[i] * n;
  return true;
}
// Kalıpta kalan boşluğu eldeki talepten büyükten küçüğe doldurur
function doldur(len, d, cap, a) {
  let b = cap - a.reduce((t, k, i) => t + k * len[i], 0);
  for (let i = 0; i < len.length; i++) { const k = Math.min(d[i] - a[i], Math.floor(b / len[i])); if (k > 0) { a[i] += k; b -= k * len[i]; } }
}
// Ağırlıklara göre her seferinde en iyi kalıbı üretip olabildiğince tekrarlar
function sirali(len, d0, cap, w) {
  const d = kopya(d0), plan = new Map();
  while (toplam(d) > 0) {
    const s = daralt(len, d), r = sirtCantasi(s.len, s.d, s.ix.map(i => w[i]), cap), a = s.ac(r.a);
    let n = Infinity; for (let i = 0; i < a.length; i++) if (a[i]) n = Math.min(n, Math.floor(d[i] / a[i]));
    uygula(d, a, n); ekle(plan, a, n);
  }
  return plan;
}
// İlk sığan, azalan sıra
function ffd(len, d0, cap) {
  const plan = new Map(), d = kopya(d0);
  while (toplam(d) > 0) {
    const a = new Array(len.length).fill(0); doldur(len, d, cap, a);
    let n = Infinity; for (let i = 0; i < a.length; i++) if (a[i]) n = Math.min(n, Math.floor(d[i] / a[i]));
    uygula(d, a, n); ekle(plan, a, n);
  }
  return plan;
}
const cubukSay = plan => { let n = 0; plan.forEach(v => { n += v.n; }); return n; };

function rasgele(tohum) { let s = tohum >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Tek stok boyu için en az çubuk. puan(plan): eşit çubukta stoka dönen parçayı büyütür
function cozTek(len, d, cap, puan, sureMs) {
  if (!toplam(d)) return { plan: new Map(), alt: 0 };
  const bas = Date.now(), bitis = bas + sureMs;
  let en = ffd(len, d, cap), enN = cubukSay(en), enP = puan(en);
  const dene = p => { const n = cubukSay(p), q = puan(p); if (n < enN || (n === enN && q > enP + 1e-9)) { en = p; enN = n; enP = q; } };
  dene(sirali(len, d, cap, len));
  const r = dalis(len, d, cap, bas + sureMs * 0.7);
  dene(r.plan);
  // Kalan problemi farklı ağırlıklarla yeniden dene
  const rnd = rasgele(12345), deneme = 160;
  for (let t = 0; t < deneme && Date.now() < bitis; t++) {
    const us = 1 + rnd() * 0.12, w = len.map(x => Math.pow(x, us) * (1 + (t ? rnd() * 0.25 : 0)));
    const p = new Map(); r.taban.forEach((v, k) => p.set(k, { a: v.a, n: v.n }));
    sirali(len, r.kalan, cap, w).forEach(v => ekle(p, v.a, v.n));
    dene(p);
  }
  return { plan: en, alt: r.alt };
}

/* kalemler: [{boy(mm), adet}], stok (mm), artiklar: [{id, boy(mm), adet}], secenek {kerf, esik (mm), sureMs} */
export function kesimPlani(kalemler, stok, artiklar, sec) {
  const kerf = Math.round(sec.kerf || 0), esik = sec.esik == null ? 1000 : sec.esik, sure = sec.sureMs || 3000, V = 0.5;
  const top = new Map();
  for (const k of kalemler) if (k.adet > 0) top.set(k.boy, (top.get(k.boy) || 0) + k.adet);
  const boy = [...top.keys()].sort((a, b) => b - a), d = boy.map(b => top.get(b));
  if (boy.some(b => b > stok)) throw new Error('Çubuk boyundan uzun parça var');
  if (!boy.length) return { kaliplar: [], yeniCubuk: 0, altSinir: 0, kanitli: true, netMm: 0, hurdaMm: 0, donenMm: 0, girenMm: 0, artikMm: 0 };
  let g = stok + kerf; for (const b of boy) g = obeb(g, b + kerf);
  for (const r of artiklar) g = obeb(g, Math.round(r.boy) + kerf);
  const len = boy.map(b => (b + kerf) / g), cap = (stok + kerf) / g;
  const artan = (a, S) => Math.max(0, S - a.reduce((t, k, i) => t + k * (boy[i] + kerf), 0));
  const donen = x => x >= esik ? x : 0;
  const puan = plan => { let t = 0; plan.forEach(v => { t += donen(artan(v.a, stok)) * v.n; }); return t; };

  const parcalar = [];
  for (const r of artiklar) for (let i = 0; i < Math.min(r.adet, 400); i++) if (r.boy <= stok) parcalar.push({ id: r.id, boy: Math.round(r.boy) });

  function aday(sira, asgari) {
    const kalanD = kopya(d), kul = [];
    for (const r of sira) {
      const s = daralt(len, kalanD); if (!s.ix.length) break;
      const c = Math.floor((r.boy + kerf) / g), q = sirtCantasi(s.len, s.d, s.len, c), a = s.ac(q.a), art = artan(a, r.boy);
      if (!toplam(a) || (art < esik && (r.boy - art) / r.boy < asgari)) continue;
      if (art >= esik && (r.boy - art) / r.boy < 0.4) continue;
      uygula(kalanD, a, 1); kul.push({ id: r.id, boy: r.boy, a, art });
    }
    return { kalanD, kul };
  }
  const adaylar = [{ kalanD: d, kul: [] }];
  if (parcalar.length) {
    const art = parcalar.slice().sort((a, b) => a.boy - b.boy), azl = art.slice().reverse();
    for (const s of [art, azl]) for (const m of [0.97, 0.88, 0.7]) adaylar.push(aday(s, m));
  }
  let en = null;
  for (const c of adaylar) {
    const s = cozTek(len, c.kalanD, cap, puan, sure / adaylar.length), n = cubukSay(s.plan);
    const kulMm = c.kul.reduce((t, k) => t + k.boy, 0), kulDonen = c.kul.reduce((t, k) => t + donen(k.art), 0), yDonen = puan(s.plan);
    const maliyet = n * stok - V * yDonen + V * (kulMm - kulDonen);
    if (!en || maliyet < en.maliyet - 1e-6) en = { maliyet, s, c, n };
  }
  const kaliplar = [], parcaYaz = a => a.map((k, i) => ({ boy: boy[i], adet: k })).filter(x => x.adet);
  const grup = new Map();
  for (const k of en.c.kul) { const key = k.id + '|' + k.a.join(); const v = grup.get(key); if (v) v.adet++; else grup.set(key, { kaynak: 'artik', artikId: k.id, stokBoy: k.boy, adet: 1, parcalar: parcaYaz(k.a), artan: k.art }); }
  kaliplar.push(...grup.values());
  kaliplar.push(...[...en.s.plan.values()].map(v => ({ kaynak: 'yeni', stokBoy: stok, adet: v.n, parcalar: parcaYaz(v.a), artan: artan(v.a, stok) })).sort((a, b) => b.adet - a.adet || a.artan - b.artan));
  let net = 0, hurda = 0, don = 0, art = 0, giren = 0;
  for (const k of kaliplar) {
    const n = k.parcalar.reduce((t, p) => t + p.boy * p.adet, 0) * k.adet, x = donen(k.artan) * k.adet;
    net += n; don += x; giren += k.stokBoy * k.adet; if (k.kaynak === 'artik') art += k.stokBoy * k.adet;
  }
  hurda = giren - net - don; // testere payı da hurdadadır
  return { kaliplar, yeniCubuk: en.n, altSinir: en.s.alt, kanitli: en.n <= en.s.alt, netMm: net, hurdaMm: hurda, donenMm: don, girenMm: giren, artikMm: art };
}

// Karşılaştırma: her poz kendi çubuğundan kesilir, artan parçaya başka poz sığdırılmaz
export function pozPozCubuk(kalemler, stok, kerf) {
  let n = 0; for (const k of kalemler) if (k.adet > 0) n += Math.ceil(k.adet / Math.max(1, Math.floor((stok + kerf) / (k.boy + kerf)))); return n;
}

/* Seçili pozları çaplara ayırıp her çap için plan üretir */
export function isPaketi(pozlar, ayar, artikStok) {
  const g = {};
  for (const p of pozlar) {
    if (dogrula(p).length) continue;
    const h = pozHesap(p, ayar), c = +p.cap;
    const r = g[c] || (g[c] = { cap: c, stok: h.S, kangal: h.kangal, kalemler: [], kangalMm: 0 });
    if (h.kangal) { r.kangalMm += h.L * h.adet; r.kalemler.push({ poz: p.poz, pozId: p.id, boy: h.L, adet: h.adet }); continue; }
    const say = new Map(); h.parca.forEach(b => say.set(b, (say.get(b) || 0) + 1));
    let i = 0; say.forEach((n, b) => { r.kalemler.push({ poz: p.poz + (h.parca.length > 1 ? '/' + String.fromCharCode(97 + i++) : ''), pozId: p.id, boy: b, adet: n * h.adet }); });
  }
  return Object.values(g).sort((a, b) => a.cap - b.cap).map(r => Object.assign(r, {
    artiklar: (artikStok || []).filter(a => +a.cap === r.cap && a.adet > 0).map(a => ({ id: a.id, boy: Math.round(a.boy * 10), adet: +a.adet })),
    kerf: Math.round(ayar.kerf || 0), esik: Math.round((ayar.esik == null ? 100 : ayar.esik) * 10)
  }));
}
export function paketCoz(r, sureMs) {
  if (r.kangal) return Object.assign({}, r, { plan: null });
  const uzun = r.kalemler.filter(k => k.boy > r.stok);
  if (uzun.length) return Object.assign({}, r, { plan: null, hata: 'Çubuk boyunu aşan ve bölünemeyen parça: ' + uzun.map(k => k.poz).join(', ') });
  const plan = kesimPlani(r.kalemler, r.stok, r.artiklar, { kerf: r.kerf, esik: r.esik, sureMs });
  return Object.assign({}, r, { plan, pozPoz: pozPozCubuk(r.kalemler, r.stok, r.kerf) });
}

/* ---------- Excel / metin aktarımı ---------- */
// "3,20" "3.20" "1.234,5" "1 200" biçimlerini okur; tam=true ise "1.200" bin iki yüzdür
export function sayi(v, tam) {
  if (typeof v === 'number') return isFinite(v) ? v : NaN;
  if (EN && /^\s*[-+−]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?\s*$/.test(v)) v = v.replace(/,/g, ''); // İngilizcede "1,200" bin iki yüzdür
  let s = String(v == null ? '' : v).trim().replace(/[ØøφΦ]/g, '').replace(/\s|\u00a0/g, '').replace(/(mm|cm|m|ad\.?|adet|pcs)$/i, '');
  if (!s) return NaN;
  const v1 = s.lastIndexOf(','), n1 = s.lastIndexOf('.');
  if (v1 >= 0 && n1 >= 0) s = v1 > n1 ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (v1 >= 0) s = s.replace(',', '.');
  else if (tam && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^[-+]?\d*\.?\d+$/.test(s) ? +s : NaN;
}
const sade = s => String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ı/g, 'i').replace(/i̇/g, 'i').trim();
export function sutunTani(baslik) {
  const s = sade(baslik).replace(/\(.*?\)|\[.*?\]/g, '').trim();
  if (!s) return '';
  if (/^(a|b|c)$/.test(s)) return s;
  if (/benzer|eleman (adedi|sayisi)|tekrar|of (identical |similar )?(members|elements|units)|^(members|multiplier|repeat)$|identical|similar/.test(s)) return 'benzer';
  if (/^(cap|ø|φ|fi|donati capi|cap mm|d|size|bar size|db)$|\bcap|\bdia/.test(s)) return 'cap';
  if (/adet|adedi|sayi|quantity|number of|no\.? of|^(qty|pcs|pieces|count|bars)\b/.test(s)) return 'adet';
  if (/boy|uzunluk|^l$|length/.test(s)) return 'boy';
  if (/sekil|form|tip|shape/.test(s)) return 'sekil';
  if (/^poz|^no$|poz no|\bmark\b/.test(s)) return 'poz';
  if (/^yer|aciklama|not|eleman|description|remark|member|location/.test(s)) return 'not';
  if (/imalat|yer|kat|mahal|grup|group|story|storey|floor|level/.test(s)) return 'imalat';
  return '';
}
function sekilTani(v) {
  const s = sade(v);
  if (SEKIL[String(v).trim().toUpperCase()]) return String(v).trim().toUpperCase();
  if (/spiral|fret|helis|helix/.test(s)) return 'SPIRAL'; if (/cember|daire|circular|ring/.test(s)) return 'CEMBER'; if (/ciroz|cross ?tie/.test(s)) return 'CIROZ'; if (/^kirik|^cranked/.test(s)) return 'KIRIK'; if (/etriye|stirrup|hoop|\btie/.test(s)) return 'ETR';
  if (/^u|cift/.test(s)) return 'U'; if (/^l|gonye/.test(s)) return 'L'; if (/ozel|special|custom/.test(s)) return 'OZEL';
  return 'DUZ';
}
export function metniAyir(t) {
  const sat = String(t).replace(/\r/g, '').split('\n').filter(x => x.trim());
  const ayr = sat.some(x => x.includes('\t')) ? '\t' : sat.some(x => x.includes(';')) ? ';' : /\S {2,}\S/.test(sat[0] || '') ? / {2,}/ : / +/;
  return sat.map(x => x.split(ayr).map(y => y.trim()));
}
// satirlar: hücre dizileri. harita: sütun -> alan. birim: boy ve ölçülerin birimi (cm'ye çevrilir)
export function haritaOner(satirlar) {
  let en = -1, enSkor = 1, harita = [];
  for (let i = 0; i < Math.min(satirlar.length, 15); i++) {
    const h = satirlar[i].map(x => typeof x === 'number' ? '' : sutunTani(x)), gor = new Set(), t = h.map(x => x && !gor.has(x) ? (gor.add(x), x) : '');
    if (gor.size > enSkor && gor.has('cap')) { enSkor = gor.size; en = i; harita = t; }
  }
  if (en < 0) {
    const n = Math.max(0, ...satirlar.map(s => s.length));
    harita = n === 3 ? ['cap', 'boy', 'adet'] : n === 4 ? ['poz', 'cap', 'boy', 'adet'] : n === 5 ? ['poz', 'cap', 'boy', 'adet', 'benzer'] : Array(n).fill('');
  }
  const u = [...new Set(Object.values(sutunBirim(satirlar, harita, en)))];
  return { baslik: en, harita, birim: u.length > 1 ? 'sutun' : u[0] || 'cm' };
}
// Uzunluk sütunlarının birimi: başlıkta yazıyorsa oradan, yazmıyorsa değerlerin büyüklüğünden. "Kesim boyu (m)" ile "a (cm)" aynı tabloda olabilir.
function sutunBirim(satirlar, harita, baslik) {
  const yaz = i => { const m = /[([]\s*(mm|cm|m)\s*[)\]]/i.exec(baslik >= 0 ? String(satirlar[baslik]?.[i] ?? '') : ''); return m ? m[1].toLowerCase() : ''; };
  const enb = l => Math.max(0, ...satirlar.slice(baslik + 1).flatMap(s => l.map(i => sayi(s[i])).filter(x => x > 0))), o = {};
  for (const [gr, sinir] of [[['boy'], 60], [['a', 'b', 'c'], 14]]) {
    const l = gr.filter(k => harita.includes(k)), mx = enb(l.map(k => harita.indexOf(k)).filter(i => !yaz(i)));
    for (const k of l) o[k] = yaz(harita.indexOf(k)) || (mx && mx <= sinir ? 'm' : mx > 6000 ? 'mm' : 'cm');
  }
  return o;
}
export function satirdanPoz(satirlar, harita, baslik, birim) {
  const sb = birim === 'sutun' ? sutunBirim(satirlar, harita, baslik) : {}, poz = [], atlanan = [];
  const al = (s, ad) => { const i = harita.indexOf(ad); return i < 0 ? undefined : s[i]; };
  satirlar.forEach((s, i) => {
    if (i <= baslik) return;
    const cap = Math.round(sayi(al(s, 'cap'))), adet = sayi(al(s, 'adet'), true);
    // cm ve mm'de "1.160" bin yüz altmıştır, m'de 1,16
    const uz = ad => { const u = sb[ad] || (birim === 'sutun' ? 'cm' : birim), x = sayi(al(s, ad), u !== 'm'); return isFinite(x) ? Math.round(x * (u === 'm' ? 100 : u === 'mm' ? 0.1 : 1) * 10) / 10 : ''; }, boy = uz('boy');
    let sekil = al(s, 'sekil') ? sekilTani(al(s, 'sekil')) : 'DUZ';
    const p = { poz: String(al(s, 'poz') ?? '').trim(), imalat: String(al(s, 'imalat') ?? '').trim(), not: String(al(s, 'not') ?? '').trim(), cap, sekil, a: uz('a'), b: uz('b'), c: uz('c'), adet: Math.round(adet), benzer: Math.round(sayi(al(s, 'benzer'), true)) || 1 };
    if (sekil === 'KIRIK') { const e = /\bd\s*=\s*([\d.,]+)/.exec(String(al(s, 'sekil'))); p.d = e ? sayi(e[1]) : ''; for (const k of ['a', 'c']) if (p[k] === '') p[k] = 0; }
    if (boy > 0 && (sekil === 'DUZ' || p.a === '' || SEKIL[sekil].olcu.some(o => !(p[o] > 0) && !SEKIL[sekil].ist?.includes(o)))) { if (sekil !== 'DUZ') p.sekil = 'OZEL'; p.a = boy; p.b = p.c = ''; }
    if (dogrula(p).length) { if (['cap', 'boy', 'a', 'adet'].some(k => String(al(s, k) ?? '').trim()) || /\d/.test(p.poz)) atlanan.push({ satir: i + 1, neden: dogrula(p).join(', ') }); return; }
    poz.push(p);
  });
  return { pozlar: poz, atlanan };
}
