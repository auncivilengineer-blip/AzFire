/* Kirişli plak döşeme: TS 500 11.2 (tek doğrultu), 11.4 (çift doğrultu), 13 */
import { ad1, takim, malzeme, alan, n0, tr } from './ortak.js';
import { kenet } from '../malzeme.js';
import { kod } from '../kural.js';
import { momentKod } from './plakmoment.js';
import { gonyeliYol, dagit } from '../yol.js';
import { enAz, enCok, dayanim, sart, bilgi, uyari } from '../bicim.js';
import { asM, mrPlak, rhoB } from './plak.js';
import { dosemeSehim } from '../sehim.js';
import { dosemeCatlak, ortamAlan } from '../catlak.js';

export const varsayilan = {
  Lx: 500, Ly: 600, h: 16, bk: 30, pp: 2, sol: 'kenar', sag: 'surekli', alt: 'kenar', ust: 'surekli',
  g: 2, q: 2, cax: 8, sax: 15, cay: 8, say: 18, cux: 8, sux: 12, cuy: 8, suy: 15, montaj: true, kq: '', kirik: false, ort: 'ic', fi: '', ecs: ''
};
const KEN = [['surekli', 'Sürekli, üst donatısı burada'], ['komsu', 'Sürekli, komşu döşemede sayıldı'], ['kenar', 'Süreksiz (dış kenar)']];
export const alanlar = [
  ['Boyutlar', [
    { k: 'Lx', ad: 'x açıklığı (aks)', b: 'cm' }, { k: 'Ly', ad: 'y açıklığı (aks)', b: 'cm' }, { k: 'h', ad: 'Kalınlık', b: 'cm' }, { k: 'bk', ad: 'Kiriş genişliği', b: 'cm' }, { k: 'pp', ad: 'Net örtü', b: 'cm' }
  ]],
  ['Kenarlar', [
    { k: 'sol', ad: 'Sol', t: 'secim', s: KEN }, { k: 'sag', ad: 'Sağ', t: 'secim', s: KEN }, { k: 'alt', ad: 'Alt', t: 'secim', s: KEN }, { k: 'ust', ad: 'Üst', t: 'secim', s: KEN }
  ]],
  ['Yükler', [{ k: 'g', ad: 'Kaplama ve duvar', b: 'kN/m²', ip: 'Döşemenin öz ağırlığı ayrıca eklenir' }, { k: 'q', ad: 'Hareketli yük', b: 'kN/m²' }, { k: 'kq', ad: 'Hareketli yükün sürekli bölümü', b: '', yer: '0,3', ip: 'Sehim hesabında kullanılır' }, { k: 'kirik', ad: 'Sehimden zarar görecek bölme duvarı taşıyor', t: 'anahtar', uzun: true }, ortamAlan]],
  ['Alt donatı', [{ k: 'cax', ad: 'x yönü çap', t: 'cap', ince: true }, { k: 'sax', ad: 'x yönü aralık', b: 'cm' }, { k: 'cay', ad: 'y yönü çap', t: 'cap', ince: true }, { k: 'say', ad: 'y yönü aralık', b: 'cm' }]],
  ['Üst donatı', [{ k: 'cux', ad: 'x yönü çap', t: 'cap', ince: true, ip: 'Sol ve sağ mesnet' }, { k: 'sux', ad: 'x yönü aralık', b: 'cm' }, { k: 'cuy', ad: 'y yönü çap', t: 'cap', ince: true, ip: 'Alt ve üst mesnet' }, { k: 'suy', ad: 'y yönü aralık', b: 'cm' }, { k: 'montaj', ad: 'Montaj donatısı Ø8/25', t: 'anahtar' }]]
];

