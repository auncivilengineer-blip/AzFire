/* ACI 318 için yayımlanmış çözümlü örnekler. Kaynaklar inç–libre; girdiler SI'ye çevrilir, sonuç kaynağın birimine döner.
   Yapı ornekler.js ile aynıdır: [büyüklük, birim, AzFire, kaynak, not]. */
import { malzeme } from './malzeme.js';
import { dikdortgen, kesitHazirla, icKuvvet, momentN, Npmax, Npmin, phiAci } from './kesit.js';
import { A, soHx, sargiOran, PHI_V, lamS } from './aci/ortak.js';
import { alfaC, omegaV } from './aci/perde.js';
import { yeniG, hesapla } from './eleman.js';
import { KOD_AYAR } from './kural.js';
import { birlesimListe } from './birlesim.js';
import { sehimHesap } from './sehim.js';
import { asBul } from './tipler/plak.js';
import { mrT, etkiler as asmolenEtki } from './tipler/asmolen.js';
import { olcut, kiris as basitKiris } from './tipler/merdiven.js';
import { serit as seritMr, vcPlak } from './aci/doseme.js';
import { tasarim } from './serit.js';
import { agirliklar, duvarDenge, govdeEtki, onEtki, arkaEtki, kAktif, depremAcisi } from './zemin.js';
import { seritYuk } from './oturma.js';
import { pasif } from './tipler/istinat.js';
import { kazikYer, kazikYuk, yanKazik, disPay, kazikCevre } from './kazik.js';
import { vcZimba } from './aci/temel.js';

