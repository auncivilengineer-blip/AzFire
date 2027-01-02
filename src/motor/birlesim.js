/* Yük birleşimleri: yalın yüklerden (G, Q, S, W, Ex, Ey) seçilen yönetmeliğin birleşimleri.
     TBDY 2018 4.4.2, 4.4.4 ve TS 500 6.2.6 · ACI 318-19 5.3.1, ASCE 7-16 2.3.6, 12.4.2, 12.5 · EN 1990 6.4.3 (6.10), EN 1998-1 3.2.4, 4.3.3.5
   Katsayılar yüklerin sabit, hareketli, kar, rüzgâr ve deprem payıdır; düşey deprem etkisi sabit yük katsayısının içindedir. */
import { kod } from './kural.js';
import { n0, tr } from './bicim.js';
import { depremMi, kaynakAd, kuvvetAlan } from './kuvvet.js';
import { etkinAyar } from './sismik.js';

export const YUKTUR = [['', 'Kullanma'], ['G', 'Sabit yük'], ['Q', 'Hareketli yük'], ['S', 'Kar'], ['W', 'Rüzgâr'], ['Ex', 'Deprem, x yönü'], ['Ey', 'Deprem, y yönü']];
/* EN 1990 Çizelge A1.1: hareketli yük sınıfı → ψ0, ψ1, ψ2 */
export const PSI = { A: ['A, B: konut, ofis', 0.7, 0.5, 0.3], C: ['C, D: toplantı, mağaza', 0.7, 0.7, 0.6], E: ['E: depo', 1, 0.9, 0.8] };
const SIM = { tr: { G: 'G', Q: 'Q', S: 'S', W: 'W' }, aci: { G: 'D', Q: 'L', S: 'S', W: 'W' }, ec: { G: 'G', Q: 'Q', S: 'S', W: 'W' } };

/* Projeden gelen değerler. ρ: ASCE 7-16 12.3.4, SDC D–F; iki yönlü birleştirme ASCE 7'de SDC C ve üstünde (12.5) */
export function birlesimAyar(D) {
  const a = etkinAyar(D); if (kod(D.ayar) !== 'aci') return { SDS: a.SDS, ro: 1, ikiYon: true };
  return { SDS: a.SDS, ro: /[DEF]/.test(a.sdc) ? n0(D.deprem.uRo) || 1.3 : 1, ikiYon: !/[AB]/.test(a.sdc) };
}

/* Birleşimler: [{ ad, k: {G,Q,S,W,Ex,Ey}, E, madde }]. var: kullanılan yük türleri; o: {SDS, ro, psi, ikiYon} */
export function birlesimListe(ayar, var_, o = {}) {
  const K = kod(ayar), s = SIM[K], v = new Set(var_), SDS = n0(o.SDS), ro = n0(o.ro) || 1, [, p0, , p2] = PSI[o.psi] || PSI.A, l = [], has = k => v.has(k);
  const yaz = k => ['G', 'Q', 'S', 'W'].filter(x => k[x] && has(x)).map(x => (Math.abs(k[x] - 1) < 1e-9 ? '' : tr(k[x], 3)) + s[x]).join('+');
  const koy = (madde, k, son = '', E = false) => { const q = Object.fromEntries(Object.entries(k).filter(([a, x]) => x && has(a))); if (q.G || E) { const ad = yaz(k) + son; if (!l.some(x => x.ad === ad)) l.push({ ad, k: q, E, madde }); } };
  // Yatay deprem: bir yön tam, dik yön 0,3; x ve y yer değiştirir
  const yon = has('Ex') && has('Ey') && o.ikiYon !== false ? [[1, 0.3], [0.3, 1]] : [...(has('Ex') ? [[1, 0]] : []), ...(has('Ey') ? [[0, 1]] : [])];
  const yad = ([a, b]) => [a ? (a === 1 ? '' : tr(a, 2)) + 'Ex' : '', b ? (b === 1 ? '' : tr(b, 2)) + 'Ey' : ''].filter(Boolean).join('+');
  if (K === 'tr') {
    koy('TS 500 Denk. 6.3', { G: 1.4, Q: 1.6, S: 1.6 });
    if (has('W')) { koy('TS 500 Denk. 6.5', { G: 1, Q: 1.3, S: 1.3, W: 1.3 }); koy('TS 500 Denk. 6.6', { G: 0.9, W: 1.3 }); }
    for (const y of yon) { const E = { Ex: y[0], Ey: y[1] }; koy('TBDY Denk. 4.11', { G: 1, Q: 1, S: 0.2, ...E }, `+${yad(y)}+0,3Ez`, true); koy('TBDY Denk. 4.12', { G: 0.9, ...E }, `+${yad(y)}−0,3Ez`, true); }
    for (const x of l) if (x.E) x.k.G = x.madde === 'TBDY Denk. 4.11' ? 1 + 0.2 * SDS : 0.9 - 0.2 * SDS; // 0,3·Ez = 0,3·(2/3)·SDS·G
  } else if (K === 'aci') {
    koy('5.3.1a', { G: 1.4 }); koy('5.3.1b', { G: 1.2, Q: 1.6, S: 0.5 });
    if (has('S')) koy('5.3.1c', { G: 1.2, S: 1.6, Q: 1 });
    if (has('W')) { koy('5.3.1d', { G: 1.2, W: 1, Q: 1, S: 0.5 }); koy('5.3.1f', { G: 0.9, W: 1 }); }
    for (const y of yon) { const R = y.map(x => x * ro), E = { Ex: R[0], Ey: R[1] }; koy('5.3.1e', { G: 1.2, Q: 1, S: 0.2, ...E }, `+${yad(R)}+Ev`, true); koy('5.3.1g', { G: 0.9, ...E }, `+${yad(R)}−Ev`, true); }
    for (const x of l) if (x.E) x.k.G += (x.madde === '5.3.1e' ? 1 : -1) * 0.2 * SDS; // Ev = 0,2·SDS·D
  } else {
    koy('EN 1990 6.10', { G: 1.35, Q: 1.5, S: 0.75, W: 0.9 });
    if (has('S')) koy('EN 1990 6.10', { G: 1.35, S: 1.5, Q: 1.5 * p0, W: 0.9 });
    if (has('W')) { koy('EN 1990 6.10', { G: 1.35, W: 1.5, Q: 1.5 * p0, S: 0.75 }); koy('EN 1990 6.10', { G: 1, W: 1.5 }); }
    for (const y of yon) { const E = { Ex: y[0], Ey: y[1] }; koy('EN 1990 6.12b', { G: 1, Q: p2, ...E }, '+' + yad(y), true); koy('EN 1990 6.12b', { G: 1, ...E }, '+' + yad(y), true); }
  }
  return l;
}

