import { proje, hesap } from './depo.js';
import { bildir } from './parcalar.jsx';
import { ver, dosyaAd } from '../cikti/dosya.js';
import { dxf } from '../cikti/dxf.js';
/* el verilirse yalnız o eleman, verilmezse bütün proje */
export async function dxfVer(el) {
  let b; try { b = dxf(proje(), hesap(), el && [el.id]); } catch (e) { console.error(e); return bildir('DXF hazırlanamadı.'); }
  if (!b) return bildir('Çizilecek eleman yok.');
  await ver(dosyaAd((el ? ' ' + el.ad.replace(/[\\/:*?"<>|]+/g, ' ') : '') + '.dxf'), new Blob([b], { type: 'image/vnd.dxf' }));
}
