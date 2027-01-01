/* Kiriş: TBDY 2018 7.4 (yüksek), 7.8 (sınırlı), TS 500 7.3, 8.1, 13.2 */
import { ADET, EN } from '../../dil.js';
import { takim, enBuyukAra, vcr, vw, malzeme, alan, kenet, n0, tr, yuvUst } from './ortak.js';
import { bindirme } from '../malzeme.js';
import { kirisSarilma, kod } from '../kural.js';
import { siradan, ldhD } from '../aci/ortak.js';
import { etriyeYolu, cirozYolu, gonyeliYol, cevir, bolgeDagit, dagit } from '../yol.js';
import { dikdortgen, kesitHazirla, mr } from '../kesit.js';
import { enAz, enCok, dayanim, sart, bilgi, eksik } from '../bicim.js';
import { kirisSehim, kirisEksik, kirisYeter } from '../sehim.js';
import { kirisCatlak, ortamAlan } from '../catlak.js';

const HIZ = g => +g.MgA > 0;
import { burulmaTr, burulmaEksik } from '../burulma.js';

export const PK = 4; // kolon örtüsü + kolon etriyesi, cm
export const varsayilan = {
  bw: 30, h: 50, ln: 500, ms: 50, md: 50, bkol: 50, sol: 'kenar', sag: 'orta', pp: 3, tabla: 'T', hf: 14, an: 400,
  na: 4, ca: 16, nia: 0, cia: 14, nu: 3, cu: 16, nis: 2, nid: 3, ci: 16, ui: '', ekyok: false, usSol: '', usSag: '', ng: 0, cg: 12,
  ce: 8, kol: '2', sc: 9, so: 15,
  pd: 32, Msol: 145, Msag: 170, Mac: 78, Msolp: 70, Msagp: 65, Vd: 145, VD: '', Nd: 0, Td: '', bur: 'denge',
  sg: '', sq: '', kq: '', kirik: false, ort: 'ic', MgA: '', MqA: '', MgM: '', MqM: '', Mg1: '', Mq1: '', Mg2: '', Mq2: '', fi: '', ecs: ''
};
const MES = [['kenar', 'Kolon ya da perdede bitiyor'], ['orta', 'Kiriş devam ediyor'], ['kiris', 'Başka kirişe oturuyor']], ORTA = g => g.sol === 'orta' && g.sag === 'orta';
export const alanlar = [
  ['Boyutlar', [
    { k: 'bw', ad: 'Gövde genişliği bw', b: 'cm' }, { k: 'h', ad: 'Yükseklik h', b: 'cm' }, { k: 'ln', ad: 'Net açıklık', b: 'cm' },
    { k: 'ms', ad: 'Sol mesnet derinliği', b: 'cm' }, { k: 'md', ad: 'Sağ mesnet derinliği', b: 'cm' }, { k: 'bkol', ad: 'Kolonun kirişe dik genişliği', b: 'cm' },
    { k: 'sol', ad: 'Sol mesnet', t: 'secim', s: MES }, { k: 'sag', ad: 'Sağ mesnet', t: 'secim', s: MES, ip: 'Orta mesnetin üst donatısı, o mesnetin solundaki kirişte sayılır' },
    { k: 'pp', ad: 'Net örtü (etriye dışı)', b: 'cm' },
    { k: 'tabla', ad: 'Tabla', t: 'secim', s: [['T', 'İki yanda döşeme'], ['L', 'Tek yanda döşeme'], ['yok', 'Tablasız']] }, { k: 'hf', ad: 'Döşeme kalınlığı', b: 'cm' },
    { k: 'an', ad: 'Komşu kirişe net uzaklık', b: 'cm', kosul: g => g.tabla !== 'yok' }
  ]],
  ['Alt donatı', [
    { k: 'na', ad: 'Sürekli', b: ADET }, { k: 'ca', ad: 'Çap', t: 'cap', en: 12 },
    { k: 'nia', ad: 'Açıklık ilavesi', b: ADET }, { k: 'cia', ad: 'İlave çapı', t: 'cap', en: 12 }
  ]],
  ['Üst donatı', [
    { k: 'nu', ad: 'Sürekli (montaj)', b: ADET }, { k: 'cu', ad: 'Çap', t: 'cap', en: 12 },
    { k: 'nis', ad: 'Sol mesnet ilavesi', b: ADET }, { k: 'nid', ad: 'Sağ mesnet ilavesi', b: ADET }, { k: 'ci', ad: 'İlave çapı', t: 'cap', en: 12 },
    { k: 'ui', ad: 'İlavenin açıklıktaki boyu', b: 'cm', yer: 'otomatik', ip: 'Boşsa ℓn/4 ve ℓb’den büyüğü' },
    { k: 'ekyok', ad: 'Sürekli çubuk komşudan eksiz geçiyor', t: 'anahtar', kosul: ORTA, ip: 'Çubuk komşu kirişte sayılır; kısa açıklıklarda ek yeri kalmaz' },
    { k: 'usSol', ad: 'Sürekli çubuğun sola uzanması', b: 'cm', yer: 'bu kirişte eklenir', kosul: g => g.sol === 'orta' && !(g.ekyok && ORTA(g)), ip: 'Sol mesnet yüzünden; eksi değer çubuğu kirişin içinde başlatır' },
    { k: 'usSag', ad: 'Sürekli çubuğun sağa uzanması', b: 'cm', yer: 'komşuda eklenir', kosul: g => g.sag === 'orta' && !(g.ekyok && ORTA(g)), ip: 'Sağ mesnet yüzünden; eksi değer çubuğu kirişin içinde bitirir' }
  ]],
  ['Gövde ve enine donatı', [
    { k: 'ng', ad: 'Gövde donatısı, iki yüz toplamı', b: ADET }, { k: 'cg', ad: 'Gövde çapı', t: 'cap', en: 10 },
    { k: 'ce', ad: 'Etriye çapı', t: 'cap', ince: true }, { k: 'kol', ad: 'Etriye kolu', t: 'secim', s: [['2', '2 kollu'], ['3', '2 kollu + çiroz'], ['4', '4 kollu']] },
    { k: 'sc', ad: 'Sarılma bölgesi aralığı', b: 'cm' }, { k: 'so', ad: 'Orta bölge aralığı', b: 'cm' }
  ]],
  ['Tasarım etkileri', [
    { k: 'Msol', ad: 'Sol mesnet M (−)', b: 'kNm' }, { k: 'Msolp', ad: 'Sol mesnet M (+)', b: 'kNm' }, { k: 'Mac', ad: 'Açıklık M (+)', b: 'kNm' },
    { k: 'Msag', ad: 'Sağ mesnet M (−)', b: 'kNm' }, { k: 'Msagp', ad: 'Sağ mesnet M (+)', b: 'kNm' },
    { k: 'pd', ad: 'Düşey yük G+Q+0,3E(Z)', b: 'kN/m', ip: 'Vdy basit kiriş kesmesi bu yükten bulunur' },
    { k: 'Vd', ad: 'Çözümlemedeki Vd', b: 'kN' }, { k: 'VD', ad: 'D ile artırılmış V', b: 'kN', yer: 'yok' }, { k: 'Nd', ad: 'Eksenel basınç Nd', b: 'kN' },
    { k: 'Td', ad: 'Burulma momenti Td', b: 'kNm', yer: 'yok', ip: 'Girilirse kesmeyle birlikte denetlenir' },
    { k: 'bur', ad: 'Burulmanın türü', t: 'secim', s: [['denge', 'Denge: taşınması zorunlu'], ['uygunluk', 'Uygunluk: çatlayınca azalır']], kosul: g => n0(g.Td) !== 0, ip: 'Konsol döşeme taşıyan kirişte denge, çerçevenin kenar kirişinde çoğunlukla uygunluk burulması vardır' }
  ]],
  ['Sehim ve çatlak (katsayısız yükler)', [
    { k: 'sg', ad: 'Sabit yük G', b: 'kN/m', yer: 'yok', ip: 'Kirişin öz ağırlığı dahil' }, { k: 'sq', ad: 'Hareketli yük Q', b: 'kN/m', yer: 'yok' },
    { k: 'kq', ad: 'Hareketli yükün sürekli bölümü', b: '', yer: '0,3' }, { k: 'kirik', ad: 'Sehimden zarar görecek bölme duvarı taşıyor', t: 'anahtar', uzun: true }, ortamAlan,
    { k: 'MgA', ad: 'Açıklık M, sabit yük', b: 'kNm', yer: 'yükten', ip: 'Boşsa momentler yukarıdaki yayılı yükten yaklaşık bulunur' }, { k: 'MqA', ad: 'Açıklık M, hareketli yük', b: 'kNm', yer: 'yükten' },
    { k: 'MgM', ad: 'Mesnet M, sabit yük', b: 'kNm', yer: 'yükten', ip: 'İki mesnedin ortalaması, üst lif çekmedeyse artı' }, { k: 'MqM', ad: 'Mesnet M, hareketli yük', b: 'kNm', yer: 'yükten' },
    { k: 'Mg1', ad: 'Sol mesnet M, sabit yük', b: 'kNm', yer: 'ortalama', kosul: HIZ, ip: 'Yalnız çatlak için. Boşsa iki mesnedin ortalaması kullanılır' }, { k: 'Mq1', ad: 'Sol mesnet M, hareketli yük', b: 'kNm', yer: 'ortalama', kosul: HIZ },
    { k: 'Mg2', ad: 'Sağ mesnet M, sabit yük', b: 'kNm', yer: 'ortalama', kosul: HIZ }, { k: 'Mq2', ad: 'Sağ mesnet M, hareketli yük', b: 'kNm', yer: 'ortalama', kosul: HIZ }
  ]]
];

