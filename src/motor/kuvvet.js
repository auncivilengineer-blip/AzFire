/* İç kuvvet tablosu: ETABS, SAP2000 ve benzeri programların "Element Forces" çıktısını ya da AzFire şablonunu okur,
   elemanların yük birleşimlerine yazar. Çözüm programının yerel eksenlerinde V2–M3 ve V3–M2 çiftleri birlikte çalışır:
   a çifti = (V2, M3), b çifti = (V3, M2). Tepki tablosunda a = (FX, MY), b = (FY, MX), N = FZ. */
// Ondalık ayırıcı tablonun tümünden anlaşılır; "1.234" ya da "1,234" tek başına belirsizdir
const ayrac = sat => { let n = 0, v = 0; for (const s of sat) for (const x of s) { if (typeof x === 'number') continue; const m = /^[-+]?[\d.,]*([.,])(\d+)(e[-+]?\d+)?$/i.exec(String(x).trim()); if (!m) continue; const iki = /\..*,|,.*\./.test(x); if (iki || m[2].length !== 3 || /^[-+]?0?[.,]/.test(x)) m[1] === '.' ? n++ : v++; } return v > n ? ',' : n ? '.' : sat.some(s => s.some(x => /^[-+]?\d+,\d{3}$/.test(String(x).trim()))) ? ',' : '.'; };
const sayi = (x, o) => { if (typeof x === 'number') return x; let s = String(x ?? '').replace(/[\s\u00a0]/g, '').replace(/−/g, '-'); s = o === ',' ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? +s : NaN; };

export const KALAN = [['', 'Kullanma'], ['el', 'Eleman'], ['kat', 'Kat'], ['no', 'Benzersiz no'], ['ad', 'Birleşim'], ['tur', 'Yük türü'], ['adim', 'Adım (Max/Min)'], ['kon', 'Kesit yeri'], ['N', 'N (P)'], ['Va', 'V2 (Vh, Vx)'], ['Vb', 'V3 (Vb, Vy)'], ['Ma', 'M3 (Mh, Mx)'], ['Mb', 'M2 (Mb, My)'], ['T', 'T (burulma)'], ['E', 'Deprem']];
export const KUVVET_TIP = { kolon: ['h yönü', 'b yönü'], perde: null, kperde: ['x yönü', 'y yönü'], temel: ['x yönü', 'y yönü'], kiris: null };
export const KBIRIM = { kN: ['kN', 1], tf: ['tonf', 9.80665], N: ['N', 0.001], kip: ['kip', 4.4482216] };
export const MBIRIM = { kNm: ['kNm', 1], kNcm: ['kNcm', 0.01], tfm: ['tonf·m', 9.80665], Nmm: ['N·mm', 1e-6], kipft: ['kip·ft', 1.35581795], kipin: ['kip·in', 0.112984829] };

const sade = s => String(s == null ? '' : s).toLocaleLowerCase('tr').replace(/ç/g, 'c').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/\s+/g, ' ').trim();
const cekirdek = s => sade(s).replace(/\(.*?\)|\[.*?\]/g, '').trim();
function tani(b, tepki) {
  const s = cekirdek(b); if (!s) return '';
  if (/^(elem(ent)? station|step (number|num|label))$/.test(s)) return ''; if (/^(t|td|mt|torsion|burulma( momenti)?)$/.test(s)) return 'T';
  if (/unique|benzersiz|^guid/.test(s)) return 'no';
  if (/^(story|storey|kat|level|floor)( adi| name)?$/.test(s)) return 'kat';
  if (/case ?type|yuk turu|durum turu/.test(s)) return 'tur';
  if (/step ?type|^adim/.test(s)) return 'adim';
  if (/output ?case|combo|load ?case|combination|kombinasyon|birlesim|yukleme|^(case|lc|load|yuk)$/.test(s)) return 'ad';
  if (/^(station|location|konum|kesit yeri|yer|mesafe|distance|uc|section( location)?)$/.test(s)) return 'kon';
  if (/^(column|beam|pier|frame|joint|label|element|eleman|eleman adi|eleman no|kolon|kiris|perde|temel|member|object|node|dugum|point|ad|name|wall)$/.test(s)) return 'el';
  if (/^(deprem|seismic|e)$/.test(s)) return 'E';
  if (/^(p|n|nd|ned|pu|axial|fz|eksenel( kuvvet| yuk)?|normal( kuvvet)?)$/.test(s)) return 'N';
  if (tepki && /^my$/.test(s)) return 'Ma'; if (tepki && /^mx$/.test(s)) return 'Mb';
  if (/^(v2|v|vd|vh|vx|fx|shear|kesme)$/.test(s)) return 'Va'; if (/^(v3|vb|vy|fy)$/.test(s)) return 'Vb';
  if (/^(m3|m|md|mh|mx|moment)$/.test(s)) return 'Ma'; if (/^(m2|mb|my)$/.test(s)) return 'Mb';
  return '';
}
const KUV = ['N', 'Va', 'Vb', 'Ma', 'Mb', 'T'];
const birimF = s => { const t = sade(s); return /tonf|^tf|\btf|\bton/.test(t) ? 'tf' : /kip/.test(t) ? 'kip' : /\bkn/.test(t) ? 'kN' : /\bn\b/.test(t) ? 'N' : ''; };
const birimM = s => { const t = sade(s).replace(/[·.\s*]/g, '-'); return /tonf?-?m|tf-?m/.test(t) ? 'tfm' : /kip-?ft/.test(t) ? 'kipft' : /kip-?in/.test(t) ? 'kipin' : /kn-?cm/.test(t) ? 'kNcm' : /kn-?m/.test(t) ? 'kNm' : /\bn-?mm/.test(t) ? 'Nmm' : ''; };

