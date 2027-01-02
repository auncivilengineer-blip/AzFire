/* DXF çıktısı (AutoCAD R12 metin biçimi: bütün CAD programları açar). Çizimler gerçek ölçüdedir, 1 çizim birimi = 1 cm.
   Boykesit, plan ve açılım, 3B'deki aynı çubuk yollarının izdüşümüdür; burada yeniden hesap yapılmaz. */
import { EN } from '../dil.js';
import { kesimBoyu, pozHesap, metraj, imza, SEKIL } from '../motor/cekirdek.js';
import { TIP } from '../motor/eleman.js';
import { etriyeYolu, cirozYolu, cemberYolu } from '../motor/yol.js';
import { tr } from '../motor/bicim.js';
import { dikKesen, planTakim } from '../motor/yol.js';
import { zeminCizim } from '../motor/zeminciz.js';
import { karsilasMetni } from './metin.js';

// Katman adı, renk (ACI), çizgi türü
const KAT_EN = { BETON: 'CONCRETE', BETON_KOMSU: 'CONCRETE_ADJ', DON_BOYUNA: 'REBAR_LONG', DON_FILIZ: 'REBAR_DOWEL', DON_ILAVE: 'REBAR_EXTRA', DON_GOVDE: 'REBAR_SIDE', DON_ETRIYE: 'REBAR_TIE', DON_CIROZ: 'REBAR_CROSSTIE', DON_YATAY: 'REBAR_HORIZ', DON_MONTAJ: 'REBAR_HANGER', DON_KOMSU: 'REBAR_ADJ', DON_PLAN_HEPSI: 'REBAR_PLAN_ALL', ZEMIN: 'GROUND', SU: 'WATER', KAYMA: 'SLIP_CIRCLE', YAZI: 'TEXT', OLCU: 'DIM', CIZELGE: 'TABLE', BASLIK: 'TITLE' };
export const KATMAN = {
  beton: ['BETON', 7], komsu: ['BETON_KOMSU', 8], boyuna: ['DON_BOYUNA', 1], filiz: ['DON_FILIZ', 6], ilave: ['DON_ILAVE', 30], govde: ['DON_GOVDE', 200],
  etriye: ['DON_ETRIYE', 3], ciroz: ['DON_CIROZ', 4], yatay: ['DON_YATAY', 5], montaj: ['DON_MONTAJ', 9], hayalet: ['DON_KOMSU', 8, 'DASHED'],
  hepsi: ['DON_PLAN_HEPSI', 8], zemin: ['ZEMIN', 8], su: ['SU', 5], kayma: ['KAYMA', 1], yazi: ['YAZI', 7], olcu: ['OLCU', 2], cizelge: ['CIZELGE', 9], baslik: ['BASLIK', 7]
};
if (EN) for (const k in KATMAN) KATMAN[k][0] = KAT_EN[KATMAN[k][0]];
const s2 = x => (Math.round(x * 1000) / 1000).toString();
// Dosya Windows-1254 (Türkçe) kod sayfasıyla yazılır; kod sayfasında olmayan harf \U+XXXX olur. Ø, CAD'in kendi çap imidir.
const C1254 = { ğ: 0xf0, Ğ: 0xd0, ı: 0xfd, İ: 0xdd, ş: 0xfe, Ş: 0xde, '–': 0x96, '—': 0x97, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '…': 0x85 }, YOK = new Set([0xf0, 0xd0, 0xfd, 0xdd, 0xfe, 0xde]);
const bayt = c => { const n = c.charCodeAt(0); return n < 0x80 || (n >= 0xa0 && n < 0x100 && !YOK.has(n)) ? n : C1254[c]; };
export const kodla = t => String(t).replace(/Ø/g, '%%c').replace(/ℓ/g, 'l').replace(/[\x00-\x1f]+/g, ' ').replace(/[^\x20-\x7e]/g, c => bayt(c) ? c : '\\U+' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
const baytla = s => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = bayt(s[i]) ?? 63; return b; };
const YG = .78; // ortalama harf genişliği / yazı yüksekliği
const gen = (t, h) => String(t).length * h * YG;