// Aralıklara sığan ilave çubuklar; sığmayan ikinci sıraya iner
function yerlestir(g, ayar, nm, cm, ni, ci) {
  const fe = n0(g.ce) / 10, Y = n0(g.bw) / 2 - n0(g.pp) - fe - cm / 20, net = Math.max(2.5, ci / 10, 4 / 3 * n0(ayar.agrega || 22) / 10);
  nm = Math.max(2, Math.round(nm)); ni = Math.max(0, Math.round(ni));
  const ana = Array.from({ length: nm }, (_, i) => -Y + 2 * Y * i / (nm - 1)), G = nm - 1, w = 2 * Y / G;
  const kap = Math.max(0, Math.floor(w / (net + ci / 10) + 1e-6) - 1), ilk = Math.min(ni, G * kap), r1 = [], r2 = [];
  const say = Array(G).fill(0), sira = Array.from({ length: G }, (_, i) => i).sort((a, b) => Math.abs(a - (G - 1) / 2) - Math.abs(b - (G - 1) / 2));
  for (let i = 0; i < ilk; i++) say[sira[i % G]]++;
  say.forEach((k, i) => { for (let j = 0; j < k; j++) r1.push(ana[i] + w * (j + 1) / (k + 1)); });
  const kal = ni - ilk, Y2 = n0(g.bw) / 2 - n0(g.pp) - fe - ci / 20;
  for (let i = 0; i < kal; i++) r2.push(kal === 1 ? 0 : -Y2 + 2 * Y2 * i / (kal - 1));
  const hepsi = [...ana.map(y => [y, cm]), ...r1.map(y => [y, ci])].sort((a, b) => a[0] - b[0]);
  let ara = Infinity; for (let i = 1; i < hepsi.length; i++) ara = Math.min(ara, (hepsi[i][0] - hepsi[i - 1][0]) * 10 - (hepsi[i][1] + hepsi[i - 1][1]) / 2);
  if (kal > 1) ara = Math.min(ara, 2 * Y2 * 10 / (kal - 1) - ci);
  return { ana, r1, r2, ara, net: net * 10 };
}

/* Etkili tabla genişliği, cm.
   TS 500 6.3.6 · ACI 318 Tablo 6.3.2.1 · EN 1992-1-1 5.3.2.1 (ℓ0 Şekil 5.2) */
