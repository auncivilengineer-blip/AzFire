/* Donatı öner, bütün seçenekleri deneyerek: önerinin denetimden geçtiği, ölçüye ve kuvvete dokunmadığı ve gerçekten hafif olduğu.
   Küçük seçenek kümelerinde bütün birleşimler tek tek denenir ve öneri en hafifiyle karşılaştırılır. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { oner, ONER_TIP, ONER_CAP, satirCeza } from '../src/motor/oner.js';
import { TIP, yeniG, hesapla, elemanPoz } from '../src/motor/eleman.js';
import { bos, ornek } from '../src/motor/proje.js';
import { pozHesap } from '../src/motor/cekirdek.js';
import { enAz, enCok, dayanim, sart } from '../src/motor/bicim.js';

const KOD = ['tr', 'aci', 'ec'], yap = (tip, k, g = {}) => { const ayar = bos(k).ayar; return [{ id: 'x', tip, ad: 'X', benzer: 1, g: { ...yeniG(tip, ayar), ...g } }, ayar]; };
const kg = (el, ayar) => { const h = hesapla(el, ayar, [el]); return h.hata ? Infinity : elemanPoz(el, h).reduce((t, p) => t + pozHesap(p, ayar).netKg, 0); };

/* Bütün birleşimler */
const carp = (...l) => l.reduce((r, s) => r.flatMap(x => s.map(y => [...x, y])), [[]]);
function enHafif(el, ayar, alan) { let en = Infinity, n = 0; for (const v of carp(...Object.values(alan))) { const e = { ...el, g: { ...el.g, ...Object.fromEntries(Object.keys(alan).map((k, i) => [k, v[i]])) } }; n++; const h = hesapla(e, ayar, [e]); if (h.hata || h.sonuc.uygunsuz) continue; en = Math.min(en, kg(e, ayar)); } return { en, n }; }
const ar = (a, b) => { const r = []; for (let x = a; x <= b; x += 5) r.push(x); return r; };
test('küçük kümelerde öneri, bütün birleşimlerin en hafifinden en çok %2 ağırdır', async () => {
  const D = [['temel', { cax: [12, 16, 20], sax: ar(10, 30), cay: [12, 16, 20], say: ar(10, 30) }, [12, 16, 20]], ['balkon', { cu: [8, 10, 14], su: ar(10, 30), cd: [8, 10], sd: ar(10, 30), ca: [8, 10], sa: ar(10, 30) }, [8, 10, 14]],
    ['merdiven', { ca: [8, 12], sa: ar(10, 30), cd: [8, 12], sd: ar(10, 30), cu: [8, 12], su: ar(10, 30) }, [8, 12]], ['bagkirisi', { nu: [2, 3, 4, 5, 6], na: [2, 3, 4, 5, 6], cb: [12, 16, 20], ce: [8, 12], s: ar(5, 30) }, [8, 12, 16, 20]]];
  for (const k of KOD) for (const [tip, alan, cap] of D) { const [el, ayar] = yap(tip, k), r = await oner(el, ayar, [el], { cap, adim: 5 }), { en, n } = enHafif(el, ayar, alan); assert.ok(isFinite(en) && r.sonra.sonuc.uygunsuz === 0 && r.sonra.kg <= en * 1.0201 + 1e-9, `${k} ${tip}: öneri ${r.sonra.kg.toFixed(1)}, ${n} birleşimin en hafifi ${en.toFixed(1)}`); }
});

test('kolon ve kirişte rastgele aranan binlerce donatıdan hafifi çıkmaz', async () => {
  let s = 7; const ras = l => l[Math.floor((s = s * 16807 % 2147483647) / 2147483647 * l.length)], cap = [12, 16, 20], et = [8, 10], a5 = ar(5, 20);
  for (const k of KOD) {
    for (const [tip, sec] of [['kolon', () => { const nx = ras([2, 3, 4, 5]), ny = ras([2, 3, 4, 5]), sc = ras(a5); return { nx, ny, cb: ras([16, 20]), ce: ras(et), cx: ras([0, 1, 2, 3].slice(0, nx - 1)), cy: ras([0, 1, 2, 3].slice(0, ny - 1)), sc, so: ras(a5), sj: ras(a5) }; }],
      ['kiris', () => ({ na: ras([2, 3, 4, 5]), ca: ras(cap), nia: ras([0, 1, 2]), cia: ras(cap), nu: ras([2, 3, 4]), cu: ras(cap), nis: ras([0, 1, 2, 3]), nid: ras([0, 1, 2, 3, 4]), ci: ras(cap), ce: ras(et), kol: ras(['2', '3', '4']), sc: ras(a5), so: ras(ar(10, 30)), ng: 0 })]]) {
      const [el, ayar] = yap(tip, k), r = await oner(el, ayar, [el], { cap: [...et, ...cap], adim: 5 }); let en = Infinity; for (let i = 0; i < 2500; i++) { const e = { ...el, g: { ...el.g, ...sec() } }, h = hesapla(e, ayar, [e]); if (!h.hata && !h.sonuc.uygunsuz) en = Math.min(en, kg(e, ayar)); }
      if (isFinite(en)) assert.ok(r.sonra.kg <= en * 1.0201, `${k} ${tip}: öneri ${r.sonra.kg.toFixed(1)}, rastgele ${en.toFixed(1)}`);
    }
  }
});

test('zayıf donatıdan başlayınca da sağlayan donatı bulunur; yetmeyen kesitte kalan maddeler söylenir', async () => {
  for (const k of KOD) {
    const [a, ayar] = yap('kiris', k, { na: 2, ca: 12, nu: 2, cu: 12, nis: 0, nid: 0, sc: 20 }), r = await oner(a, ayar, [a], {}); assert.ok(r.once.sonuc.uygunsuz > 3 && r.sonra.sonuc.uygunsuz === 0, k); assert.equal(r.kalan.length, 0);
    const [b] = yap('kiris', k, { Mac: 900 }), q = await oner(b, ayar, [b], {}); const acik = g => hesapla({ ...b, g }, ayar, [b]).liste.reduce((t, x) => t + satirCeza(x), 0); assert.ok(q.kalan.length > 0 && acik(q.g) < acik(b.g), k + ' yetmeyen kesit');
  }
});

test('çap ve aralık sınırına uyulur, durdurulabilir', async () => {
  const [el, ayar] = yap('doseme', 'tr'), r = await oner(el, ayar, [el], { cap: [10], adim: 5 }); for (const c of ['cax', 'cay', 'cux', 'cuy']) assert.equal(r.g[c], 10); for (const s of ['sax', 'say', 'sux', 'suy']) assert.equal(r.g[s] % 5, 0);
  await assert.rejects(oner(...yap('kolon', 'tr'), [], { iptal: () => true, nefes: async () => {} }), /iptal/); assert.equal(await oner({ id: 'd', tip: 'dugum', g: {} }, ayar, [], {}), null); assert.ok(ONER_CAP.every((c, i) => !i || c > ONER_CAP[i - 1]));
});