class Cizim {
  constructor() { this.s = []; this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9; this.o = [0, 0]; }
  kat(k) { return KATMAN[k][0]; }
  sin(x, y) { if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; }
  n(x, y) { x += this.o[0]; y += this.o[1]; this.sin(x, y); return [s2(x), s2(y)]; }
  cizgi(x1, y1, x2, y2, k) { const a = this.n(x1, y1), b = this.n(x2, y2); this.s.push('0', 'LINE', '8', this.kat(k), '10', a[0], '20', a[1], '30', '0', '11', b[0], '21', b[1], '31', '0'); }
  yol(p, k, { kapali, en = 0, kavis } = {}) {
    const l = []; for (const q of p) { const e = l.at(-1); if (!e || Math.hypot(e[0] - q[0], e[1] - q[1]) > .02) l.push(q); }
    if (l.length < 2) return; if (l.length === 2 && !kapali && !en) return this.cizgi(l[0][0], l[0][1], l[1][0], l[1][1], k);
    this.s.push('0', 'POLYLINE', '8', this.kat(k), '66', '1', '10', '0', '20', '0', '30', '0', '70', kapali ? '1' : '0', '40', s2(en), '41', s2(en));
    for (const q of l) { const a = this.n(q[0], q[1]); this.s.push('0', 'VERTEX', '8', this.kat(k), '10', a[0], '20', a[1], '30', '0'); if (kavis) this.s.push('42', s2(kavis)); }
    this.s.push('0', 'SEQEND', '8', this.kat(k));
  }
  kutu(x, y, w, h, k) { this.yol([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], k, { kapali: true }); }
  daire(x, y, r, k) { const a = this.n(x, y); this.sin(x + this.o[0] + r, y + this.o[1] + r); this.sin(x + this.o[0] - r, y + this.o[1] - r); this.s.push('0', 'CIRCLE', '8', this.kat(k), '10', a[0], '20', a[1], '30', '0', '40', s2(r)); }
  dolu(x, y, d, k) { this.yol([[x - d / 4, y], [x + d / 4, y]], k, { kapali: true, en: d / 2, kavis: 1 }); } // içi dolu çubuk
  /* hiza: 0 sol, 1 orta, 2 sağ; don: derece */
  yazi(t, x, y, h, k = 'yazi', hiza = 0, don = 0) {
    const a = this.n(x, y), w = gen(t, h), c = Math.cos(don * Math.PI / 180), s = Math.sin(don * Math.PI / 180), b = hiza * -.5 * w;
    for (const [u, v] of [[b, 0], [b + w, h]]) this.sin(x + this.o[0] + u * c - v * s, y + this.o[1] + u * s + v * c);
    this.s.push('0', 'TEXT', '8', this.kat(k), '10', a[0], '20', a[1], '30', '0', '40', s2(h), '1', kodla(t), '7', 'AZFIRE'); if (don) this.s.push('50', s2(don)); if (hiza) this.s.push('72', String(hiza), '11', a[0], '21', a[1], '31', '0');
  }
  /* Ölçü çizgisi: uçlarda eğik çentik; yat: kayma yönü (+1 üst/sağ, -1 alt/sol) */
  olcu(x1, y1, x2, y2, t, h = 6, yat = 1) {
    const d = Math.abs(x2 - x1) < .01, c = h * .35; this.cizgi(x1, y1, x2, y2, 'olcu'); for (const [x, y] of [[x1, y1], [x2, y2]]) this.cizgi(x - c, y - c, x + c, y + c, 'olcu');
    if (!t) return; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; if (d) this.yazi(t, yat > 0 ? mx + h * 1.5 : mx - h * .5, my, h, 'olcu', 1, 90); else this.yazi(t, mx, yat > 0 ? my + h * .5 : my - h * 1.5, h, 'olcu', 1);
  }
}

const ayrintili = (p, q, i, j) => p.map(n => [n[i] + q[i], n[j] + q[j]]);
const sinir = l => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of l) for (const [x, y] of p) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; } return [a, b, c, d]; };