function tablaEni(g, ayar, l, ln, solK, sagK) {
  const bw = n0(g.bw), hf = n0(g.hf), ara = n0(g.an) / 2 || Infinity, kk = kod(ayar), L = g.tabla === 'L', kat = L ? 1 : 2;
  if (g.tabla === 'yok' || !hf) return bw;
  if (kk === 'aci') return bw + kat * (L ? Math.min(6 * hf, ara, ln / 12) : Math.min(8 * hf, ara, ln / 8));
  if (kk === 'ec') { const l0 = l * (solK && sagK ? 1 : solK || sagK ? 0.85 : 0.7), bi = Math.min(ara, 5 * l0); return bw + kat * Math.min(0.2 * bi + 0.1 * l0, 0.2 * l0, bi); }
  const lp = l * (solK && sagK ? 1 : solK || sagK ? 0.8 : 0.6), yan = Math.min(6 * hf, ara);
  return L ? bw + Math.min(0.1 * lp, yan) : bw + Math.min(0.2 * lp, 2 * yan);
}

export function uret(g, ayar) {
  const bw = n0(g.bw), h = n0(g.h), ln = Math.max(10, n0(g.ln)), ms = n0(g.ms), md = n0(g.md), pp = n0(g.pp), ce = n0(g.ce), fe = ce / 10, hf = n0(g.hf);
  const ca = n0(g.ca), cu = n0(g.cu), ci = n0(g.ci), cia = n0(g.cia), cg = n0(g.cg), sc = n0(g.sc) || 10, so = n0(g.so) || 20, kol = +g.kol || 2;
  const ust = kod(ayar) === 'tr' || h > (kod(ayar) === 'ec' ? 25 : 30), solK = g.sol !== 'orta', sagK = g.sag !== 'orta', solB = g.sol === 'kiris', sagB = g.sag === 'kiris', T = [], X = [1, 0, 0], YUK = [0, 0, 1], ASA = [0, 0, -1];
  const A = bw - 2 * pp, B = h - 2 * pp, al = yerlestir(g, ayar, g.na, ca, g.nia, cia), sl = yerlestir(g, ayar, g.nu, cu, g.nis, ci), sg = yerlestir(g, ayar, g.nu, cu, g.nid, ci);
  const kk = kod(ayar), ece = kk === 'ec' && ayar.suneklik !== 'normal', ic5 = c => ece && ayar.suneklik !== 'sinirli' ? 0.5 * c : 0; // EN 1998-1 5.6.1(3): DCH'de 5φ içeriden
  const ls = kirisSarilma(ayar, h), lbA = c => kenet(c, ayar) + ic5(c), lbU = c => kenet(c, ayar, ust) + ic5(c);
  // Kenar mesnette uzanma ve gönye (TBDY 7.4.3.1b); yeterli derinlikte düz kenetlenme
  // Kirişe oturan uçta TS 500 standart kancası: 12φ
  const kenarUc = (c, m, lb, kr) => { const a = m - (kr ? pp + fe : PK), duz = Math.max(lb, 5 * c); return a >= duz ? { uz: yuvUst(duz), kanca: 0 } : { uz: a, kanca: Math.ceil((kr ? 1.2 * c : Math.max(1.2 * c, lb - a)) - 1e-9) }; };
  // Orta mesnette alt çubuk: ACI 318 18.8.5.3–4 çekirdek dışında kalan boy 1,6 kat; EN 1998-1 5.6.2.2(4) düğüm yüzünden ℓcr öteye
  const devamUc = (c, mes) => {
    let b = Math.max(lbA(c), 5 * c);
    if (mes && kk === 'aci' && !siradan(ayar)) { const ls_ = 0.25 * ldhD(malzeme(ayar), c), ic = mes - PK; b = Math.max(b, ls_ <= ic ? ls_ : ic + 1.6 * (ls_ - ic)); }
    if (mes && ece) b = Math.max(b, mes + ls);
    return yuvUst(b);
  };
  const cizgi = (rol, ad, c, ys, z, x0, x1, k0, k1, yon, ek) => {
    if (!ys.length) return;
    const dis = yon === YUK ? z - c / 20 : z + c / 20, sekil = k0 && k1 ? 'U' : k0 || k1 ? 'L' : 'DUZ', a = x1 - x0;
    const p = gonyeliYol([x0, 0, dis], X, yon, a, k0, k1, c, ayar);
    T.push(takim(rol, ad, c, sekil, sekil === 'U' ? [a, k0, k1] : [a, k0 || k1], [[p]], ys.map(y => [0, y, 0, 0]), ek));
  };
  const zA = c => pp + fe + c / 20, zU = c => h - pp - fe - c / 20, aralik = c => Math.max(2.5, c / 10);

  /* Alt donatı */
  const aS = solK ? kenarUc(ca, ms, lbA(ca), solB) : { uz: devamUc(ca, ms), kanca: 0 }, aD = sagK ? kenarUc(ca, md, lbA(ca), sagB) : { uz: devamUc(ca, md), kanca: 0 };
  cizgi('boyuna', 'alt', ca, al.ana, zA(ca), -aS.uz, ln + aD.uz, aS.kanca, aD.kanca, YUK);
  const pay = Math.min(ln * 0.1, 2 * h);
  cizgi('ilave', 'alt açıklık ilavesi', cia, al.r1, zA(cia), pay, ln - pay, 0, 0, YUK);
  cizgi('ilave', 'alt açıklık ilavesi, 2. sıra', cia, al.r2, zA(ca) + ca / 20 + aralik(cia) + cia / 20, pay, ln - pay, 0, 0, YUK);

  /* Üst sürekli donatı: orta mesnette kolonu geçer, komşu açıklıkta sarılma bölgesinin dışında eklenir.
     usSol, usSag ile ek yeri değişir; gec: çubuk komşudan gelip kirişi eksiz geçer, orada sayılır */
  const l0u = bindirme(cu, ayar, ust), sar = Math.min(ls, ln / 2), uz0 = v => v === '' || v == null ? null : n0(v), uzSol = solK ? null : uz0(g.usSol), uzSag = sagK ? null : uz0(g.usSag), gec = !!g.ekyok && !solK && !sagK;
  const uS = solK ? kenarUc(cu, ms, lbU(cu), solB) : null, uD = sagK ? kenarUc(cu, md, lbU(cu), sagB) : null, yanU = sl.ana.map(y => y + (y > 0 ? -1 : 1) * cu / 10);
  if (gec) cizgi('boyuna', 'komşu kirişten geçen üst', cu, sl.ana, zU(cu), -ms - 40, ln + md + 40, 0, 0, ASA, { hayalet: true });
  else {
    const b0 = solK ? -uS.uz : uzSol != null ? -uzSol : sar, b1 = Math.max(b0 + 20, sagK ? ln + uD.uz : ln + (uzSag != null ? uzSag : md + ls + l0u));
    cizgi('boyuna', 'üst sürekli', cu, sl.ana, zU(cu), b0, b1, solK ? uS.kanca : 0, sagK ? uD.kanca : 0, ASA);
    if (b0 > 0) cizgi('boyuna', 'soldaki kirişten gelen üst', cu, yanU, zU(cu), -ms - 40, b0 + l0u, 0, 0, ASA, { hayalet: true });
    if (b1 < ln) cizgi('boyuna', 'sağdaki kirişten gelen üst', cu, yanU, zU(cu), b1 - l0u, ln + md + 40, 0, 0, ASA, { hayalet: true });
  }

  /* Mesnet ilaveleri */
  const uz = n0(g.ui) || yuvUst(Math.max(ln / 4, lbU(ci)));
  const ilv = (ad, ys, z, sol, kenar, m, ek) => {
    if (kenar) { const u = kenarUc(ci, m, lbU(ci), sol ? solB : sagB); sol ? cizgi('ilave', ad, ci, ys, z, -u.uz, uz, u.kanca, 0, ASA, ek) : cizgi('ilave', ad, ci, ys, z, ln - uz, ln + u.uz, 0, u.kanca, ASA, ek); }
    else sol ? cizgi('ilave', ad, ci, ys, z, -m - uz, uz, 0, 0, ASA, { hayalet: true }) : cizgi('ilave', ad, ci, ys, z, ln - uz, ln + m + uz, 0, 0, ASA, ek);
  };
  const z2 = zU(cu) - cu / 20 - aralik(ci) - ci / 20;
  ilv('sol mesnet ilavesi', sl.r1, zU(ci), true, solK, ms); ilv('sol mesnet ilavesi, 2. sıra', sl.r2, z2, true, solK, ms);
  ilv('sağ mesnet ilavesi', sg.r1, zU(ci), false, sagK, md); ilv('sağ mesnet ilavesi, 2. sıra', sg.r2, z2, false, sagK, md);

  /* Gövde donatısı ve çirozları */
  const ngy = Math.floor(n0(g.ng) / 2), zg = [];
  if (ngy > 0) {
    const z0 = zA(ca), z1 = zU(cu), yG = A / 2 - fe - cg / 20, gS = solK ? kenarUc(cg, ms, lbA(cg), solB) : { uz: devamUc(cg), kanca: 0 }, gD = sagK ? kenarUc(cg, md, lbA(cg), sagB) : { uz: devamUc(cg), kanca: 0 };
    for (let i = 0; i < ngy; i++) zg.push(z0 + (z1 - z0) * (i + 1) / (ngy + 1));
    const a = ln + gS.uz + gD.uz, k0 = gS.kanca, k1 = gD.kanca, sekil = k0 && k1 ? 'U' : k0 || k1 ? 'L' : 'DUZ';
    const v = [1, -1].map(s => [gonyeliYol([-gS.uz, s * (yG + cg / 20), 0], X, [0, -s, 0], a, k0, k1, cg, ayar)]);
    T.push(takim('govde', 'gövde', cg, sekil, sekil === 'U' ? [a, k0, k1] : [a, k0 || k1], v, zg.flatMap(z => [[0, 0, z, 0], [0, 0, z, 1]])));
    const c = cevir(cirozYolu(A + 2 * fe, ce, ayar), (x, y) => [0, x, y]), kay = cg / 20 + fe / 2;
    T.push(takim('ciroz', 'gövde çirozu', ce, 'CIROZ', [A + 2 * fe], [[c]], dagit(5, ln - 5, 40).flatMap(x => zg.map(z => [x + fe * 1.2, 0, z + kay, 0]))));
  }

  /* Etriye */
  const bol = ln - 2 * ls > 1 ? [{ ad: 'Sol sarılma bölgesi', bas: 5, son: ls, s: sc }, { ad: 'Orta bölge', bas: ls, son: ln - ls, s: so }, { ad: 'Sağ sarılma bölgesi', bas: ln - ls, son: ln - 5, s: sc }] : [{ ad: 'Sarılma bölgesi', bas: 5, son: ln - 5, s: sc }];
  const xs = bolgeDagit(bol), dikey = (yol, s) => cevir(yol, (x, y, z) => [z, s * x, y]);
  const e = etriyeYolu(A, B, ce, ayar), yer = xs.map((x, i) => [x, 0, h / 2, i % 2]);
  T.push(takim('etriye', kol === 4 ? 'dış etriye' : EN ? 'stirrup' : 'etriye', ce, 'ETR', [A, B], [[dikey(e, 1)], [dikey(e, -1)]], yer));
  let kolY = [];
  if (kol === 4) {
    const a2 = Math.round(A / 3 + 2 * fe), i2 = etriyeYolu(a2, B, ce, ayar); kolY = [-a2 / 2 + fe / 2, a2 / 2 - fe / 2];
    T.push(takim('etriye', 'iç etriye', ce, 'ETR', [a2, B], [[dikey(i2, 1)], [dikey(i2, -1)]], yer.map(q => [q[0] + fe * 1.2, 0, h / 2, 1 - q[3]])));
  } else if (kol === 3) {
    const c = cevir(cirozYolu(B + 2 * fe, ce, ayar), (x, y) => [0, y, x]); kolY = [0];
    T.push(takim('ciroz', 'orta çiroz', ce, 'CIROZ', [B + 2 * fe], [[c]], xs.map(x => [x + fe * 1.2, ca / 20 + fe / 2, h / 2, 0])));
  }

  const l = ln + (ms + md) / 2, bT = tablaEni(g, ayar, l, ln, solK, sagK);
  const cub = { alt: [...al.ana.map(y => ({ y, z: zA(ca), cap: ca, rol: 'boyuna' }))], altIl: [...al.r1.map(y => ({ y, z: zA(cia), cap: cia, rol: 'ilave' })), ...al.r2.map(y => ({ y, z: zA(ca) + ca / 20 + aralik(cia) + cia / 20, cap: cia, rol: 'ilave' }))],
    ust: sl.ana.map(y => ({ y, z: zU(cu), cap: cu, rol: 'boyuna' })), solIl: [...sl.r1.map(y => ({ y, z: zU(ci), cap: ci, rol: 'ilave' })), ...sl.r2.map(y => ({ y, z: z2, cap: ci, rol: 'ilave' }))], sagIl: [...sg.r1.map(y => ({ y, z: zU(ci), cap: ci, rol: 'ilave' })), ...sg.r2.map(y => ({ y, z: z2, cap: ci, rol: 'ilave' }))] };
  const gov = zg.flatMap(z => [-1, 1].map(s => ({ y: s * (A / 2 - fe - cg / 20), z, cap: cg, rol: 'govde' })));
  const kes = (ad, list) => ({ ad, b: bw, h, tabla: g.tabla === 'yok' ? 0 : hf, tablaYon: g.tabla, cubuk: [...list, ...gov].map(c => ({ x: c.y, y: c.z - h / 2, cap: c.cap, rol: c.rol })), etriye: [{ a: A, b: B, x: 0, y: 0, cap: ce }, ...(kol === 4 ? [{ a: kolY[1] - kolY[0] + fe, b: B, x: 0, y: 0, cap: ce }] : [])], ciroz: [...(kol === 3 ? [{ x1: 0, x2: 0, y1: -B / 2, y2: B / 2, cap: ce }] : []), ...zg.map(z => ({ x1: -A / 2, x2: A / 2, y1: z - h / 2, y2: z - h / 2, cap: ce }))] });
  const govde = [{ tip: 'kutu', x: 0, y: -bw / 2, z: 0, dx: ln, dy: bw, dz: h }];
  const kb = n0(g.bkol) || bw, kc = 40;
  // Mesnet: kolon ya da perde düşey uzanır, mesnet kirişi dik doğrultuda yatay
  for (const [x, dx, kr] of [[-ms, ms, solB], [ln, md, sagB]]) govde.push(kr ? { tip: 'kutu', komsu: true, x, y: -bw / 2 - 50, z: 0, dx, dy: bw + 100, dz: h } : { tip: 'kutu', komsu: true, x, y: -kb / 2, z: -kc, dx, dy: kb, dz: h + 2 * kc });
  if (!solK) govde.push({ tip: 'kutu', komsu: true, x: -ms - 60, y: -bw / 2, z: 0, dx: 60, dy: bw, dz: h });
  if (!sagK) govde.push({ tip: 'kutu', komsu: true, x: ln + md, y: -bw / 2, z: 0, dx: Math.max(60, uz + 10), dy: bw, dz: h });
  if (g.tabla !== 'yok' && hf) { const y = bw / 2 + Math.min(40, (bT - bw) / 2 + 10); govde.push({ tip: 'kutu', komsu: true, x: 0, y: bw / 2, z: h - hf, dx: ln, dy: y - bw / 2, dz: hf }); if (g.tabla === 'T') govde.push({ tip: 'kutu', komsu: true, x: 0, y: -y, z: h - hf, dx: ln, dy: y - bw / 2, dz: hf }); }
  const hk = g.tabla === 'yok' ? h : h - hf, yanY = g.tabla === 'L' ? hk + h : 2 * hk; // beton: kirişin tam yüksekliği, döşeme net açıklıkla ölçülür
  return {
    takimlar: T, govde, beton: bw * h * ln / 1e6, kalip: (bw + yanY) * ln / 1e4, eksen: 'x', boy: ln, bolgeler: bol,
    kesitler: [kes('Sol mesnet', [...cub.alt, ...cub.ust, ...cub.solIl]), kes('Açıklık', [...cub.alt, ...cub.altIl, ...cub.ust]), kes('Sağ mesnet', [...cub.alt, ...cub.ust, ...cub.sagIl])],
    ozet: { A, B, al, sl, sg, cub, bT, l, uz, l0u, aS, aD, uS, uD, ln, nEt: xs.length, kolY, bol, ngy, zg, solK, sagK, solB, sagB, uzSol, uzSag, gec, ust, ls }
  };
}