/* Yük adından tür önerisi: çözümleme programlarındaki alışılmış adlar */
export function turOner(ad, tur = '') {
  const t = String(ad).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/â/g, 'a').trim();
  if (/comb|birle/i.test(tur) || /\d\s*[gdqle](?![a-z])|[+*]/.test(t)) return '';
  if (/modal|sicak|temp|heat|creep|sunme|rotre|^ez|dz$/.test(t)) return '';
  if (/ruzgar|wind|^w([xy\d_ ]|$)/.test(t)) return 'W'; if (/kar($|[^a-z])|snow|^s\d*$/.test(t)) return 'S';
  if (/spec|quake|seism/i.test(tur) || depremMi(ad)) return /y/.test(t.replace(/seismic|quake|deprem|analy/g, '')) ? 'Ey' : 'Ex';
  if (/^(g\d*|d|dl|dead|sdl|sdead|superdead)([^a-z]|$)|dead|olu|sabit|zati|kaplama|duvar|wall|self|finish/.test(t)) return 'G';
  if (/^(q\d*|l|ll|lr)([^a-z]|$)|live|hareketli/.test(t)) return 'Q';
  return '';
}
export const spektralMi = tur => /spec|spekt/i.test(tur || '');
/* Tablo yalın yüklerden mi oluşuyor: birleşim satırı yoksa ve sabit yük tanınıyorsa */
export const yalinMi = satir => !satir.some(r => /comb|birle/i.test(r.tur)) && satir.some(r => turOner(r.yuk, r.tur) === 'G') && !satir.some(r => /\d\s*[GQDL]/.test(r.yuk));

const KUV = ['N', 'Va', 'Vb', 'Ma', 'Mb', 'T'], yakin = (a, b) => Math.abs(a - b) < 1e-3;
/* Bir yük durumunun istenen kesitteki değeri; kesit tabloda yoksa komşularından doğrusal */
function kesitte(l, x) {
  if (!isFinite(x)) return l[0]; const e = l.find(r => yakin(r.kon, x)); if (e) return e;
  const s = l.filter(r => isFinite(r.kon)).sort((a, b) => a.kon - b.kon); if (!s.length) return l[0]; if (x <= s[0].kon) return s[0]; if (x >= s.at(-1).kon) return s.at(-1);
  const i = s.findIndex(r => r.kon > x), a = s[i - 1], b = s[i], t = (x - a.kon) / (b.kon - a.kon); return Object.fromEntries(KUV.map(k => [k, n0(a[k]) + t * (n0(b[k]) - n0(a[k]))]));
}
/* Yalın yük satırlarından birleşim satırları. turler: yük adı → tür; spektral: işaretsiz (tepki spektrumu) yük adları.
   Aynı yöndeki birden çok deprem ya da rüzgâr yükü (±%5 dışmerkezlik gibi) birbirinin seçeneğidir; sabit ve hareketli yükler toplanır. */