/* Enkesit; (0,0) sol alt köşe. Döner: genişlik, yükseklik */
function kesit(c, k, ayar) {
  const tb = k.tabla ? Math.min(60, Math.max(26, k.b)) : 0, sol = k.tabla && k.tablaYon !== 'L' ? tb : 0, sag = k.tabla ? tb : 0, ux = k.b / 2 + sol, uy = k.h / 2, X = x => x + ux, Y = y => y + uy, H = k.h, o = c.o, pay = 22;
  c.o = [o[0] + pay, o[1] + pay];
  if (k.daire) c.daire(X(0), Y(0), k.b / 2, 'beton');
  else if (k.poly) for (const q of [k.poly, ...(k.bosluk || [])]) c.yol(q.map(p => [X(p[0]), Y(p[1])]), 'beton', { kapali: true });
  else if (k.tabla) { const a = sol, b = sol + k.b, t = H - k.tabla; if (sol) c.yol([[0, H], [b + sag, H]], 'beton'); else c.yol([[a, H], [b + sag, H]], 'beton'); if (sol) c.yol([[0, t], [a, t], [a, 0], [b, 0], [b, t], [b + sag, t]], 'beton'); else c.yol([[a, H], [a, 0], [b, 0], [b, t], [b + sag, t]], 'beton'); }
  else c.kutu(0, 0, k.b, H, 'beton');
  if (k.ust) for (const s of [-1, 1]) c.cizgi(X(s * k.ust.b / 2), H, X(s * k.ust.b / 2), H + 34, 'komsu');
  if (k.yatayYol) for (const p of k.yatayYol.yol) c.yol(p.map(q => [X(q[0]), Y(q[1])]), 'yatay', { en: k.yatayYol.cap / 10 });
  if (k.yatay) for (const s of [1, -1]) c.yol([[X(-k.yatay.x), Y(s * k.yatay.y)], [X(k.yatay.x), Y(s * k.yatay.y)]], 'yatay', { en: k.yatay.cap / 10 });
  for (const q of [k.hat, k.hat2]) if (q) { const y = Y(q.y), g = q.gn || 0; c.yol([...(g ? [[X(-q.x), y + g]] : []), [X(-q.x), y], [X(q.x), y], ...(g ? [[X(q.x), y + g]] : [])], 'boyuna', { en: q.cap / 10 }); }
  for (const e of k.etriye) c.yol((e.daire ? cemberYolu(e.daire, e.cap, ayar) : etriyeYolu(e.a, e.b, e.cap, ayar)).map(q => [X(q[0] + (e.x || 0)), Y(q[1] + (e.y || 0))]), 'etriye', { en: e.cap / 10 });
  for (const z of k.ciroz) { const L = Math.hypot(z.x2 - z.x1, z.y2 - z.y1), u = [(z.x2 - z.x1) / L, (z.y2 - z.y1) / L], m = [(z.x1 + z.x2) / 2, (z.y1 + z.y2) / 2]; c.yol(cirozYolu(L, z.cap, ayar).map(q => [X(m[0] + q[0] * u[0] - q[1] * u[1]), Y(m[1] + q[0] * u[1] + q[1] * u[0])]), 'ciroz', { en: z.cap / 10 }); }
  for (const b of k.cubuk) c.dolu(X(b.x), Y(b.y), b.cap / 10, b.rol);
  const say = new Map(); for (const b of k.cubuk) say.set(b.cap, (say.get(b.cap) || 0) + 1);
  c.olcu(sol, -12, sol + k.b, -12, (k.daire ? 'Ø ' : '') + tr(k.b, 1), 6, -1); c.olcu(-10, 0, -10, H, tr(H, 1), 6, -1);
  if (k.tabla) c.olcu(ux + k.b / 2 + sag + 6, H - k.tabla, ux + k.b / 2 + sag + 6, H, tr(k.tabla, 1), 5);
  if (k.kalin) for (const [a, b, d, e, t] of k.kalin) c.olcu(X(a), Y(b), X(d), Y(e), tr(t, 1), 5);
  const W = k.b + sol + sag, y = H + (k.ust ? 34 : 0) + 10, alt = [...say].sort((a, b) => b[0] - a[0]).map(([d, n]) => n + 'Ø' + d).join(' + ');
  c.yazi(alt, 0, y, 6); c.yazi(k.ad, 0, y + 11, 7, 'baslik'); c.o = o;
  return [pay + Math.max(W + 20, gen(alt, 6), gen(k.ad, 7)), pay + y + 20];
}