/* Başlık satırını, sütunları, birimleri ve eksenel kuvvetin işaretini önerir */
export function kuvvetOner(sat) {
  let en = -1, sk = 2, harita = [];
  for (let i = 0; i < Math.min(sat.length, 15); i++) {
    const tepki = sat[i].some(x => /^f[xyz]$/.test(cekirdek(x))), gor = new Set(), h = sat[i].map(x => typeof x === 'number' ? '' : tani(x, tepki)).map(x => x && !gor.has(x) ? (gor.add(x), x) : '');
    if (gor.size > sk && KUV.some(k => gor.has(k))) { sk = gor.size; en = i; harita = h; }
  }
  if (en < 0) harita = Array(Math.max(0, ...sat.map(s => s.length))).fill('');
  // Aynı elemanın "Label" ve "Unique Name" sütunları birlikte gelir; eleman sütunu yoksa benzersiz ad onun yerine geçer
  if (!harita.includes('el') && harita.includes('no')) harita[harita.indexOf('no')] = 'el';
  const bul = (ks, f) => { for (const i of harita.keys()) if (ks.includes(harita[i])) for (const r of [en, en + 1]) { const b = f(String(sat[r]?.[i] ?? '').replace(/^[^([]*(?=[([])/, r === en ? '' : '$&')); if (b) return b; } return ''; };
  const F = bul(['N', 'Va', 'Vb'], birimF) || 'kN', M = bul(['Ma', 'Mb'], birimM) || ({ kN: 'kNm', tf: 'tfm', N: 'Nmm', kip: 'kipft' })[F];
  const q = { baslik: en, harita, F, M, ond: ayrac(sat.slice(en + 1)) }, l = kuvvetSatir(sat, { ...q, basinc: 1 }).satir, top = l.reduce((t, r) => t + r.N, 0);
  return { ...q, basinc: top < 0 ? -1 : 1 };
}
const KONUM = s => { const t = sade(s); return /^(top|ust|tepe|end|son|j)/.test(t) ? 1 : /^(bot|alt|taban|start|bas|i$)/.test(t) ? 0 : NaN; };
export const depremMi = ad => /deprem|seism|quake|spec|(^|[^a-zçğıöşü])(r?s?e|eq|dx|dy|rs)[xyzd]?\d*([^a-zçğıöşü]|$)|[ıiİ]f|[+−-]\s*\d*[.,]?\d*\s*e/i.test(ad);
/* Tablodan kayıtlar: { el, kat, no, ad, kon, N (basınç +), Va, Vb, Ma, Mb, T } */
export function kuvvetSatir(sat, o) {
  const ix = k => o.harita.indexOf(k), al = (s, k) => ix(k) < 0 ? '' : s[ix(k)], f = (KBIRIM[o.F] || KBIRIM.kN)[1], m = (MBIRIM[o.M] || MBIRIM.kNm)[1], satir = [], atlanan = []; let sonEl = '', sonKat = '';
  const e = ix('E') >= 0;
  sat.slice(o.baslik + 1).forEach((s, i) => {
    let el = String(al(s, 'el')).trim(), kat = String(al(s, 'kat')).trim(); const ku = KUV.map(k => ix(k) < 0 ? 0 : sayi(al(s, k), o.ond));
    if (!KUV.some((k, j) => ix(k) >= 0 && isFinite(ku[j]))) { if (i && s.some(x => x !== '')) atlanan.push(o.baslik + 2 + i); return; } // birim satırı ya da boş satır
    if (el) { sonEl = el; sonKat = kat || sonKat; } else { el = sonEl; kat = kat || sonKat; } if (!el) { atlanan.push(o.baslik + 2 + i); return; }
    const [N, Va, Vb, Ma, Mb, T] = ku.map(x => isFinite(x) ? x : 0), ad0 = String(al(s, 'ad')).trim() || 'Yükleme', ad = [ad0, String(al(s, 'adim')).trim()].filter(Boolean).join(' '), kn = al(s, 'kon'), k1 = sayi(kn, o.ond);
    satir.push({ el, kat, no: String(al(s, 'no')).trim(), ad, yuk: ad0, tur: String(al(s, 'tur')).trim(), kon: isFinite(k1) ? k1 : KONUM(kn), N: o.basinc * f * N, Va: f * Va, Vb: f * Vb, Ma: m * Ma, Mb: m * Mb, ...(ix('T') >= 0 && { T: m * T }), E: e ? /^(e|x|1|evet|true|yes|var|✓)$/i.test(String(al(s, 'E')).trim()) : depremMi(ad0) });
  });
  return { satir, atlanan };
}
export const kaynakAd = r => r.kat ? r.kat + ' / ' + r.el : r.el;
// Birleşim listesi; "Combination" türü varsa yalnız onlar seçili gelir
export function birlesimler(satir) {
  const m = new Map(), kom = satir.some(r => /comb|birle/i.test(r.tur)); for (const r of satir) if (!m.has(r.yuk)) m.set(r.yuk, { ad: r.yuk, al: !kom || /comb|birle/i.test(r.tur), E: r.E });
  return [...m.values()];
}
const duz = s => sade(s).replace(/[\s_\-./]/g, '');
/* Proje elemanına karşılık gelen kaynak: ad, kat + ad ya da benzersiz no */
export function eslestir(elemanlar, satir) {
  const k = new Map(); for (const r of satir) { const s = kaynakAd(r); for (const a of [r.el, s, r.no]) if (a) { const d = duz(a); if (!k.has(d)) k.set(d, new Set()); k.get(d).add(s); } }
  return elemanlar.filter(e => e.tip in KUVVET_TIP).map(e => { const b = k.get(duz(e.ad)); return { id: e.id, kaynak: b && b.size === 1 ? [...b][0] : '' }; });
}
const yuv = x => Math.round(x * 10) / 10, mut = Math.abs;
const gkat = ad => { const m = /(\d+(?:[.,]\d+)?)\s*(?:\*|·|x)?\s*(?:G|D)(?![a-zçğıöşü])/i.exec(ad); return m ? +m[1].replace(',', '.') : 1; };
/* Seçilen kaynakların kayıtlarından elemanın alanları. cevir: a ve b çiftleri yer değiştirir */
export function kuvvetAlan(tip, satir, { cevir = false } = {}) {
  const gr = new Map(); for (const r of satir) { const k = kaynakAd(r) + '|' + r.ad; if (!gr.has(k)) gr.set(k, []); gr.get(k).push(r); }
  const cok = new Set(satir.map(kaynakAd)).size > 1, ek = r => r.ad + (cok ? ' · ' + r.el : ''), a = cevir ? 'b' : 'a', b = cevir ? 'a' : 'b';
  if (tip === 'kiris') {
    const q = { Msol: 0, Msolp: 0, Mac: 0, Msag: 0, Msagp: 0, Vd: 0, ...(satir.some(r => r.T !== undefined) && { Td: 0 }) }, M = 'M' + a, V = 'V' + a, l = [...gr.values()].map(x => x.length > 1 && x.every(r => isFinite(r.kon)) ? [...x].sort((p, r) => p.kon - r.kon) : x);
    const ort = f => { const d = l.flatMap(f); return d.reduce((t, r) => t + r[M], 0) / Math.max(1, d.length); }, ters = ort(x => [x[0], x.at(-1)]) > ort(x => x.slice(1, -1).length ? x.slice(1, -1) : [{ [M]: 0 }]) && l.some(x => x.length > 2) ? -1 : 1;
    for (const x of l) { const s = ters * x[0][M], e = ters * x.at(-1)[M]; q.Msol = Math.max(q.Msol, -s); q.Msolp = Math.max(q.Msolp, s); q.Msag = Math.max(q.Msag, -e); q.Msagp = Math.max(q.Msagp, e); for (const r of x.slice(1, -1)) q.Mac = Math.max(q.Mac, ters * r[M]); for (const r of x) { q.Vd = Math.max(q.Vd, mut(r[V])); if ('Td' in q) q.Td = Math.max(q.Td, mut(r.T || 0)); } }
    for (const k in q) q[k] = yuv(q[k]); return { g: q, ters, not: l.some(x => x.length > 2) ? '' : 'Açıklık momenti için ara kesit yok' };
  }
  const yuk = [];
  for (const x of gr.values()) {
    const V1 = Math.max(...x.map(r => mut(r['V' + a]))), V2 = Math.max(...x.map(r => mut(r['V' + b]))), sec = x.filter((r, i) => !x.some((q, j) => j !== i && mut(q.Ma) >= mut(r.Ma) && mut(q.Mb) >= mut(r.Mb) && (mut(q.Ma) > mut(r.Ma) || mut(q.Mb) > mut(r.Mb) || j < i)));
    for (const r of sec) {
      const t = { ad: ek(r), N: yuv(r.N) }, M1 = r['M' + a], M2 = r['M' + b];
      if (tip === 'kolon') Object.assign(t, { Mb: yuv(mut(M2)), Mh: yuv(mut(M1)), Vb: yuv(V2), Vh: yuv(V1), E: r.E });
      else if (tip === 'perde') Object.assign(t, { M: yuv(mut(M1)), V: yuv(V1), E: r.E });
      else if (tip === 'kperde') Object.assign(t, { Mx: yuv(M1), My: yuv(M2), Vx: yuv(V1), Vy: yuv(V2), E: r.E });
      else Object.assign(t, { Mx: yuv(M1), My: yuv(M2), Vx: yuv(r['V' + a]), Vy: yuv(r['V' + b]), kg: r.kg === undefined ? gkat(r.yuk) : Math.round(r.kg * 1000) / 1000 });
      yuk.push(t);
    }
  }
  const g = { yukler: yuk }, d = yuk.filter(r => r.E); if (tip !== 'temel' && d.length) g.Ndm = Math.max(0, ...d.map(r => r.N));
  return { g, not: '' };
}
/* Boş ya da dolu şablon: projedeki elemanlar ve bugünkü kuvvetleri, aynı tablodan geri okunabilir */
export const SABLON = ['Eleman', 'Birleşim', 'Deprem', 'Kesit yeri', 'N (kN)', 'V2 (kN)', 'V3 (kN)', 'M2 (kNm)', 'M3 (kNm)', 'T (kNm)'];
export function kuvvetSablon(elemanlar) {
  const l = [], e = x => x ? 'E' : '';
  for (const q of elemanlar) {
    const g = q.g; if (q.tip === 'kiris') { const T = +g.Td || 0; l.push([q.ad, 'Zarf', '', 0, 0, +g.Vd || 0, 0, 0, -(+g.Msol || 0), T], [q.ad, 'Zarf', '', 0.5, 0, 0, 0, 0, +g.Mac || 0, 0], [q.ad, 'Zarf', '', 1, 0, -(+g.Vd || 0), 0, 0, -(+g.Msag || 0), T]); if (+g.Msolp || +g.Msagp) l.push([q.ad, 'Zarf, ters yön', 'E', 0, 0, 0, 0, 0, +g.Msolp || 0, 0], [q.ad, 'Zarf, ters yön', 'E', 1, 0, 0, 0, 0, +g.Msagp || 0, 0]); }
    else if (q.tip in KUVVET_TIP) for (const y of g.yukler || []) l.push(q.tip === 'kolon' ? [q.ad, y.ad, e(y.E), '', y.N, y.Vh, y.Vb, y.Mb, y.Mh, ''] : q.tip === 'perde' ? [q.ad, y.ad, e(y.E), '', y.N, y.V, 0, 0, y.M, ''] : [q.ad, y.ad, e(y.E), '', y.N, y.Vx, y.Vy, y.My, y.Mx, '']);
  }
  return [SABLON, ...l];
}
/* Yalın yük şablonu: her eleman için G, Q, Ex, Ey satırları; kirişte sol mesnet, açıklık ortası, sağ mesnet */
export const yalinSablon = elemanlar => [SABLON.map((x, i) => i === 1 ? 'Yük' : x).filter((_, i) => i !== 2), ...elemanlar.filter(e => e.tip in KUVVET_TIP).flatMap(q => ['G', 'Q', 'Ex', 'Ey'].flatMap(y => (q.tip === 'kiris' ? [0, 0.5, 1] : ['']).map(k => [q.ad, y, k, 0, 0, 0, 0, 0, ''])))];
