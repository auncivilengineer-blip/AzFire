/* Proje dosyası: boş proje, okuma ve denetleme, v1'den geçiş, kesim partileri, örnek proje. */
import { VARSAYILAN, SEKIL, adetToplam, dogrula } from './cekirdek.js';
import { CAPLAR, birim, betonlar, celikler } from './malzeme.js';
import { kod, KOD_AYAR, SUNEKLIK, ILK_SUNEKLIK } from './kural.js';
import { varsayilan as varsayilanDeprem, denetleVeri } from './sismik.js';
import { TIP, yeniG } from './eleman.js';
import { adCevir } from './adlar.js';
import { YUKTUR } from './birlesim.js';
import { HAT, YUK_TUR, MES_TUR, DUZEN, mesBos, hatKiris } from './hat.js';
import { BINA, binaBos, denetleBina } from './tasiyici/veri.js';

const kopya = x => JSON.parse(JSON.stringify(x));
export const bos = (y = 'tr') => ({ v: 2, ayar: { ...kopya(VARSAYILAN), ...KOD_AYAR[y], yonetmelik: y, suneklik: ILK_SUNEKLIK[y], dts: 'oto' }, deprem: kopya(varsayilanDeprem), bina: binaBos(), elemanlar: [], hatlar: [], pozlar: [], stok: [], partiler: [], sayac: { id: 1, stok: 1, parti: 1, el: 1 } });

const metin = (v, n = 200) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
const sayiMi = v => v === '' || v == null ? '' : isFinite(+v) ? +v : '';
const dizi = v => Array.isArray(v) ? v : [];
/* Dosyadan gelen nesneyi varsayılanın biçimine zorlar: bilinmeyen alan atılır, sayı alanına yazı girmez */
function uydur(vars, gelen, n = 2000) {
  const o = {};
  for (const k in vars) {
    const v = vars[k], x = gelen ? gelen[k] : undefined;
    if (x === undefined || x === null) { o[k] = kopya(v); continue; }
    if (Array.isArray(v)) o[k] = dizi(x).filter(y => y && typeof y === 'object').slice(0, n).map(y => v.length ? uydur(v[0], y) : {});
    else if (v && typeof v === 'object') o[k] = Object.fromEntries(Object.entries(typeof x === 'object' ? x : {}).filter(([, z]) => ['number', 'string', 'boolean'].includes(typeof z)).slice(0, 60).map(([a, z]) => [a, typeof z === 'string' ? sayiMi(z) : z]));
    else if (typeof v === 'boolean') o[k] = x === true || x === 'true';
    else if (typeof v === 'number') o[k] = sayiMi(x);
    else o[k] = v === '' ? (typeof x === 'number' ? x : metin(x)) : typeof x === 'number' ? String(x) : metin(x);
  }
  return o;
}
const yalinOku = y => ({ ad: metin(y.ad, 60), tur: YUKTUR.some(t => t[0] === y.tur) ? y.tur : '', ...Object.fromEntries(Object.entries(y).filter(([k]) => /^(N|M[a-zA-Z]*|V[a-z]?|T)$/.test(k)).slice(0, 12).map(([k, v]) => [k, sayiMi(v)])) });
const secili = (v, l, y) => l.includes(v) ? v : y;