/* Boykesit: x-z izdüşümü. Etriye ve çiroz bu yönde tek çizgidir. */
function boykesit(c, u) {
  const o = c.o, gv = u.govde.map(b => b.tip === 'silindir' ? [(b.x || 0) - b.r, b.z, 2 * b.r, b.dz, b.komsu] : [b.x, b.z, b.dx, b.dz, b.komsu, b.poly]), gor = new Set(), cz = [];
  for (const t of u.takimlar) for (const q of t.yer) for (const p of t.varyant[q[3] || 0]) {
    const n = u.nokta && dikKesen(p, q); if (n) { const k = t.rol + n.map(v => Math.round(v * 2)).join(); if (!gor.has(k)) { gor.add(k); cz.push([[n], t]); } continue; }
    let l = ayrintili(p, q, 0, 2); const s = sinir([l]); if (['etriye', 'ciroz', 'yatay'].includes(t.rol)) { const x = (s[0] + s[2]) / 2, z = (s[1] + s[3]) / 2; if (s[3] - s[1] < 3) l = [[s[0], z], [s[2], z]]; else if (s[2] - s[0] < 3) l = [[x, s[1]], [x, s[3]]]; }
    l = l.filter((n, i) => !i || Math.hypot(n[0] - l[i - 1][0], n[1] - l[i - 1][1]) > .08); if (l.length < 2 || sinir([l])[2] - sinir([l])[0] + sinir([l])[3] - sinir([l])[1] < .6) continue;
    const k = t.rol + l.map(n => n.map(v => Math.round(v * 5)).join()).join(';'); if (!gor.has(k)) { gor.add(k); cz.push([l, t]); }
  }
  const OL = u.olcu || [], ol = OL.length ? 12 : 0, S = sinir([...cz.map(x => x[0]), ...gv.map(g => [[g[0], g[1]], [g[0] + g[2], g[1] + g[3]]]), ...OL.map(q => [[q[0], q[1]], [q[2], q[3]]]), ...(u.zemin || [])]), dik = u.eksen === 'z', sol = ol, alt = (dik || !u.bolgeler.length ? 4 : 44) + ol; c.o = [o[0] - S[0] + sol, o[1] - S[1] + alt];
  for (const g of gv) { const k = g[4] ? 'komsu' : 'beton'; if (g[5]) c.yol(g[5], k, { kapali: true }); else c.kutu(g[0], g[1], g[2], g[3], k); } for (const [l, t] of cz) if (l.length === 1) c.dolu(l[0][0], l[0][1], t.cap / 10, t.rol); else c.yol(l, t.hayalet ? 'hayalet' : t.rol);
  for (const l of u.zemin || []) c.yol(l, 'hayalet');
  for (const [a, b, d, e, ters, t] of OL) { const dk = Math.abs(d - a) < .01; c.olcu(a, b, d, e, t || tr(dk ? Math.abs(e - b) : Math.abs(d - a), 1), 6, dk === !!ters ? 1 : -1); }
  const ce = u.takimlar.find(t => t.rol === 'etriye')?.cap, x = S[2] + 10; let en = 0;
  for (const b of u.bolgeler) { const t = `Ø${ce}/${tr(b.s, 1)}`, L = b.son - b.bas; if (dik) { c.olcu(x, b.bas, x, b.son, ''); if (L > 12) { const m = (b.bas + b.son) / 2, a = `${t}, ${tr(L, 1)} cm`, iki = L > 34; c.yazi(a, x + 8, m + (iki ? 2 : -3), 7); if (iki) c.yazi(b.ad, x + 8, m - 9, 5.5); en = Math.max(en, gen(a, 7), iki ? gen(b.ad, 5.5) : 0); } } else { const y = S[1] - 12; c.olcu(b.bas, y, b.son, y, ''); if (L > 20) { c.yazi(t, (b.bas + b.son) / 2, y - 11, 7, 'yazi', 1); c.yazi(tr(L, 1) + ' cm', (b.bas + b.son) / 2, y - 21, 5.5, 'olcu', 1); } } }
  c.o = o; return { w: S[2] - S[0] + sol + (en ? en + 22 : 4) + ol, h: S[3] - S[1] + alt + ol, ox: -S[0] + sol, oy: -S[1] + alt };
}

// Katlar arası çubuk çizimde iki parçadır (alttan gelen uç ve bu kattaki gövde); açılımda uzun parça, çubuğun kendi boyuna uzatılır
const uzun = p => p.reduce((t, n, i) => i ? t + Math.hypot(n[0] - p[i - 1][0], n[1] - p[i - 1][1], n[2] - p[i - 1][2]) : 0, 0);
function tamYol(t, v) { const p = t.varyant[v].reduce((a, b) => uzun(b) > uzun(a) + .1 ? b : a), L = uzun(p); if (t.sekil !== 'DUZ' || t.varyant[v].length < 2 || L < 1 || Math.abs(L - t.a) < 1) return p; const a = p[0], b = p.at(-1); return [a, b.map((x, i) => a[i] + (x - a[i]) * t.a / L)]; }

