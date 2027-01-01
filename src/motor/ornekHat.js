/* Sürekli kiriş çözümü ve çatlak genişliği için yayımlanmış örnekler, üç yönetmelik için.
   Yapı ornekler.js ile aynıdır: [büyüklük, birim, AzFire, kaynak, not]. */
import { bos } from './proje.js';
import { malzeme } from './malzeme.js';
import { KOD_AYAR } from './kural.js';
import { yeniG, hesapla } from './eleman.js';
import { hatCoz, hatBos, acBos, mesBos } from './hat.js';
import { catlakHesap } from './catlak.js';
import { catlakAra } from './aci/ortak.js';

const IN = 25.4, KIP = 4.4482216, KFT = 1.3558179, FT = 0.3048, KLF = KIP / FT, PSI = 0.006894757, al = d => Math.PI * d * d / 4;
const TOP = 'https://atopcu.osmanmuratkaya.com/index_dosyalar/Dersler/', CU = 'https://abs.cu.edu.tr/Dokumanlar/2015/IMZ303/241760414_ornek_problemlerle_betonarme.pdf', SP = 'https://structurepoint.org/publication/pdf/';
// ac: [boy m, g, q, b cm, h cm]; mes: kolon {ab, ah, aL, ub, uh, uL, w} ya da boş (dönebilir)
const coz = (kk, ac, { mes = {}, ...ek } = {}) => { const D = bos(kk), h = { ...hatBos(kk, ac.length), oz: false, duzelt: false, duzen: 'tam', ...ek }; return hatCoz({ ...h, ac: ac.map(([L, g, q, b = 30, h = 50]) => ({ ...acBos(), L, g, q, b, h })), mes: h.mes.map(() => ({ ...mesBos(mes.ab ? 'kolon' : 'mafsal'), ...mes })) }, D); };
const orta = a => a.X.reduce((p, c) => Math.abs(c.x - a.L / 2) < Math.abs(p.x - a.L / 2) ? c : p).Mp;
const kolon = (b, h, L, w = b) => ({ ab: b * IN / 10, ah: h * IN / 10, aL: L * FT, ub: b * IN / 10, uh: h * IN / 10, uL: L * FT, w: w * IN / 10 });
const ec = beton => ({ yonetmelik: 'ec', ...KOD_AYAR.ec, suneklik: 'normal', beton, celik: 'B500B' });
const aci = fc => ({ yonetmelik: 'aci', ...KOD_AYAR.aci, ozelMalzeme: { fck: fc * PSI, fyk: 60000 * PSI } });