export function yukle(girdi) {
  const j = typeof girdi === 'string' ? JSON.parse(girdi) : girdi;
  if (!j || typeof j !== 'object' || !j.ayar || !Array.isArray(j.pozlar)) throw new Error('Bu bir AzFire proje dosyası değil.');
  const t = bos(), D = bos();
  D.ayar = uydur(t.ayar, j.ayar);
  D.ayar.yonetmelik = kod(D.ayar); const V = KOD_AYAR[D.ayar.yonetmelik];
  D.ayar.beton = secili(D.ayar.beton, Object.keys(betonlar(D.ayar)), V.beton); D.ayar.celik = secili(D.ayar.celik, Object.keys(celikler(D.ayar)), V.celik); D.ayar.suneklik = secili(D.ayar.suneklik, SUNEKLIK[D.ayar.yonetmelik].map(s => s[0]), 'yuksek');
  if (j.deprem) D.deprem = uydur({ ...t.deprem, katlar: [{ ad: '', h: 3, w: 0, d: '', d2: '', dy: '', dy2: '', eb: '', ebY: '' }] }, j.deprem);
  denetleVeri(D.deprem); if (j.bina && typeof j.bina === 'object') D.bina = denetleBina({ ...uydur(BINA, j.bina), ayar: uydur(BINA.ayar, j.bina.ayar) });
  const gor = new Set(), yeni = new Map();
  for (const e of dizi(j.elemanlar)) {
    if (!e || !Object.hasOwn(TIP, e.tip)) continue;
    let id = /^e\d+$/.test(e.id) && !gor.has(e.id) ? e.id : ''; if (!id) { let n = 1; while (gor.has('e' + n) || dizi(j.elemanlar).some(x => x && x.id === 'e' + n)) n++; id = 'e' + n; } gor.add(id); if (!yeni.has(String(e.id))) yeni.set(String(e.id), id);
    D.elemanlar.push({ id, tip: e.tip, ad: metin(e.ad, 40) || TIP[e.tip].on, imalat: metin(e.imalat, 80), benzer: sayiMi(e.benzer) === '' ? 1 : +e.benzer, g: uydur(TIP[e.tip].mod.varsayilan, { ...TIP[e.tip].mod.sonradan, ...e.g }), ...(dizi(e.yalin).length && { yalin: dizi(e.yalin).filter(y => y && typeof y === 'object').slice(0, 60).map(yalinOku) }) });
  }
  for (const e of D.elemanlar) for (const k of TIP[e.tip].mod.bagli || []) e.g[k] = yeni.get(String(e.g[k])) || '';
  for (const h of dizi(j.hatlar).filter(h => h && typeof h === 'object').slice(0, 80)) { // kiriş hatları: bağlı kiriş kimliği yenisiyle değişir, mesnet sayısı açıklıktan bir fazladır
    const q = uydur(HAT, { ...h, ac: dizi(h.ac).slice(0, 30), mes: dizi(h.mes).slice(0, 31) }), son = q.ac.length; if (!son) continue;
    q.id = 'h' + (D.hatlar.length + 1); q.ad = q.ad.slice(0, 40) || q.id; q.duzen = secili(q.duzen, DUZEN.map(x => x[0]), 'kod'); q.psi = secili(q.psi, ['A', 'C', 'E'], 'A');
    q.ac.forEach((a, i) => { const e = D.elemanlar.find(x => x.id === yeni.get(String(a.el))); a.el = e && e.tip === 'kiris' ? e.id : ''; a.yuk = Array.isArray(h.ac[i]?.yuk) ? a.yuk.slice(0, 20) : []; a.yuk.forEach(y => { y.t = secili(y.t, YUK_TUR.map(x => x[0]), 'd'); y.yan = +y.yan === 1 ? 1 : 2; }); });
    while (q.mes.length <= son) q.mes.push(mesBos()); q.mes.length = son + 1; q.mes.forEach((m, i) => { m.t = secili(m.t, MES_TUR.map(x => x[0]), 'kolon'); if (m.t === 'bos' && i && i < son) m.t = 'mafsal'; }); D.hatlar.push(q);
  }
  const say = new Set();
  j.pozlar.forEach((p, i) => {
    if (!p || !CAPLAR.includes(+p.cap)) return; let id = +p.id; if (!(id > 0) || say.has(id)) id = 1e6 + i; say.add(id);
    D.pozlar.push({ id, poz: metin(p.poz, 20), imalat: metin(p.imalat, 80), not: metin(p.not, 160), cap: +p.cap, sekil: Object.hasOwn(SEKIL, p.sekil) ? p.sekil : 'DUZ', a: sayiMi(p.a), b: sayiMi(p.b), c: sayiMi(p.c), ...(p.sekil === 'KIRIK' && { d: sayiMi(p.d) }), adet: sayiMi(p.adet), benzer: sayiMi(p.benzer) === '' ? 1 : +p.benzer });
  });
  D.stok = dizi(j.stok).filter(a => a && CAPLAR.includes(+a.cap) && +a.boy > 0 && +a.adet > 0).map(a => ({ id: metin(a.id, 20), cap: +a.cap, boy: +a.boy, adet: Math.floor(+a.adet), kaynak: metin(a.kaynak, 60) }));
  D.partiler = dizi(j.partiler).filter(p => p && Array.isArray(p.sonuc) && p.ozet).map(p => partiOku(p, j)).filter(Boolean);
  const mx = (l, f) => Math.max(0, ...l.map(f)) + 1, s = j.sayac || {};
  D.sayac = { id: Math.max(+s.id || 1, mx(D.pozlar, p => p.id)), stok: Math.max(+s.stok || 1, mx([...D.stok, ...D.partiler.flatMap(p => [...p.kul, ...p.ek.map(id => ({ id }))])], a => +String(a.id).replace(/\D/g, '') || 0)), parti: Math.max(+s.parti || 1, mx(D.partiler, p => p.no)), el: Math.max(+s.el || 1, mx(D.elemanlar, e => +e.id.slice(1) || 0)) };
  return D;
}
const SAY = new Set(['cap', 'stok', 'kangalMm', 'boy', 'adet', 'stokBoy', 'artan', 'kerf', 'esik', 'yeniCubuk', 'hurdaMm', 'donenMm', 'girenMm', 'artikMm', 'netMm', 'altSinir', 'pozPoz', 'kangal', 'yeni', 'yeniKg', 'hurda', 'donen', 'giren', 'artik', 'pozPozKg', 'net', 'kazanc', 'yuzde']);
function partiOku(p, j) {
  const t = JSON.parse(JSON.stringify(p), (k, v) => SAY.has(k) && typeof v !== 'boolean' && (typeof v !== 'object') ? +v || 0 : v);
  let kesilen = {};
  if (t.kesilen && typeof t.kesilen === 'object') for (const [id, k] of Object.entries(t.kesilen)) { if (k && +k.adet > 0) kesilen[id] = { adet: +k.adet, ad: metin(k.ad, 200) }; }
  else for (const id of dizi(t.idler)) { const x = j.pozlar.find(y => y && y.id === id); if (x && !dogrula(x).length) kesilen['m' + id] = { adet: adetToplam(x), ad: [x.poz, x.not].filter(Boolean).join(' ') }; }
  return { no: +t.no || 0, tarih: metin(t.tarih, 30), imalat: dizi(t.imalat).map(x => metin(x, 80)), ozet: t.ozet, sonuc: t.sonuc, kul: dizi(t.kul).map(a => ({ id: metin(a.id, 20), cap: +a.cap, boy: +a.boy, adet: +a.adet, kaynak: metin(a.kaynak, 60) })), ek: dizi(t.ek).map(x => metin(x, 20)), kesilen };
}