/* Boyuna donatı açılımı: her çubuk boykesitteki kendi hizasında, poz ve boyuyla. Kirişte alta, düşey elemanda yana dizilir. */
function acilim(c, u, et, B) {
  const dik = u.eksen === 'z', a = dik ? 2 : 0, o = c.o, gr = []; if (u.plan && !u.acilim) return [0, 0];
  for (const t of u.takimlar) {
    if (t.hayalet || t.ornek || !['boyuna', 'ilave', 'govde', 'montaj', 'filiz'].includes(t.rol) || u.nokta && dikKesen(t.varyant[0][0], [0, 0, 0])) continue; const m = new Map();
    for (const q of t.yer) { const p = tamYol(t, q[3] || 0), e = Math.max(...p.map(n => n[0])) - Math.min(...p.map(n => n[0])), f = Math.max(...p.map(n => n[1])) - Math.min(...p.map(n => n[1])), y = dik && f > e ? 1 : dik ? 0 : 2; // ucu hangi düzlemde kıvrılıyorsa o düzlem
      const l = p.map(n => [n[a] + q[a], n[y]]), k = [Math.min(...l.map(n => n[0])), Math.max(...l.map(n => n[0]))].map(v => Math.round(v * 2)).join(), s = m.get(k); if (s) s.n++; else m.set(k, { n: 1, l, t }); }
    gr.push(...m.values());
  }
  let k = 0; c.o = [o[0] + B.ox, o[1] + B.oy]; const bas = dik ? 0 : -B.oy, yan = u.acilim === 'yan'; let w = 0, sag = B.w - B.ox + 14;
  for (const { n, l, t } of gr) {
    const s = sinir([l]), e = s[3] - s[1], yz = `${et(t)} ${n}Ø${t.cap} L=${tr(kesimBoyu(t, c.ayar) / 10, 1)}`, h = 7;
    if (yan && e > s[2] - s[0]) { const x = sag + 12; c.yol(l.map(q => [x + q[0] - s[0], q[1]]), t.rol); c.yazi(yz, x + Math.min(l.at(-1)[0], l.at(-2)[0]) - s[0] - 3, Math.max((s[1] + s[3]) / 2, s[1] + gen(yz, h) / 2), h, 'yazi', 1, 90); sag = x + s[2] - s[0] + 8; }
    else if (dik) { const x = k + 12; c.yol(l.map(q => [x + q[1] - s[1], q[0]]), t.rol); c.yazi(yz, x - 3, Math.max((s[0] + s[2]) / 2, s[0] + gen(yz, h) / 2), h, 'yazi', 1, 90); k = x + e + 6; w = k; }
    else { const y = bas - k - 14 - e; c.yol(l.map(q => [q[0], y + q[1] - s[1]]), t.rol); c.yazi(yz, (s[0] + s[2]) / 2, (t.a && /^(alt|bottom) /.test(t.ad) ? y : y + e) + 3, h, 'yazi', 1); k += 16 + e; w = k; }
  }
  c.o = o; return dik ? [w + 10, B.h] : [0, w + 8];
}

/* Plan: her takımdan bir çubuk yatırılmış ve poz yazılı, dağılım çizgisiyle; öteki çubuklar ayrı katmanda */
function plan(c, u, et, kat, ad) {
  const p = u.plan, tm = p.temel, x0 = p.x0 ?? (tm && p.cx ? -p.Lx / 2 : 0), y0 = p.y0 ?? (tm && p.cy ? -p.Ly / 2 : 0), o = c.o, gv = u.govde.filter(b => b.tip !== 'silindir'), l = planTakim(u, kat).filter(t => !t.hayalet && !t.ornek); if (!l.length) return;
  const G = sinir(gv.map(b => [[b.x, b.y], [b.x + b.dx, b.y + b.dy]])); c.o = [o[0] - G[0] + 26, o[1] - G[1] + 24]; const dolu = [], degen = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], H = 8;
  gv.sort((a, b) => (a.komsu ? 1 : 0) - (b.komsu ? 1 : 0)).forEach(b => c.kutu(b.x, b.y, b.dx, b.dy, b.komsu ? 'komsu' : 'beton')); for (const q of p.hat || []) c.cizgi(...q, 'beton'); for (const b of u.govde) if (b.tip === 'silindir' && b.x !== undefined) c.daire(b.x, b.y, b.r, 'beton');
  l.forEach((t, ti) => {
    const P = t.varyant[0][0], ex = Math.max(...P.map(q => q[0])) - Math.min(...P.map(q => q[0])), xy = ex > Math.max(...P.map(q => q[1])) - Math.min(...P.map(q => q[1])), al = /^(alt|bottom) /.test(t.ad), z = P.reduce((m, n) => al ? Math.min(m, n[2]) : Math.max(m, n[2]), P[0][2]), yon = (al ? 1 : -1) * (p.duz ? 0 : 1);
    for (const q of t.yer) c.yol(t.varyant[q[3] || 0][0].map(n => [n[0] + q[0], n[1] + q[1]]), 'hepsi');
    const d = xy ? 1 : 0, yr = [...new Set(t.yer.map(q => Math.round(q[d] * 10) / 10))].sort((a, b) => a - b), ar = yr.slice(1).map((v, i) => v - yr[i]), es = ar.length > 1 && Math.max(...ar) - Math.min(...ar) < .4, yz = `${et(t)} ${es ? 'Ø' + t.cap + '/' + tr(Math.max(...ar), 1) : t.yer.length + 'Ø' + t.cap} L=${tr(kesimBoyu(t, c.ayar) / 10, 1)}`, en = gen(yz, H) / 2;
    const dene = (f, g) => { const q = t.yer[Math.min(t.yer.length - 1, Math.floor(t.yer.length * f))], nk = P.map(n => xy ? [n[0] + q[0], n[1] + q[1] + (n[2] - z) * yon] : [n[0] + q[0] - (n[2] - z) * yon, n[1] + q[1]]), s = sinir([nk]), m = xy ? s[0] + (s[2] - s[0]) * g : s[1] + (s[3] - s[1]) * g, b = xy ? P[P.length >> 1][1] + q[1] : P[P.length >> 1][0] + q[0], r = xy ? [m - en, b + 2, m + en, b + H + 5] : [b - H - 5, m - en, b - 2, m + en]; return { nk, m, b, r, s: [s[0] - 1, s[1] - 1, s[2] + 1, s[3] + 1] }; };
    const ceza = k => (k.r[0] < G[0] || k.r[1] < G[1] || k.r[2] > G[2] || k.r[3] > G[3] ? 2 : 0) + dolu.reduce((n, q) => n + (degen(k.r, q.r) ? 3 : 0) + (degen(k.r, q.s) ? 1 : 0) + (degen(k.s, q.r) ? 1 : 0), 0);
    let k, e = 1e9; for (const f of [[.36, .3, .66, .72, .5, .5][ti % 6], .5, .2, .8, .4, .6, .3, .7, .1, .9]) { for (const g of [.5, .25, .75, .12, .88]) { const x = dene(f, g), v = ceza(x); if (v < e) { e = v; k = x; } if (!v) break; } if (!e) break; }
    dolu.push(k); c.yol(k.nk, t.rol, { en: t.cap / 10 }); if (xy) c.yazi(yz, k.m, k.b + 3.5, H, 'yazi', 1); else c.yazi(yz, k.b - 3.5, k.m, H, 'yazi', 1, 90);
  });
  const zx = p.zx || [x0, x0 + p.Lx]; zx.slice(1).forEach((b, i) => c.olcu(zx[i], G[1] - 12, b, G[1] - 12, tr(b - zx[i], 1), 7, -1)); c.olcu(G[0] - 12, y0, G[0] - 12, y0 + p.Ly, tr(p.Ly, 1), 7, -1);
  const ust = Math.max(G[3], ...l.flatMap(t => t.yer.map(q => q[1] + Math.max(...t.varyant[q[3] || 0][0].map(n => n[1])))));
  c.yazi(ad || (kat === 'alt' ? 'Alt donatı planı' : 'Üst donatı planı'), G[0], ust + 8, 7, 'baslik'); c.o = o;
}

