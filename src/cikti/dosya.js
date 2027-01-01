/* Dosya seçme ve verme. claude.ai sayfasında tarayıcı indirmesi kapalıdır; orada izinli köprü kullanılır. */
import { proje } from '../ui/depo.js';
import { bildir } from '../ui/parcalar.jsx';
export const GOMULU = (() => { try { return window.top !== window && !!window.claude; } catch { return true; } })();
const kopru = GOMULU ? Promise.race([Promise.resolve().then(() => window.claude?.use?.('downloads')).catch(() => null), new Promise(r => setTimeout(() => r(null), 15000))]) : null;
export const dosyaAd = u => (proje().ayar.proje || 'AzFire').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) + u;
export async function ver(ad, blob) {
  if (GOMULU) {
    const k = await kopru; if (!k) return bildir('Bu görünüm dosya kaydına izin vermiyor. AzFire’ı kendi sitesinden ya da AzFire.html dosyasından açın.');
    try { await k.save({ filename: ad, data: blob }); bildir(ad + ' kaydedildi.'); } catch (e) { if (e?.code !== 'declined') bildir('Dosya kaydedilemedi.'); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); bildir(ad + ' indirildi.');
}
export function dosyaSec(tur, f) { const d = document.createElement('input'); d.type = 'file'; d.accept = tur; d.style.display = 'none'; document.body.append(d); d.onchange = () => { const x = d.files[0]; d.remove(); if (x) f(x); }; d.oncancel = () => d.remove(); d.click(); }