/* TS 500 Çizelge 11.1. [kısa yön: ll/ls = 1 … 2, uzun yön] */
const M_ = [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2];
export const TABLO = {
  dort: { ad: 'dört kenar sürekli', n: [.033, .040, .045, .050, .054, .059, .071, .083], p: [.025, .030, .034, .038, .041, .045, .053, .062], nl: .033, pl: .025 },
  bir: { ad: 'bir kenar süreksiz', n: [.042, .047, .053, .057, .061, .065, .075, .085], p: [.031, .035, .040, .043, .046, .049, .056, .064], nl: .041, pl: .031 },
  komsu: { ad: 'iki komşu kenar süreksiz', n: [.049, .056, .062, .066, .070, .073, .082, .090], p: [.037, .042, .047, .050, .053, .055, .062, .068], nl: .049, pl: .037 },
  kisa: { ad: 'iki kısa kenar süreksiz', n: [.056, .061, .065, .069, .071, .073, .077, .080], p: [.044, .046, .049, .051, .053, .055, .058, .060], nl: 0, pl: .044 },
  uzun: { ad: 'iki uzun kenar süreksiz', n: null, p: [.044, .053, .060, .065, .068, .071, .077, .080], nl: .056, pl: .044 },
  uc: { ad: 'üç kenar süreksiz', n: [.058, .065, .071, .077, .081, .085, .092, .098], p: [.044, .049, .054, .058, .061, .064, .069, .074], nl: .058, pl: .044 },
  yok: { ad: 'dört kenar süreksiz', n: null, p: [.050, .057, .062, .067, .071, .075, .081, .083], nl: 0, pl: .050 }
};
const ara = (y, m) => { if (!y) return 0; if (m <= 1) return y[0]; for (let i = 1; i < 8; i++) if (m <= M_[i] + 1e-9) return y[i - 1] + (y[i] - y[i - 1]) * (m - M_[i - 1]) / (M_[i] - M_[i - 1]); return y[7]; };
const sur = v => v !== 'kenar';