/* Kesim planı toplamları (kg) */
export function planOzeti(sonuc) {
  const o = { kangal: 0, yeni: 0, yeniKg: 0, hurda: 0, donen: 0, giren: 0, artik: 0, pozPozKg: 0, net: 0, hepsi: true };
  for (const r of sonuc) {
    const kg = birim(r.cap) / 1000;
    if (r.kangal) { const k = r.kangalMm * kg; o.kangal += k; o.net += k; o.yeniKg += k; o.giren += k; o.pozPozKg += k; continue; }
    if (!r.plan) { o.hepsi = false; continue; }
    const p = r.plan; o.yeni += p.yeniCubuk; o.yeniKg += p.yeniCubuk * r.stok * kg; o.hurda += p.hurdaMm * kg; o.donen += p.donenMm * kg; o.giren += p.girenMm * kg; o.artik += p.artikMm * kg; o.net += p.netMm * kg;
    o.pozPozKg += r.pozPoz * r.stok * kg; if (!p.kanitli) o.hepsi = false;
  }
  o.kazanc = o.pozPozKg - o.yeniKg; o.yuzde = o.giren ? o.hurda / o.giren * 100 : 0; return o;
}

/* Planı kesildi olarak işler; yeni proje durumu döner */
export function partiIsle(D0, acik, sonuc, tarih) {
  const D = kopya(D0), no = D.sayac.parti, s = sonuc.filter(r => r.plan || r.kangal), kul = [], ek = [], kesilen = {};
  for (const r of s) if (r.plan) {
    const yeni = new Map();
    for (const k of r.plan.kaliplar) {
      if (k.kaynak === 'artik') { const x = D.stok.find(a => a.id === k.artikId); if (x) { kul.push({ ...x, adet: k.adet }); x.adet -= k.adet; } }
      if (k.artan >= r.esik) yeni.set(k.artan, (yeni.get(k.artan) || 0) + k.adet);
    }
    yeni.forEach((n, b) => { const id = 'A' + D.sayac.stok++; ek.push(id); D.stok.push({ id, cap: r.cap, boy: b / 10, adet: n, kaynak: 'Parti ' + no }); });
  }
  for (const p of acik) kesilen[p.id] = { adet: adetToplam(p), ad: [p.poz, p.not].filter(Boolean).join(' ') };
  D.stok = D.stok.filter(a => a.adet > 0);
  D.partiler.push({ no, tarih, imalat: [...new Set(acik.map(p => p.imalat || 'Genel'))], ozet: planOzeti(s), sonuc: s, kul, ek, kesilen }); D.sayac.parti++;
  return D;
}
export function partiGeriAl(D0) {
  const D = kopya(D0), p = D.partiler.pop(); if (!p) return D0;
  D.stok = D.stok.filter(a => !p.ek.includes(a.id));
  for (const k of p.kul) { const x = D.stok.find(a => a.id === k.id); if (x) x.adet += k.adet; else D.stok.push(k); }
  const n = a => +a.id.replace(/\D/g, '') || 0; D.stok.sort((a, b) => n(a) - n(b));
  return D;
}