const Asl = l => l.reduce((t, c) => t + alan(c.cap), 0);
const Zo = l => { const A = Asl(l); return A ? l.reduce((t, c) => t + alan(c.cap) * c.z, 0) / A : 0; };

/* ek.kat: akma dayanımının çarpanı (ACI 318 Mpr: 1,25), ek.phi: birim uzamaya bağlı dayanım katsayısı */
export function kapasite(g, ayar, u, ek = {}) {
  const o = u.ozet, m0 = malzeme(ayar), m = ek.kat ? { ...m0, fyd: ek.kat * m0.fyd } : m0, bw = n0(g.bw) * 10, h = n0(g.h) * 10, hf = n0(g.hf) * 10, c = o.cub, B = o.bT * 10;
  const T = B > bw + 1 ? [[-bw / 2, -h / 2], [bw / 2, -h / 2], [bw / 2, h / 2 - hf], [B / 2, h / 2 - hf], [B / 2, h / 2], [-B / 2, h / 2], [-B / 2, h / 2 - hf], [-bw / 2, h / 2 - hf]] : dikdortgen(bw, h);
  const P = l => l.map(q => ({ x: q.y * 10, y: q.z * 10 - h / 2, cap: q.cap }));
  const kes = (ust, alt, tepe) => {
    // tepe: basınç üstte (açıklık momenti, tabla çalışır)
    const k = kesitHazirla({ poly: tepe ? T : dikdortgen(bw, h), cubuk: P([...ust, ...alt]), m, phi: ek.phi }), r = mr(k, tepe ? Math.PI / 2 : -Math.PI / 2, 0);
    const cek = tepe ? alt : ust, bas = tepe ? ust : alt, d = tepe ? h - Zo(alt) * 10 : Zo(ust) * 10;
    return { Mr: r.Mr, c: r.c, epsS: r.epsS, As: Asl(cek), Asb: Asl(bas), d, cek };
  };
  return {
    solN: kes([...c.ust, ...c.solIl], c.alt, false), solP: kes([...c.ust, ...c.solIl], c.alt, true),
    acP: kes(c.ust, [...c.alt, ...c.altIl], true), acN: kes(c.ust, c.alt, false),
    sagN: kes([...c.ust, ...c.sagIl], c.alt, false), sagP: kes([...c.ust, ...c.sagIl], c.alt, true)
  };
}