const IM = { kolon: ['N'], perde: ['N'], kperde: ['N', 'Mx', 'My'], temel: ['N', 'Mx', 'My'] };
export function birlestir(satir, turler, liste, spektral = new Set(), tip = '') {
  const kay = new Map(); for (const r of satir) { if (!turler[r.yuk]) continue; const k = kaynakAd(r); if (!kay.has(k)) kay.set(k, new Map()); const m = kay.get(k); if (!m.has(r.yuk)) m.set(r.yuk, []); m.get(r.yuk).push(r); }
  const son = [], uyari = new Set();
  const burulma = satir.some(r => r.T !== undefined);
  for (const m of kay.values()) {
    const tum = [...m.values()].flat(), il = tum[0], yerler = []; for (const r of tum) if (!yerler.some(x => yakin(x, r.kon) || (!isFinite(x) && !isFinite(r.kon)))) yerler.push(r.kon); yerler.sort((a, b) => a - b);
    const grup = { G: [], Q: [], S: [], W: [], Ex: [], Ey: [] };
    for (const [ad, l] of m) {
      // Aynı kesitte birden çok satır: adımlar (Max/Min, dışmerkezlik adımları). Spektrumda yalnız büyük olan alınır
      const ad2 = new Map(); for (const r of l) { const a = r.ad; if (!ad2.has(a)) ad2.set(a, []); ad2.get(a).push(r); }
      let ds = [...ad2.values()]; const t = turler[ad], kat = d => d.some((r, i) => d.some((q, j) => j < i && (yakin(q.kon, r.kon) || (!isFinite(q.kon) && !isFinite(r.kon)))));
      if (spektral.has(ad)) ds = [ds.find(d => !/min$/i.test(d[0].ad.trim())) || ds[0]];
      else if (ds.some(kat)) { ds = ds.flatMap(d => { const n = []; for (const r of d) { const b = n.find(x => !x.some(q => yakin(q.kon, r.kon) || (!isFinite(q.kon) && !isFinite(r.kon)))); b ? b.push(r) : n.push([r]); } return n; }); }
      if (ds.length > 1 && 'GQS'.includes(t)) uyari.add(ad);
      if ('GQS'.includes(t)) grup[t].push(ds[0]); else for (const d of ds) grup[t].push({ d, sp: spektral.has(ad), ad, cok: ds.length > 1 });
    }
    const sec = (t, kt) => kt && grup[t].length ? grup[t] : [null];
    for (const b of liste) {
      const c = b.k; if (b.E && !(c.Ex && grup.Ex.length) && !(c.Ey && grup.Ey.length)) continue; if (c.W && !grup.W.length) continue;
      const P = KUV.length, top = x => { const o = Array(P).fill(0); for (const t of ['G', 'Q', 'S']) if (c[t]) for (const d of grup[t]) { const r = kesitte(d, x); KUV.forEach((q, i) => { o[i] += c[t] * n0(r[q]); }); } return o; };
      for (const ex of sec('Ex', c.Ex)) for (const ey of sec('Ey', c.Ey)) for (const w of sec('W', c.W)) {
        const et = [[ex, c.Ex], [ey, c.Ey], [w, c.W]].filter(x => x[0]), n = et.length, adEk = et.filter(([e]) => e.sp === false && (grup[turler[e.ad]].length > 1)).map(([e]) => e.ad).filter((a, i, d) => d.indexOf(a) === i).join(', ');
        const spek = et.some(([e]) => e.sp);
        // İşaretli yükte her yük artı ve eksi; spektrumda N, a çifti ve b çifti birbirinden bağımsız işaret alır (4 işaret + tersleri)
        const isaret = !n ? [[]] : spek ? [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]] : Array.from({ length: 2 ** n }, (_, i) => et.map((_, j) => i >> j & 1 ? -1 : 1));
        for (const s of isaret) {
          const im = !n ? '' : spek ? ' (' + (IM[tip] || ['N', 'M3', 'M2']).map((q, i) => q + (s[i] > 0 ? '+' : '−')).join(' ') + ')' : '', adi = n && !spek ? isaretli(b.ad, et.map(([e]) => turler[e.ad]), s) : b.ad + im;
          for (const x of yerler) {
            const o = top(x); et.forEach(([e, kt], j) => { const r = kesitte(e.d, x); KUV.forEach((q, i) => { const sg = spek ? (i === 0 ? s[0] : q === 'Va' || q === 'Ma' ? s[1] : s[2]) : s[j]; o[i] += sg * kt * (spek ? Math.abs(n0(r[q])) : n0(r[q])); }); });
            if (!burulma) delete o[5]; son.push({ el: il.el, kat: il.kat, no: il.no, ad: adi + (adEk ? ' [' + adEk + ']' : ''), yuk: b.ad, tur: 'Combination', kon: x, ...Object.fromEntries(KUV.map((q, i) => [q, o[i]])), E: b.E, kg: c.G || 1 });
          }
        }
      }
    }
  }
  return { satir: son, uyari: [...uyari] };
}
/* Kirişte sehim hesabı için hizmet momentleri: açıklıkta en büyük G+Q'nun kesitinde, mesnette iki ucun ortalaması (üst lif çekme artı) */
function kirisServis(satir, turler, M, ters) {
  let en = null; const r1 = x => Math.round(x * 10) / 10;
  const kay = new Map(); for (const r of satir) { const t = turler[r.yuk]; if (t !== 'G' && t !== 'Q') continue; const k = kaynakAd(r); if (!kay.has(k)) kay.set(k, new Map()); const m = kay.get(k), x = Math.round(r.kon * 1000) / 1000; if (!m.has(x)) m.set(x, { x, G: 0, Q: 0 }); m.get(x)[t] += ters * r[M]; }
  for (const m of kay.values()) { const l = [...m.values()].filter(p => isFinite(p.x)).sort((a, b) => a.x - b.x); if (l.length < 3) continue; const o = l.slice(1, -1).reduce((a, b) => b.G + b.Q > a.G + a.Q ? b : a), a = l[0], b = l.at(-1); if (!en || o.G + o.Q > en.MgA + en.MqA) en = { MgA: r1(o.G), MqA: r1(o.Q), MgM: r1(-(a.G + b.G) / 2), MqM: r1(-(a.Q + b.Q) / 2), Mg1: r1(Math.max(0, -a.G)), Mq1: r1(Math.max(0, -a.Q)), Mg2: r1(Math.max(0, -b.G)), Mq2: r1(Math.max(0, -b.Q)) }; }
  return en || {};
}
/* Bir elemanın yalın yük satırlarından form alanları */
export function yalinAlan(tip, satir, turler, liste, spektral, { cevir = false } = {}) {
  const b = birlestir(satir, turler, liste, spektral, tip), s = kuvvetAlan(tip, b.satir, { cevir }); if (s.g.yukler) s.g.yukler = sadelestir(tip, s.g.yukler);
  if (tip === 'kiris') Object.assign(s.g, kirisServis(satir, turler, cevir ? 'Mb' : 'Ma', s.ters)); return { ...s, uyari: b.uyari };
}

