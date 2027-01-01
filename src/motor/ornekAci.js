/* ACI 318 için yayımlanmış çözümlü örnekler. Kaynaklar inç–libre; girdiler SI'ye çevrilir, sonuç kaynağın birimine döner.
   Yapı ornekler.js ile aynıdır: [büyüklük, birim, AzFire, kaynak, not]. */
import { malzeme } from './malzeme.js';
import { dikdortgen, kesitHazirla, icKuvvet, momentN, Npmax, Npmin, phiAci } from './kesit.js';
import { A, soHx, sargiOran, PHI_V } from './aci/ortak.js';
import { alfaC, omegaV } from './aci/perde.js';
import { yeniG, hesapla } from './eleman.js';
import { KOD_AYAR } from './kural.js';
import { birlesimListe } from './birlesim.js';
import { sehimHesap } from './sehim.js';

const IN = 25.4, KIP = 4.4482216, KFT = 1.3558179, PSI = 0.006894757, SP = 'https://structurepoint.org/publication/pdf/';
const ayar = (fc, fy, suneklik = 'yuksek') => ({ agrega: 22, yonetmelik: 'aci', ...KOD_AYAR.aci, suneklik, ozelMalzeme: { fck: fc * PSI, fyk: fy * PSI } });
const kes = (m, poly, cub, phi = true) => kesitHazirla({ poly: poly.map(p => p.map(v => v * IN)), cubuk: cub.map(([x, y, As]) => ({ x: x * IN, y: y * IN, As: As * IN * IN })), m, phi: phi ? phiAci(m) : undefined });
const kare = a => dikdortgen(a, a), ray = d => d * Math.PI / 180;
// spColumn'un α açısı x ekseninden, motorun θ açısı x doğrultusundaki momentten ölçülür
const M = (k, alfa, P) => { const r = momentN(k, ray(90 - alfa), P * KIP || 1e-6); return { x: r.My / KFT, y: r.Mx / KFT, c: r.c / IN }; };

const cPerde = () => {
  const c = []; for (let i = 0; i < 8; i++) { const x = -68 + 88 * i / 7; c.push([x, -120, 0.31], [x, 120, 0.31]); } for (let i = 1; i < 21; i++) c.push([20, -120 + 240 * i / 21, 0.31]);
  return [[[-72, -124], [24, -124], [24, 124], [-72, 124], [-72, 116], [16, 116], [16, -116], [-72, -116]], c];
};
const iPerde = () => {
  const c = [], sira = (x, n, w) => { for (let i = 0; i < n; i++) c.push([x - 192, -w / 2 + w * i / (n - 1), 0.79]); };
  for (const s of [0, 1]) for (const [z, n] of [[1.875, 20], [12, 4], [22.125, 20]]) sira(s ? 384 - z : z, n, 200);
  for (let i = 0; i < 34; i++) sira(25.875 + 332.25 * i / 33, 2, 20);
  return [[[-192, -108], [-168, -108], [-168, -12], [168, -12], [168, -108], [192, -108], [192, 108], [168, 108], [168, 12], [-168, 12], [-168, 108], [-192, 108]], c];
};

