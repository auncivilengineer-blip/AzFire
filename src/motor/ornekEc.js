/* Eurocode 2 ve 8 için yayımlanmış çözümlü örnekler (Avrupa Komisyonu Ortak Araştırma Merkezi raporları).
   Yapı ornekler.js ile aynıdır: [büyüklük, birim, AzFire, kaynak, not]. */
import { malzeme } from './malzeme.js';
import { dikdortgen, kesitHazirla, mr } from './kesit.js';
import { vmin, vrdc, vrd, roWmin, sinirLd } from './ec/ortak.js';
import { zimbaEc, cevreEc } from './ec/zimba.js';
import { hesap as deprem } from './ec/deprem.js';
import { varsayilan } from './sismik.js';
import { KOD_AYAR } from './kural.js';
import { yeniG, hesapla } from './eleman.js';
import { sehimHesap } from './sehim.js';
import { mrPlak, asBul } from './tipler/plak.js';
import { mrT } from './tipler/asmolen.js';
import { olcut } from './tipler/merdiven.js';

const EC2 = 'https://law.resource.org/pub/eu/eurocode/guidance/1110_WS_EC2.pdf', EC8 = 'https://law.resource.org/pub/eu/eurocode/guidance/EC8_Seismic_Design_of_Buildings-Worked_examples.pdf', K2 = 'JRC raporu EUR 26566, Eurocode 2', K8 = 'JRC raporu EUR 25204, Eurocode 8';
const ECP = 'https://www.theconcreteinitiative.eu/images/ECP_Documents/Eurocode2_WorkedExamples.pdf', CC = 'https://www.concretecentre.com/TCC/media/TCCMediaLibrary/Events/Online%20course/CCIP_Worked_Examples_EC2.pdf';
const konsol = g => { const a = { yonetmelik: 'ec', ...KOD_AYAR.ec, suneklik: 'normal', beton: 'C35', celik: 'B450C' }, e = { id: 'x', tip: 'kkonsol', ad: 'x', benzer: 1, g: { ...yeniG('kkonsol', a), bw: 40, bk: 40, h1: g.h, Hd: '', ...g } }, r = hesapla(e, a, [e]); return { ...r, bul: ad => r.liste.find(x => x.ad === ad) || {} }; };
const mal = () => malzeme({ yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C25', celik: 'B500C' }), al = d => Math.PI * d * d / 4;
// Basınç bölgesi b genişliğinde, donatısı d derinliğinde tek sıra
const egil = (b, d, As, h = d + 30) => Math.abs(mr(kesitHazirla({ poly: dikdortgen(b, h), cubuk: [{ x: 0, y: h / 2 - d, As }], m: mal() }), Math.PI / 2, 0).Mr);
const c7 = () => { const c = [], q = d => 250 - 41 - d / 2; for (const s of [-1, 1]) for (const t of [-1, 1]) c.push({ x: s * q(18), y: t * q(18), cap: 18 }, { x: s * q(14), y: t * q(18) / 3, cap: 14 }, { y: s * q(14), x: t * q(18) / 3, cap: 14 }); return kesitHazirla({ poly: dikdortgen(500, 500), cubuk: c, m: mal() }); };
const c1 = () => { const c = []; for (const s of [-1, 1]) { for (const t of [-1, 1]) c.push({ x: s * 101, y: t * 301, cap: 16 }); for (const t of [-1, 0, 1]) c.push({ x: t * 50.5, y: s * 302, cap: 14 }); c.push({ x: s * 102, y: 0, cap: 14 }); } return kesitHazirla({ poly: dikdortgen(300, 700), cubuk: c, m: mal() }); };
const w1 = () => {
  const c = [], e = 53, y = 97; for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) c.push({ x: s * (2000 - e), y: -y + i * 2 * y / 3, cap: 20 }); for (let i = 1; i <= 7; i++) for (const t of [-1, 1]) c.push({ x: s * (2000 - e - i * 494 / 7), y: t * y, cap: 20 }); }
  for (let i = 0; i < 18; i++) for (const t of [-1, 1]) c.push({ x: -1360 + i * 160, y: t * 103, cap: 8 }); return kesitHazirla({ poly: dikdortgen(4000, 300), cubuk: c, m: mal() });
};