const IN = 25.4, KIP = 4.4482216, KFT = 1.3558179, PSI = 0.006894757, SP = 'https://structurepoint.org/publication/pdf/';
const ayar = (fc, fy, suneklik = 'yuksek') => ({ agrega: 22, yonetmelik: 'aci', ...KOD_AYAR.aci, suneklik, ozelMalzeme: { fck: fc * PSI, fyk: fy * PSI } });
const si = (fck, fyk) => ({ ...ayar(0, 0, 'normal'), ozelMalzeme: { fck, fyk } }), PPU = 'https://scholar.ppu.edu/bitstreams/c3221f93-2be1-4b88-9bb3-d64fa1a59acc/download';
const konsol = ({ b, h, d, av, Vu, Nuc }) => { const a = ayar(5000, 60000, 'normal'), e = { id: 'x', tip: 'kkonsol', ad: 'x', benzer: 1, g: { ...yeniG('kkonsol', a), bw: b * IN / 10, h: h * IN / 10, h1: h * IN / 10, lk: 30, bk: 40, hk: 50, pp: (h - d) * IN / 10 - 1.1, c1: 22, n1: 3, Vd: Vu * KIP, Hd: Nuc * KIP, av: av * IN / 10, lp: 0, bp: 0 } }, r = hesapla(e, a, [e]); return { r, a: r.u.ozet.ara }; };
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
  },
  {
    id: 'aci-konsol', kod: 'aci', ad: 'Kısa konsol 14 × 12 inç, yatay çekmeyle', kaynak: 'VCmaster, ACI 318 kısa konsol örneği', url: 'http://www.vcmaster.com/documents/Templates-PDF-Files/VCmaster_US_Catalog.pdf',
    girdi: 'f’c = 5.000 psi, fy = 60.000 psi, d = 11 inç, av = 3 inç, Vu = 88,8, Nuc = 32 kip, φ = 0,75', hesap() {
      const { r, a } = konsol({ b: 14, h: 12, d: 11, av: 3, Vu: 88.8, Nuc: 32 }), As = r.liste.find(x => x.ad === 'Ana çekme donatısı Asc').sinir;
      return [['Kesme üst sınırı φVn', 'kip', r.liste.find(x => x.ad === 'Kesme üst sınırı').sinir / KIP, 101.6], ['Avf', 'inç²', a.Avf / IN ** 2, 1.41], ['An', 'inç²', a.An / IN ** 2, 0.71], ['Mu', 'kip·inç', a.Mu / KFT * 12, 298.4], ['Af', 'inç²', a.Af / IN ** 2, 0.67, 'Kaynak moment kolunu 0,9d alıyor; AzFire basınç bloğundan hesaplıyor'], ['Ana çekme donatısı Asc', 'inç²', As / IN ** 2, 1.65],
        ['Yatay etriye Ah', 'inç²', r.liste.find(x => x.ad === 'Yatay etriye Ah').sinir / IN ** 2, 0.65, 'Kaynak gereken Asc yerine konulan donatıyı (2,00 inç²) kullanıyor']];
    }
  },
  {
    id: 'aci-konsol-19', kod: 'aci', ad: 'Kısa konsol 15 × 22 inç', kaynak: 'Maplesoft, ACI 318-19 kısa konsol örneği', url: 'https://www.maplesoft.com/products/MapleFlow/civil-engineering-software/PDFs/Concrete/CorbelDesign.flow.pdf',
    girdi: 'f’c = 5.000 psi, fy = 60.000 psi, d = 20 inç, av = 4 inç, Vu = 80, Nuc = 40 kip', hesap() {
      const { r, a } = konsol({ b: 15, h: 22, d: 20, av: 4, Vu: 80, Nuc: 40 }), s = ad => r.liste.find(x => x.ad === ad).sinir;
      return [['An', 'inç²', a.An / IN ** 2, 0.889], ['Avf', 'inç²', a.Avf / IN ** 2, 1.27], ['Mu', 'kip-ft', a.Mu / KFT, 33.333], ['Ana çekme donatısı Asc', 'inç²', s('Ana çekme donatısı Asc') / IN ** 2, 1.735], ['Yatay etriye Ah', 'inç²', s('Yatay etriye Ah') / IN ** 2, 0.423], ['Kesme üst sınırı φVn', 'kip', s('Kesme üst sınırı') / KIP, 180, 'Kaynak hafif betonun 800 psi sınırını kullanıyor; normal betonda sınır 480 + 0,08f’c = 880 psi']];
    }
  },
  {
    id: 'aci-merdiven', kod: 'aci', ad: 'Merdiven kolu ve sahanlığı, 3,20 m', kaynak: 'Filistin Politeknik Üniversitesi bitirme projesi, bölüm 4.10', url: PPU,
    girdi: 'f’c = 24, fy = 420 MPa, 16,7/30 cm, plak 15 cm, d = 12,4 cm; kol 2,40 m yüklü, iki ucunda 0,40 m yüksüz; hareketli yük 2 kN/m²', hesap() {
      const m = malzeme(si(24, 420)), o = olcut({ nb: 9, rh: 16.7, bs: 30, h: 15, hs: 15, La: 40, Lu: 40, bk: 0, kap: 3.15, q: 2 }, 'aci'), w = tasarim('aci', o.gk, o.q), b = basitKiris([[40, 280, w]], 320), A = M => asBul(As => seritMr(m, As, 1e3, 124).Mr, M);
      return [['Kolun ölü yükü', 'kN/m²', o.gk, 9.51], ['Çarpanlı yük wu', 'kN/m²', w, 14.6], ['Mesnet tepkisi', 'kN/m', b.RA, 17.52], ['Mu, kol', 'kNm/m', b.Mm, 17.52], ['Gereken donatı, kol', 'mm²/m', A(b.Mm), 384], ['Gereken donatı, sahanlık, Mu = 36,3', 'mm²/m', A(36.3), 818]];
    }
  },
  {
    id: 'aci-balkon', kod: 'aci', ad: 'Konsol döşeme, 6 ft', kaynak: 'ACI tasarım el kitabı örneği, Tekla Tedds karşılaştırması', url: 'https://help.trimble.com/doc/tekla-tedds/2026/ver_verification_example_rc_one_way_slab_design_aci',
    girdi: 'f’c = 5.000 psi, fy = 60.000 psi, h = 7 inç, No. 5 / 12 inç, örtü 0,75 inç', hesap() {
      const a = ayar(5000, 60000, 'normal'), e = { id: 'x', tip: 'balkon', ad: 'x', benzer: 1, g: { ...yeniG('balkon', a), ln: 72 * IN / 10, h: 7 * IN / 10, hic: 7 * IN / 10, pp: 0.75 * IN / 10, cu: 16, su: 12 * IN / 10, P: 0, Hk: 0 } }, r = hesapla(e, a, [e]), s = re => r.liste.find(x => x.ad === re).sinir;
      return [['Kesme dayanımı φVc', 'kip/ft', s('Kesme (etriyesiz)') * 0.3048 / KIP, 4.9], ['En az donatı', 'inç²/ft', s('Asal donatı') * 0.3048 / IN ** 2, 0.15]];
    }
  },
  {
    id: 'aci-disli', kod: 'aci', ad: 'Dolgu bloklu döşeme dişi, 12/32', kaynak: 'Filistin Politeknik Üniversitesi bitirme projesi, bölüm 4.3', url: PPU,
    girdi: 'f’c = 24, fy = 420 MPa, aralık 52, tabla 8, d = 28,3 cm; G = 5,27, Q = 1,04 kN/m', hesap() {
      const a = si(24, 420), m = malzeme(a), A = (M, b) => asBul(As => mrT(m, As, b, 120, 80, 283).Mr, M), e = { id: 'x', tip: 'asmolen', ad: 'x', benzer: 1, g: { ...yeniG('asmolen', a), ln: 508, bw: 12, e0: 40, h: 32, hf: 8, pp: 2.3, ce: 8, ca: 12, cu: 12, na: 2, nu: 2, g: 0, gam: 0, q: 0, et: false } }, p = { ...e.g, pp: 3.1 }, r = hesapla({ ...e, g: p }, a, [e]);
      return [['Çarpanlı yük', 'kN/m', tasarim('aci', 5.27, 1.04), 7.98], ['Açıklık donatısı, Mu = 24,5', 'mm²', A(24.5, 520), 232.95], ['Açıklık donatısı, Mu = 6,9', 'mm²', A(6.9, 520), 64.75], ['Mesnet donatısı, Mu = 18,4', 'mm²', A(18.4, 120), 182.4], ['En az donatı', 'mm²', r.liste.find(x => x.ad === 'En az alt donatı').sinir, 113.2], ['Kesme dayanımı φ·1,1·Vc', 'kN', r.liste.find(x => x.ad === 'Kesme (etriyesiz)').sinir, 22.88, 'Kaynak ACI 318-14’ü kullanıyor; 318-19’da etriyesiz kesitin Vc’si donatı oranına bağlı ve daha küçük']];
    }
  },
  {
    id: 'aci-disli-30', kod: 'aci', ad: 'Dişli döşeme, 30 inç kalıp, moment katsayıları', kaynak: 'VCmaster, tek doğrultulu dişli döşeme örneği', url: 'http://www.vcmaster.com/documents/Templates-PDF-Files/VCmaster_US_Catalog.pdf',
    girdi: 'f’c = 4.000 psi, fy = 60.000 psi, diş 6, aralık 36, d = 18,25 inç; net açıklık 27,5 ve 27 ft; D = 130, L = 60 psf', hesap() {
      const a = ayar(4000, 60000), m = malzeme(a), psf = 0.04788026, k = { bw: 6 * IN / 10, e0: 30 * IN / 10, h: 19.5 * IN / 10, hf: 3.5 * IN / 10, bk: 30 * IN / 10, dol: 'yok', q: 60 * psf, g: 0 }, oz = asmolenEtki({ ...k, ln: 800, sol: 'kenar', sag: 'surekli' }, 'aci').G, kenar = asmolenEtki({ ...k, g: 130 * psf - oz, ln: 27.5 * 30.48, sol: 'kenar', sag: 'surekli' }, 'aci'), ic = asmolenEtki({ ...k, g: 130 * psf - oz, ln: 27 * 30.48, sol: 'surekli', sag: 'surekli' }, 'aci'), b = 6 * IN, A = M => asBul(As => mrT(m, As, b, b, 3.5 * IN, 18.25 * IN).Mr, M * KFT) / IN ** 2;
      return [['Çarpanlı yük', 'kip/ft', kenar.p / KIP * 0.3048, 0.756], ['Mu, dış mesnet', 'kip-ft', kenar.mes[0] / KFT, 23.8], ['Mu, kenar açıklık', 'kip-ft', kenar.ac / KFT, 40.8], ['Mu, iç mesnet', 'kip-ft', ic.mes[0] / KFT, 50.1], ['Mu, iç açıklık', 'kip-ft', ic.ac / KFT, 34.4], ['Donatı, kenar açıklık', 'inç²', A(40.8), 0.51], ['Donatı, ilk iç mesnet', 'inç²', A(56.1), 0.72], ['Donatı, iç mesnet', 'inç²', A(50.1), 0.65], ['Donatı, iç açıklık', 'inç²', A(34.4), 0.44]];
    }
  },
  {
    id: 'aci-istinat', kod: 'aci', ad: 'Konsol istinat duvarı, 15 ft, dişli', kaynak: 'StructurePoint, ACI 318-19', url: SP + 'DE-Cantilever-Retaining-Wall-ACI-19-spWall-v1050.pdf',
    girdi: 'f’c = 4.500 psi, fy = 60.000 psi; gövde 13,5 ft, 8/16 inç; temel 9,75 ft × 18 inç; γ = 120 pcf, φ = 30°, ek yük 400 psf', hesap() {
      const ft = 0.3048, k1 = KIP / ft, psf = 0.04788026, pcf = 0.1570875, w = { Hs: 13.5 * ft, tu: 8 / 12 * ft, ta: 16 / 12 * ft, h: 1.5 * ft, on: 3.75 * ft, arka: 14 / 3 * ft, yuz: 'arka', gc: 150 * pcf, gz: 120 * pcf, beta: 0, q: 400 * psf, dk: 1.25 * ft, dg: 4 / 3 * ft, dx: 3.75 * ft, Df: 3.5 * ft, gb: 120 * pcf, ona: true };
      const a = agirliklar(w), D = b => duvarDenge(w, a, { phi: 30, del: 0 }, b), r = D({}), rq = D({ q: 1 }), y = { G: 1.2, H: 1.6, Q: 1.6, q: 1.6 }, k = D(y), gv = govdeEtki(w, k, w.Hs), m = malzeme(ayar(4500, 60000)), d = 13.5 * IN, As = M => asBul(x => seritMr(m, x, 304.8, d).Mr, M * KFT) / IN ** 2, Rp = pasif({ ona: true, hy: 45.72 }, w, 30);
      const top = D({ G: 0.9, H: 1.6, Q: 1.6 });
      return [['Toplam ağırlık', 'kip/ft', a.W / k1, 13.49], ['Tutan moment', 'kip-ft/ft', r.MR / KIP, 81], ['Yatay itki, temel tabanında', 'kip/ft', r.V / k1, 6.49], ['Deviren moment', 'kip-ft/ft', r.MO / KIP, 37.46], ['Devrilme güvenliği', '', r.MR / r.MO, 2.16], ['En büyük taban basıncı', 'psf', r.t.qmax / psf, 2784], ['Taban basıncı, ek yük topuğun da üstünde', 'psf', rq.t.qmax / psf, 2710], ['Pasif direnç, üst 1,5 ft sayılmadan', 'kip/ft', Rp / k1, 1.9],
        ['Kayma direnci', 'kip/ft', (0.5 * r.N + Rp) / k1, 9.34, 'Kaynak ön ampatmanın altında 0,577, geri kalanında 0,5 alıyor; AzFire bütün tabanda tek katsayı (0,5) kullanır'], ['Mu, gövde dibi', 'kip-ft/ft', gv.M / KIP, 45.7], ['Donatı, gövde dibi', 'inç²/ft', As(45.7), 0.78], ['Vu, gövde dibi', 'kip/ft', gv.V / k1, 8.27, 'Kaynak ek yükün kesmesini 12,5 ft, dolgunun kesmesini 13,5 ft yükseklikle alıyor; AzFire ikisinde de 13,5 ft kullanır'],
        ['φVc, gövde', 'kip/ft', vcPlak(m, 0.9 * IN * IN, 304.8, d, lamS(d)) / KIP, 10.98, 'Kaynak gövdenin kendi ağırlığından gelen basıncın katkısını da sayıyor; AzFire bu küçük katkıyı saymaz'], ['Mu, ön ampatman', 'kip-ft/ft', onEtki(w, top).M / KIP, 24.3, 'Kaynak katsayısız dengeden bulduğu basıncı 1,6 ile çarpıyor; AzFire dengeyi katsayılı yüklerle (0,9D + 1,6H) yeniden kurar'], ['Mu, arka ampatman', 'kip-ft/ft', arkaEtki(w, a, k).M / KIP, 29.9, 'Kaynak topuk üstündeki dolgunun ağırlığını 1,6, zemin tepkisini 0,9 ile çarpıyor; AzFire bütün dengeyi 1,2D + 1,6L + 1,6H ile kurar']];
    }
  },
  {
    id: 'aci-istinat-nz', kod: 'aci', ad: 'Konsol istinat duvarı, Mononobe–Okabe', kaynak: 'Yeni Zelanda MBIE ve NZGS, Modül 6, Örnek 2', url: 'https://www.building.govt.nz/assets/Uploads/building-code-compliance/b-stability/b1-structure/geotechnical-guidelines/module6.pdf',
    girdi: 'Yeni Zelanda kılavuzu; deprem itkisinin bağıntısı aynıdır. Gövde 2,5 m × 20 cm, temel 1,85 × 0,25 m, φ = 30°, γ = 18 kN/m³, kh = 0,2', hesap() {
      const w = { Hs: 2.5, tu: 0.2, ta: 0.2, h: 0.25, on: 0.65, arka: 1, yuz: 'on', gc: 24.5, gz: 18, beta: 0, q: 4, dk: 0.2, dg: 0.2, dx: 1.65, Df: 0, gb: 18 }, a = agirliklar(w), th = depremAcisi(0.2), K = kAktif(30, { del: 30 }), Kt = kAktif(30, { del: 30, th }), s = { ...w, q: 5 }, d = duvarDenge(s, agirliklar(s), { phi: 30, del: 0 }, { H: 1.5, Q: 1.5 }), e = duvarDenge(w, a, { phi: 30, del: 0 }, { E: 1, kh: 0.2 });
      return [['Ka, δ = φ', '', K, 0.3], ['Deprem açısı θ', '°', th, 11.31], ['KAE, δ = φ', '', Kt, 0.471], ['KAE, δ = 0', '', e.Kt, 0.473], ['Dolgunun deprem itkisi', 'kN/m', Kt * 9 * 2.95 ** 2, 36.89], ['Ek yükün deprem itkisi', 'kN/m', Kt * 4 * 2.95, 5.558], ['Toplam ağırlık', 'kN/m', a.W, 69.806], ['Gövde dibi momenti, statik', 'kNm/m', govdeEtki(s, d, 2.5).M, 30.938],
        ['Gövde dibi momenti, deprem', 'kNm/m', govdeEtki(w, e, 2.5).M, 31.028, 'Kaynak bütün itkiyi yüksekliğin üçte birinde alıyor; AzFire depremden gelen parçayı yarı yüksekliğe koyar (TBDY 16.12.2.8, EN 1998-5)']];
    }
  },
  {
    id: 'aci-istinat-su', kod: 'aci', ad: 'Konsol istinat duvarı, arkasında üç su düzeyi', kaynak: 'Rischio, Water table in geotechnical design', url: 'https://rischio.io/blog/water-table-in-geotechnical-design/',
    girdi: 'Gövde 4,40 m × 40 cm, temel 3,80 × 0,60 m; φ′ = 32°, γ = 19, suya doygun 20 kN/m³, tanδ = 0,625; su yok, 2,50 m ve 5,00 m', hesap() {
      const f = (ad, ha, k) => { const w = { Hs: 4.4, tu: 0.4, ta: 0.4, h: 0.6, on: 0.6, arka: 2.8, yuz: 'on', gc: 24, gz: 19, beta: 0, q: 0, Df: 0, gb: 19, su: ha ? { ha, ho: 0, gd: 20 } : null }, d = duvarDenge(w, agirliklar(w), { phi: 32, del: 0 }, {}), v = [['Yatay kuvvet', 'kN/m', d.V], ['Kaldırma', 'kN/m', d.U], ['Düşey kuvvet', 'kN/m', d.N], ['Tutan moment', 'kNm/m', d.MR], ['Deviren moment', 'kNm/m', d.MO], ['Kayma güvenliği', '', d.N * 0.6249 / d.V], ['Dışmerkezlik', 'm', d.e]]; return v.map(([b, i, x], j) => [`${b}, ${ad}`, i, x, k[j]]).filter(s => s[3] != null); };
      return [...f('su yok', 0, [72.97, null, 331.04, 699.55, 121.62, 2.835, 0.154]), ...f('su 2,50 m', 2.5, [95.17, 46.6, 289.76, 712.32, 258.17, 1.903, 0.333]), ...f('su 5,00 m', 5, [161.76, 93.2, 250.17, 729.12, 505.7, 0.966, 1.007])];
    }
  },
  {
    id: 'aci-serit-yuk', kod: 'aci', ad: 'Şerit yükün altında düşey gerilme', kaynak: 'FHWA-NHI-06-088, Örnek 2-2 (Rischio’nun kapalı çözümüyle)', url: 'https://rischio.io/docs/examples/fhwa-nhi-06-088-2-2/',
    girdi: 'Genişlik 5 ft, yük 1000 psf; temelin ortasının altında 5, 10, 15 ve 20 ft derinlik', hesap() {
      const s = z => seritYuk(1000, 0, 5, 2.5, z), n = 'Kaynak bu değeri abaktan okuyor; kapalı çözüm de AzFire’ın bulduğu değeri verir';
      return [['5 ft derinlikte', 'psf', s(5), 550], ['10 ft derinlikte', 'psf', s(10), 306], ['15 ft derinlikte', 'psf', s(15), 208], ['20 ft derinlikte', 'psf', s(20), 158], ['10 ft derinlikte, abaktan', 'psf', s(10), 320, n], ['15 ft derinlikte, abaktan', 'psf', s(15), 200, n]];
    }
  },
  {
    id: 'aci-kazik', kod: 'aci', ad: 'Kazık başlığı, 8 kazık', kaynak: 'StructurePoint, Pile Cap Analysis and Design; Fanella Ex. 10.13 (ACI 318-14)', url: SP + 'Pile-Supported-Foundation-(Pile-Cap)-Analysis-Design-ACI318-14.pdf',
    girdi: 'fc = 4 ksi, fy = 60 ksi; kolon 22 × 22 in; başlık 8 ft 6 in × 7 ft 9 in × 33 in, d = 26 in; 8 kazık, çap 12 in; D = 425, L = 250 kip', hesap() {
      const m = malzeme(ayar(4000, 60000)), y = [[0, 31.5], [0, -31.5], [36, 31.5], [36, -31.5], [-36, 31.5], [-36, -31.5], [18, 0], [-18, 0]], Pu = 1.2 * 425 + 1.6 * 250, k = kazikYuk(y, Pu), d = 26, pay = u => disPay(u, 12), dis = (22 + d) / 2, bo = 4 * (22 + d), V = y.reduce((t, p, i) => t + k.R[i] * pay(Math.max(Math.abs(p[0]), Math.abs(p[1])) - dis), 0);
      const K = (e, f) => yanKazik(y, k.R, e, 11 + f, pay), cv = kazikCevre({ D: 12, a: d / 2, ax: 15, ay: 15 }), vc = (b, be, kn) => vcZimba(m, be, d * IN, b * IN, kn) * b * d * IN * IN / 1e3 / KIP, As = (M, b) => asBul(x => seritMr(m, x, b * IN, d * IN).Mr, M * KFT) / IN ** 2;
      const n = 'Kaynak kazık yükünün kesitte kalan payını 5 kip’e yuvarlıyor', Mx = yanKazik(y, k.R, 1, 11).M / 12, My = yanKazik(y, k.R, 0, 11).M / 12;
      return [['En büyük kazık yükü', 'kip', k.max, 114], ['Kolonda zımbalama Vu', 'kip', V, 684], ['Kolonda zımbalama φVc, λs = 1', 'kip', vc(bo, 1), 947], ['Kesme, kuzey–güney', 'kip', K(1, d).V, 15, n], ['Kesme, doğu–batı', 'kip', K(0, d).V, 96], ['Köşe kazığı, çevre', 'in', cv, 59.8], ['Köşe kazığı φVc, λs = 1', 'kip', vc(cv, 1, 'kose'), 295], ['Eğilme, kuzey–güney', 'kip·ft', Mx, 584.3], ['Eğilme, doğu–batı', 'kip·ft', My, 541.5], ['Donatı, kuzey–güney', 'in²', As(584.3, 102), 5.08], ['Donatı, doğu–batı', 'in²', As(541.5, 93), 4.71]];
    }
  },
  {
    id: 'aci-kazik-dort', kod: 'aci', ad: 'Dört kazıklı başlık, iki yönde moment', kaynak: 'R. R. Setiadi, Simplified Pile Caps Design (ACI 318)', url: 'https://ryanrakhmats.wordpress.com/wp-content/uploads/2021/07/simplified-pile-caps-design-with-strut-and-tie.pdf',
    girdi: '4 kazık, çap 800 mm, aralık 2400 mm; Pu = 9500 kN, Mx = 600, My = 350 kNm', hesap() {
      const k = kazikYuk(kazikYer({ nx: 2, ny: 2, sx: 2.4, sy: 2.4 }), 9500, 600, 350); return [['En büyük kazık yükü', 'kN', k.max, 2573], ['En küçük kazık yükü', 'kN', k.min, 2177]];
    }
  }
];
