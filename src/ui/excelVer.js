import { proje, hesap } from './depo.js';
import { planHazir } from './plan.js';
import { bildir } from './parcalar.jsx';
import { ver, dosyaAd } from '../cikti/dosya.js';
import { binaHazir } from './binaIs.js';
import { binaVar } from '../motor/tasiyici/veri.js';
export async function excelVer() {
  const bv = binaVar(proje().bina); if (!bv && !hesap().pozlar.some(p => p.top > 0)) return bildir('Aktarılacak donatı yok.');
  bildir('Excel hazırlanıyor…');
  try { const [p, b, m] = await Promise.all([planHazir(), bv ? binaHazir() : null, import('../cikti/excel.js')]), w = await m.excelKur(proje(), hesap(), p.sonuc, b && !b.hata?.length ? b : null);
    await ver(dosyaAd('.xlsx'), new Blob([await w.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); } catch (e) { console.error(e); bildir('Excel hazırlanamadı. Sayfayı yenileyip yeniden deneyin.'); }
}