export const ORNEK_EC = [
  {
    id: 'ec8-deprem', kod: 'ec', ad: 'Yatay kuvvet yöntemi, 6 katlı bina', kaynak: K8, url: EC8,
    girdi: 'Zemin B, Tip 1, ag = 0,25g, q = 3, λ = 0,85; T1 = 0,92 ve 0,68 s; toplam kütle 2.364 t', hesap() {
      const coz = Tp => deprem({ ...varsayilan, periyot: 'elle', Tp, TpY: '', eAg: 0.25, eZemin: 'B', eTip: 1, eOnem: 2, eSis: 'P1', eQ: 3, ePlan: true, eDusey: true, katlar: [408, 396, 396, 396, 396, 372].map((t, i) => ({ ad: i + 1 + '', h: i ? 3 : 4, w: t * 9.81 })) }, { suneklik: 'sinirli' }), x = coz(0.92), y = coz(0.68);
      return [['Taban kesmesi Fb, x', 'kN', x.Vt, 2676], ['6. kat kuvveti, x', 'kN', x.kat[5].F, 703], ['3. kat kuvveti, x', 'kN', x.kat[2].F, 394], ['1. kat kuvveti, x', 'kN', x.kat[0].F, 162], ['Taban kesmesi Fb, y', 'kN', y.Vt, 3621], ['6. kat kuvveti, y', 'kN', y.kat[5].F, 951], ['1. kat kuvveti, y', 'kN', y.kat[0].F, 220]];
    }
  },
  {
    id: 'ec8-kiris', kod: 'ec', ad: 'Çerçeve kirişleri 25 × 50, DCM', kaynak: K8, url: EC8,
    girdi: 'C25/30, B500C, d = 447 mm, tabla genişliği 43–127 cm', hesap() {
      const m = mal(), z = 0.9 * 447, M = (b, As) => egil(b, 447, As, 500), v = s => vrd(m, 250, z, 2 * al(8), s), n = 'Rapor ν1 = 0,6 alıyor; AzFire 0,6·(1 − fck/250) = 0,54 ile daha düşük buluyor';
      return [['MRd, üst 454 mm²', 'kNm', M(250, 454), 83.4], ['MRd, alt 308 mm², b = 43 cm', 'kNm', M(430, 308), 58.5], ['MRd, açıklık 308 mm², b = 127 cm', 'kNm', M(1270, 308), 59.4], ['MRd, üst 607 mm²', 'kNm', M(250, 607), 109.4], ['MRd, üst 720 mm²', 'kNm', M(250, 720), 127.9], ['MRd, alt 622 mm², b = 61 cm', 'kNm', M(610, 622), 117.2], ['MRd, üst 833 mm²', 'kNm', M(250, 833), 145.8],
        ['VRd,s, Ø8/330', 'kN', v(330).s, 133.2], ['VRd,max, cotθ = 2,5', 'kN', v(330).max, 346.8, n], ['VRd, Ø8/110', 'kN', v(110).V, 367.7, n]];
    }
  },
  {
    id: 'ec8-kolon', kod: 'ec', ad: 'Kolon C7 50 × 50 ve C1 30 × 70, DCM', kaynak: K8, url: EC8,
    girdi: 'C25/30, B500C; C7: 4Ø18 + 8Ø14, C1: 4Ø16 + 8Ø14', hesap() {
      const a = c7(), b = c1(), n = 'Raporda çubukların kesit içindeki yeri ölçüyle verilmiyor; AzFire sonucu güvenli tarafta';
      return [['C7, MRd, N = 2.039 kN', 'kNm', mr(a, 0, 2038.9).Mr, 403.4, n], ['C7, MRd, N = 2.378 kN', 'kNm', mr(a, 0, 2377.6).Mr, 380.2, n], ['C7, MRd, N = 2.743 kN', 'kNm', mr(a, 0, 2742.7).Mr, 352.4, n], ['C1, güçlü yön MRd, N = 932 kN', 'kNm', mr(b, Math.PI / 2, 932.4).Mr, 474.2], ['C1, güçlü yön MRd, N = 953 kN', 'kNm', mr(b, Math.PI / 2, 953.4).Mr, 475.7],
        ['C1, güçlü yön MRd, N = −9 kN', 'kNm', mr(b, Math.PI / 2, -8.7).Mr, 340.8, 'Raporda yazılı donatı, bütün çekme çubukları aksa bile 272 kNm’den fazlasını veremez']];
    }
  },
  {
    id: 'ec8-perde', kod: 'ec', ad: 'Perde W1, 4,00 × 0,30 m, DCM', kaynak: K8, url: EC8,
    girdi: 'C25/30, B500C; uç bölgeleri 60 cm, 18Ø20; gövde Ø8/160 iki yüz', hesap() {
      const m = mal(), k = w1(), v = s => vrd(m, 300, 3200, 2 * al(8), s, { cot: 2.5 }), n = 'Raporun moment–eksenel kuvvet bağıntısı yaklaşık; AzFire kesiti gerilme bloğuyla çözüyor ve daha düşük buluyor';
      return [['VRd,s, Ø8/150', 'kN', v(150).s, 2331.2], ['VRd,s, Ø8/165', 'kN', v(165).s, 2119.2], ['VRd,max', 'kN', v(150).max, 2979.3], ['MRd, güçlü yön, N = 2.093 kN', 'kNm', mr(k, 0, 2093.3).Mr, 14001.8, n], ['MRd, güçlü yön, N = 1.537 kN', 'kNm', mr(k, 0, 1537).Mr, 12868, n], ['MRd, zayıf yön, N = 2.093 kN', 'kNm', mr(k, Math.PI / 2, 2093.3).Mr, 871.3, n]];
    }
  },
  {
    id: 'ec8-temel', kod: 'ec', ad: 'Temel F7, 2,00 × 2,00 × 0,80 m, zımbalama', kaynak: K8, url: EC8,
    girdi: 'C25/30, kolon 50 × 50, d = 739 mm, N = 4.207 kN', hesap() {
      const m = mal(), d = 739, av = 480.3, q = cevreEc(500, 500, av), v0 = vrdc(m, 1000, d, { Asl: 18 * al(12) / 2 }) * 1e3 / (1000 * d) * 1e3, p = 4207 / 4e6, e = zimbaEc(m, { c1: 500, c2: 500, d, N: 4207, ro: 18 * al(12) / 2000 / d, tepki: (a, c) => p * c.A }).en;
      return [['vRd,c', 'kPa', v0, 328.1], ['vRd, a = 48 cm', 'kPa', v0 * 2 * d / av, 1009.6], ['vEd, a = 48 cm', 'kPa', (4207 - 80) * (1 - q.A / 4e6) * 1e6 / (q.u * d), 576.9], ['Zımbalama kullanım oranı', '', e.v / e.r, 576.9 / 1009.6, 'AzFire en elverişsiz çevreyi arıyor; kolon yüzünden 37 cm uzaktaki çevre daha elverişsiz']];
    }
  },
  {
    id: 'ec2-kiris', kod: 'ec', ad: 'Döşeme ve kiriş, eğilme, kesme, sehim', kaynak: K2, url: EC2,
    girdi: 'C25/30, B500; kiriş 25 × 40, d = 372 mm; döşeme d = 143 ve 172 mm; kaynağın bulduğu donatı girildi', hesap() {
      const m = mal(), z = 0.9 * 372;
      return [['MRd, tablalı kiriş, 556 mm²', 'kNm', egil(2611.2, 372, 556), 89.3], ['MRd, kiriş mesnedi, 947 mm²', 'kNm', egil(250, 372, 947), 132.9], ['MRd, döşeme, 856 mm²/m', 'kNm/m', egil(1000, 143, 856), 49.18], ['MRd, döşeme, 303 mm²/m', 'kNm/m', egil(1000, 143, 303), 18.32], ['MRd, döşeme, 1.235 mm²/m', 'kNm/m', egil(1000, 143, 1235), 68.15], ['MRd, kirişsiz döşeme, 4.295 mm²', 'kNm', egil(3000, 172, 4295), 286.45],
        ['VRd,c, kiriş', 'kN', vrdc(m, 250, 372, { Asl: 565 }), 47.9], ['VRd,s, 317 mm²/m etriye', 'kN', vrd(m, 250, z, 317, 1000, { cot: 2.5 }).s, 115.52], ['VRd,max, cotθ = 2,5', 'kN', vrd(m, 250, z, 317, 1000, { cot: 2.5 }).max, 259.8], ['En az etriye', 'mm²/m', roWmin(m) * 250 * 1e3, 200], ['Sınır ℓ/d, ρ = %0,44', '', sinirLd(m, 1.3, 0.0044, 1), 26.4], ['Sınır ℓ/d, σs = 241 MPa', '', sinirLd(m, 1.3, 0.0044, 241 / 310), 33.9]];
    }
  },
  {
    id: 'ec2-zimba', kod: 'ec', ad: 'Kirişsiz döşeme, iç kolonda zımbalama', kaynak: K2, url: EC2,
    girdi: 'C25/30, kolon 50 × 50, d = 164 mm, VEd = 705 kN, β = 1,15, ρℓ = %0,83', hesap() {
      const m = mal(), r = zimbaEc(m, { c1: 500, c2: 500, d: 164, N: 705, ro: 0.0083, bMin: 1.15 });
      return [['Denetim çevresi u1', 'mm', r.en.u, 4061], ['vEd, u1 çevresinde', 'MPa', r.en.v, 1.22], ['vRd,c', 'MPa', r.en.r, 0.66], ['vmin', 'MPa', vmin(m, 164), 0.49], ['vEd, kolon yüzünde', 'MPa', r.v0, 2.47], ['vRd,max', 'MPa', r.vMax, 3.6]];
    }
  },
  {
    id: 'ec2-burulma', kod: 'ec', ad: 'Kiriş 30 × 50, yalın burulma', kaynak: 'ACI 445.1R-12, Örnek 1, EC2 çözümü', url: 'https://www.concrete.org/Portals/0/Files/PDF/4451R12ed.pdf',
    girdi: 'C20/25, fyk = 420 MPa, TEd = 30 kNm, θ = 35°, çubuk merkezi 50 mm içeride', hesap() {
      const a = { yonetmelik: 'ec', ...KOD_AYAR.ec, suneklik: 'normal', beton: 'C20', ozelMalzeme: { fyk: 420, sinif: 'C' } }, e = { id: 'x', tip: 'kiris', ad: 'x', benzer: 1, g: { ...yeniG('kiris', a), bw: 30, h: 50, ln: 500, tabla: 'yok', pp: 3.5, na: 3, ca: 14, nia: 0, nu: 3, cu: 14, nis: 0, nid: 0, ng: 2, cg: 14, ce: 8, kol: '2', sc: 14, so: 14, Vd: 0.001, Td: 30, bur: 'denge' } };
      const l = hesapla(e, a, [e]).liste, b = x => l.find(y => y.ad.startsWith(x)) || {};
      return [['Basınç çubuğu TRd,max', 'kNm', 30 / b('Beton basınç çubuğu').deger, 55.2], ['Etriye Asw/s, bir kol', 'mm²/mm', b('Etriyenin bir kolu').sinir, 0.359], ['Boyuna donatı ΣAsℓ', 'mm²', b('Burulma boyuna donatısı, gövde').sinir * 1200 / 400, 880], ['Etriye aralığı sınırı', 'mm', b('Burulmada etriye aralığı').sinir, 200]];
    }
  },
  {
    id: 'ec2-sehim', kod: 'ec', ad: 'Sehim: 22,5 × 45 kiriş, sünme ve rötre', kaynak: 'FPP Engineering, EN 1992-1-1 7.4.3', url: 'https://knowledge.fppengineering.com/deflection-of-rc-beam-using-calculation-method-worked-example/',
    girdi: 'C30/37, L = 5 m, d = 407 mm, As = 599,8 mm², g = 10,42, q = 6,25 kN/m, ψ2 = 0,3, φ = 1,717, εcs = 0,252 ‰', hesap() {
      const r = sehimHesap({ yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C30', celik: 'B500C' }, { L: 5000, kq: 0.3, kr: 0.125, ro2: 0, fi: 1.7167, ecs: 0.2517, uc: [], m: { b: 225, h: 450, d: 407, As: 599.8 }, etki: (g, q) => ({ M: (10.42 * g + 6.25 * q) * 25 / 8, Mu: [] }), sehimI: (EI, g, q) => 5 * (10.42 * g + 6.25 * q) * 5000 ** 4 / 384 / EI });
      return [['Hizmet momenti', 'kNm', r.M, 38.42], ['Etkili elastisite modülü Ec,eff', 'GPa', r.Ee / 1e3, 12.09], ['Çatlama momenti', 'kNm', r.Mcr, 22], ['Çatlamış kesit, I', 'cm⁴', r.Icr / 1e4, 90860], ['Dağılım katsayısı ζ', '', r.z, 0.836], ['Uzun süreli sehim', 'mm', r.dT, 10.04, 'Kaynak rötre eğriliğine 0,104 katsayısını uyguluyor; sabit eğrilikte doğrusu 1/8. AzFire çatlamamış kesitte donatıyı da sayıyor']];
    }
  },
  {
    id: 'ec2-konsol', kod: 'ec', ad: 'Kısa konsol, ac < hc/2', kaynak: 'Avrupa Beton Platformu, Eurocode 2 örneği 6.9', url: ECP,
    girdi: 'C35/45, B450C, konsol 25 cm çıkma, 40 × 40, plaka 15 × 30 cm, FEd = 700 kN, ac = 12,5 cm', hesap() {
      const r = konsol({ h: 40, lk: 25, hk: 40, pp: 3.3, c1: 14, n1: 8, Vd: 700, av: 12.5, lp: 15, bp: 30, ne: 5 }), a = r.u.ozet.ara;
      return [['Basınç düğümü x1', 'mm', a.x1, 87], ['Kuvvet kolu a', 'mm', a.a, 169], ['Çekme kuvveti Ft', 'kN', a.F, 411], ['Ana çekme donatısı', 'mm²', r.bul('Ana çekme donatısı As,main').sinir, 1050], ['Kolon yüzündeki düğüm gerilmesi', 'MPa', a.n1, 7.14], ['Plaka altındaki gerilme sınırı', 'MPa', r.bul('Yük plakası altındaki düğüm').sinir * 1e3 / 45e3, 17.05],
        ['Yatay etriye', 'mm²', r.bul('Yatay kapalı etriye As,lnk').sinir, 539, 'Kaynak CEB-FIP MC90’ın çubuk modeliyle daha çok etriye buluyor; AzFire J.3(2)’nin istediği 0,25·As,main’i kullanıyor']];
    }
  },
  {
    id: 'ec2-konsol-uzun', kod: 'ec', ad: 'Kısa konsol, ac > hc/2', kaynak: 'Avrupa Beton Platformu, Eurocode 2 örneği 6.10', url: ECP,
    girdi: 'C35/45, B450C, konsol 32,5 cm çıkma, 40 × 30, plaka 15 × 22 cm, FEd = 500 kN, ac = 20 cm. Çubuk eğimi tan θ = 0,90; AzFire bu konsola J.3(1) nedeniyle uygunsuz der', hesap() {
      const r = konsol({ h: 30, lk: 32.5, hk: 40, pp: 2, c1: 16, n1: 8, Vd: 500, av: 20, lp: 15, bp: 22, nv: 3, cv: 12 }), a = r.u.ozet.ara;
      return [['Basınç düğümü x1', 'mm', a.x1, 62], ['Kuvvet kolu a', 'mm', a.a, 231], ['Çekme kuvveti Ft', 'kN', a.F, 556], ['Ana çekme donatısı', 'mm²', r.bul('Ana çekme donatısı As,main').sinir, 1421], ['Düşey etriye', 'mm²', r.bul('Düşey kapalı etriye As,lnk').sinir, 639], ['Kolon yüzündeki düğüm gerilmesi', 'MPa', a.n1, 13.37]];
    }
  },
  {
    id: 'ec2-merdiven', kod: 'ec', ad: 'Merdiven, 3,45 m', kaynak: 'The Concrete Centre, Worked Examples Cilt 1, 3.5', url: CC,
    girdi: 'C30/37, fyk = 500 MPa, 17,5/25 cm, plak 16 cm, d = 12,9 cm, MEd = 24,2 kNm/m (İngiltere ekiyle 1,25G + 1,5Q)', hesap() {
      const m = malzeme({ yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C30', celik: 'B500C' }), o = olcut({ nb: 10, rh: 17.5, bs: 25, h: 16, hs: 16, La: 60, Lu: 60, bk: 0, kap: 1.13, q: 4 }, 'ec'), As = asBul(x => mrPlak(m, x, 1000, 129).Mr, 24.2);
      return [['Ölü yük gk', 'kN/m²', o.gk, 8.2], ['Açıklık', 'm', o.L / 100, 3.45], ['Gereken donatı', 'mm²/m', As, 456], ['ℓ/d', '', o.L * 10 / 129, 26.7], ['ℓ/d sınırı', '', sinirLd(m, 1, As / 129e3, 1), 32.7, 'Kaynak çizelgeden okuyor; AzFire denklem 7.16’yı gereken donatı oranıyla çözüyor']];
    }
  },
  {
    id: 'ec2-balkon', kod: 'ec', ad: 'Konsol döşeme, 1,50 m', kaynak: 'eurocodedesign.blogspot.com, örnek 03', url: 'http://eurocodedesign.blogspot.com/2011/03/cantilever-slab-design.html',
    girdi: 'C25/30, fyk = 500 MPa, h = 17,5, d = 14,5 cm, gk = 4,375, qk = 4 kN/m²', hesap() {
      const a = { yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C25', celik: 'B500C' }, m = malzeme(a), e = { id: 'x', tip: 'balkon', ad: 'x', benzer: 1, g: { ...yeniG('balkon', a), ln: 150, h: 17.5, hic: 17.5, pp: 2.5, cu: 10, su: 20, g: 0, q: 4, P: 0, Hk: 0 } }, M = hesapla(e, a, [e]).liste.find(x => x.ad === 'Mesnet yüzü, üst').deger, As = asBul(x => mrPlak(m, x, 1000, 145).Mr, M);
      return [['MEd', 'kNm/m', M, 13.4], ['Gereken donatı', 'mm²/m', As, 224, 'Kaynak moment kolunu 0,95d ile sınırlıyor; AzFire basınç bloğundan hesaplıyor'], ['ℓ/d sınırı, As = 224 mm²/m', '', sinirLd(m, 0.4, 224 / 145e3, 1), 35.69]];
    }
  },
  {
    id: 'ec2-balkon-uc', kod: 'ec', ad: 'Balkon konsolu, ucunda korkuluk yükü', kaynak: 'CalcTree, konsol bağıntıları (yalnız yük etkileri)', url: 'https://www.calctree.com/resources/cantilever-beam-formulas',
    girdi: 'ℓ = 2 m, G = 5, Q = 4 kN/m², uçta 1 kN/m; kaynakta donatı hesabı yok', hesap() {
      const a = { yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C30', celik: 'B500C' }, e = { id: 'x', tip: 'balkon', ad: 'x', benzer: 1, g: { ...yeniG('balkon', a), ln: 200, h: 20, hic: 20, g: 0, q: 4, P: 1, Hk: 0 } }, r = hesapla(e, a, [e]), [G, Q] = r.u.ozet.E.V(0);
      return [['Mesnet momenti', 'kNm/m', r.liste.find(x => x.ad === 'Mesnet yüzü, üst').deger, 28.2], ['Mesnet kesmesi', 'kN/m', 1.35 * G + 1.5 * Q, 26.9]];
    }
  },
  {
    id: 'ec2-disli', kod: 'ec', ad: 'Dişli döşeme kesitleri, 15/30', kaynak: 'The Concrete Centre, Worked Examples Cilt 1, 3.3', url: CC,
    girdi: 'C35/45, fyk = 500 MPa, diş 15, aralık 90, tabla 10 cm; momentler kaynaktan', hesap() {
      const m = malzeme({ yonetmelik: 'ec', ...KOD_AYAR.ec, beton: 'C35', celik: 'B500C' }), A = (M, d) => asBul(x => mrT(m, x, 900, 150, 100, d).Mr, M), n = 'Kaynak moment kolunu 0,95d ile sınırlıyor; AzFire basınç bloğundan hesaplıyor';
      return [['Açıklık AB, 55,5 kNm', 'mm²', A(55.5, 257), 523, n], ['Açıklık BC, 50,3 kNm', 'mm²', A(50.3, 257), 474, n], ['Mesnet B, dolu kesit, 69,4 kNm', 'mm²', A(69.4, 245), 673], ['VRd,c, A', 'kN', vrdc(m, 159, 257, { Asl: 0.0077 * 159 * 257 }), 27.8], ['VRd,c, B', 'kN', vrdc(m, 159, 245, { Asl: 0.0103 * 159 * 245 }), 29.2]];
    }
  },
  {
    id: 'ec2-disli-jrc', kod: 'ec', ad: 'Dolgu bloklu döşeme, iki açıklık', kaynak: K2, url: EC2,
    girdi: 'C25/30, B500C, h = 23, diş 12, aralık 50, tabla 5 cm; 1 m genişlik için', hesap() {
      const m = mal(); return [['Açıklık donatısı, 39,2 kNm', 'mm²/m', asBul(x => mrT(m, x, 1000, 240, 50, 197).Mr, 39.2), 472], ['VRd,c, mesnet', 'kN/m', vrdc(m, 240, 190, { Asl: 2 * (2 * al(10) + 2 * al(18)) }), 40.2]];
    }
  }
];