export function uret(g, ayar) {
  const Lx = n0(g.Lx), Ly = n0(g.Ly), h = n0(g.h), bk = n0(g.bk), pp = n0(g.pp), T = [], X = [1, 0, 0], Y = [0, 1, 0], ASA = [0, 0, -1], xn = Lx - bk, yn = Ly - bk;
  const cax = n0(g.cax), cay = n0(g.cay), cux = n0(g.cux), cuy = n0(g.cuy), xKisa = Lx <= Ly, ls = Math.min(xn, yn);
  // Kısa doğrultunun donatısı dışta kalır
  const zax = pp + (xKisa ? 0 : cay / 10), zay = pp + (xKisa ? cax / 10 : 0), zux = h - pp - (xKisa ? 0 : cuy / 10), zuy = h - pp - (xKisa ? cux / 10 : 0);
  const yer = (n, L, s) => dagit(bk / 2 + 5, L - bk / 2 - 5, s);
  if (g.sax && cax) T.push(takim('boyuna', 'alt x', cax, 'DUZ', [Lx + bk - 2 * pp], [[gonyeliYol([-bk / 2 + pp, 0, zax], X, [0, 0, 1], Lx + bk - 2 * pp, 0, 0, cax, ayar)]], yer(0, Ly, n0(g.sax)).map(y => [0, y, 0, 0])));
  if (g.say && cay) T.push(takim('boyuna', 'alt y', cay, 'DUZ', [Ly + bk - 2 * pp], [[gonyeliYol([0, -bk / 2 + pp, zay], Y, [0, 0, 1], Ly + bk - 2 * pp, 0, 0, cay, ayar)]], yer(0, Lx, n0(g.say)).map(x => [x, 0, 0, 0])));
  const kk = kod(ayar), uz = ls * (kk === 'tr' ? 0.25 : 0.3), uzK = Math.max(ls / (kk === 'aci' ? 4 : 5), 15), gn = Math.max(6, h - 2 * pp), mon = [];
  const kenar = (ad, tur, yon, bas, L, L2, c, s, z) => {
    if (!s || !c) return; const D = yon === 'x' ? X : Y, p0 = (t, q) => yon === 'x' ? [t, 0, q] : [0, t, q], yr = yer(0, L2, s).map(t => yon === 'x' ? [0, t, 0, 0] : [t, 0, 0, 0]), hy = { hayalet: true };
    if (tur === 'kenar') {
      const a = Math.round(bk - pp + uzK), t = bas ? L + bk / 2 - pp - a : -bk / 2 + pp;
      T.push(takim('ilave', ad + ' kenar üst', c, 'L', [a, gn], [[gonyeliYol(p0(t, z), D, ASA, a, bas ? 0 : gn, bas ? gn : 0, c, ayar)]], yr));
      mon.push([yon, bas ? L - bk / 2 - uzK : bk / 2, uzK, 1, z - c / 10]);
    } else {
      const a = Math.round(bk + 2 * uz), t = (bas ? L : 0) - a / 2;
      T.push(takim('ilave', ad + ' mesnet üst', c, 'DUZ', [a], [[gonyeliYol(p0(t, z), D, ASA, a, 0, 0, c, ayar)]], yr, tur === 'komsu' ? hy : {}));
      if (tur === 'surekli') mon.push([yon, bas ? L - bk / 2 - uz : bk / 2, uz, 1, z - c / 10], [yon, bas ? L + bk / 2 : -bk / 2 - uz, uz, 1, z - c / 10]);
    }
  };
  kenar(ad1('sol'), g.sol, 'x', 0, Lx, Ly, cux, n0(g.sux), zux); kenar('sağ', g.sag, 'x', 1, Lx, Ly, cux, n0(g.sux), zux);
  kenar(ad1('alt'), g.alt, 'y', 0, Ly, Lx, cuy, n0(g.suy), zuy); kenar('üst', g.ust, 'y', 1, Ly, Lx, cuy, n0(g.suy), zuy);
  if (g.montaj) for (const yon of ['x', 'y']) {
    // Üst donatıya dik montaj çubukları
    const L = yon === 'x' ? yn : xn, yr = mon.filter(q => q[0] === yon).flatMap(([, b, u, , z]) => { const n = Math.max(1, Math.round(u / 25)); return Array.from({ length: n }, (_, i) => { const t = b + u * (i + 0.6) / n; return yon === 'x' ? [t, 0, z, 0] : [0, t, z, 0]; }); });
    if (yr.length) T.push(takim('montaj', `montaj ${yon === 'x' ? 'y' : 'x'}`, 8, 'DUZ', [L], [[gonyeliYol(yon === 'x' ? [0, bk / 2, 0] : [bk / 2, 0, 0], yon === 'x' ? Y : X, ASA, L, 0, 0, 8, ayar)]], yr));
  }
  const bx = 35, govde = [{ tip: 'kutu', x: bk / 2, y: bk / 2, z: 0, dx: xn, dy: yn, dz: h }], kb = (x, y, dx, dy) => govde.push({ tip: 'kutu', komsu: true, x, y, z: h - 50, dx, dy, dz: 50 });
  kb(-bk / 2, -bk / 2, Lx + bk, bk); kb(-bk / 2, Ly - bk / 2, Lx + bk, bk); kb(-bk / 2, bk / 2, bk, yn); kb(Lx - bk / 2, bk / 2, bk, yn);
  const cx = (yon) => { const L = yon === 'x' ? 100 : 100, a = [], cA = yon === 'x' ? cax : cay, sA = n0(yon === 'x' ? g.sax : g.say), cU = yon === 'x' ? cux : cuy, sU = n0(yon === 'x' ? g.sux : g.suy), zA = (yon === 'x' ? zax : zay) + cA / 20, zU = (yon === 'x' ? zux : zuy) - cU / 20;
    for (let x = -45; x <= 45; x += sA || 99) a.push({ x, y: zA - h / 2, cap: cA, rol: 'boyuna' }); for (let x = -45; x <= 45; x += sU || 99) a.push({ x, y: zU - h / 2, cap: cU, rol: 'ilave' }); return { ad: `${yon} yönü, 1 m şerit (mesnet)`, b: L, h, plak: true, cubuk: a, etriye: [], ciroz: [] }; };
  return {
    takimlar: T, govde, beton: xn * yn * h / 1e6, kalip: xn * yn / 1e4, eksen: 'x', boy: Lx, bolgeler: [], plan: { Lx, Ly, bk }, kesitler: [cx('x'), cx('y')],
    ozet: { xn, yn, xKisa, ls, uz, uzK, dax: h - zax - cax / 20, day: h - zay - cay / 20, dux: zux - cux / 20, duy: zuy - cuy / 20 }
  };
}

