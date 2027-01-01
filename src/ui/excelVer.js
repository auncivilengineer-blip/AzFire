import { proje, hesap } from './depo.js';
import { planHazir } from './plan.js';
import { bildir } from './parcalar.jsx';
import { ver, dosyaAd } from '../cikti/dosya.js';
export async function excelVer() {
  if (!hesap().pozlar.some(p => p.top > 0)) return bildir('Aktarılacak donatı yok.');
  bildir('Excel hazırlanıyor…');
  try { const [p, m] = await Promise.all([planHazir(), import('../cikti/excel.js')]), w = await m.excelKur(proje(), hesap(), p.sonuc);
    await ver(dosyaAd('.xlsx'), new Blob([await w.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); } catch (e) { console.error(e); bildir('Excel hazırlanamadı. Sayfayı yenileyip yeniden deneyin.'); }
}
