/* Elemanların donatısını topluca önerme: iş sırası ve sonuçların projeye işlenmesi. Ekrandan bağımsızdır */
import { ONER_TIP } from '../motor/oner.js';
/* İş parçacığından dönecek öz: yalnız veriler */
export const onerOz = r => ({ g: r.g, n: r.degisen.length, once: { kg: r.once.kg, d: r.once.sonuc.sonuc }, sonra: { kg: r.sonra.kg, d: r.sonra.sonuc.sonuc }, kalan: r.kalan.map(k => ({ ad: k.ad, madde: k.madde })), erken: !!r.erken });
/* Sıra: kirişlerin moment dayanımı kolon ve birleşim denetimine, perdenin taban kesiti üst katlarının kesme kuvvetine, kolonunki temele girer */
const ASAMA = { kiris: 0, doseme: 0, asmolen: 0, merdiven: 0, balkon: 0, kkonsol: 0, kolon: 1, perde: 1, kperde: 1 }, asama = e => ASAMA[e.tip] === 1 && e.tip !== 'kolon' && e.g.taban ? 2 : ASAMA[e.tip] ?? 3, AGIR = { kperde: 9, perde: 4, kolon: 3, kiris: 1 };
export const onerAsama = l => { const a = [[], [], [], []]; for (const e of l) if (ONER_TIP.has(e.tip)) a[asama(e)].push(e); return a.map(x => [...x].sort((p, q) => (AGIR[q.tip] || 0) - (AGIR[p.tip] || 0))); };
/* Bağlı elemanın yeni donatısı yüzünden denetimi artık sağlamayanlar: önce uygundu ya da bu öneriyle uygun olmuştu */
export const onerBozulan = (once, P, l, son) => l.filter(e => { const r = son.get(e.id); return ONER_TIP.has(e.tip) && P.H.get(e.id)?.sonuc.sonuc === 'uygunsuz' && (r ? !r.bozuldu && r.sonra.d !== 'uygunsuz' : once.H.get(e.id)?.sonuc.sonuc !== 'uygunsuz'); });
export const onerYaz = (D, m) => m.size ? { ...D, elemanlar: D.elemanlar.map(e => m.has(e.id) ? { ...e, g: m.get(e.id).g } : e) } : D;
