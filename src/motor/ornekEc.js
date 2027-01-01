/* Eurocode 2 ve 8 için yayımlanmış çözümlü örnekler (Avrupa Komisyonu Ortak Araştırma Merkezi raporları).
   Yapı ornekler.js ile aynıdır: [büyüklük, birim, AzFire, kaynak, not]. */
import { malzeme } from './malzeme.js';
import { dikdortgen, kesitHazirla, mr } from './kesit.js';
import { vmin, vrdc, vrd, roWmin, sinirLd } from './ec/ortak.js';
import { zimbaEc, cevreEc } from './ec/zimba.js';
import { hesap as deprem } from './ec/deprem.js';
import { varsayilan } from './sismik.js';
import { KOD_AYAR } from './kural.js';

const EC2 = 'https://law.resource.org/pub/eu/eurocode/guidance/1110_WS_EC2.pdf', EC8 = 'https://law.resource.org/pub/eu/eurocode/guidance/EC8_Seismic_Design_of_Buildings-Worked_examples.pdf', K2 = 'JRC raporu EUR 26566, Eurocode 2', K8 = 'JRC raporu EUR 25204, Eurocode 8';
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
  }
];