export const ORNEK_ACI = [
  {
    id: 'aci-kolon', kod: 'aci', ad: 'Kolon 16 × 16 inç, 8 No. 9, tek eksen', kaynak: 'StructurePoint, ACI 318-19', url: SP + 'Interaction-Diagram-Tied-Reinforced-Concrete-Column-Design-Strength-ACI-318-19.pdf',
    girdi: 'f’c = 5.000 psi, fy = 60.000 psi, iki yüzde dörder çubuk', hesap() {
      const c = []; for (const x of [-4.5, -1.5, 1.5, 4.5]) for (const y of [-5.5, 5.5]) c.push([x, y, 1]); const k = kes(malzeme(ayar(5000, 60000)), kare(16), c), m = P => M(k, 0, P).x;
      return [['φPn,max', 'kip', 0.8 * Npmax(k) / KIP, 797.7], ['φMn, φPn = 622,3 kip', 'kip-ft', m(622.3), 169.86], ['φMn, φPn = 421,9 kip', 'kip-ft', m(421.9), 220.05], ['φMn, denge noktası', 'kip-ft', m(270.9), 250.77], ['φMn, çekme kontrollü sınır', 'kip-ft', m(171.6), 286.75], ['φMn, salt eğilme', 'kip-ft', m(0), 213.96], ['φPnt, salt çekme', 'kip', Npmin(k) / KIP, -432]];
    }
  },
  {
    id: 'aci-kare', kod: 'aci', ad: 'Kolon 16 × 16 inç, 8 No. 8, iki eksenli eğilme', kaynak: 'StructurePoint, Wight Örnek 11-5', url: SP + 'Biaxial-Bending-Interaction-Diagrams-for-Square-Reinforced-Concrete-Column-Design-ACI-318-19.pdf',
    girdi: 'f’c = 4.000 psi, fy = 60.000 psi, tarafsız eksen 30° dönük, φPn = 315,6 kip', hesap() {
      const c = []; for (const x of [-5.6, 0, 5.6]) for (const y of [-5.6, 0, 5.6]) if (x || y) c.push([x, y, 0.79]); const r = M(kes(malzeme(ayar(4000, 60000)), kare(16), c), 30, 315.6);
      return [['φMnx', 'kip-ft', r.x, 128.12], ['φMny', 'kip-ft', r.y, 62.12], ['Tarafsız eksen derinliği c', 'inç', r.c, 12.66]];
    }
  },
  {
    id: 'aci-c-perde', kod: 'aci', ad: 'C kesitli çekirdek perde, iki eksenli eğilme', kaynak: 'StructurePoint, ACI 318-19', url: SP + 'Biaxial-Bending-Interaction-Diagrams-for-C-Shaped-Concrete-Core-Wall-Design-ACI-318-19.pdf',
    girdi: 'Gövde 248 inç, kanatlar 96 inç, kalınlık 8 inç, 36 No. 5; f’c = 4.000 psi, fy = 60.000 psi', hesap() {
      const m = malzeme(ayar(4000, 60000)), [p, c] = cPerde(), k = kes(m, p, c), r = icKuvvet(kes(m, p, c, false), ray(60 - 30), 36.12 * IN), q = a => M(k, a, 1615);
      return [['Pn, c = 36,12 inç', 'kip', r.N / KIP, 1794.06], ['Mnx, c = 36,12 inç', 'kip-ft', r.My / KFT, 21139.26], ['Mny, c = 36,12 inç', 'kip-ft', r.Mx / KFT, 2961.61], ['φMnx, açı 0°, φPn = 1.615 kip', 'kip-ft', q(0).x, 22277.1], ['φMnx, açı 30°', 'kip-ft', q(30).x, 21150.3], ['φMnx, açı 60°', 'kip-ft', q(60).x, 19030.2], ['φMny, açı 60°', 'kip-ft', q(60).y, 2664.7], ['φMny, açı 90°', 'kip-ft', q(90).y, 4107.5]];
    }
  },
  {
    id: 'aci-i-perde', kod: 'aci', ad: 'I kesitli özel deprem perdesi, 32 × 18 ft', kaynak: 'StructurePoint, ACI 318-19', url: SP + 'DE-Special-Structural-Shear-Wall-Compressive-Stress-ACI-318-19-spColumn-v1010.pdf',
    girdi: 'Kalınlık 24 inç, 156 No. 8; f’c = 6.000 psi, fy = 80.000 psi; yatay donatı iki sıra No. 7, 11 inç ara', hesap() {
      const m = malzeme(ayar(6000, 80000)), [p, c] = iPerde(), k = kes(m, p, c), f = P => momentN(k, 0, P * KIP).Mx / KFT, Acv = 384 * 24 * IN * IN, V = x => x * Acv / 1e3 / KIP, s = (Ag, Ach, bc) => { const r = sargiOran(m, Ag, Ach, 0, 2); return Math.max(r.a, r.b) * 4 * bc; };
      return [['φMn, Pu = 22.072,5 kip', 'kip-ft', f(22072.5), 458616.69], ['φMn, Pu = 26.293,9 kip', 'kip-ft', f(26293.9), 504114.69], ['φMn, Pu = 12.612,9 kip', 'kip-ft', f(12612.9), 327498.25],
        ['Olası moment Mpr, 1,25fy', 'kip-ft', momentN({ ...kes(m, p, c, false), m: { ...m, fyd: 1.25 * m.fyk } }, 0, 22793.1 * KIP).Mx / KFT, 520216.38],
        ['Kesme dayanımı φVn', 'kip', V(PHI_V * (alfaC(10.3) * m.kfc + 1.2 / (24 * 11) * m.fywd)), 3584.26], ['φVn üst sınırı', 'kip', V(PHI_V * 0.66 * m.kfc), 4283.21], ['Kesme büyütmesi ωv', '', omegaV(10058, 335.3).w, 1.8],
        ['Başlık sargı donatısı Ash, s = 4 inç', 'inç²', s(216 * 24, 4826.25, 214.5), 5.79], ['Gövde sargı donatısı Ash, s = 4 inç', 'inç²', s(24 * 24, 22.5 * 24, 22.5), 0.61], ['Sargı aralığı so, başlık', 'inç', soHx(11.17 * IN) / IN, 4.94, 'ACI 318M milimetre yazımı 100 + (350 − hx)/3; inç yazımından 2–3 mm küçük çıkar']];
    }
  },
  {
    id: 'aci-bagli-perde', kod: 'aci', ad: 'Sünek bağlı perde, 22 kat', kaynak: 'CED Engineering, ACI 318-19 ve ASCE 7-22', url: 'https://www.cedengineering.com/userfiles/S03-031%20-%20Design%20of%20RC%20Ductile%20Coupled%20Shear%20Wall%20System%20According%20to%20ACI%20318-19%20and%20ASCE-SEI%207-22%20Codes%20-%20US.pdf',
    girdi: 'f’c = 8.000 psi, fy = 60.000 psi; perde kolu 164 × 26 inç, uç bölgesi 80 × 26 inç', hesap() {
      const m = malzeme(ayar(8000, 60000)), b = sargiOran(m, 2080, 1771, 0, 2).b * 5;
      return [['Kesme büyütmesi ωv', '', omegaV(2811 * 2.54, 2811 * 2.54 / 22).w, 1.8], ['Uç bölgesi Ash, uzun doğrultu', 'inç²', b * 77, 4.62], ['Uç bölgesi Ash, kısa doğrultu', 'inç²', b * 23, 1.38], ['Sargı aralığı so', 'inç', soHx(5.18 * IN) / IN, 6],
        ['φVn üst sınırı', 'kip', PHI_V * 0.66 * m.kfc * 164 * 26 * IN * IN / 1e3 / KIP, 2860, 'Kaynak tek perde kolu sınırını (0,83√f’c) alıyor; AzFire kolların ortak sınırı 0,66√f’c ile güvenli tarafta kalıyor']];
    }
  },
  {
    id: 'aci-temel', kod: 'aci', ad: 'Kare temel, 11 ft 2 inç, h = 32 inç', kaynak: 'StructurePoint, Wight Örnek 15-2', url: SP + 'Reinforced-Concrete-Square-Spread-Footing-Analysis-Design-ACI318-14.pdf',
    girdi: 'f’c = 3.000 psi, fy = 60.000 psi, kolon 18 inç, Pu = 912 kip, No. 8 çubuk 11 inç ara; kaynak ACI 318-14 kullanıyor', hesap() {
      const a = ayar(3000, 60000, 'normal'), c = x => x * 2.54, d = d0 => ({ cax: d0, sax: c(11), cay: d0, say: c(11) }), e = { id: 'x', tip: 'temel', ad: 'F', benzer: 1, g: { ...yeniG('temel', a), Bx: c(134), By: c(134), h: c(32), cx: c(18), cy: c(18), pp: c(3), ...d(25.4), Df: c(32), qt: 400, yukler: [{ ad: '1', N: 912 * KIP, Mx: 0, My: 0, Vx: 0, Vy: 0, kg: 1.2 }] } };
      const l = hesapla(e, a, [e]).liste, b = no => l.find(s => s.madde === A + no) || {}, zi = b('22.6.5.2'); // ilk satır x yönü
      return [['Kolon yüzünde moment Mu', 'kip-ft', b('13.2.7.1').deger / KFT, 954], ['Zımbalama gerilmesi vu', 'psi', zi.deger / PSI, 156], ['Zımbalama dayanımı φvc', 'psi', zi.sinir / PSI, 164.3], ['Kesme kuvveti Vu, tek yön', 'kip', b('22.5.5.1').deger / KIP, 204], ['Kolon altında ezilme φBn', 'kip', b('22.8.3.2').sinir / KIP, 1070], ['En az donatı oranı', '%', b('8.6.1.1').sinir, 0.18],
        ['Kenetlenme boyu ℓd', 'inç', b('13.2.8').sinir / 2.54, 54.8, 'ACI 318M katsayısı 1,7 yuvarlatılmıştır; inç yazımından %2,4 kısa çıkar'],
        ['Kesme dayanımı φVc, tek yön', 'kip', b('22.5.5.1').sinir / KIP, 308, 'Kaynak ACI 318-14 kullanıyor. ACI 318-19 etriyesiz kesitin dayanımını donatı oranına bağlayıp düşürdü; bu temel yeni baskıda daha kalın olmalı']];
    }
  },
  {
    id: 'aci-burulma', kod: 'aci', ad: 'Konsol kiriş 14 × 24 inç, denge burulması', kaynak: 'StructurePoint, ACI 318-14', url: SP + 'DE-Equilibrium-Torsion-ACI-14-spBeam-v1000.pdf',
    girdi: 'f’c = 4.000 psi, fy = 60.000 psi, No. 4 etriye, d = 21,5 inç; PD = PL = 20 kip, Tu = 28 kip-ft, Vu = 57,14 kip', hesap() {
      const a = ayar(4000, 60000, 'normal'), c = x => x * 2.54, pu = Math.max(...birlesimListe(a, ['G', 'Q']).map(b => 20 * (b.k.G || 0) + 20 * (b.k.Q || 0)));
      const e = { id: 'x', tip: 'kiris', ad: 'x', benzer: 1, g: { ...yeniG('kiris', a), bw: c(14), h: c(24), ln: 400, tabla: 'yok', pp: c(1.5), na: 2, ca: 25.4, nia: 0, nu: 4, cu: 25.4, nis: 0, nid: 0, ng: 2, cg: 12, ce: 12.7, kol: '2', sc: c(5), so: c(5), Vd: 57.14 * KIP, Td: 28 * KFT, bur: 'denge' } };
      const l = hesapla(e, a, [e]).liste, b = no => l.find(x => x.madde === A + no) || {}, m = malzeme(a), G = 336 ** 2 / 76 * IN ** 3, k = b('22.7.7.1'), et = b('9.5.4.3'), al = l.find(x => x.ad === 'Burulma boyuna donatısı, gövde') || {};
      return [['Pu = 1,2D + 1,6L', 'kip', pu, 56], ['Eşik burulması φTth', 'kip-ft', 0.75 * 0.083 * m.kfc * G / 1e6 / KFT, 5.87], ['Çatlama burulması φTcr', 'kip-ft', 0.75 * 0.33 * m.kfc * G / 1e6 / KFT, 23.49], ['Kesme + burulma gerilmesi', 'psi', k.deger / PSI, 325.6], ['Kesit sınırı', 'psi', k.sinir / PSI, 474.3], ['Etriye, Av/s + 2At/s', 'inç²/inç', 2 * et.sinir / IN, 0.0704], ['En az etriye (Av + 2At)/s', 'inç²/inç', b('9.6.4.2').sinir / IN, 0.0117], ['Etriye aralığı sınırı ph/8', 'inç', b('9.7.6.3.3').sinir / IN, 7.75], ['Boyuna donatı Aℓ', 'inç²', al.sinir / (20.5 / 2 / 31) / IN ** 2, 1.265]];
    }
  },
  {
    id: 'aci-sehim', kod: 'aci', ad: 'Sehim: basit mesnetli iki kiriş', kaynak: 'T. B. Quimby (UAA) ve Mustansiriyah Üniversitesi, ACI 318-19', url: 'https://www.bgstructuralengineering.com/UAA_CE433/Lecture16/2026_ImmDeflInRCBeams.pdf',
    girdi: '18 × 36 inç, 50 ft, As = 11,06 inç², D = 0,8, L = 1,6 kip/ft; ikinci kiriş 40 × 80 cm, 8 m, As = 3.928 mm², D = 40, L = 30 kN/m, yarısı kalıcı', hesap() {
      const kir = (fc, fy, kes, L, D, Q, kq, ro2) => sehimHesap({ ...ayar(fc, fy, 'normal') }, { L, kq, m: kes, uc: [], ro2, etki: (g, q) => ({ M: (D * g + Q * q) * L * L / 8e6, Mu: [] }), sehimI: (EI, g, q) => 5 * (D * g + Q * q) * L ** 4 / 384 / EI }), w = KIP * 1e3 / 304.8;
      const r = kir(4000, 60000, { b: 18 * IN, h: 36 * IN, d: 32.5 * IN, As: 11.06 * IN * IN }, 600 * IN, 0.8 * w, 1.6 * w, 0.5, 0), s = kir(24 / PSI, 420 / PSI, { b: 400, h: 800, d: 720, As: 3928 }, 8000, 40, 30, 0.5, 0.00153);
      return [['Brüt Ig', 'inç⁴', r.Ic / IN ** 4, 69984], ['Çatlama momenti Mcr', 'kip-ft', r.Mcr / KFT, 153.7], ['Çatlamış Icr', 'inç⁴', r.Icr / IN ** 4, 46700], ['Etkili Ie, D + L', 'inç⁴', r.Ie / IN ** 4, 46990], ['Ani sehim, D', 'inç', r.dG / IN, 0.631], ['Ani sehim, D + L', 'inç', r.dT / IN, 1.992], ['Ani sehim, L', 'inç', r.dQ / IN, 1.361], ['İkinci kiriş, ani sehim D + L', 'mm', s.dT, 17], ['İkinci kiriş, sünmeyle artan sehim', 'mm', s.son, 28.5]];
    }
  }
];