/* Üst sürekli donatının eki sarılma bölgelerinin (sar, cm) dışında mı. Ek bu kirişte yapılıyorsa true döner */
export function ustEk(L, g, o, { madde, l0y, sar, ad: sAd, iki }) {
  const ln = o.ln; let burada = false;
  const ekIc = (ad, bas) => { burada = true; L.push(enCok(madde, ad, o.l0u, bas >= sar ? Math.max(0, ln - sar - bas) : 0, 'cm', { hesap: bas > sar ? `${l0y}; ek mesnet yüzünden ${tr(bas, 0)} cm ileride, yer ℓn − ${sAd} − ${tr(bas, 0)}` : bas < sar ? `${l0y}; ek mesnet yüzünden ${tr(bas, 0)} cm ileride, ${sAd} = ${tr(sar, 0)} cm içinde ek yapılamaz` : `${l0y}, yer ℓn − ${iki}`, not: 'Yer yetmiyorsa çubuğu komşuya uzatın ya da eksiz geçirin' })); };
  const ekDis = (ad, uz, m) => L.push(enAz(madde, ad, uz, m + sar + o.l0u, 'cm', { hesap: `mesnet derinliği + ${sAd} + ℓ0; kısa açıklıkta bir sonraki kirişe kadar uzatın` }));
  if (o.gec) { L.push(bilgi(madde, 'Üst donatı eki', 'Sürekli çubuk komşu kirişten eksiz geçiyor; boyu ve eki orada denetlenir')); return false; }
  if (!o.solK) o.uzSol > 0 ? ekDis('Üst donatının sola uzanması', o.uzSol, n0(g.ms)) : ekIc('Üst donatı eki sarılma bölgesi dışında', o.uzSol != null ? -o.uzSol : o.ls);
  if (!o.sagK && o.uzSag != null) o.uzSag > 0 ? ekDis('Üst donatının sağa uzanması', o.uzSag, n0(g.md)) : ekIc('Üst donatı eki sarılma bölgesi dışında, sağ', -o.uzSag);
  return burada;
}

