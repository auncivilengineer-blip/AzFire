/* Üç boyutlu bina çözümünün yayımlanmış örnekleri. Yapı ornekler.js ile aynıdır; hesap uzun sürdüğü için sayfada iş parçacığında yapılır. */
import { binaCoz } from './tasiyici/analiz.js';
import { ornekPlan } from './tasiyici/ornekPlan.js';
import { ec8Coz, ec8Kuvvet, femaKuvvet } from './tasiyici/ornekKuvvet.js';
import { cqc } from './cozum/yapi.js';
import { varsayilan } from './sismik.js';

const DOS = 'Kaynakta döşemeler kabuk elemandır ve çerçeveyi sıkılaştırır; AzFire döşemenin eğilme rijitliğini katmaz', PER = 'Taban kesmesindeki fark periyottan geliyor', BOD = 'Bodrum perdeleri burada tam rijit, kaynakta rijit kirişle bağlı çubuklar', UP = 'Kaynakta U perde tek çubuktur; kabuk modelde kesme merkezi gövdenin dışına kayar';
export const ORNEK_BINA = [
  {
    id: 'bina-odtu-3b', kod: 'tr', agir: true, bina: true, ad: 'Üç boyutlu çözüm, 6 katlı çekirdek perdeli bina', kaynak: 'ODTÜ yüksek lisans tezi, İ. Asgarov (ETABS)', url: 'https://open.metu.edu.tr/bitstream/handle/11511/101202/THESIS%20PRINT%20v4.pdf',
    girdi: 'C30, TBDY Tablo 4.2 etkin kesit çarpanları, mafsallı taban; A15, ZC, SS = 1,124, S1 = 0,308', hesap() {
      const s = binaCoz({ ayar: { yonetmelik: 'tr', beton: 'C30', celik: 'B420C', suneklik: 'yuksek' }, bina: ornekPlan(), deprem: { ...varsayilan, SS: 1.124, S1: 0.308, SS3: 0.4, S13: 0.1, zemin: 'ZC', bks: 3, sistem: 'A15', aw: '' } });
      return [['Bina ağırlığı', 'kN', s.kutle.reduce((t, k) => t + k.w, 0), 17062], ['Periyot, X', 's', s.Tx, 0.829, DOS], ['Periyot, Y', 's', s.Ty, 0.547, DOS], ['Taban kesmesi, X', 'kN', s.dep.Vx, 1358, PER], ['Taban kesmesi, Y', 'kN', s.dep.Vy, 2059, PER]];
    }
  },
  {
    id: 'ec8-bina-3b', kod: 'ec', agir: true, ad: 'Üç boyutlu çözüm ve mod birleştirme, 6 katlı perdeli bina', kaynak: 'JRC raporu EUR 25204, Eurocode 8 (ETABS)', url: 'https://law.resource.org/pub/eu/eurocode/guidance/EC8_Seismic_Design_of_Buildings-Worked_examples.pdf',
    girdi: 'C25/30, kesitler yarı rijitlikte, kiriş tablaları EN 1992-1-1 5.3.2.1 ile; zemin B, ag = 0,25g, q = 3. İki bodrum modelde, kütlesi kaynaktaki gibi katılmadı; ν = 0', hesap() {
      const { M, N, km, mod, l, ro, a } = ec8Coz(), V = g => cqc(l.map(q => q[g] ** 2 * a(q.T)), ro), tepe = (g, o) => 1000 * cqc(l.map(q => q[g] * a(q.T) * (q.T / 2 / Math.PI) ** 2 * q.fi[3 * (N - 1) + o]), ro);
      const bir = o => { const f = new Float64Array(3 * N); f[3 * (N - 1) + o] = 1e6; return M.Y.ot(M.Y.anaCoz(f), N - 1); }, x = bir(0), y = bir(1), z = bir(2), ux = x[0] - x[2] ** 2 / z[2];
      return [['Kütle, bodrumsuz', 't', km.reduce((t, k) => t + k.m, 0), 2362], ['1. periyot, X', 's', mod[0].T, 0.92], ['2. periyot, Y', 's', mod[1].T, 0.68, BOD], ['3. periyot, burulma', 's', mod[2].T, 0.51], ['Etkin kütle oranı, X', '', mod[0].mx, 0.802], ['Etkin kütle oranı, Y', '', mod[1].my, 0.763], ['Etkin kütle oranı, burulma', '', mod[2].md, 0.752], ['Taban kesmesi, X', 'kN', V('Gx'), 2693], ['Taban kesmesi, Y', 'kN', V('Gy'), 3452], ['Tepe yerdeğiştirmesi de, X', 'mm', tepe('Gx', 0), 39, 'Kaynak değeri milimetreye yuvarlamış; kalan %1 perdenin kabuk modelinden geliyor'], ['Tepe yerdeğiştirmesi de, Y', 'mm', tepe('Gy', 1), 30, BOD], ['Burulma yarıçapı rX, tepe', 'm', Math.sqrt(y[1] / z[2]), 12.71], ['Burulma yarıçapı rY, tepe', 'm', Math.sqrt(ux / z[2]), 16.54], ['Dışmerkezlik e0Y, tepe', 'm', Math.abs(x[2] / z[2]), 0.93, UP]];
    }
  },
  {
    id: 'ec8-kuvvet-3b', kod: 'ec', agir: true, ad: 'Eleman kuvvetleri, 6 katlı perdeli bina', kaynak: 'JRC raporu EUR 25204, Şekil 2.5.7–2.5.9 (ETABS)', url: 'https://law.resource.org/pub/eu/eurocode/guidance/EC8_Seismic_Design_of_Buildings-Worked_examples.pdf',
    girdi: 'Aynı bina; mod birleştirme kuvvetleri, CQC. X yönünde B aksı ve N1 perdesi, Y yönünde W3 perdesi', hesap: ec8Kuvvet
  },
  {
    id: 'fema-kuvvet-3b', kod: 'aci', agir: true, ad: 'Eleman kuvvetleri, 12 katlı perdeli çerçeve, Berkeley', kaynak: 'FEMA 451, 6. bölüm (ETABS)', url: 'https://nehrpsearch.nist.gov/static/files/FEMA/PB2008108226.pdf',
    girdi: 'Hafif beton 4.000 psi, %50 rijit birleşim, kaynağın kat kütleleri ve deprem kuvvetleri. Kaynakta olmayan E, ACI 318 19.2.2.1 ile; guseli kirişin eşdeğer derinliği kaynağın kuralıyla hesaplandı. Çerçeveler, kat kesmesindeki payla karşılaştırıldı', hesap: femaKuvvet
  }
];