/* Zemin kesiti: tabakalar, su düzeyi, toptan göçme daireleri, oturma */
function zeminKesit(c, z) {
  const q = zeminCizim(z), m = l => l.map(p => [p[0] * 100, p[1] * 100]), [x0, z0, x1, z1] = q.kutu.map(v => v * 100), H = 14;
  c.yol(m(q.on), 'zemin'); c.yol(m(q.arka), 'zemin'); c.yol([[x0, q.on[0][1] * 100], [x0, z0], [x1, z0], [x1, q.arka.at(-1)[1] * 100]], 'zemin'); c.yol(m(q.duvar), 'beton', { kapali: true });
  for (const t of q.tab) { if (t.l) c.yol(m(t.l), 'zemin'); c.yazi(t.ad, x1 - 12, t.orta * 100 - H / 2, H, 'yazi', 2); }
  for (const l of q.su) { const s = m(l), on = q.su.length > 1 && l === q.su[0], x = on ? s[0][0] + (s[1][0] - s[0][0]) * .3 : x1 - .08 * (x1 - x0), y = (on ? s[0] : s.at(-1))[1]; c.yol(s, 'su'); c.yol([[x - 9, y + 15], [x + 9, y + 15], [x, y]], 'su', { kapali: true }); }
  for (const d of q.D) { const l = m(d.l), k = d.k === 'dep'; if (!k) c.yol(l, 'kayma'); else for (let i = 0; i + 1 < l.length; i += 2) c.cizgi(...l[i], ...l[i + 1], 'kayma'); }
  if (q.ot) q.ot.forEach(([x, mm], i) => { c.yol([[x * 100, -5], [x * 100, -30]], 'olcu'); c.yol([[x * 100 - 5, -22], [x * 100, -30], [x * 100 + 5, -22]], 'olcu'); c.yazi(`${tr(mm, 0)} mm`, x * 100 + (i ? 8 : -8), -32, H, 'olcu', i ? 0 : 2); });
  let y = z0 - 24; for (const d of q.D) { const t = d.k === 'sta' ? 'Statik durumda en elverişsiz daire' : 'Depremde en elverişsiz daire (kesik çizgi)'; c.yazi(`${t}: ${karsilasMetni({ deger: d.F, sinir: d.lim, yon: d.F < d.lim ? '<' : '>=' })}`, x0, y, H); y -= 22; }
  if (q.ot) c.yazi('Oklar: ön ve arka uçta oturma', x0, y, H); c.yazi('Zemin kesiti, toptan göçme ve oturma', x0, z1 + 14, H, 'baslik');
}