export function denetle(g, ayar, u) {
  const o = u.ozet, m = malzeme(ayar), Y = ayar.suneklik !== 'sinirli', L = [], K = kapasite(g, ayar, u), md = (y, s) => 'TBDY ' + (Y ? y : s);
  const bw = n0(g.bw), h = n0(g.h), ln = o.ln, hf = g.tabla === 'yok' ? 0 : n0(g.hf), ce = n0(g.ce), sc = n0(g.sc), so = n0(g.so), Ac = bw * h * 100;
  L.push(enAz('TBDY 7.2.5.1', 'Beton sınıfı', m.fck, 25, 'MPa'));
  L.push(sart('TBDY 7.2.5.3', 'Donatı çeliği', ayar.celik !== 'S420', ayar.celik === 'S420' ? 'S420 yalnız ek koşullarla kullanılabilir; B420C ya da B500C seçin' : ayar.celik));
  const g1 = md('7.4.1.1a', '7.8.1'), g2 = md('7.4.1.1b', '7.8.1'), g3 = md('7.4.1.1c', '7.8.1');
  L.push(enAz(g1, 'Gövde genişliği', bw * 10, 250, 'mm'));
  if (n0(g.bkol)) L.push(enCok(g1, 'Gövde genişliği', bw, h + n0(g.bkol), 'cm', { hesap: 'kiriş yüksekliği + kolon genişliği' }));
  L.push(enAz(g2, 'Kiriş yüksekliği', h * 10, Math.max(3 * hf * 10, 300), 'mm', { hesap: 'max(3·döşeme kalınlığı; 300 mm)' }), enCok(g2, 'Kiriş yüksekliği', h, 3.5 * bw, 'cm', { hesap: '3,5·bw' }));
  if (n0(g.Nd)) L.push(dayanim(md('7.4.1.2', '7.8.1'), 'Eksenel basınç', n0(g.Nd), 0.10 * Ac * m.fck / 1e3, 'kN', { not: 'Aşılırsa eleman kolon olarak donatılır' }));
  /* Gövde donatısı */
  const Agov = 2 * o.ngy * alan(n0(g.cg)), gAra = enBuyukAra([n0(g.pp), ...o.zg, h - n0(g.pp)]) * 10;
  if (h > ln / 4) {
    const top = Math.max(K.solN.As + K.solN.Asb, K.sagN.As + K.sagN.Asb);
    L.push(enAz(g3, 'Gövde donatısı alanı', Agov, 0.30 * top, 'mm²', { hesap: 'h > ℓn/4: mesnet boyuna donatısının %30’u' }));
    if (o.ngy) L.push(enAz(g3, 'Gövde donatısı çapı', n0(g.cg), 12, 'mm'), enCok(g3, 'Gövde donatısı aralığı', gAra, 300, 'mm'));
  }
  if (h > 60) {
    L.push(enAz('TS 500 7.3', 'Gövde donatısı (h > 60 cm)', Agov, 0.001 * bw * 10 * K.acP.d, 'mm²', { hesap: '0,001·bw·d' }));
    if (o.ngy) L.push(enAz('TS 500 7.3', 'Gövde donatısı çapı', n0(g.cg), 10, 'mm'), enCok('TS 500 7.3', 'Gövde donatısı aralığı', gAra, 300, 'mm'));
  }
  /* Boyuna donatı */
  const caps = [g.ca, g.cu, ...(n0(g.nis) + n0(g.nid) ? [g.ci] : []), ...(n0(g.nia) ? [g.cia] : [])].map(n0), fmin = Math.min(...caps), b2 = md('7.4.2.2', '7.8.2');
  L.push(enAz(b2, 'Boyuna donatı çapı', fmin, 12, 'mm'), enAz(b2, 'Altta sürekli çubuk', Math.round(n0(g.na)), 2, ADET), enAz(b2, 'Üstte sürekli çubuk', Math.round(n0(g.nu)), 2, ADET));
  const rmin = 0.8 * m.fctd / m.fyd, rb = 0.85 * m.k1 * m.fcd / m.fyd * 600 / (600 + m.fyd), ro = (x, A) => A / (bw * 10 * x.d);
  const dtsYuk = !/^[34]/.test(String(ayar.dts || '1')), oranMin = dtsYuk ? 0.5 : 0.3;
  for (const [ad, x, y] of [['Sol mesnet', K.solN, md('7.4.2.1', '7.8.2')], ['Açıklık', K.acP, 'TS 500 7.3'], ['Sağ mesnet', K.sagN, md('7.4.2.1', '7.8.2')]]) {
    const r = ro(x, x.As), r2 = ro(x, x.Asb);
    L.push(enAz(y, ad + ' çekme donatısı oranı', r * 100, rmin * 100, '%', { hesap: `ρ = ${tr(x.As, 0)}/(${tr(bw * 10, 0)}·${tr(x.d, 0)}); ρmin = 0,8·fctd/fyd` }));
    L.push(enCok(md('7.4.2.4', '7.8.2'), ad + ' çekme donatısı oranı', r * 100, 2, '%'));
    L.push(enCok('TS 500 7.3', ad + ' ρ − ρ′', (r - r2) * 100, 0.85 * rb * 100, '%', { hesap: '0,85·ρb' }));
    if (ad !== 'Açıklık') L.push(enAz(md('7.4.2.3', '7.8.2'), ad + ' alt/üst donatı', x.Asb / x.As, oranMin, '', { hesap: dtsYuk ? 'DTS 1, 1a, 2, 2a: en az 0,50' : 'DTS 3, 3a, 4, 4a: en az 0,30' }));
  }
  L.push(enAz(md('7.4.3.1a', '7.8.3'), 'Sürekli üst donatı', Asl(o.cub.ust), Math.max(K.solN.As, K.sagN.As) / 4, 'mm²', { hesap: 'büyük mesnet üst donatısının 1/4’ü' }));
  // Kenetlenme
  const kn = md('7.4.3.1b', '7.8.3');
  const kd = (var1, ad, c, m1, ust) => { const lb = kenet(c, ayar, ust && o.ust), a = m1 - PK; if (a >= Math.max(lb, 5 * c)) L.push(sart(kn, ad + ' kenetlenmesi', true, `Kolon içi ${tr(a, 0)} cm, düz kenetlenme yeterli`)); else L.push(enAz(kn, ad + ' kancasının yatay kolu', a, 0.4 * lb, 'cm', { hesap: `0,4ℓb, ℓb = ${tr(lb, 1)} cm; düşey kol ${tr(var1.kanca, 0)} cm (≥ 12φ, toplam ≥ ℓb)` })); };
  /* Kirişe oturan uç çerçeve düğümü değildir: TS 500 9.1.2 kancalı kenetlenme, ℓbk = 3/4·ℓb; donatı fazlası oranında azalır (en az ½ℓb ve 20φ) */
  const mVar = ['Msol', 'Msolp', 'Mac', 'Msag', 'Msagp'].some(k => n0(g[k]));
  const kb = (ad, c, m1, ust, M, x) => { const lb = kenet(c, ayar, ust && o.ust), a = m1 - n0(g.pp) - ce / 10, or = mVar ? Math.min(1, Math.max(0.5, Math.abs(n0(M)) / x.Mr)) : 1, lbg = Math.max(or * lb, 2 * c);
    if (a >= Math.max(lb, 5 * c)) L.push(sart('TS 500 9.1.2', ad + ' kenetlenmesi', true, `Mesnet kirişi içinde ${tr(a, 0)} cm, düz kenetlenme yeterli`)); else L.push(enAz('TS 500 9.1.2', ad + ' kancalı kenetlenmesi', a, 0.75 * lbg, 'cm', { hesap: `ℓbk = 3/4·${tr(or, 2)}·ℓb, ℓb = ${tr(lb, 1)} cm; ${tr(or, 2)} gereken/mevcut donatı oranı (en az 0,50 ve 20φ)`, not: 'Bu uç deprem çerçevesinin düğümüyse kolona bağlanan kiriş koşulu aranır' })); };
  const sUst = Math.max(n0(g.cu), n0(g.nis) ? n0(g.ci) : 0), dUst = Math.max(n0(g.cu), n0(g.nid) ? n0(g.ci) : 0), ca = n0(g.ca);
  if (o.solB) { kb('Sol üst donatı', sUst, n0(g.ms), true, g.Msol, K.solN); kb('Sol alt donatı', ca, n0(g.ms), false, g.Msolp, K.solP); } else if (o.solK) { kd(o.uS, 'Sol üst donatı', sUst, n0(g.ms), true); kd(o.aS, 'Sol alt donatı', ca, n0(g.ms), false); }
  if (o.sagB) { kb('Sağ üst donatı', dUst, n0(g.md), true, g.Msag, K.sagN); kb('Sağ alt donatı', ca, n0(g.md), false, g.Msagp, K.sagP); } else if (o.sagK) { kd(o.uD, 'Sağ üst donatı', dUst, n0(g.md), true); kd(o.aD, 'Sağ alt donatı', ca, n0(g.md), false); }
  // Üst sürekli donatının eki: bu kirişteyse iki sarılma bölgesinin arasında, komşudaysa onun sarılma bölgesinin ötesinde
  ustEk(L, g, o, { madde: md('7.4.3.2a', '7.8.3'), l0y: `ℓ0 = ${o.ust ? '1,4·' : ''}α1·ℓb = ${tr(o.l0u, 0)} cm`, sar: 2 * h, ad: '2h', iki: '4h' });
  const net = Math.min(o.al.ara, o.sl.ara, o.sg.ara);
  if (isFinite(net)) L.push(enAz('TS 500 9.5.2', 'Çubuk net aralığı', net, o.al.net, 'mm', { hesap: 'max(φ; 4/3·Dmax; 25 mm)' }));
  L.push(enAz('TS 500 9.5.1', 'Net beton örtüsü', n0(g.pp) * 10, 20, 'mm', { not: 'Dışa açık kirişte 25 mm' }));
  /* Enine donatı */
  const e1 = md('7.4.4', '7.8.4'), dm = Math.min(K.solN.d, K.sagN.d), sS = Y ? Math.min(dm / 40, 0.8 * fmin, 15) : Math.min(h / 4, 0.8 * fmin, 20);
  L.push(enAz(e1, 'Etriye çapı', ce, 8, 'mm'));
  L.push(enCok(e1, 'Sarılma bölgesi aralığı', sc, sS, 'cm', { hesap: Y ? `min(d/4 = ${tr(dm / 40, 1)}; 8φ = ${tr(0.8 * fmin, 1)}; 15) cm` : `min(h/4 = ${tr(h / 4, 1)}; 8φ = ${tr(0.8 * fmin, 1)}; 20) cm` }));
  const kollar = [-o.A / 2 + ce / 20, ...o.kolY, o.A / 2 - ce / 20];
  L.push(enCok(e1, 'Etriye kolları arası', enBuyukAra(kollar), 35, 'cm'));
  /* Eğilme */
  const M = [['Msol', 'Sol mesnet M (−)', K.solN], ['Msolp', 'Sol mesnet M (+)', K.solP], ['Mac', 'Açıklık M (+)', K.acP], ['Msag', 'Sağ mesnet M (−)', K.sagN], ['Msagp', 'Sağ mesnet M (+)', K.sagP]];
  if (M.some(([k]) => n0(g[k]))) { for (const [k, ad, x] of M) if (n0(g[k])) L.push(dayanim('TS 500 7.3', ad, Math.abs(n0(g[k])), x.Mr, 'kNm', { hesap: `As = ${tr(x.As, 0)} mm², d = ${tr(x.d, 0)} mm, c = ${tr(x.c, 0)} mm` })); }
  else L.push(eksik('TS 500 7.3', 'Eğilme', 'Tasarım momentleri girilmedi; eğilme denetlenmedi'));
  /* Kesme */
  const kolN = +g.kol || 2, Asw = kolN * alan(ce), Vdy = n0(g.pd) * ln / 100 / 2, lm = ln / 100, d = dm, bwm = bw * 10;
  const dep = Math.max(1.4 * (K.solN.Mr + K.sagP.Mr), 1.4 * (K.sagN.Mr + K.solP.Mr)) / lm, a1 = Y ? 'TBDY 7.4.5' : 'TBDY 7.8.5';
  let Ve, acik, Vdep;
  if (Y) {
    Ve = Vdy + dep; Vdep = dep; acik = `Vdy ${tr(Vdy, 0)} + ΣMp/ℓn ${tr(dep, 0)} = ${tr(Ve, 0)} kN`;
    if (n0(g.VD) > 0 && n0(g.VD) < Ve) { Ve = n0(g.VD); Vdep = Ve - Vdy; acik += `; D ile artırılmış ${tr(Ve, 0)} kN daha küçük, o kullanıldı`; }
    if (n0(g.Vd) > Ve) { Ve = n0(g.Vd); acik += `; çözümlemedeki Vd = ${tr(Ve, 0)} kN daha büyük, o kullanıldı`; }
  } else { Ve = n0(g.VD) || n0(g.Vd); Vdep = 0; acik = n0(g.VD) ? 'D ile artırılmış Vd' : 'D ile artırılmış değer girilmedi, Vd kullanıldı'; }
  if (Ve > 0) {
    const Vcr = vcr(m, bwm, d, n0(g.Nd), Ac), VcT = 0.8 * Vcr, sifir = Y && Vdep > 0.5 * Ve, Vc = sifir ? 0 : VcT, Vs = vw(m, Asw, sc * 10, d), Vo = vw(m, Asw, so * 10, d), Vm = Math.max(0, Ve - n0(g.pd) * 2 * h / 100);
    L.push(dayanim(a1, 'Kesme, sarılma bölgesi', Ve, Vc + Vs, 'kN', { hesap: `Ve = ${acik}; Vr = Vc ${tr(Vc, 0)} + Vw ${tr(Vs, 0)}${sifir ? ' (deprem payı > ½, Vc = 0)' : ''}` }));
    if (o.bol.length > 1) L.push(dayanim(a1, 'Kesme, orta bölge', Vm, VcT + Vo, 'kN', { hesap: `Yüzden 2h uzakta V = ${tr(Vm, 0)} kN; Vr = Vc ${tr(VcT, 0)} + Vw ${tr(Vo, 0)}` }));
    L.push(dayanim(Y ? 'TBDY 7.4.5.2' : 'TBDY 7.8.5.2', 'Gövde ezilmesi 0,85·bw·d·√fck', Ve, 0.85 * bwm * d * Math.sqrt(m.fck) / 1e3, 'kN'));
    if (n0(g.Vd)) L.push(dayanim('TS 500 8.1.5', 'Gövde ezilmesi 0,22·fcd·bw·d', n0(g.Vd), 0.22 * m.fcd * bwm * d / 1e3, 'kN'));
    L.push(enCok('TS 500 8.1.6', 'Orta bölge aralığı', so, (Vm > 3 * Vcr ? d / 4 : d / 2) / 10, 'cm', { hesap: Vm > 3 * Vcr ? 'V > 3Vcr: d/4' : 'd/2' }));
    burulmaTr(L, g, o, K, m, { V: n0(g.Vd) || Ve, d, Vcr, B: [{ ad: ', sarılma bölgesi', V: Ve, Vc, s: sc * 10 }, ...(o.bol.length > 1 ? [{ ad: ', orta bölge', V: Vm, Vc: VcT, s: so * 10 }] : [])] });
  } else { L.push(eksik(a1, 'Kesme', 'Kesme etkisi girilmedi; kesme denetlenmedi'), enCok('TS 500 8.1.6', 'Orta bölge aralığı', so, d / 20, 'cm', { hesap: 'd/2' })); burulmaEksik(L, 'TS 500 8.2', g); }
  L.push(enAz('TS 500 8.1.5', 'En az kesme donatısı Asw/s', Asw / (so * 10), 0.3 * m.fctd / m.fywd * bwm, 'mm²/mm'));
  const seh = o.solK && o.sagK ? 10 : o.solK || o.sagK ? 12 : 15;
  const sS_ = kirisSehim(g, ayar, u, K), gerek = h < ln / seh || g.kirik;
  if (!gerek) L.push(kirisYeter('TS 500 13.2', `h ≥ ℓ/${seh}`, sS_));
  if (sS_) L.push(...sS_.satir); else if (gerek) L.push(kirisEksik('TS 500 13.2', h < ln / seh ? `h < ℓ/${seh}` : ''));
  L.push(...kirisCatlak(g, ayar, u, K));
  return { liste: L, kapasite: { ...K, Ve, tablaB: o.bT } };
}
export const etiket = g => tr(g.bw, 0) + '×' + tr(g.h, 0) + ' · ℓn ' + tr(n0(g.ln) / 100, 2) + ' m';