export function momentler(g, ayar, o) {
  if (kod(ayar) !== 'tr') return momentKod(g, ayar, o, sur, kod(ayar));
  const Lx = n0(g.Lx), Ly = n0(g.Ly), m = Math.max(Lx, Ly) / Math.min(Lx, Ly), pd = 1.4 * (25 * n0(g.h) / 100 + n0(g.g)) + 1.6 * n0(g.q);
  const S = { x: [sur(g.sol), sur(g.sag)], y: [sur(g.alt), sur(g.ust)] }, k = o.xKisa ? 'x' : 'y', u = o.xKisa ? 'y' : 'x', say = a => a[0] + a[1], r = { m, pd, kisa: k, uzun: u, tek: m > 2 };
  if (r.tek) {
    const L = Math.min(Lx, Ly) / 100, n = say(S[k]), P = pd * L * L, a = n === 2 ? 1 / 15 : n === 1 ? 1 / 11 : 1 / 8;
    r[k] = { ac: P * a, mes: S[k].map(s => s ? P * (n === 2 ? 1 / 10 : 1 / 8) : P / 24), aciklama: `pd·ℓ²/${n === 2 ? 15 : n === 1 ? 11 : 8}` }; r[u] = null; r.sinir = ['basit mesnetli', 'kenar açıklık', 'iç açıklık'][n]; return r;
  }
  // Kısa kenar süreksizliği = uzun doğrultunun mesnetleri
  const sk = say(S[u]), su = say(S[k]), top = sk + su, tip = top === 4 ? 'dort' : top === 3 ? 'bir' : top === 2 ? (sk === 0 ? 'kisa' : su === 0 ? 'uzun' : 'komsu') : top === 1 ? 'uc' : 'yok', t = TABLO[tip];
  const P = pd * (o.ls / 100) ** 2, ap = ara(t.p, m), an = ara(t.n, m);
  // Dış mesnette kiriş dönmeyi kısmen engeller: açıklık momentinin 0,5'i
  r[k] = { ac: ap * P, mes: S[k].map(s => s ? an * P : 0.5 * ap * P), al: ap, an }; r[u] = { ac: t.pl * P, mes: S[u].map(s => s ? t.nl * P : 0.5 * t.pl * P), al: t.pl, an: t.nl }; r.sinir = t.ad; r.P = P;
  return r;
}

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), L = [], h = n0(g.h), Lx = n0(g.Lx), Ly = n0(g.Ly), M = momentler(g, ayar, o), K = M.kisa, tek = M.tek, b2 = tek ? 'TS 500 11.2.2' : 'TS 500 11.4.2', b3 = tek ? 'TS 500 11.2.3' : 'TS 500 11.4.5';
  const sr = [sur(g.sol), sur(g.sag), sur(g.alt), sur(g.ust)], ls = o.ls;
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'));
  L.push(bilgi(tek ? 'TS 500 11.2.1' : 'TS 500 11.4.1', 'Çalışma biçimi', `ℓl/ℓs = ${tr(M.m, 2)}: ${tek ? 'bir doğrultuda çalışır' : 'iki doğrultuda çalışır'}, ${M.sinir}`));
  if (tek) { const n = (K === 'x' ? sr.slice(0, 2) : sr.slice(2)).filter(Boolean).length; L.push(enAz(b2, 'Kalınlık', h, Math.max(8, ls / (n ? 30 : 25)), 'cm', { hesap: `max(8; ℓn/${n ? 30 : 25})` })); }
  else { const as = ((sr[0] + sr[1]) * Ly + (sr[2] + sr[3]) * Lx) / (2 * (Lx + Ly)); L.push(enAz(b2, 'Kalınlık', h, Math.max(8, ls / (15 + 20 / M.m) * (1 - as / 4)), 'cm', { hesap: `Denk. 11.1: ℓsn = ${tr(ls, 0)} cm, m = ${tr(M.m, 2)}, αs = ${tr(as, 2)}` })); }
  L.push(enAz(tek ? b2 : 'TS 500 11.4.2', 'Net beton örtüsü', n0(g.pp) * 10, 15, 'mm'));
  /* Donatı oranı ve aralık */
  const D = { x: { A: asM(n0(g.cax), n0(g.sax)), d: o.dax, s: n0(g.sax), U: asM(n0(g.cux), n0(g.sux)), du: o.dux, su: n0(g.sux) }, y: { A: asM(n0(g.cay), n0(g.say)), d: o.day, s: n0(g.say), U: asM(n0(g.cuy), n0(g.suy)), du: o.duy, su: n0(g.suy) } }, U = M.uzun, ro = q => q.A / (1000 * q.d * 10);
  if (tek) {
    L.push(enAz(b3, 'Asal donatı oranı', ro(D[K]) * 100, 0.2, '%'), enCok(b3, 'Asal donatı aralığı', D[K].s, Math.min(1.5 * h, 20), 'cm', { hesap: 'min(1,5h; 20)' }));
    L.push(enAz(b3, 'Dağıtma donatısı', D[U].A, D[K].A / 5, 'mm²/m', { hesap: 'Asal donatının 1/5’i' }), enCok(b3, 'Dağıtma aralığı', D[U].s, 30, 'cm'));
    if ((U === 'x' ? sr.slice(0, 2) : sr.slice(2)).some(Boolean)) L.push(enAz(b3, 'Boyuna mesnet donatısı', D[U].U, Math.max(0.6 * D[K].A, asM(8, 30)), 'mm²/m', { hesap: 'Asal donatının %60’ı, en az Ø8/30' }));
  } else {
    L.push(enAz(b3, 'Donatı oranı, x', ro(D.x) * 100, 0.15, '%'), enAz(b3, 'Donatı oranı, y', ro(D.y) * 100, 0.15, '%'), enAz(b3, 'İki yönün toplamı', (ro(D.x) + ro(D.y)) * 100, 0.35, '%'));
    L.push(enCok(b3, `Aralık, kısa yön (${K})`, D[K].s, Math.min(1.5 * h, 20), 'cm', { hesap: 'min(1,5h; 20)' }), enCok(b3, `Aralık, uzun yön (${U})`, D[U].s, Math.min(1.5 * h, 25), 'cm', { hesap: 'min(1,5h; 25)' }));
  }
  /* Eğilme */
  const acik = tek ? () => M[K].aciklama : (al) => `m = α·pd·ℓsn² = ${tr(al, 3)}·${tr(M.pd, 2)}·${tr(ls / 100, 2)}²`, P = { momentler: M, satir: [] }, es = tek ? b2 : 'TS 500 11.4.3';
  const md = (ad, Md, A, d, h2) => { const r = mrPlak(m, A, 1000, d * 10); P.satir.push({ ad, Md, Mr: r.Mr, As: A }); L.push(dayanim(es, ad, Md, r.Mr, 'kNm/m', { hesap: h2 + `; As = ${tr(A, 0)} mm²/m, d = ${tr(d, 1)} cm` })); };
  for (const y of tek ? [K] : ['x', 'y']) {
    md(`Açıklık, ${y} yönü`, M[y].ac, D[y].A, D[y].d, acik(M[y].al)); const ad = y === 'x' ? ['Sol', 'Sağ'] : ['Alt', 'Üst'];
    [0, 1].forEach(i => { const s = y === 'x' ? sr[i] : sr[2 + i]; if (M[y].mes[i] > 0) md(`${ad[i]} ${s ? 'mesnet' : 'dış kenar'}, üst`, M[y].mes[i], D[y].U, D[y].du, s ? tek ? (M.sinir === 'iç açıklık' ? 'pd·ℓ²/10' : 'pd·ℓ²/8 (iki açıklıklı plak da kapsanır)') : acik(M[y].an) : tek ? 'pd·ℓ²/24' : 'Açıklık momentinin 0,5’i'); });
    if (!sr[y === 'x' ? 0 : 2] || !sr[y === 'x' ? 1 : 3]) L.push(enAz('TS 500 11.2.2', `Dış kenar üst donatısı, ${y}`, D[y].U, D[y].A / 2, 'mm²/m', { hesap: 'Açıklık donatısının en az yarısı' }));
    L.push(enCok('TS 500 7.3', `En büyük donatı oranı, ${y}`, Math.max(ro(D[y]), D[y].U / (1000 * D[y].du * 10)) * 100, 0.85 * rhoB(m) * 100, '%', { hesap: '0,85·ρb' }));
  }
  /* Kesme ve sehim */
  const d = Math.min(o.dax, o.day), Vd = M.pd * (ls / 2 - d) / 100, Vcr = 0.65 * m.fctd * 1000 * d * 10 / 1e3;
  L.push(dayanim('TS 500 8.1.3', 'Kesme (etriyesiz)', Vd, Vcr, 'kN/m', { hesap: 'Vd mesnet yüzünden d uzakta; Vcr = 0,65·fctd·b·d' }));
  const nK = (K === 'x' ? sr.slice(0, 2) : sr.slice(2)).filter(Boolean).length, snr = tek ? [20, 25, 30][nK] : [25, 30, 35][nK], hl = h / ls;
  if (hl >= 1 / snr && !g.kirik) L.push(enAz('TS 500 13.2', 'Sehim hesabı gerekmez: h/ℓn', hl * 100, 100 / snr, '%', { hesap: `Çizelge 13.1: 1/${snr}` })); else L.push(...dosemeSehim(g, ayar, o, M, D, sr).satir);
  L.push(...dosemeCatlak(g, ayar, M, D));
  if (g.sol === 'kenar' || g.sag === 'kenar' || g.alt === 'kenar' || g.ust === 'kenar') { const lm = n0(g.bk) - n0(g.pp); L.push(enAz(tek ? 'TS 500 11.2.1' : 'TS 500 11.4.1', 'Dış kenarda kenetlenme boyu', lm * 10, 150, 'mm', { hesap: `Kiriş genişliği − örtü; tam ℓb (Ø${g.cux}, Konum I) = ${tr(kenet(n0(g.cux), ayar, true) * 10, 0)} mm, kanca ile` })); }
  L.push(bilgi('TBDY 7.11.4', 'Deprem yükü aktarımı', 'Düzlem içi aktarma bu ekranda hesaplanmaz; boşluklu döşemede ayrıca gösterilmeli'));
  if (tek && n0(g.q) > 2 * (25 * h / 100 + n0(g.g))) L.push(uyari(b2, 'Katsayı yöntemi', 'Hareketli yük kalıcı yükün 2 katını aşıyor; yaklaşık katsayılar geçerli değil'));
  return { liste: L, kapasite: P };
}
export const etiket = g => `${tr(n0(g.Lx) / 100, 2)}×${tr(n0(g.Ly) / 100, 2)} m · h ${tr(g.h, 0)}`;
