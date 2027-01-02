/* Üç boyutlu bina: plan, yük dağılımı, deprem ve rüzgâr, düzensizlikler, elemanlara aktarma */
import test from 'node:test';
import { tablaYani } from '../src/motor/tasiyici/analiz.js';
import assert from 'node:assert/strict';
import { bos, yukle } from '../src/motor/proje.js';
import { bina as ornekBina } from '../src/motor/bina.js';
import { binaBos, binaKopya, denetleBina, gruplar } from '../src/motor/tasiyici/veri.js';
import { hazirKur, sistemUydur, KURULUS } from '../src/motor/tasiyici/kur.js';
import { geometri, dosemeBul } from '../src/motor/tasiyici/geometri.js';
import { katPlan } from '../src/motor/tasiyici/duzensiz.js';
import { binaCoz, oku } from '../src/motor/tasiyici/analiz.js';
import { aktarimHazirla, aktar, kolluKesit, kombinasyonlar, boyutFark } from '../src/motor/tasiyici/aktar.js';
import { yeniG, hesapla } from '../src/motor/eleman.js';

const yak = (a, b, t = 1e-6, ad = '') => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${ad} ${a} ≠ ${b}`);
const DEP = { SS: 1, S1: 0.3, SS3: 0.4, S13: 0.1, zemin: 'ZC', bks: 3, bys: 6, sistem: 'A11' };
const proje = (o, dep = {}, ayar = {}) => { const D = bos(); Object.assign(D.ayar, ayar); D.bina = hazirKur({ ...KURULUS, ...o }, ayar.yonetmelik || 'tr'); Object.assign(D.deprem, DEP, dep); return D; };
const satir = (s, ad) => s.satir.filter(r => r.ad.startsWith(ad));
const cerceve = (o = {}) => { const B = binaBos(); B.kat.push({ ad: 'Zemin', h: 4, gd: 'Z', gk: 'Z', gs: 'Z', cati: false }); B.poz.push({ ad: 'S1', tip: 'kolon', b: 40, h: 40, g: 0, q: 0, yon: 'iki' }, { ad: 'K1', tip: 'kiris', b: 30, h: 60, g: 0, q: 0, yon: 'iki' }, { ad: 'D1', tip: 'doseme', b: 0, h: 16, g: 1, q: 2, yon: o.yon || 'iki' }); let no = 0;
  for (const [x, y] of [[0, 0], [6, 0], [0, 4], [6, 4]]) B.kolon.push({ no: ++no, p: 'S1', x, y, don: false, kx: 0, ky: 0, a: 0, u: 0 }); for (const [x1, y1, x2, y2] of [[0, 0, 6, 0], [0, 4, 6, 4], [0, 0, 0, 4], [6, 0, 6, 4]]) B.kiris.push({ no: ++no, p: 'K1', x1, y1, x2, y2, m1: !!o.m, m2: !!o.m, a: 0, u: 0 }); B.doseme.push({ no: ++no, p: 'D1', x1: 0, y1: 0, x2: 6, y2: 4, a: 0, u: 0 }); Object.assign(B.ayar, o.ayar || {}); return B; };
const coz = (B, dep = {}, ayar = {}) => { const D = bos(); Object.assign(D.ayar, ayar); D.bina = B; Object.assign(D.deprem, DEP, dep); const s = binaCoz(D); assert.deepEqual(s.hata, []); return [s, D]; };

test('hızlı kurulum: bütün akslarda kolon, kiriş, döşeme; aynı konumdakiler aynı poz', () => {
  const B = hazirKur({ ...KURULUS }); assert.equal(B.kolon.length, 16); assert.equal(B.kiris.length, 24); assert.equal(B.doseme.length, 9); assert.equal(geometri(B).hata.length + geometri(B).uyari.length, 0);
  assert.equal(new Set(B.kolon.map(c => c.p)).size, 4); assert.equal(B.kolon.filter(c => c.p === 'S1').length, 4); assert.equal(dosemeBul(B, 0).alan.length, 9);
  const P = hazirKur({ ...KURULUS, perde: 'kenar' }); assert.equal(P.perde.length, 4); assert.equal(P.kolon.length, 8); assert.equal(P.kiris.length, 20); assert.deepEqual(geometri(P).hata, []);
  const g = gruplar(B).filter(q => q.tip === 'kolon' && q.p === 'S1'); assert.deepEqual(g.map(q => [q.ad, q.uyeler.length]), [['S1-Z', 4], ['S1-1', 4], ['S1-2', 4], ['S1-3', 4]]);
});

test('geometri uyarıları', () => {
  const B = hazirKur({ ...KURULUS, ax: '5', ay: '5', kat: 2 }); let C = binaKopya(B); C.kolon.pop(); assert.ok(geometri(C).uyari.some(u => /kolon unutulmuş/.test(u)));
  C = binaKopya(B); C.kolon.push({ ...C.kolon[0], no: 99 }); assert.ok(geometri(C).hata.some(u => /ikinci kolon/.test(u)));
  C = binaKopya(B); C.kolon[0].a = 1; assert.ok(!geometri(C).hata.length, 'kolon kiriş ucuna oturur'); C = binaKopya(B); C.kolon.push({ ...C.kolon[0], no: 99, x: 2.5, y: 2.5, a: 1 }); assert.ok(geometri(C).hata.some(u => /altında taşıyıcı eleman yok/.test(u)));
  C = binaKopya(B); C.poz = C.poz.filter(p => p.tip !== 'kiris'); assert.ok(geometri(C).hata.some(u => /poz tanımı yok/.test(u)));
  C = binaKopya(B); C.kiris.push({ ...C.kiris[0], no: 99, x1: 0, y1: 2.5, x2: 5, y2: 2.5 }); assert.deepEqual(geometri(C).hata, []); const k = geometri(C).kat[0].kirisler.find(o => o.r.no === 99); assert.ok(k.m.every(m => m.tur === 'kiris'));
  assert.ok(binaCoz({ ...bos(), bina: binaBos() }).hata.length);
});

test('döşeme yükü: 45° kuralı, tek doğrultu, iki ucu mafsallı kirişte kapalı çözüm', () => {
  const [s] = coz(cerceve({ m: true })), q = 16 / 100 * 25 + 1, w = 0.3 * 0.6 * 25, M = (ad, h) => { const k = s.Dz.kiris.find(k => s.B.kiris.find(e => e.no === k.no) === s.B.kiris[ad]); return oku.kiris(s.hal[h].v, k).reduce((a, p) => Math.max(a, p.M), 0); };
  // Kısa kiriş: üçgen yük, tepe q·2; uzun kiriş: trapez yük
  yak(M(2, 'G'), w * 16 / 8 + q * 2 * 16 / 12, 2e-3); yak(M(2, 'Q'), 2 * 2 * 16 / 12, 2e-3); yak(M(0, 'Q'), 2 * 2 * (3 * 36 - 4 * 4) / 24, 2e-3);
  const top = s.W.reduce((t, k) => t + k.Q, 0); yak(top, 48); yak(s.denge.Q.R, 48, 1e-6); yak(s.denge.G.R, 24 * q + 20 * w + 4 * 0.16 * 4 * 25, 1e-6);
  const [t] = coz(cerceve({ m: true, yon: 'y' })), K = t.Dz.kiris.map(k => oku.kiris(t.hal.Q.v, k).reduce((a, p) => Math.max(a, p.M), 0)); yak(Math.max(...K), 2 * 2 * 36 / 8, 2e-3); yak(Math.min(...K), 0, 1e-6);
  yak(s.kutle[0].w, 24 * q + 20 * w + 2 * 0.16 * 4 * 25 + 0.3 * 48, 1e-6); yak(s.kutle[0].xm, 3); yak(s.kutle[0].ym, 2);
});

test('rüzgâr: kat kuvveti, kolon kesmelerinin toplamı, mafsallı çerçevede kolon momenti', () => {
  const [s] = coz(cerceve({ ayar: { ruz: 'elle', rx: 1.2, ry: 1.2, taban: 'mafsal' } })), F = 1.2 * 2 * 4.4, k = s.Dz.kolon.map(q => oku.kolon(s.hal.Wx.v, q)); yak(s.ruz.x[0], F);
  yak(k.reduce((t, q) => t + q.a.Vb, 0), F, 1e-6); for (const q of k) { yak(q.a.Vb, F / 4, 1e-6); yak(q.a.Mb, 0, 1e-6); }
  // Devrilme: kolon eksenel kuvvetleri F·h / açıklık
  yak(Math.abs(k[0].a.N) + Math.abs(k[2].a.N), F * 4 / 6, 1e-3); yak(k.reduce((t, q) => t + q.a.N, 0), 0, 1e-6);
  const [t] = (() => { const B = hazirKur({ ...KURULUS }); B.ayar.ruz = 'ts498'; return coz(B); })(), b = 15.4; yak(t.ruz.x[0], 1.2 * 0.5 * 3.25 * b, 1e-6); yak(t.ruz.x[2], 1.2 * 0.8 * 3 * b, 1e-6); yak(t.ruz.x[3], 1.2 * 0.8 * 1.5 * b, 1e-6); yak(t.ruz.x[1], 1.2 * b * 0.5 * 3, 1e-6);
});

const OR = (() => { const D = ornekBina(); return [D, binaCoz(D)]; })();
test('altı katlı örnek bina: denge, periyot, taban kesme kuvveti, burulma', () => {
  const [D, s] = OR; assert.deepEqual(s.hata, []); for (const t of ['G', 'Q', 'S']) yak(s.denge[t].R, s.denge[t].Wm, 1e-6, t);
  // Ayrı yazılmış bir çözücünün (Python, kabuk perdeli) aynı model için değerleri: 0,916 ve 0,627 s
  yak(s.Tx, 0.9162, 2e-3); yak(s.Ty, 0.6267, 2e-3); yak(s.dep.Vx, 1301.3, 1e-3); yak(s.dep.Vy, 1813, 1e-3); yak(s.kutle.reduce((t, k) => t + k.w, 0), 17236, 1e-3);
  // Deprem yükü altında düşey elemanların taban kesmeleri kat kuvvetlerinin toplamıdır
  for (const [h, V] of [['Ex+', s.dep.Vx], ['Ey-', s.dep.Vy]]) { const v = s.hal[h].v, [i, a, b] = h[1] === 'x' ? [1, 'Vb', 'Vx'] : [-1, 'Va', 'Vy']; yak(i * s.Dz.kolon.filter(q => !q.k).reduce((t, q) => t + oku.kolon(v, q).a[a], 0) - s.Dz.grup.filter(q => !q.k).reduce((t, q) => t + oku.grup(v, q).a[b], 0), V, 1e-6, h); }
  { const m = Math.max(...s.dep.eta.y); assert.ok(m > 1.25 && m < 1.3, `ηbi = ${m}`); } assert.ok(s.dep.eta.x.every(e => e < 1.1)); assert.ok(satir(s, 'Yanal ötelenme').every(r => /önlenmiş sayıldı/.test(r.metin))); assert.equal(D.bina.ayar.taban, 'mafsal');
  yak(s.mod.reduce((t, m) => t + m.mx, 0), 1, 1e-6); yak(s.mod.reduce((t, m) => t + m.my, 0), 1, 1e-6);
});

test('perdeye dik saplanan kiriş: uç momenti ayrı yazılmış çözücüyle aynı, ağ sıklığından bağımsız', () => {
  // Beklenen: Python ile yazılmış kabuk çözümü, 12,5 cm ağ, kirişin 25×50 cm kesiti rijit alan. Tek düğüme verilen moment ağa göre 23–32 kNm arasında değişirdi
  const kos = ag => { const D = proje({ ax: '5 6 5', ay: '5 5 4', kat: 6, perde: 'kenar', kb: 50, kh: 50, bh: 50, tp: 25 }); for (const p of D.bina.poz) if (p.tip === 'kiris') p.g = 3.5; D.bina.ayar.ag = ag; const s = binaCoz(D); assert.deepEqual(s.hata, []); return (x, y, ad = 'G') => { const b = s.B.kiris.find(b => b.x1 === x && b.y1 === y && (x ? b.x2 === x : b.y2 === y)), l = oku.kiris(s.hal[ad].v, s.Dz.kiris.find(q => q.k === 2 && q.no === b.no)); return [l[0].M, l.at(-1).M, l[0].V]; }; };
  const f = kos(0.5); [-43.5, -28.75, 50.36].forEach((v, i) => yak(f(0, 5)[i], v, 0.006)); [-45.79, -24.97, 51.67].forEach((v, i) => yak(f(5, 0)[i], v, 0.006)); for (const a of [1, 0.25]) kos(a)(0, 5).forEach((v, i) => yak(v, f(0, 5)[i], 0.02, `ağ ${a}`));
});

test('perdeye eğik saplanan kiriş: momentin perde düzlemindeki bileşeni de aktarılır', () => {
  // 45° kiriş, öteki ucu mafsallı: perde ucunda ankastre kirişe yakın moment (w·L²/8). Perde düzleminde aktarılmasaydı yarısı kalırdı
  const B = binaBos(); B.kat.push({ ad: 'Zemin', h: 3, gd: 'Z', gk: 'Z', gs: 'Z', cati: false }); B.poz.push({ ad: 'P', tip: 'perde', b: 30, h: 0, g: 0, q: 0, yon: 'iki' }, { ad: 'S', tip: 'kolon', b: 40, h: 40, g: 0, q: 0, yon: 'iki' }, { ad: 'K', tip: 'kiris', b: 25, h: 40, g: 10, q: 0, yon: 'iki' });
  B.perde.push({ no: 1, p: 'P', x1: 0, y1: 0, x2: 3, y2: 0, a: 0, u: 0 }, { no: 2, p: 'P', x1: 3, y1: 0, x2: 3, y2: -3, a: 0, u: 0 }); B.kolon.push({ no: 3, p: 'S', x: 6, y: 3, don: false, kx: 0, ky: 0, a: 0, u: 0 }); B.kiris.push({ no: 4, p: 'K', x1: 3, y1: 0, x2: 6, y2: 3, m1: false, m2: true, a: 0, u: 0 });
  const D = bos(); D.bina = B; Object.assign(D.deprem, DEP); const s = binaCoz(D); assert.deepEqual(s.hata, []); const q = s.Dz.kiris[0], L = Math.hypot(3, 3), w = 10 + 0.25 * 0.4 * B.ayar.gama, l = oku.kiris(s.hal.G.v, q), M0 = l[0].M - l[0].V * l[0].s - w * l[0].s ** 2 / 2; assert.ok(M0 < -0.9 * w * L * L / 8 && M0 > -w * L * L / 8 * 1.01, `${M0} / ${w * L * L / 8}`);
});

test('mod birleştirme: kütle katkısı, eşdeğer yüke ölçekleme', () => {
  const D = ornekBina(); D.bina.ayar.yontem = 'modal'; const s = binaCoz(D); assert.deepEqual(s.hata, []); assert.ok(s.dep.modal); assert.ok(satir(s, 'Etkin kütle').length === 2 && satir(s, 'Etkin kütle').every(r => r.durum === 'uygun'));
  for (const y of ['x', 'y']) { assert.ok(s.dep.beta[y] >= 1); assert.ok(s.dep.Vmod[y] * s.dep.beta[y] >= s.dep.gammaE * s.dep['V' + y] - 1e-6); assert.ok(s.dep.Vmod[y] < s.dep['V' + y] * 1.05); } yak(s.dep.Vmod.x, 1275, 5e-3); yak(s.dep.Vmod.y, 1732, 5e-3);
});

test('burulma: tek yanda perde ek dışmerkezliği büyütür, aynı binada simetrik yerleşim büyütmez', () => {
  const D = proje({ perde: 'kenar' }, { sistem: 'A15' }); const s0 = binaCoz(D); assert.ok(s0.dep.eta.x.every(e => e < 1.2)); D.bina.perde = D.bina.perde.filter(w => !(w.y1 === w.y2 && w.y1 === 15)); D.bina.kiris.push({ ...D.bina.kiris[0], no: 900, x1: 5, x2: 10, y1: 15, y2: 15 });
  for (const x of [5, 10]) D.bina.kolon.push({ ...D.bina.kolon[0], no: 901 + x, x, y: 15 }); const s = binaCoz(D); assert.deepEqual(s.hata, []); const m = Math.max(...s.dep.eta.x); assert.ok(m > 1.2, `η = ${m}`); yak(Math.max(...s.dep.Dbx), (m / 1.2) ** 2, 1e-9); assert.ok(s.dep.liste.some(r => /A1|ηbi/.test(r.ad + r.hesap)));
});

test('düzensizlik satırları: boşluk, çıkıntı, zayıf kat, kirişe oturan kolon', () => {
  let D = proje({ ax: '5 5 5', ay: '5 5 5' }); D.bina.doseme = D.bina.doseme.filter(d => d.x1 === 0 || d.y1 === 0 || d.y1 === 10 && d.x1 === 10); let p = katPlan(D.bina, 0); yak(p.bos, 3 / 9); assert.equal(p.girinti.length, 0);
  D.bina.doseme.pop(); let s = binaCoz(D); assert.equal(satir(s, 'A2 döşeme boşluğu')[0].durum, 'uyari');
  // L plan: sağ üst 2 × 2 göz yok
  D = proje({}); const B = D.bina, ic = (x, y) => x > 5.1 && y > 5.1; B.doseme = B.doseme.filter(d => !ic(d.x2, d.y2)); B.kolon = B.kolon.filter(c => !ic(c.x, c.y)); B.kiris = B.kiris.filter(k => !ic((k.x1 + k.x2) / 2, (k.y1 + k.y2) / 2)); p = katPlan(B, 0); assert.equal(p.girinti.length, 1); yak(p.girinti[0].x, 2 / 3); yak(p.girinti[0].y, 2 / 3); s = binaCoz(D); assert.deepEqual(s.hata, []); const a3 = satir(s, 'A3')[0]; assert.equal(a3.durum, 'uyari'); assert.match(a3.metin, /%66,7/); assert.match(a3.metin, /yeterli değildir/);
  // Zemin katta küçük kolon: ηci = 0,64 → R 1,25·ηci ile çarpılır
  D = proje({ kb: 50, kh: 50 }); D.bina.poz.push(...D.bina.poz.filter(q => q.tip === 'kolon').map(q => ({ ...q, ad: q.ad + '-Z', b: 40, h: 40 }))); s = binaCoz(D); const b1 = satir(s, 'B1 zayıf kat'); assert.equal(b1.length, 2); assert.match(b1[0].metin, /0,64/); const R0 = binaCoz(proje({ kb: 50, kh: 50 })).dep.R.x; yak(s.dep.R.x, R0 * 0.8, 1e-6);
  // Kiriş ortasına oturan kolon
  D = proje({ ax: '8', ay: '5' }); D.bina.kolon.push({ ...D.bina.kolon[0], no: 900, x: 4, y: 0, a: 2 }); s = binaCoz(D); assert.deepEqual(s.hata, []); assert.ok(satir(s, 'B3 kirişe oturan kolon').length);
});

test('üç yönetmelik ve iki yöntem: çözüm, aktarma, eleman hesabı', () => {
  const ek = { aci: { sistem: 'A11' }, ec: {} }; for (const y of ['tr', 'aci', 'ec']) for (const yon of ['esdeger', 'modal']) {
    const D = proje({ kat: 3, perde: 'kenar' }, { sistem: 'A13', ...ek[y] }, { yonetmelik: y }); D.bina.ayar.yontem = yon; const s = binaCoz(D), ad = `${y} ${yon}`; assert.deepEqual(s.hata, [], ad); assert.ok(!s.dep.hata, `${ad} ${s.dep.hata}`); const H = aktarimHazirla(D, s), n = D.elemanlar.length, id = aktar(D, s, H.liste.filter(q => q.sec), yeniG); assert.equal(D.elemanlar.length, n + id.length);
    for (const e of D.elemanlar) { const r = hesapla(e, D.ayar, D.elemanlar); assert.ok(r.liste.length && r.liste.every(q => q.durum), `${ad} ${e.ad}`); assert.ok(!r.liste.some(q => /NaN|undefined|Infinity/.test(JSON.stringify([q.deger, q.sinir, q.hesap, q.metin]))), `${ad} ${e.ad}`); }
    assert.equal(D.deprem.katlar.length, 3); assert.ok(D.deprem.Tp > 0);
  }
});

test('aktarma: adlar, ikinci aktarmada aynı elemanlar, donatı korunur, seçilen satırlar yeter', () => {
  const [D0, s] = OR, D = binaKopya(D0), L = aktarimHazirla(D, s).liste, n = D.elemanlar.length, k = D.elemanlar.find(e => e.tip === 'kolon'), don = JSON.stringify([k.g.nx, k.g.ny, k.g.phiL]), sec = L.filter(q => q.sec); assert.ok(sec.every(q => q.el || q.tip === 'dugum' || q.tip === 'kperde'), sec.filter(q => !q.el).map(q => q.ad).join()); aktar(D, s, sec, yeniG); const m = D.elemanlar.length; assert.equal(JSON.stringify([k.g.nx, k.g.ny, k.g.phiL]), don); assert.ok(m >= n);
  aktar(D, s, aktarimHazirla(D, s).liste.filter(q => q.sec), yeniG); assert.equal(D.elemanlar.length, m); for (const q of aktarimHazirla(D, s).liste.filter(q => q.sec)) { assert.ok(q.el, q.ad); assert.deepEqual(boyutFark(q, D.elemanlar.find(e => e.id === q.el)), [], q.ad); }
  const E = binaKopya(D0), F = binaKopya(D0), a = aktarimHazirla(E, s), b = aktarimHazirla(F, s, { hepsi: true }); assert.ok(a.sayac.sec < a.sayac.top / 20); const kl = q => q.tip === 'kolon' && /S[14]-/.test(q.ad); aktar(E, s, a.liste.filter(kl), yeniG); aktar(F, s, b.liste.filter(kl), yeniG);
  for (const q of a.liste.filter(kl)) { const [x, y] = [E, F].map(P => hesapla(P.elemanlar.find(e => e.id === q.el), P.ayar, P.elemanlar)); assert.deepEqual(x.liste.map(r => r.durum), y.liste.map(r => r.durum), q.ad); const mx = l => Math.max(0, ...l.liste.map(r => r.oran || 0)); yak(mx(x), mx(y), 0.005, q.ad); }
});

test('birleşimler: 0,3 kuralı, işaretler, düşey deprem payı', () => {
  const [D, s] = OR, K = kombinasyonlar(D, s), E = K.filter(b => b.E); assert.ok(K.some(b => !b.E)); assert.ok(E.length >= 2 * 2 * 2 * 2 * 2); assert.ok(E.every(b => b.d.some(q => q[0] === s.hal['G*'].v))); assert.ok(K.filter(b => !b.E).every(b => b.d.some(q => q[0] === s.hal.G.v)));
  const c = E.map(b => b.d.filter(q => [s.hal['Ex+'].v, s.hal['Ex-'].v].includes(q[0])).map(q => Math.abs(q[1]))[0]).filter(x => x !== undefined); assert.deepEqual([...new Set(c.map(x => x.toFixed(2)))].sort(), ['0.30', '1.00']);
});

test('kollu perde: L, T, U, I ve kutu tanınır, kuvvet kesit merkezinde', () => {
  const kur = l => { const B = binaBos(); B.kat.push({ ad: 'Z', h: 3, gd: '', gk: '', gs: '', cati: false }); B.poz.push({ ad: 'P1', tip: 'perde', b: 25, h: 0, g: 0, q: 0, yon: 'iki' }); l.forEach(([x1, y1, x2, y2], i) => B.perde.push({ no: i + 1, p: 'P1', x1, y1, x2, y2, m1: false, m2: false, a: 0, u: 0 })); const G = geometri(B); assert.deepEqual(G.hata, []); return kolluKesit(G.kat[0].Pk); };
  const o = (l, sekil, Lg, Lk) => { const k = kur(l); assert.ok(k, sekil); assert.equal(k.sekil, sekil); yak(k.Lg, Lg, 1e-3, sekil); yak(k.Lk, Lk, 1e-3, sekil); yak(k.ex[0] * k.ey[1] - k.ex[1] * k.ey[0], 1, 1e-6, sekil); };
  o([[0, 0, 4, 0], [0, 0, 0, 3]], 'L', 412.5, 312.5); o([[0, 0, 0, 3], [-2, 0, 2, 0]], 'T', 312.5, 400); o([[0, 0, 4, 0], [0, 0, 0, 2], [4, 0, 4, 2]], 'U', 425, 212.5); o([[0, 0, 4, 0], [0, -1, 0, 1], [4, -1, 4, 1]], 'I', 425, 200); o([[0, 0, 4, 0], [0, 3, 4, 3], [0, 0, 0, 3], [4, 0, 4, 3]], 'kutu', 425, 325); assert.equal(kur([[0, 0, 4, 0], [0, 0, 3, 3]]), null);
});

test('dosya: bina kaydedilir, geri okunur, bozuk seçimler düzelir', () => {
  const D = proje({ kat: 2 }), E = yukle(JSON.parse(JSON.stringify(D))); assert.deepEqual(E.bina, D.bina); const B = binaKopya(D.bina); B.ayar.taban = 'x'; B.kolon[1].no = B.kolon[0].no; B.kolon[2].u = 99; denetleBina(B); assert.equal(B.ayar.taban, 'ankastre'); assert.notEqual(B.kolon[1].no, B.kolon[0].no); assert.equal(B.kolon[2].u, 1);
  const e = JSON.parse(JSON.stringify(D)); delete e.bina; assert.equal(yukle(e).bina.kat.length, 0);
});

test('perdesiz binada perdeli sistem, perdeli binada çerçeve sistemi uygun sayılmaz', () => {
  const bak = (o, dep, ayar) => { const D = proje(o, dep, ayar), s = binaCoz(D); assert.deepEqual(s.hata, []); return satir(s, 'Taşıyıcı sistem').map(r => [r.ad.slice(-6), r.durum]); };
  assert.deepEqual(bak({}, { sistem: 'A15' }), [['X yönü', 'uygunsuz'], ['Y yönü', 'uygunsuz']]); assert.deepEqual(bak({}, { sistem: 'A11' }), []);
  assert.deepEqual(bak({ perde: 'kenar' }, { sistem: 'A11' }), [['X yönü', 'uygunsuz'], ['Y yönü', 'uygunsuz']]); assert.deepEqual(bak({ perde: 'kenar' }, { sistem: 'A15' }), []);
  assert.deepEqual(bak({ ay: '5 5', perde: 'kenar' }, { sistem: 'A15', sistemY: 'A11' }), []); assert.equal(bak({}, { uSis: 'D3' }, { yonetmelik: 'aci', suneklik: 'yuksek' }).length, 2); assert.equal(bak({}, { eSis: 'P1' }, { yonetmelik: 'ec', suneklik: 'sinirli' }).length, 2);
});
test('hazır kuruluşta taşıyıcı sistem plandaki perdelere uyar', () => {
  const u = (o, d, kod, sn) => sistemUydur(hazirKur({ ...KURULUS, ...o }, kod), d, { suneklik: sn }, kod);
  assert.deepEqual(u({}, { sistem: 'A15' }, 'tr', 'yuksek'), { sistem: 'A11', sistemY: '' }); assert.deepEqual(u({ perde: 'kenar' }, { sistem: 'A15' }, 'tr', 'yuksek'), {}); assert.deepEqual(u({ perde: 'kenar' }, { sistem: 'A14', sistemY: '' }, 'tr', 'yuksek'), {});
  assert.deepEqual(u({ ay: '5 5', perde: 'kenar' }, { sistem: 'A15' }, 'tr', 'sinirli'), { sistem: 'A15', sistemY: 'A31' }); assert.deepEqual(u({}, { uSis: 'D3' }, 'aci', 'yuksek'), { uSis: 'C5' }); assert.deepEqual(u({ kat: 1 }, { eSis: 'P1' }, 'ec', 'sinirli'), { eSis: 'C1' });
});
test('mod birleştirmede her yön kendi taşıyıcı sisteminin katsayısını kullanır', () => {
  const V = sistemY => { const D = proje({ ay: '5 5', perde: 'kenar' }, { sistem: 'A15', sistemY }); D.bina.ayar.yontem = 'modal'; const s = binaCoz(D); return s.dep.Vmod; }, a = V(''), b = V('A31');
  yak(b.x, a.x, 1e-9); yak(b.y / a.y, 7 / 4, 0.03);
});
test('etkili tabla genişliği: EN 1992-1-1 5.3.2.1 (JRC örneği, Şekil 2.2.2), ACI 318 Tablo 6.3.2.1, TS 500 7.1–7.2', () => {
  const b = (kd, L, en, yan, hf = 0.18) => 0.25 + yan * tablaYani(kd, { L, ln: L - 0.5, hf, ara: (en - 0.25) / 2, ikiYan: yan === 2 });
  // Kaynak 5 cm’ye yuvarlar: BINT1 2,20 · BINT2 1,95 · BEXT1 0,95 · BEXT2 1,10 m
  for (const [L, en, yan, ref] of [[7, 6, 2, 2.20], [6, 7, 2, 1.95], [5, 6, 1, 0.95], [6, 7, 1, 1.10]]) assert.equal(Math.round(b('ec', L, en, yan) * 20) / 20, ref);
  yak(b('aci', 6, 7, 2), 0.25 + 2 * 5.5 / 8); yak(b('aci', 6, 7, 1), 0.25 + 5.5 / 12); yak(b('aci', 20, 30, 1, 0.1), 0.25 + 0.6); yak(b('aci', 12, 2, 2), 0.25 + 2 * 0.875);
  yak(b('tr', 6, 7, 2), 0.25 + 2 * 0.36); yak(b('tr', 20, 30, 2, 0.12), 0.25 + 2 * 0.72);
});

test('rijit birleşim payı: kolon ötelenme rijitliği 12EI/(H − rb·h)³, kiriş ucunda w·l²/12, denge değişmez', () => {
  const ac = { yonetmelik: 'aci' }, yk = { ruz: 'elle', rx: 1.2, ry: 1.2, bj: 0.1 }; let E = 0;
  for (const rb of [0, 0.5, 1]) {
    // Çok rijit kirişler arasında kolon (kolon bilerek esnek: eksenel ve kayma şekil değiştirmesi payı kalmasın)
    const [s] = coz(cerceve({ ayar: { ...yk, rb, kb: 0.01, bb: 1e5 } }), {}, ac), L = 4 - rb * 0.6, d = oku.kat(s.hal.Wx.v, s.Dz.kat[0]).X[0], EI = s.ruz.x[0] / 4 / d * L ** 3 / 12; if (!rb) E = EI; else yak(EI, E, 2e-3, `rb ${rb} kolon`);
    // Çok rijit kolonlar arasında kiriş: düzgün yük 2·2 kN/m, serbest boy 6 − rb·0,4
    const [t] = coz(cerceve({ yon: 'y', ayar: { ...yk, rb, kb: 1e5, bb: 1 } }), {}, ac), l = 6 - rb * 0.4, a = (1 - rb) * 0.2, w = 4, k = t.Dz.kiris.find(q => q.no === t.B.kiris[0].no), M = oku.kiris(t.hal.Q.v, k);
    yak(M[0].M, -w * l * l / 12 + w * l / 2 * a - w * a * a / 2, 2e-3, `rb ${rb} kiriş ucu`); yak(M.reduce((m, p) => Math.max(m, p.M), 0), w * l * l / 24, 5e-3, `rb ${rb} açıklık`);
    yak(t.denge.Q.R, 48, 1e-6); yak(t.denge.G.R, t.denge.G.Wm, 1e-6);
  }
  yak(E, 0.01 * 0.4 ** 4 / 12 * 4700 * Math.sqrt(28) * 1000, 1e-3, 'EI');
});

test('perdeye oturan kolon perdeye ankastredir: konsol kolonda taban momenti F·h, ötelenme F·h³/3EI', () => {
  const B = cerceve({ m: true, ayar: { ruz: 'elle', rx: 1, ry: 1, kb: 0.01, pe: 1e3, pk: 1e3, pd: 1e3, bj: 1e-6 } }); B.kat.push({ ad: '1. kat', h: 3, gd: '1', gk: '1', gs: '1', cati: true }); B.poz.push({ ad: 'P1', tip: 'perde', b: 30, h: 0, g: 0, q: 0, yon: 'iki' });
  for (const c of B.kolon) c.a = c.u = 1; for (const k of B.kiris) { k.a = k.u = 1; B.perde.push({ no: 50 + k.no, p: 'P1', x1: k.x1, y1: k.y1, x2: k.x2, y2: k.y2, m1: false, m2: false, a: 0, u: 0 }); } B.doseme[0].u = 1;
  const [s] = coz(B, {}, { yonetmelik: 'aci' }), EI = 0.01 * 0.4 ** 4 / 12 * 4700 * Math.sqrt(28) * 1000;
  for (const [h, y] of [['Wx', 'x'], ['Wy', 'y']]) { const F = s.ruz[y][1] / 4, m = y === 'x' ? 'Mb' : 'Ma', v = y === 'x' ? 'Vb' : 'Va'; for (const q of s.Dz.kolon) { const k = oku.kolon(s.hal[h].v, q); yak(Math.abs(k.a[v]), F, 1e-3, h); yak(Math.abs(k.a[m]), F * 3, 5e-3, h + ' taban momenti'); } yak(oku.kat(s.hal[h].v, s.Dz.kat[1])[y === 'x' ? 'X' : 'Y'][0] / (F * 27 / 3 / EI), 1, 5e-3, h + ' ötelenme'); }
});