/* Tablo: [baslik, en az genişlik, hiza]; satırda hücre yazı ya da çizen işlev. Sütun, en uzun yazısına göre genişler. (0,0) sol üst köşe */
function tablo(c, ad, sut, sat, sh = 13, h = 6) {
  sut = sut.map(([b, w, hz], i) => [b, Math.max(w, ...[b, ...sat.map(r => r[i])].map(v => typeof v === 'function' ? 0 : Math.ceil(gen(v, h)) + 7)), hz]);
  const W = sut.reduce((t, s) => t + s[1], 0); c.yazi(ad, 0, 6, 7, 'baslik'); let y = 0;
  const yaz = (r, sh) => { let x = 0; r.forEach((v, i) => { const [, w, hz] = sut[i]; if (typeof v === 'function') v(x, y - sh, w, sh); else if (v !== '') c.yazi(v, hz === 2 ? x + w - 4 : hz === 1 ? x + w / 2 : x + 4, y - sh / 2 - h / 2, h, 'yazi', hz || 0); x += w; }); y -= sh; c.cizgi(0, y, W, y, 'cizelge'); };
  c.cizgi(0, 0, W, 0, 'cizelge'); yaz(sut.map(s => s[0]), 13); for (const r of sat) yaz(r, r.sh || sh); let x = 0; for (const s of [...sut, [, 0]]) { c.cizgi(x, 0, x, y, 'cizelge'); x += s[1]; } return [W, -y + 14];
}
// Çubuğun kendi yolu, en geniş iki eksende, hücreye sığdırılmış
const sekilCiz = (c, t) => (x, y, w, h) => {
  const p = t.sekil === 'SPIRAL' ? t.varyant[0][0].slice(0, 130) : t.varyant[0][0], u = [0, 1, 2].map(i => [Math.max(...p.map(q => q[i])) - Math.min(...p.map(q => q[i])), i]).sort((a, b) => b[0] - a[0]), i = u[0][1], j = u[1][0] > .3 ? u[1][1] : -1, uz = !['ETR', 'CEMBER'].includes(t.sekil), s = sinir([p.map(q => [q[i], j < 0 ? 0 : q[j]])]), W = w - 12, H = h - 8, L = s[2] - s[0] || 1, B = s[3] - s[1], ox = uz ? W / L : Math.min(W / L, H / (B || 1)), oy = uz ? Math.min(H / (B || 1), Math.max(ox, .25)) : ox;
  c.yol(p.map(q => [x + w / 2 + (q[i] - (s[0] + s[2]) / 2) * ox, y + h / 2 + (j < 0 ? 0 : q[j] - (s[1] + s[3]) / 2) * oy]), t.rol);
};
function pozTablo(c, P, el, u) {
  const ta = new Map(); for (const t of u.takimlar) if (!t.hayalet && !t.ornek && !ta.has(imza(t))) ta.set(imza(t), t); let kg = 0;
  const sat = P.pozlar.filter(p => p.el === el.id && p.top > 0).map(p => { const h = pozHesap(p, P.ayar), t = ta.get(imza(p)); kg += h.netKg; const r = [p.poz, 'Ø' + p.cap, t ? sekilCiz(c, t) : '', SEKIL[p.sekil].olcu.map(k => tr(+p[k], 1)).join(' / '), tr(h.L / 10, 1), tr(p.adet, 0), tr(p.benzer, 0), tr(p.top, 0), tr(h.netKg, 1)]; r.sh = ['ETR', 'CEMBER', 'SPIRAL'].includes(p.sekil) ? 26 : 17; return r; });
  return tablo(c, 'Donatı çizelgesi (cm)', [['Poz', 26], ['Çap', 24], ['Şekil', 74, 1], ['Ölçü', 82], ['Kesim boyu', 54, 2], ['Adet', 32, 2], ['Eleman', 38, 2], ['Toplam', 42, 2], ['kg', 46, 2]], [...sat, ['', '', '', '', '', '', '', '', tr(kg, 1)]]);
}

function eleman(c, P, el, h) {
  const u = h.u, o = c.o, T = TIP[el.tip], pz = new Map(P.pozlar.filter(p => p.el === el.id).map(p => [imza(p), p.poz])), et = t => pz.get(imza(t)) || '', n = Math.max(0, +el.benzer || 0);
  // Alt kenarlar y = 0'da; önce ölçmek için boş çizime, sonra yerine çizilir
  const olc = f => { const d = new Cizim(); d.ayar = c.ayar; f(d); return d.s.length ? [d.x0, d.y0, d.x1, d.y1] : null; }, par = [];
  let B; const boy = d => { B = boykesit(d, u); const e = d.o; d.o = u.eksen === 'z' ? [e[0] + B.w + 8 - B.ox, e[1]] : e; acilim(d, u, et, B); d.o = e; };
  par.push(boy); if (u.plan) for (const k of ['alt', 'ust']) par.push(d => plan(d, u, et, k)); for (const y of u.yuzler || []) par.push(d => plan(d, y.u, et, 'ust', y.ad)); for (const k of u.kesitler) par.push(d => kesit(d, k, c.ayar)); if (u.zk) par.push(d => zeminKesit(d, u.zk)); par.push(d => pozTablo(d, P, el, u));
  let x = 0, en = 0; for (const f of par) { const b = olc(f); if (!b) continue; c.o = [o[0] + x - b[0], o[1] - 30 - b[3]]; f(c); x += b[2] - b[0] + 45; en = Math.max(en, b[3] - b[1]); }
  c.o = o; c.yazi(`${el.ad}  ${T.ad}, ${T.mod.etiket(el.g)}`, 0, 0, 12, 'baslik'); c.yazi(`${P.ayar.beton} / ${P.ayar.celik}, ${n} adet, net örtü ${tr(+el.g.pp || 0, 1)} cm`, 0, -13, 7); return en + 30;
}

