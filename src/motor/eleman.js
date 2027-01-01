/* Eleman türleri ve projeden türetilen her şey: çizim, denetim, donatı listesi, toplamlar. */
import { kesimBoyu, pozHesap, metraj, dogrula, adetToplam, imza, VARSAYILAN } from './cekirdek.js';
import { denetimOzeti, n0 } from './bicim.js';
import { etkinAyar, sistemUyumu } from './sismik.js';
import { kodVars } from './alan.js';
import { onEk } from './adlar.js';
import { denetle } from './yonet.js';
import * as kolon from './tipler/kolon.js';
import * as kiris from './tipler/kiris.js';
import * as perde from './tipler/perde.js';
import * as kperde from './tipler/kperde.js';
import * as doseme from './tipler/doseme.js';
import * as temel from './tipler/temel.js';
import * as radye from './tipler/radye.js';
import * as bagkirisi from './tipler/bagkirisi.js';
import * as dugum from './tipler/dugum.js';
import * as asmolen from './tipler/asmolen.js';
import * as merdiven from './tipler/merdiven.js';
import * as balkon from './tipler/balkon.js';
import * as kkonsol from './tipler/kkonsol.js';
import * as istinat from './tipler/istinat.js';
import * as kazikli from './tipler/kazikli.js';

export const TIP = {
  kolon: { ad: 'Kolon', on: onEk('S'), mod: kolon, imalat: 'Kolonlar', ne: 'Dikdörtgen ya da daire kesit, bindirme ya da manşon, sarılma bölgeleri' },
  kiris: { ad: 'Kiriş', on: onEk('K'), mod: kiris, imalat: 'Kirişler', ne: 'Dikdörtgen, T ya da L kesit, mesnet ilaveleri, gövde donatısı' },
  perde: { ad: 'Perde', on: onEk('P'), mod: perde, imalat: 'Perdeler', ne: 'Dikdörtgen kesit: uç bölgeleri, gövde donatısı, çirozlar' },
  kperde: { ad: 'Kollu perde', on: onEk('PK'), mod: kperde, imalat: 'Perdeler', ne: 'L, U, T, I ve kutu kesit tek parça: köşe bölgeleri, iki eksenli eğilme, iki yönde kesme' },
  doseme: { ad: 'Döşeme', on: onEk('D'), mod: doseme, imalat: 'Döşemeler', ne: 'Tek ve çift doğrultuda çalışan kirişli plak' },
  temel: { ad: 'Tekil temel', on: onEk('T'), mod: temel, imalat: 'Temeller', ne: 'Taban basıncı, zımbalama, eğilme, kayma' },
  radye: { ad: 'Radye temel', on: onEk('R'), mod: radye, imalat: 'Temeller', ne: 'Alt ve üst donatı, kolon altı zımbalama' },
  kazikli: { ad: 'Kazıklı temel', on: onEk('KT'), mod: kazikli, imalat: 'Temeller', ne: 'Tek kolon altında kazık başlığı ve yuvarlak kazıklar: kazık yükleri, taşıma gücü, zımbalama, kazık donatısı' },
  bagkirisi: { ad: 'Bağ kirişi', on: onEk('BK'), mod: bagkirisi, imalat: 'Temeller', ne: 'Tekil temelleri bağlayan kiriş, depremde çekme ve basınç' },
  asmolen: { ad: 'Asmolen döşeme', on: onEk('AD'), mod: asmolen, imalat: 'Döşemeler', ne: 'Bir doğrultuda dişli döşeme: tek dişin tablalı kesiti, kesme, tabla hasırı, enine dişler' },
  merdiven: { ad: 'Merdiven', on: onEk('M'), mod: merdiven, imalat: 'Merdivenler', ne: 'Kol ve sahanlıklarıyla kırık plak: basamak ağırlığı, eğilme, dönüşlerde çubukların kesişmesi, sehim' },
  balkon: { ad: 'Balkon', on: onEk('BL'), mod: balkon, imalat: 'Döşemeler', ne: 'Bir kenarından tutulu konsol plak: uçta korkuluk yükü, üst donatının içeride kenetlenmesi, uç sehimi' },
  kkonsol: { ad: 'Kısa konsol', on: onEk('KK'), mod: kkonsol, imalat: 'Kolonlar', ne: 'Kolondan çıkan, mesnet yükü taşıyan konsol: ana çekme donatısı, yatay etriye, kenetlenme' },
  istinat: { ad: 'İstinat duvarı', on: onEk('IP'), mod: istinat, imalat: 'İstinat duvarları', ne: 'Betonarme konsol duvar: toprak ve deprem itkisi, devrilme, kayma, zemin gerilmesi, gövde ve temel donatısı' },
  dugum: { ad: 'Kolon–kiriş birleşimi', on: onEk('B'), mod: dugum, imalat: '', sayimsiz: true, ne: 'Güçlü kolon koşulu ve birleşim kesmesi' }
};
/* Listelerde ve menülerde sıra */
export const TIP_SIRA = ['temel', 'radye', 'kazikli', 'bagkirisi', 'kolon', 'perde', 'kperde', 'kiris', 'doseme', 'asmolen', 'merdiven', 'balkon', 'kkonsol', 'istinat', 'dugum'].filter(t => TIP[t]);
const kopya = x => JSON.parse(JSON.stringify(x));
export const yeniG = (tip, ayar) => ({ ...kopya(TIP[tip].mod.varsayilan), ...kopya(kodVars(tip, ayar)) });

