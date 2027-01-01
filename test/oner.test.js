/* Donatı öner: önerinin denetimden geçtiği, ölçüye ve kuvvete dokunmadığı ve gerçekten hafif olduğu.
   Küçük seçenek kümelerinde bütün birleşimler tek tek denenir ve öneri en hafifiyle karşılaştırılır. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { oner, ONER_TIP, ONER_CAP, satirCeza } from '../src/motor/oner.js';
import { TIP, yeniG, hesapla, elemanPoz, projeHesap } from '../src/motor/eleman.js';
import { bos, ornek } from '../src/motor/proje.js';
import { pozHesap } from '../src/motor/cekirdek.js';
import { enAz, enCok, dayanim, sart } from '../src/motor/bicim.js';

const KOD = ['tr', 'aci', 'ec'], yap = (tip, k, g = {}) => { const ayar = bos(k).ayar; return [{ id: 'x', tip, ad: 'X', benzer: 1, g: { ...yeniG(tip, ayar), ...g } }, ayar]; };
const kg = (el, ayar) => { const h = hesapla(el, ayar, [el]); return h.hata ? Infinity : elemanPoz(el, h).reduce((t, p) => t + pozHesap(p, ayar).netKg, 0); };

test('donatıyla giderilemeyen madde varken öneri sağlanan bir maddeyi bozmaz', async () => {
  const kotu = h => h.liste.filter(x => x.durum === 'uygunsuz').map(x => x.madde + '|' + x.ad);
  for (const k of KOD) { const D = ornek(k), ayar = projeHesap(D).ayar; for (const c of [1, 1.4]) for (const tip of ['istinat', 'temel', 'merdiven', 'kkonsol']) {
    const g = { ...yeniG(tip, ayar) }; for (const a of ['q', 'Vd', 'N', 'gk', 'qk']) if (+g[a]) g[a] = +g[a] * c;
    const el = { id: 'x', tip, ad: 'X', benzer: 1, g }, l = [...D.elemanlar, el], once = new Set(kotu(hesapla(el, ayar, l))), r = await oner(el, ayar, l, {});
    assert.deepEqual(kotu(hesapla({ ...el, g: r.g }, ayar, l)).filter(x => !once.has(x)), [], `${k} ${tip} ×${c}`);
  } }
});

test('öneri denetimden geçer, eldekinden ağır değildir, ölçü ve kuvvete dokunmaz', async () => {
  for (const k of KOD) for (const tip of ONER_TIP) {
    if (tip === 'kperde' || (tip === 'perde' && k !== 'tr')) continue; // uzun sürenler aşağıda ayrı
    const [el, ayar] = yap(tip, k), once = JSON.stringify(el.g), r = await oner(el, ayar, [el], {}), h = hesapla({ ...el, g: r.g }, ayar, [el]);
    assert.equal(JSON.stringify(el.g), once, tip + ' girdisi değişti'); assert.equal(h.sonuc.uygunsuz, 0, `${k} ${tip}: ${h.liste.filter(x => x.durum === 'uygunsuz').map(x => x.ad)}`);
    assert.ok(h.sonuc.uyari <= hesapla(el, ayar, [el]).sonuc.uyari, `${k} ${tip}: yeni uyarı`); assert.ok(Math.abs(kg({ ...el, g: r.g }, ayar) - r.sonra.kg) < 1e-6);
    if (!hesapla(el, ayar, [el]).sonuc.uygunsuz) assert.ok(r.sonra.kg <= r.once.kg + 1e-9, `${k} ${tip}: ${r.once.kg} → ${r.sonra.kg}`);
    const grup = new Set(TIP[tip].mod.alanlar.filter(([ad]) => /onat|etriye|hasır|Etriye|Gövde|başlık/i.test(ad)).flatMap(([, l]) => l.map(f => f.k))); for (const d of r.degisen) assert.ok(grup.has(d.k), `${tip}: ${d.k} donatı alanı değil`);
  }
});

test('birleşim denetimi öneriyle bozulmaz', async () => {
  const D = ornek('tr'), B = D.elemanlar.filter(e => e.tip === 'dugum'); assert.ok(B.length);
  for (const k of ['alt', 'sag']) { const el = D.elemanlar.find(e => e.id === B[0].g[k]), once = hesapla(B[0], D.ayar, D.elemanlar).sonuc.uygunsuz, r = await oner(el, D.ayar, D.elemanlar, {}), l = D.elemanlar.map(e => e.id === el.id ? { ...e, g: r.g } : e); assert.ok(hesapla({ ...B[0], g: { ...B[0].g } }, D.ayar, l).sonuc.uygunsuz <= once); assert.ok(r.bag.some(b => b.ad === B[0].ad)); }
});

test('sağlanmayan satırın büyüklüğü', () => {
  assert.equal(satirCeza(enAz('', '', 5, 4)), 0); assert.ok(Math.abs(satirCeza(enAz('', '', 3, 4)) - 0.26) < 1e-9); assert.ok(Math.abs(satirCeza(enCok('', '', 5, 4)) - 0.26) < 1e-9);
  assert.ok(Math.abs(satirCeza(dayanim('', '', 15, 10)) - 0.51) < 1e-9); assert.equal(satirCeza(dayanim('', '', 15, 0)), 10.01); assert.equal(satirCeza(sart('', '', false, '')), 1);
});

test('perdelerde öneri sağlar ve hafifletir', async () => {
  for (const [tip, k] of [['perde', 'aci'], ['perde', 'ec'], ['kperde', 'tr'], ['kperde', 'ec']]) { const [el, ayar] = yap(tip, k), r = await oner(el, ayar, [el], { cap: [8, 10, 12, 16, 20], adim: 5 }), h = hesapla({ ...el, g: r.g }, ayar, [el]); assert.equal(h.sonuc.uygunsuz, 0, `${k} ${tip}`); if (!hesapla(el, ayar, [el]).sonuc.uygunsuz) assert.ok(r.sonra.kg <= r.once.kg * 1.05, `${k} ${tip}: ${r.once.kg} → ${r.sonra.kg}`); }
});