/* Örnek proje: sayılar uydurmadır, denetimler gerçektir */
export function ornek(y = 'tr') {
  const D = bos(y), ekle = (tip, ad, imalat, benzer, ek = {}) => { const id = 'e' + D.sayac.el++; D.elemanlar.push({ id, tip, ad: adCevir(ad), imalat, benzer, g: { ...yeniG(tip, D.ayar), ...ek } }); return id; };
  D.ayar.proje = 'Örnek konut, B blok'; D.ayar.santiye = 'Temel ve zemin kat';
  const u = [3.4, 7.6, 12.1, 16.4, 20.3, 23.6], u2 = [3, 6.7, 10.7, 14.5, 18, 21]; D.deprem.katlar.forEach((k, i) => { k.d = u[i]; k.d2 = u2[i]; });
  ekle('temel', 'T1', 'Temeller', 12); ekle('bagkirisi', 'BK1', 'Temeller', 17);
  const s1 = ekle('kolon', 'S101', 'Zemin kat kolonları', 12, { konum: 'temel' }), s2 = ekle('kolon', 'S201', '1. kat kolonları', 12, { alt: s1 });
  ekle('perde', 'P101', 'Zemin kat perdeleri', 2); ekle('kperde', 'PK101', 'Zemin kat perdeleri', 1);
  const k1 = ekle('kiris', 'K101', 'Zemin kat kirişleri', 8), k2 = ekle('kiris', 'K102', 'Zemin kat kirişleri', 8, { sol: 'orta', sag: 'kenar', ln: 430, Msol: 170, Msag: 145, Msolp: 65, Msagp: 70, nis: 3, nid: 2, ...(y === 'ec' && { so: 7.5, sc: 7.5 }) });
  ekle('doseme', 'D101', 'Zemin kat döşemesi', 6); ekle('merdiven', 'M1', 'Merdivenler', 2); ekle('balkon', 'BL101', 'Balkonlar', 4);
  ekle('dugum', 'S101–K101', '', 1, { alt: s1, ust: s2, sol: k1, sag: k2, Vkol: 90 });
  const h = { ...hatKiris(D, [k1, k2]), id: 'h1', ad: [k1, k2].map(k => D.elemanlar.find(e => e.id === k).ad).join(' – ') }; h.ac.forEach(a => { a.g = 7.5; a.q = 0; a.yuk = [{ t: 'd', a: '', b: 4.5, yan: 2, g: 5.5, q: 2 }]; }); D.hatlar.push(h);
  D.stok = [{ id: 'A1', cap: 16, boy: 420, adet: 9, kaynak: 'Önceki kesim' }, { id: 'A2', cap: 8, boy: 310, adet: 24, kaynak: 'Önceki kesim' }, { id: 'A3', cap: 20, boy: 375, adet: 6, kaynak: 'Önceki kesim' }]; D.sayac.stok = 4;
  return D;
}