/* Tek elemanın hesabı. g ve ayar değişmedikçe aynı sonucu geri verir. */
const bellek = new WeakMap();
export function hesapla(el, ayar, elemanlar) {
  const T = TIP[el.tip], ust = T.mod.katli ? elemanlar.filter(x => x.tip === el.tip && x.id !== el.id && x.g.alt === el.id) : []; // üstüne oturanlar: düşey çubuğun boyu onların bindirme yerine göre kesilir
  const anah = JSON.stringify([ayar, T.mod.bagli ? T.mod.bagli.map(k => { const e = elemanlar.find(x => x.id === el.g[k]); return e && [e.ad, e.g]; }) : 0, ust.map(e => e.g)]), b = bellek.get(el.g);
  if (b && b.anah === anah) return b.r;
  let r;
  try {
    const ctx = { elemanlar, ayar, ust }, u = T.mod.uret(el.g, ayar, ctx), d = denetle(el.tip, T.mod, el.g, ayar, u, ctx);
    r = { u, liste: d.liste, kapasite: d.kapasite, sonuc: denetimOzeti(d.liste) };
  } catch (e) { r = { hata: 'Ölçülerle kesit kurulamadı. Boyutları, örtüyü ve çubuk sayılarını gözden geçirin.', ayrinti: String(e && e.message || e), liste: [], sonuc: { uygun: 0, uygunsuz: 1, uyari: 0, bilgi: 0, eksik: 0, sonuc: 'uygunsuz' } }; }
  bellek.set(el.g, { anah, r });
  return r;
}

/* Elemandan donatı satırları: aynı çubuklar birleşir, hayalet ve örnek takımlar sayılmaz */
export function elemanPoz(el, h) {
  if (!h.u) return [];
  const m = new Map();
  for (const t of h.u.takimlar) {
    if (t.hayalet || t.ornek || !t.yer.length) continue;
    const k = imza(t), s = m.get(k);
    if (s) { s.adet += t.yer.length; if (!s.adlar.includes(t.ad)) s.adlar.push(t.ad); }
    else m.set(k, { id: el.id + ':' + k, el: el.id, imalat: el.imalat || TIP[el.tip].imalat, adlar: [t.ad], rol: t.rol, cap: t.cap, sekil: t.sekil, a: t.a, b: t.b, c: t.c, ...(t.sekil === 'KIRIK' && { d: t.d }), adet: t.yer.length, benzer: Math.max(0, n0(el.benzer)) });
  }
  return [...m.values()].map(({ adlar, ...p }) => ({ ...p, not: el.ad + ' ' + adlar.join(' + ') }));
}

/* Bütün proje. pozlar: elemanlardan gelenler + elle girilenler; aynı biçimdeki çubuk aynı poz numarasını alır. */
export function projeHesap(D) {
  const ayar = etkinAyar(D), H = new Map(), pozlar = [], no = new Map();
  let beton = 0, kalip = 0; const den = { uygun: 0, uygunsuz: 0, uyari: 0, bilgi: 0, eksik: 0 }, elm = [];
  for (const el of D.elemanlar) {
    const h = hesapla(el, ayar, D.elemanlar), p = elemanPoz(el, h), n = Math.max(0, n0(el.benzer)); H.set(el.id, h); pozlar.push(...p);
    const kg = p.reduce((t, x) => t + (dogrula(x).length ? 0 : pozHesap(x, ayar).netKg), 0), bt = h.u && !TIP[el.tip].sayimsiz ? h.u.beton * n : 0, kl = h.u && !TIP[el.tip].sayimsiz ? h.u.kalip * n : 0;
    beton += bt; kalip += kl; for (const k in den) den[k] += h.sonuc[k];
    elm.push({ id: el.id, kg, beton: bt, kalip: kl, oran: bt ? kg / bt : 0 });
  }
  for (const p of D.pozlar) pozlar.push({ ...p, id: 'm' + p.id, elle: p.id });
  const kes = kesilenler(D); let s = 0; const kullanilan = new Set(D.pozlar.map(p => p.poz).filter(Boolean));
  const sonraki = () => { do s++; while (kullanilan.has('P' + s)); return 'P' + s; };
  for (const p of pozlar) {
    if (p.elle && p.poz) { if (!dogrula(p).length && !no.has(imza(p))) no.set(imza(p), p.poz); }
  }
  for (const p of pozlar) {
    if (!p.poz) { if (dogrula(p).length) p.poz = '–'; else { const k = imza(p); if (!no.has(k)) no.set(k, sonraki()); p.poz = no.get(k); } }
    p.kesilen = kes.get(p.id) || 0; p.top = dogrula(p).length ? 0 : adetToplam(p); p.kalan = Math.max(0, p.top - p.kesilen);
  }
  const var_ = new Set(pozlar.map(p => p.id)), fazla = [];
  for (const [id, n] of kes) { const p = pozlar.find(x => x.id === id); if (!var_.has(id) || p.top < n) fazla.push({ id, adet: n - (p ? p.top : 0), ad: kesilenAd(D, id) }); }
  const m = metraj(pozlar, ayar), sonuc = den.uygunsuz ? 'uygunsuz' : den.uyari ? 'uyari' : 'uygun';
  return { ayar, H, pozlar, elm, beton, kalip, den: { ...den, sonuc }, metraj: m, fazla };
}
function kesilenler(D) { const m = new Map(); for (const p of D.partiler) for (const [id, n] of Object.entries(p.kesilen || {})) m.set(id, (m.get(id) || 0) + n.adet); return m; }
function kesilenAd(D, id) { for (const p of D.partiler) if (p.kesilen && p.kesilen[id]) return p.kesilen[id].ad; return id; }

// Kesim planına girecek satırlar: kalan adet kadar
export const acikPozlar = (P, haric = new Set()) => P.pozlar.filter(p => p.kalan > 0 && !haric.has(p.imalat || 'Genel')).map(p => ({ ...p, adet: p.kalan, benzer: 1 }));

export { kesimBoyu, VARSAYILAN, etkinAyar, sistemUyumu };
