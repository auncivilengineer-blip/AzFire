/* Merdiven, balkon, kısa konsol ve asmolen döşeme: geometri, elle hesap, eksik veri ve çizim. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARSAYILAN, kesimBoyu, dogrula, satirdanPoz, haritaOner } from '../src/motor/cekirdek.js';
import { yolBoyu } from '../src/motor/yol.js';
import { TIP, yeniG, hesapla, projeHesap } from '../src/motor/eleman.js';
import { bos } from '../src/motor/proje.js';
import { malzeme, alan } from '../src/motor/malzeme.js';
import { kiris, olcut } from '../src/motor/tipler/merdiven.js';
import { etkiler } from '../src/motor/tipler/asmolen.js';
import { dxf } from '../src/cikti/dxf.js';
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const R = t => { let s = t; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const YENI = ['merdiven', 'balkon', 'kkonsol', 'asmolen'], AY = k => bos(k).ayar;
const hes = (tip, ek = {}, k = 'tr') => { const ayar = AY(k), e = { id: 'e1', tip, ad: 'X', benzer: 1, g: { ...yeniG(tip, ayar), ...ek } }; return { e, ayar, ...hesapla(e, ayar, [e]) }; };
const satir = (h, ad) => { const x = h.liste.find(c => c.ad === ad); assert.ok(x, ad); return x; };

test('hazır değerlerle dört eleman üç yönetmelikte de uygun', () => {
  for (const k of ['tr', 'aci', 'ec']) for (const t of YENI) { const h = hes(t, {}, k); assert.ok(!h.hata, t + ' ' + h.ayrinti); assert.deepEqual(h.liste.filter(x => x.durum === 'uygunsuz').map(x => x.ad), [], k + ' ' + t); }
});

test('480 rastgele elemanda çubuk boyu kesim boyuna eşit, çubuklar betonun içinde', () => {
  const r = R(23), ar = (a, b, k = 5) => Math.round((a + r() * (b - a)) / k) * k, sec = l => l[Math.floor(r() * l.length)];
  const u = {
    merdiven: () => ({ nb: ar(4, 12, 1), rh: ar(15, 18, 0.5), bs: ar(25, 32, 1), h: ar(12, 22, 1), hs: ar(12, 25, 1), La: sec(['', ar(90, 200)]), Lu: sec(['', ar(90, 200)]), B: ar(90, 200), bk: ar(20, 50), ca: sec([10, 12, 14, 16]), cu: sec([8, 10, 12]), sa: ar(10, 20), su: ar(10, 20) }),
    balkon: () => ({ ln: ar(80, 220), B: ar(150, 500), h: ar(12, 25, 1), mes: sec(['doseme', 'doseme', 'kiris']), bk: ar(25, 50), hic: ar(12, 25, 1), Lic: ar(250, 600), cu: sec([8, 10, 12, 14]), su: ar(8, 20, 1), alt: r() < 0.5 }),
    kkonsol: () => { const h = ar(35, 90), lk = ar(25, 60), bw = ar(25, 60); return { bw, h, h1: sec([h, ar(h / 2, h)]), lk, bk: bw + ar(0, 20), hk: ar(40, 80), av: ar(8, lk - 12, 1), uc: sec(['kaynak', 'firkete']), n1: ar(2, 6, 1), c1: sec([12, 14, 16, 20, 25]), sira: sec([1, 2]), ne: ar(0, 5, 1), nv: ar(0, 4, 1) }; },
    asmolen: () => ({ ln: ar(250, 800), bk: ar(25, 70), bw: ar(10, 20, 1), e0: ar(30, 70), h: ar(25, 45, 1), hf: ar(5, 12, 1), nd: ar(1, 8, 1), sol: sec(['kenar', 'surekli', 'komsu']), sag: sec(['kenar', 'surekli', 'komsu']), na: ar(1, 3, 1), nu: ar(1, 3, 1), et: r() < 0.7, ne: sec(['', 0, 1, 2]), dol: sec(['blok', 'yok']) })
  };
  const icte = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j], L = Math.hypot(d - a, e - b) || 1, s = Math.max(0, Math.min(1, ((x - a) * (d - a) + (z - b) * (e - b)) / L / L)); if (Math.hypot(x - a - s * (d - a), z - b - s * (e - b)) < 0.3) return true; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  let n = 0;
  for (const tip of YENI) for (let i = 0; i < 120; i++) {
    const ek = u[tip](), k = ['tr', 'aci', 'ec'][i % 3], h = hes(tip, ek, k), kim = `${tip} ${k} ${JSON.stringify(ek)}`; assert.ok(!h.hata, kim + ' ' + h.ayrinti);
    assert.ok(h.u.beton > 0 && h.u.kalip > 0 && h.liste.length > 5, kim);
    for (const c of h.liste) if ('deger' in c) assert.ok(!Number.isNaN(c.deger) && !Number.isNaN(c.sinir) && !/NaN|undefined/.test(c.hesap || ''), `${kim} ${c.ad} ${c.hesap}`);
    const K = h.u.govde, ic = (x, y, z) => K.some(g => x >= g.x - 0.3 && x <= g.x + g.dx + 0.3 && y >= g.y - 0.3 && y <= g.y + g.dy + 0.3 && z >= g.z - 0.3 && z <= g.z + g.dz + 0.3 && (!g.poly || icte(g.poly, x, z)));
    const dar = h.liste.some(c => c.ad === 'En içteki firketenin dış genişliği' && c.durum === 'uygunsuz'); // bükülemeyecek kadar dar firkete ayrıca denetlenir
    const kanca = h.liste.some(c => c.ad === 'Etriye kancası'); // dar dişe sığmayan kanca için uyarı yazılır
    for (const t of h.u.takimlar) {
      if (dar && t.ad === 'ana çekme firketesi' || kanca && t.rol === 'etriye') continue;
      const L = kesimBoyu(t, h.ayar) / 10; n += t.yer.length;
      for (const v of t.varyant) { const y = v.reduce((s, p) => s + yolBoyu(p), 0); assert.ok(Math.abs(L - y) <= 1.3, `${kim} ${t.ad}: ${L} ${y}`); }
      // Döşemeye ve komşu açıklığa uzanan çubuklar çizilen gövdenin dışına çıkar
      const uzanan = t.hayalet || tip === 'balkon' || tip === 'asmolen' && (/üst|hasır x/.test(t.ad) || t.rol === 'montaj');
      if (!uzanan) for (const [x, y, z, v] of t.yer) for (const p of t.varyant[v || 0]) for (const q of p) assert.ok(ic(x + q[0], y + q[1], z + q[2]), `${kim} ${t.ad}: ${[x + q[0], y + q[1], z + q[2]].map(a => a.toFixed(1))}`);
    }
  }
  console.log('   denetlenen çubuk: ' + n);
});

test('kırık çubuk: kesim boyu, geçersiz ölçü ve Excel satırından okuma', () => {
  const p = { cap: 12, sekil: 'KIRIK', a: 130, b: 250, c: 40, d: 130, adet: 1 }, L = kesimBoyu(p, VARSAYILAN), aci = Math.asin(130 / 250), rr = 3 * 12 + 6;
  assert.ok(Math.abs(L - (4200 - 2 * (2 * rr * Math.tan(aci / 2) - rr * aci))) <= 10.01, String(L));
  assert.deepEqual(dogrula(p), []); assert.ok(dogrula({ ...p, d: 260 }).length > 0);
  const t = [['Poz', 'Şekil', 'Çap (mm)', 'a (cm)', 'b (cm)', 'c (cm)', 'Adet'], ['7', 'Kırık (merdiven), d = 94,5', '12', '130', '250', '', '9']], o = haritaOner(t), s = satirdanPoz(t, o.harita, o.baslik, 'sutun');
  assert.deepEqual(s.pozlar.map(q => [q.sekil, q.a, q.b, q.c, q.d, q.adet]), [['KIRIK', 130, 250, 0, 94.5, 9]]);
});

test('merdiven: parçalı yükte moment ve tepki, 20 000 dilimli toplamla aynı; beton hacmi elle', () => {
  const h = hes('merdiven', { La: 140, Lu: 160 }), o = olcut(h.e.g, 'tr'), g = h.e.g, N = 20000, dx = o.L / N;
  const p = o.par.map(([a, b, w]) => [a, b, 1.4 * w + 1.6 * g.q]), k = kiris(p, o.L); let RB = 0, S = 0;
  for (let i = 0; i < N; i++) { const x = (i + 0.5) * dx, w = p.find(q => x >= q[0] && x < q[1])[2]; S += w * dx / 100; RB += w * dx / 100 * x / o.L; }
  yakin(k.RB, RB, 1e-3); yakin(k.RA, S - RB, 1e-3); let M = 0, V = S - RB, en = 0; for (let i = 0; i < N; i++) { const x = (i + 0.5) * dx; M += V * dx / 100; V -= p.find(q => x >= q[0] && x < q[1])[2] * dx / 100; en = Math.max(en, M); } yakin(k.Mm, en, 1e-3);
  // Basamak üçgenleri + kol plağı + sahanlıklar + üst dönüşteki kama − alt dönüşteki kama (cm²)
  const e = o.h / o.co - o.hs, al = o.Lk * (o.h / o.co + o.rh / 2) + 300 * o.hs + ((o.rh + e) ** 2 - e ** 2) / (2 * o.t); yakin(h.u.beton, al * g.B / 1e6, 1e-3);
});

test('kısa konsol: sürtünme ve çekme donatısı elle (TS 500 8.1.7, 8.4)', () => {
  const h = hes('kkonsol', { bw: 40, h: 60, h1: 60, lk: 35, av: 15, Vd: 450, Hd: 90, yuz: 'tek' }), m = malzeme(h.ayar), d = h.u.ozet.d * 10, o = h.u.ozet;
  const As = (450e3 * 150 + 90e3 * (600 - d)) / (0.8 * m.fyd * d), An = 90e3 / m.fyd, Awf = 450e3 / (m.fyd * 1.4), Ast = Math.max(As + An, 2 / 3 * Awf + An, 0.05 * m.fcd / m.fyd * 400 * d);
  const c = satir(h, 'Ana çekme donatısı Ast'); yakin(c.sinir, Ast, 0.001); yakin(c.deger, o.n * alan(h.e.g.c1), 0.001);
});

test('asmolen: bir dişin yükü elle; iki ucu kenar olan açıklıkta M = pℓ²/8', () => {
  const g = { ...yeniG('asmolen', AY('tr')), ln: 500, bk: 30, bw: 12, e0: 40, h: 32, hf: 7, dol: 'blok', gam: 6, g: 2, q: 3.5, sol: 'kenar', sag: 'kenar' }, E = etkiler(g, 'tr');
  const G = 25 * 0.07 + 25 * 0.12 * 0.25 / 0.52 + 6 * 0.40 * 0.25 / 0.52 + 2; yakin(E.G, G, 1e-9); const p = (1.4 * G + 1.6 * 3.5) * 0.52; yakin(E.p, p, 1e-9); yakin(E.ac, p * 5.3 * 5.3 / 8, 1e-9);
});

test('kısa konsol kolondan geniş olamaz', () => { assert.equal(satir(hes('kkonsol', { bw: 50, bk: 40 }), 'Konsol genişliği').durum, 'uygunsuz'); });

test('veri girilmemiş eleman uygun sayılmaz', () => {
  for (const k of ['tr', 'aci', 'ec']) for (const t of ['merdiven', 'balkon', 'asmolen']) { const h = hes(t, { q: '' }, k); assert.ok(h.sonuc.eksik > 0, k + t); assert.notEqual(h.sonuc.sonuc, 'uygun'); assert.equal(hes(t, { q: 0 }, k).sonuc.eksik, 0); }
  for (const k of ['tr', 'aci', 'ec']) { const h = hes('kkonsol', { Vd: '', Hd: '' }, k); assert.ok(!h.hata, h.ayrinti); assert.ok(h.sonuc.eksik > 0, k); assert.notEqual(h.sonuc.sonuc, 'uygun', k); }
});

test('dxf: dört yeni eleman üç yönetmelikte çizilir, bütün pozlar çizimde, sayılar geçerli', () => {
  for (const k of ['tr', 'aci', 'ec']) {
    const D = bos(k); YENI.forEach((t, i) => D.elemanlar.push({ id: 'e' + i, tip: t, ad: 'X' + i, imalat: '', benzer: 1, g: yeniG(t, D.ayar) })); const H = projeHesap(D);
    for (const e of D.elemanlar) {
      const b = Buffer.from(dxf(D, H, [e.id])).toString('latin1'), s = b.split(/\r?\n/); assert.ok(!/NaN|undefined|Infinity/.test(b), k + ' ' + e.tip); assert.equal(s.filter(x => x === 'POLYLINE').length, s.filter(x => x === 'SEQEND').length);
      for (const p of H.pozlar.filter(p => p.el === e.id)) assert.ok(s.includes(p.poz), `${k} ${e.tip} ${p.poz}`);
    }
  }
});