export const ORNEK_HAT = [
  {
    id: 'hat-topcu', kod: 'tr', ad: 'İki açıklıklı kiriş, hareketli yük düzenleri', kaynak: 'A. Topçu, Betonarme I, Eskişehir Osmangazi Üniversitesi, s. 173', url: TOP + 'Betonarme1/Sunular/Betonarme_1_5.pdf',
    girdi: 'K101 5 m, g = 36, q = 17 kN/m; K102 4 m, g = 49, q = 21 kN/m; 25/60 cm', hesap() {
      const { acik: [a, b] } = coz('tr', [[5, 36, 17, 25, 60], [4, 49, 21, 25, 60]]);
      return [['K101 açıklık, sabit yük', 'kNm', a.hz.MgA, 65.49], ['K101 açıklık, hareketli yük', 'kNm', a.hz.MqA, 39.29], ['Orta mesnet, sabit yük', 'kNm', -a.sag.g, 106.65], ['Orta mesnet, hareketli yük', 'kNm', -a.sag.q, 48.55], ['K102 açıklık, sabit yük', 'kNm', b.hz.MgA, 52.37], ['K102 açıklık, hareketli yük', 'kNm', b.hz.MqA, 33.27],
        ['K101 tasarım momenti', 'kNm', a.Mac, 154.55], ['Orta mesnet tasarım momenti', 'kNm', a.sag.M, 226.99], ['K102 tasarım momenti', 'kNm', b.Mac, 126.55]];
    }
  },
  {
    id: 'hat-dundar-iki', kod: 'tr', ad: 'İki açıklıklı kiriş, 7 ve 9 m', kaynak: 'C. Dündar ve diğerleri, Örnek Problemlerle Betonarme, Örnek 3', url: CU,
    girdi: 'pd = 55 kN/m (tasarım yükü), sabit kesit', hesap() { const { acik: [a, b] } = coz('tr', [[7, 55 / 1.4, 0], [9, 55 / 1.4, 0]]); return [['Orta mesnet momenti', 'kNm', a.sag.M, 460.63], ['7 m açıklık momenti', 'kNm', a.Mac, 145.92], ['9 m açıklık momenti', 'kNm', b.Mac, 350.4]]; }
  },
  {
    id: 'hat-dundar-uc', kod: 'tr', ad: 'Üç açıklıklı kiriş, moment ve kesme', kaynak: 'C. Dündar ve diğerleri, Örnek Problemlerle Betonarme, Bölüm 5, Soru 1', url: CU,
    girdi: '3 × 5 m; pd = 45, 55, 45 kN/m (tasarım yükü)', hesap() {
      const { acik: [a, b] } = coz('tr', [45, 55, 45].map(p => [5, p / 1.4, 0]), { mes: { w: 0 } });
      return [['Kenar açıklık momenti', 'kNm', a.Mac, 84.96], ['Mesnet momenti', 'kNm', a.sag.M, 125], ['Orta açıklık momenti', 'kNm', b.Mac, 46.88], ['Kenar mesnette kesme', 'kN', a.sol.V, 87.5], ['İç mesnedin solunda kesme', 'kN', a.sag.V, 137.5], ['İç mesnedin sağında kesme', 'kN', b.sol.V, 137.5]];
    }
  },
  {
    id: 'catlak-topcu', kod: 'tr', ad: 'Tablalı kirişte çatlak genişliği', kaynak: 'A. Topçu, Betonarme II, Eskişehir Osmangazi Üniversitesi, s. 291, Örnek 6', url: TOP + 'Betonarme2/Sunular/Betonarme_2_10.pdf',
    girdi: 'Tabla 100/12, gövde 30, h = 70, d = 66 cm; 4Ø20 altta, 3Ø14 üstte; C30, B420C; M = 182,9 kNm', hesap() {
      const a = { yonetmelik: 'tr', beton: 'C30', celik: 'B420C' }, s = { b: 1000, bw: 300, hf: 120, h: 700, d: 660, As: 4 * al(20), d2: 40, As2: 3 * al(14), cap: 20, fi: 20, ara: 73, cc: 30 }, r = catlakHesap(a, s, 182.9), y = catlakHesap(a, s, 0, { ss: 0.7 * malzeme(a).fyd });
      return [['Tarafsız eksen', 'mm', r.x, 93], ['Donatı gerilmesi σs', 'MPa', r.ss, 231], ['Çubuk başına beton alanı At', 'mm²', r.At, 6000], ['Çatlak genişliği', 'mm', r.w, 0.19], ['Çatlak genişliği, σs = 0,7·fyd', 'mm', y.w, 0.18, 'Kaynakta 0,7·365 çarpımı 226 yazılmış; doğrusu 255,5 MPa']];
    }
  },
  {
    id: 'aci-hat-alti', kod: 'aci', ad: 'Altı açıklıklı çerçeve kirişi, hareketli yük düzenleri', kaynak: 'StructurePoint, Arrangement of Live Load Patterns (ACI 318-14)', url: SP + 'DE-Arrangement-of-Live-Load-Patterns-for-Moment-Envelope-ACI-318-14-spBeam-v1000.pdf',
    girdi: '6 × 20 ft; kiriş ve kolonlar 16 × 24 in, kat 10 ft; wD = 0,675, wL = 1,35 kip/ft (katsayı uygulanmamış)', hesap() {
      const { acik: [a, b, c] } = coz('aci', Array.from({ length: 6 }, () => [20 * FT, 0.675 / 1.2 * KLF, 1.35 / 1.6 * KLF, 16 * IN / 10, 24 * IN / 10]), { mes: kolon(16, 24, 10) }), k = x => x / KFT;
      return [['AB sol uç', 'kip·ft', k(a.sol.M), 57.78], ['AB sağ uç', 'kip·ft', k(a.sag.M), 73.83], ['BC sol uç', 'kip·ft', k(b.sol.M), 72.05], ['BC sağ uç', 'kip·ft', k(b.sag.M), 71.18], ['CD sol uç', 'kip·ft', k(c.sol.M), 71.53], ['CD sağ uç', 'kip·ft', k(c.sag.M), 71.64], ['AB açıklık', 'kip·ft', k(a.Mac), 39.73], ['BC açıklık', 'kip·ft', k(b.Mac), 37.76], ['CD açıklık', 'kip·ft', k(c.Mac), 38.26]];
    }
  },
  {
    id: 'aci-hat-uc', kod: 'aci', ad: 'Üç açıklıklı çerçeve kirişi, eksende ve kolon yüzünde moment', kaynak: 'StructurePoint, Continuous Beam Design with Moment Redistribution (ACI 318-14)', url: SP + 'DE-Moment-Redistribution-ACI-14-spBeam-v1000.pdf',
    girdi: '25, 15 ve 20 ft; kiriş 12 × 16 in, kolonlar 16 × 16 in, kat 10 ft; D = 1167, L = 450 lb/ft', hesap() {
      const ac = [25, 15, 20].map(L => [L * FT, 1.167 * KLF, 0.45 * KLF, 12 * IN / 10, 16 * IN / 10]), mes = kolon(16, 16, 10), { acik: [a, b, c] } = coz('aci', ac, { mes }), { acik: [x, y, z] } = coz('aci', ac, { mes, duzelt: true }), k = v => v / KFT;
      return [['AB sol uç, eksen', 'kip·ft', k(a.sol.M), 100.54], ['AB sağ uç, eksen', 'kip·ft', k(a.sag.M), 109.38], ['BC sol uç, eksen', 'kip·ft', k(b.sol.M), 52.44], ['BC sağ uç, eksen', 'kip·ft', k(b.sag.M), 43.07], ['CD sol uç, eksen', 'kip·ft', k(c.sol.M), 71.2], ['CD sağ uç, eksen', 'kip·ft', k(c.sag.M), 62.76],
        ['AB sol uç, kolon yüzü', 'kip·ft', k(x.sol.M), 83.53], ['AB sağ uç, kolon yüzü', 'kip·ft', k(x.sag.M), 91.92], ['BC sol uç, kolon yüzü', 'kip·ft', k(y.sol.M), 41.57], ['BC sağ uç, kolon yüzü', 'kip·ft', k(y.sag.M), 32.97], ['CD sol uç, kolon yüzü', 'kip·ft', k(z.sol.M), 57.22], ['CD sağ uç, kolon yüzü', 'kip·ft', k(z.sag.M), 49.3],
        ['AB açıklık ortası', 'kip·ft', k(orta(a)), 61.6], ['BC açıklık ortası', 'kip·ft', k(orta(b)), 17.56], ['CD açıklık ortası', 'kip·ft', k(orta(c)), 40.23]];
    }
  },
  {
    id: 'aci-aralik', kod: 'aci', ad: 'Kirişte donatı gerilmesi ve çubuk aralığı', kaynak: 'PE-Calc, How to Design a Reinforced Concrete Beam (ACI 318-19)', url: 'https://pe-calc.com/educational/how-to-design-a-reinforced-concrete-beam.html',
    girdi: 'b = 12, h = 24, d = 21,625 in; 4 #8; fc = 4 ksi; M = 160 kip·ft; örtü 1,5 in + #3 etriye', hesap() {
      const a = aci(4000), r = catlakHesap(a, { b: 12 * IN, h: 24 * IN, d: 21.625 * IN, As: 3.16 * IN * IN, cap: IN, ara: 2.4 * IN, cc: 1.875 * IN }, 160 * KFT);
      return [['Tarafsız eksen', 'in', r.x / IN, 7.69], ['Donatı gerilmesi fs', 'ksi', r.ss / PSI / 1e3, 31.9], ['En büyük çubuk aralığı', 'in', catlakAra(malzeme(a), 1.875 * IN, r.ss) / IN, 14.1]];
    }
  },
  {
    id: 'aci-frosch', kod: 'aci', ad: 'Otopark kirişinde çatlak genişliği, Frosch bağıntısı', kaynak: 'Concrete Pour Checker, Crack width analysis, Örnek 1', url: 'https://concretepourchecker.com/guides/3370-crack-width-analysis-aci-standards-guide',
    girdi: 'b = 18, h = 24, d = 21,6 in; 5 #8; fc = 5 ksi; M = 240 kip·ft; dc = 2,375 in, s = 3,31 in', hesap() {
      const r = catlakHesap(aci(5000), { b: 18 * IN, h: 24 * IN, d: 21.6 * IN, As: 3.95 * IN * IN, cap: IN, ara: 3.31 * IN, cc: 1.875 * IN }, 240 * KFT);
      return [['Donatı gerilmesi fs', 'ksi', r.ss / PSI / 1e3, 37.9], ['Çatlak genişliği', 'in', r.w / IN, 0.0091, 'Kaynak β’yı hesaplamadan 1,2 alıyor; AzFire tarafsız eksenden 1,17 buluyor']];
    }
  },
  {
    id: 'ec-hat-katsayi', kod: 'ec', ad: 'Üç eşit açıklıklı kirişin moment ve kesme katsayıları', kaynak: 'Structural Basics, 3-span continuous beam', url: 'https://www.structuralbasics.com/3-span-continuous-beam/',
    girdi: '3 × 6 m; g = 20, q = 10 kN/m; kaynağın katsayılarıyla 1,35g + 1,5q', hesap() {
      const { acik: [a, b], mes } = coz('ec', Array.from({ length: 3 }, () => [6, 20, 10]), { mes: { w: 0 } }), g = 27, q = 15, M = (x, y) => (x * g + y * q) * 36, V = (x, y) => (x * g + y * q) * 6;
      return [['Kenar açıklık momenti', 'kNm', a.Mac, M(0.08, 0.101)], ['Orta açıklık momenti', 'kNm', b.Mac, M(0.025, 0.075)], ['İç mesnet momenti', 'kNm', a.sag.M, M(0.1, 0.117)], ['Kenar mesnette kesme', 'kN', a.sol.V, V(0.4, 0.45)], ['İç mesnedin dış yanında kesme', 'kN', a.sag.V, V(0.6, 0.617)], ['İç mesnedin iç yanında kesme', 'kN', b.sol.V, V(0.5, 0.583)], ['İç mesnet tepkisi', 'kN', mes[1].R, V(1.1, 1.2)]];
    }
  },
  {
    id: 'ec-catlak-ecp', kod: 'ec', ad: 'Basınç donatılı kirişte donatı gerilmesi ve çatlak', kaynak: 'European Concrete Platform, Eurocode 2 Worked Examples, Örnek 7.3', url: 'https://www.theconcreteinitiative.eu/images/ECP_Documents/Eurocode2_WorkedExamples.pdf',
    girdi: '400 × 600 mm, d = 548, d’ = 46, örtü 40 mm; 6Ø24 altta, 4Ø12 üstte; C30, αe = 15; M = 300 kNm', hesap() {
      const a = ec('C30'), m = malzeme(a), r = catlakHesap(a, { b: 400, h: 600, d: 548, As: 2712, d2: 46, As2: 452, cap: 24, fi: 24, ara: 59, cc: 40 }, 300, { fi: 15 * m.Ec / m.Es - 1 });
      return [['Tarafsız eksen', 'mm', r.x, 237.8], ['Donatı gerilmesi σs', 'MPa', r.ss, 234], ['Etkili çekme alanı / kesit alanı', '', r.Ac / 240000, 0.2012], ['Çatlak genişliği', 'mm', r.w, 0.184, 'Kaynak kısa süreli yükle (kt = 0,6) ve 7.9’da da αe = 15 alıyor; AzFire uzun süreli yükün kt = 0,4’ünü ve αe = Es/Ecm’yi kullanır']];
    }
  },
  {
    id: 'ec-catlak-kiris', kod: 'ec', ad: 'Basit kirişte çatlak genişliği', kaynak: 'Structural Basics, Reinforced concrete beam design', url: 'https://www.structuralbasics.com/reinforced-concrete-beam/',
    girdi: '300 × 550 mm, d = 500 mm; 4Ø25; örtü 30 mm; C25, φ = 2,8; M = 150 kNm (yarı kalıcı)', hesap() {
      const r = catlakHesap(ec('C25'), { b: 300, h: 550, d: 500, As: 4 * al(25), cap: 25, fi: 25, ara: 66, cc: 30 }, 150, { fi: 2.8 }), n = 'Kaynak 7.9’daki αe’ye sünmeyi de katıyor (24,1); AzFire tanımdaki Es/Ecm = 6,4’ü kullanır, genişlik daha büyük çıkar';
      return [['Tarafsız eksen', 'mm', r.x, 269.6], ['Donatı gerilmesi σs', 'MPa', r.ss, 186.6], ['Çatlak aralığı sr,max', 'mm', r.sr, 163], ['Çatlak genişliği', 'mm', r.w, 0.119, n]];
    }
  },
  {
    id: 'ec-catlak-plak', kod: 'ec', ad: 'Döşemede çatlak genişliği', kaynak: 'ec2-crack-width, açık kaynak program, çözümlü örnek', url: 'https://github.com/mohamedragab4554/ec2-crack-width/blob/main/docs/worked_example.md',
    girdi: 'h = 250 mm, örtü 35 mm, Ø12/150; C30, φ = 2; M = 25 kNm/m', hesap() {
      const r = catlakHesap(ec('C30'), { b: 1000, h: 250, d: 209, As: al(12) / 0.15, cap: 12, fi: 12, ara: 150, cc: 35 }, 25, { fi: 2 });
      return [['Tarafsız eksen', 'mm', r.x, 63.4], ['Donatı gerilmesi σs', 'MPa', r.ss, 176.5], ['Etkili çekme alanı Ac,eff', 'mm²', r.Ac, 62217], ['Birim şekil değiştirme farkı', '‰', r.e * 1e3, 0.529], ['Çatlak aralığı sr,max', 'mm', r.sr, 287.3], ['Çatlak genişliği', 'mm', r.w, 0.152]];
    }
  }
];