/* D: proje, P: projeHesap sonucu, idler: çizilecek elemanlar (boşsa hepsi). Döner: dosyanın baytları */
export function dxf(D, P, idler) {
  const c = new Cizim(), A = P.ayar; c.ayar = A; const l = D.elemanlar.filter(e => (!idler || idler.includes(e.id)) && !TIP[e.tip].sayimsiz && P.H.get(e.id)?.u); if (!l.length) return null;
  c.yazi([A.proje, A.santiye].filter(Boolean).join(', ') || 'AzFire', 0, 40, 18, 'baslik'); c.yazi('1 çizim birimi = 1 cm. Çizimler elemanın hesap modelinden üretilmiştir; uygulamadan önce proje müellifi denetler.', 0, 22, 7);
  let y = -30; for (const e of l) { c.o = [0, y]; y -= eleman(c, P, e, P.H.get(e.id)) + 70; }
  if (!idler) { c.o = [0, y]; const m = metraj(P.pozlar, A); tablo(c, 'Donatı metrajı', [['Çap', 40], ['Uzunluk (m)', 80, 2], ['Net (kg)', 80, 2]], [...m.cap.map(r => ['Ø' + r.cap, tr(r.metre, 0), tr(r.netKg, 0)]), ['Toplam', '', tr(m.netKg, 0)]]); }
  const g = (...x) => x.map(String), w = c.x1 - c.x0, h = c.y1 - c.y0, kat = Object.values(KATMAN);
  const bas = [...g(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 9, '$DWGCODEPAGE', 3, 'ANSI_1254', 9, '$EXTMIN', 10, s2(c.x0), 20, s2(c.y0), 30, 0, 9, '$EXTMAX', 10, s2(c.x1), 20, s2(c.y1), 30, 0, 9, '$LIMMIN', 10, s2(c.x0), 20, s2(c.y0), 9, '$LIMMAX', 10, s2(c.x1), 20, s2(c.y1), 9, '$LTSCALE', 40, 10, 0, 'ENDSEC', 0, 'SECTION', 2, 'TABLES'),
    ...g(0, 'TABLE', 2, 'VPORT', 70, 1, 0, 'VPORT', 2, '*ACTIVE', 70, 0, 10, 0, 20, 0, 11, 1, 21, 1, 12, s2(c.x0 + w / 2), 22, s2(l.length > 2 ? c.y1 - Math.min(h, w * .6) / 2 : c.y0 + h / 2), 13, 0, 23, 0, 14, 10, 24, 10, 15, 10, 25, 10, 16, 0, 26, 0, 36, 1, 17, 0, 27, 0, 37, 0, 40, s2(l.length > 2 ? Math.min(h, w * .6) * 1.05 : h * 1.05), 41, 1.7, 42, 50, 43, 0, 44, 0, 50, 0, 51, 0, 71, 0, 72, 100, 73, 1, 74, 1, 75, 0, 76, 0, 77, 0, 78, 0, 0, 'ENDTAB'),
    ...g(0, 'TABLE', 2, 'LTYPE', 70, 2, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0, 0, 'LTYPE', 2, 'DASHED', 70, 0, 3, '__ __ __', 72, 65, 73, 2, 40, .75, 49, .5, 49, -.25, 0, 'ENDTAB'),
    ...g(0, 'TABLE', 2, 'LAYER', 70, kat.length + 1, 0, 'LAYER', 2, '0', 70, 0, 62, 7, 6, 'CONTINUOUS'), ...kat.flatMap(([a, r, t]) => g(0, 'LAYER', 2, a, 70, 0, 62, r, 6, t || 'CONTINUOUS')), ...g(0, 'ENDTAB'),
    ...g(0, 'TABLE', 2, 'STYLE', 70, 1, 0, 'STYLE', 2, 'AZFIRE', 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 7, 3, 'arial.ttf', 4, '', 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'BLOCKS', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES')];
  return baytla(bas.concat(c.s, ['0', 'ENDSEC', '0', 'EOF', '']).join('\r\n'));
}