/* Birleşimlerden gelen yük satırlarında, aynı eksenel kuvvette her değeri başka bir satırın altında kalanlar atılır */
export function sadelestir(tip, l) {
  const A = { kolon: ['Mb', 'Mh', 'Vb', 'Vh'], perde: ['M', 'V'] }[tip], B = tip === 'temel' ? ['N', 'Mx', 'My', 'Vx', 'Vy', 'kg'] : ['N', 'Mx', 'My', 'Vx', 'Vy'];
  return l.filter((r, i) => !l.some((q, j) => j !== i && !!q.E === !!r.E && (A ? Math.abs(q.N - r.N) < 0.06 && A.every(k => q[k] >= r[k]) && (j < i || A.some(k => q[k] > r[k])) : j < i && B.every(k => q[k] === r[k]))));
}
// "G+Q+Ex+0,3Ey" adında eksi işaretli yüklerin önündeki artıyı değiştirir
export function isaretli(ad, t, s) { let a = ad; t.forEach((k, i) => { if (s[i] < 0) a = a.replace(new RegExp('\\+((?:\\d+(?:[.,]\\d+)?)?' + k + ')'), '−$1'); }); return a; }
/* Penceredeki satırlardan kuvvet kayıtları */
export function yalinSatir(tip, l) {
  const o = { el: 'e', kat: '', no: '', tur: '', E: false };
  return l.filter(r => r.tur).flatMap((r, i) => {
    const t = { ...o, ad: r.ad + '|' + i, yuk: r.ad + '|' + i, kon: NaN, N: n0(r.N), Va: 0, Vb: 0, Ma: 0, Mb: 0 };
    if (tip === 'kiris') return [[0, 'Msol', 1], [0.5, 'Mac', 0], [1, 'Msag', -1]].map(([kon, k, s]) => ({ ...t, kon, N: 0, Ma: n0(r[k]), Va: s * n0(r.V), T: n0(r.T) }));
    return [tip === 'kolon' ? { ...t, Ma: n0(r.Mh), Mb: n0(r.Mb), Va: n0(r.Vh), Vb: n0(r.Vb) } : tip === 'perde' ? { ...t, Ma: n0(r.M), Va: n0(r.V) } : { ...t, Ma: n0(r.Mx), Mb: n0(r.My), Va: n0(r.Vx), Vb: n0(r.Vy) }];
  });
}
