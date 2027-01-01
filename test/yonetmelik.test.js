/* Motorun bağımsız denetimi: her sonuç, motorun kullandığı yoldan başka bir yolla yeniden bulunur. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARSAYILAN, kesimBoyu } from '../src/motor/cekirdek.js';
import { malzeme, alan, kenet } from '../src/motor/malzeme.js';
import { yolBoyu } from '../src/motor/yol.js';
import { TIP, yeniG, hesapla, elemanPoz, projeHesap, acikPozlar } from '../src/motor/eleman.js';
import { spektrum, dtsBul, bysBul, depremHesap, depremYon, varsayilanDeprem } from '../src/motor/deprem.js';
import { tabanBasinci, zimba } from '../src/motor/tipler/plak.js';
import { mrKolon } from '../src/motor/tipler/kolon.js';
import * as P from '../src/motor/proje.js';
import { cevre, ikiEksenliOran, mr } from '../src/motor/kesit.js';
import { eslestir } from '../src/motor/sureklilik.js';
const S = { ...VARSAYILAN, dts: '1', SDS: 1.27, zemin: 'ZC' };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const hes = (tip, ek = {}, ayar = S) => { const el = { id: 'e1', tip, ad: TIP[tip].on, benzer: 1, g: { ...yeniG(tip), ...ek } }; return { el, ...hesapla(el, ayar, [el]) }; };

/* Betonu 4000 şeride bölen bağımsız P–M hesabı: dikdörtgen basınç bloğu, εcu = 0,003 */
function seritMr(b, h, cub, m, Nhedef) {
  const k1 = m.fck <= 25 ? 0.85 : Math.max(0.7, 0.85 - 0.03 * (m.fck - 25) / 5);
  const f = c => { let N = 0, M = 0; const n = 4000, a = Math.min(h, k1 * c); for (let i = 0; i < n; i++) { const y = (i + 0.5) * h / n; if (y <= a) { const F = 0.85 * m.fcd * b * h / n; N += F; M += F * (h / 2 - y); } } for (const [y, As] of cub) { const e = 0.003 * (c - y) / c; let s = Math.max(-m.fyd, Math.min(m.fyd, e * 2e5)); if (y <= a) s -= 0.85 * m.fcd; N += s * As; M += s * As * (h / 2 - y); } return [N / 1e3, M / 1e6]; };
  let lo = 1, hi = 20 * h; for (let i = 0; i < 80; i++) { const o = (lo + hi) / 2; f(o)[0] < Nhedef ? lo = o : hi = o; } return f((lo + hi) / 2)[1];
}
test('kolon Mr: 4000 şeritli bağımsız çözümle uyuşur', () => {
  for (const [b, h, nx, ny, cb, bt, Ns] of [[50, 50, 4, 4, 20, 'C30', [0, 800, 2000, 3200]], [30, 60, 3, 5, 16, 'C25', [200, 1200]], [40, 80, 4, 6, 22, 'C40', [500, 4000]]]) {
    const ay = { ...S, beton: bt }, g = { ...yeniG('kolon'), b, h, nx, ny, cb }, u = TIP.kolon.mod.uret(g, ay), m = malzeme(ay);
    const k = 3 + g.ce / 10 + cb / 20, cub = u.ozet.cub.map(c => [(h / 2 - c.y) * 10, alan(cb)]);
    assert.equal(cub.length, 2 * nx + 2 * ny - 4); assert.ok(Math.abs(Math.min(...cub.map(c => c[0])) - k * 10) < 0.01);
    for (const N of Ns) yakin(mrKolon(g, ay, u, 'h', N), seritMr(b * 10, h * 10, cub, m, N), 0.01, `${b}×${h} N=${N}`);
  }
});

test('malzeme: tasarım dayanımları ve kenetlenme (TS 500 6.2.5, 9.1.2)', () => {
  const m = malzeme(S); yakin(m.fcd, 20, 0.001); yakin(m.fyd, 420 / 1.15, 0.001); yakin(m.fctd, 0.35 * Math.sqrt(30) / 1.5, 0.001);
  yakin(kenet(16, S), Math.max(0.12 * m.fyd / m.fctd * 16, 320) / 10, 0.001);
});

test('spektrum: Tablo 2.1–2.2 ve köşe periyotları', () => {
  const s = spektrum(1.062, 0.287, 'ZC'); yakin(s.SDS, 1.062 * 1.2, 1e-9); yakin(s.SD1, 0.287 * 1.5, 1e-9); yakin(s.TB, 0.4305 / 1.2744, 1e-9); yakin(s.Sae(s.TA), s.SDS, 1e-9); yakin(s.Sae(0), 0.4 * s.SDS, 1e-9); yakin(s.Sae(1), s.SD1, 1e-9); yakin(s.Sae(8), s.SD1 * 6 / 64, 1e-9);
  yakin(spektrum(0.6, 0.15, 'ZD').fs, 1.32, 1e-9); yakin(spektrum(0.6, 0.15, 'ZD').f1, 2.3, 1e-9); // ara değer
  assert.equal(spektrum(1, 0.3, 'ZF'), null);
});
test('DTS ve BYS sınırları (Tablo 3.2, 3.3)', () => {
  assert.deepEqual([0.32, 0.33, 0.5, 0.75].map(x => dtsBul(x, 3)), ['4', '3', '2', '1']); assert.equal(dtsBul(0.8, 1), '1a');
  assert.deepEqual([7, 10.5, 17.5, 17.6, 28, 70, 70.1].map(h => bysBul('1', h)), [8, 7, 6, 5, 5, 2, 1]);
  assert.deepEqual([10.5, 17.5, 91.1].map(h => bysBul('3', h)), [8, 7, 1]);
});
test('eşdeğer deprem yükü: kat kuvvetleri toplamı Vt, elle bulunan taban kesmesi', () => {
  const r = depremHesap(varsayilanDeprem); yakin(r.kat.reduce((t, k) => t + k.F, 0), r.Vt, 1e-9); yakin(r.kat[0].V, r.Vt, 1e-9);
  const W = 3150 + 4 * 2980 + 2310, Tp = Math.min(0.81, 1.4 * 0.07 * 18.5 ** 0.75), V = W * (0.4305 / Tp) / 7; yakin(r.Vt, Math.max(V, 0.04 * 1.2744 * W), 1e-6);
});

test('tekil temel taban basıncı: çekirdek içi ve dışı kapalı çözümler', () => {
  const B = 2.6, L = 2.6, N = 1500;
  const a = tabanBasinci(B, L, N, 200, 100); yakin(a.qmax, N / (B * L) + 6 * 200 / (L * B * B) + 6 * 100 / (B * L * L), 1e-4);
  const M = N * 0.8, b = tabanBasinci(B, L, N, M, 0); yakin(b.qmax, 2 * N / (3 * L * (B / 2 - 0.8)), 0.005, 'üçgen dağılım');
  yakin(b.topla(() => 1), N, 0.01, 'düşey denge');
});
test('zımbalama: momentsiz iç kolonda γ = 1, Vpr = fctd·up·d (TS 500 8.3.1)', () => {
  const m = malzeme(S), z = zimba(m, { c1: 500, c2: 500, d: 500, N: 1000, konum: 'ic' }); yakin(z.g, 1, 1e-6); yakin(z.Vpr, m.fctd * 4 * 1000 * 500 / 1e3, 1e-6);
});

/* Rastgele ölçülerle bütün türler: demir boyu, adet, betonun içinde kalma, sayısal bozulma */
const R = t => { let s = t; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
test('800 rastgele elemanda 3B eksen boyu kesim boyuna eşit ve çubuklar betonun içinde', () => {
  const r = R(11), ar = (a, b, k = 5) => Math.round((a + r() * (b - a)) / k) * k, sec = l => l[Math.floor(r() * l.length)];
  const u = {
    kolon: () => ({ kesit: sec(['dik', 'dik', 'daire']), b: ar(30, 80), h: ar(30, 120), D: ar(35, 90), H: ar(260, 450), hk: ar(40, 80), nx: ar(2, 6, 1), ny: ar(2, 8, 1), n: ar(6, 14, 1), cb: sec([14, 16, 20, 25, 28]), ce: sec([8, 10, 12]), cx: ar(0, 3, 1), cy: ar(0, 3, 1), sc: ar(5, 12, 1), so: ar(10, 20, 1), konum: sec(['ara', 'temel', 'son']), ekTip: sec(['bindirme', 'manson']) }),
    kiris: () => ({ bw: ar(25, 60), h: ar(30, 90), ln: ar(250, 900), ms: ar(30, 80), md: ar(30, 80), sol: sec(['kenar', 'orta', 'orta', 'kiris']), sag: sec(['kenar', 'orta', 'orta', 'kiris']), ekyok: r() < 0.2, usSol: sec(['', '', -90, 200]), usSag: sec(['', '', -90, 300]), tabla: sec(['T', 'L', 'yok']), na: ar(2, 6, 1), nu: ar(2, 5, 1), ca: sec([12, 14, 16, 20]), cu: sec([12, 14, 16, 20]), nis: ar(0, 4, 1), nid: ar(0, 4, 1), nia: ar(0, 3, 1), ng: ar(0, 3, 1), sc: ar(6, 12, 1), so: ar(10, 25, 1) }),
    perde: () => ({ Lw: ar(200, 700), bw: ar(25, 40), H: ar(270, 400), Hw: ar(300, 3000), konum: sec(['ara', 'temel', 'son']), ht: ar(60, 120), lu: ar(50, 120), nu: sec([6, 8, 10, 12]), cu: sec([14, 16, 20]), bagK: false }),
    kperde: () => ({ sekil: sec(['U', 'L', 'T', 'I', 'kutu']), Lg: ar(200, 600), bg: ar(25, 40), Lk: ar(170, 400), Lk2: sec(['', '', ar(170, 400)]), bk: ar(25, 40), H: ar(270, 400), Hw: ar(300, 3000), konum: sec(['ara', 'temel', 'son']), ht: ar(60, 120), ek: ar(30, 45), nek: ar(1, 3, 1), lu: ar(30, 55), nu: sec([4, 6, 8, 10]), cu: sec([14, 16, 20]), cuc: ar(0, 3, 1) }),
    doseme: () => ({ Lx: ar(250, 700), Ly: ar(250, 1200), h: ar(12, 20, 1), sol: sec(['kenar', 'surekli', 'komsu']), sag: sec(['kenar', 'surekli', 'komsu']), alt: sec(['kenar', 'surekli', 'komsu']), ust: sec(['kenar', 'surekli', 'komsu']) }),
    temel: () => ({ Bx: ar(150, 450), By: ar(150, 450), h: ar(40, 90), gon: ar(0, 30) }), radye: () => ({ Lx: ar(600, 2500), Ly: ar(600, 2500), h: ar(40, 120), gon: ar(0, 35), bolge: [['ax', 100, 400], ['uy', 900, 1200]].map(([yer, x, y]) => ({ ad: yer, yer, c: 20, s: ar(10, 25), boy: ar(200, 900), gen: ar(100, 600), x, y, M: 300 })) }),
    bagkirisi: () => ({ b: ar(30, 50), h: ar(40, 80), ln: ar(200, 700), ms: ar(60, 200), nu: ar(2, 5, 1), na: ar(2, 5, 1) })
  };
  let n = 0;
  for (const tip in u) for (let i = 0; i < 100; i++) {
    const ek = u[tip](), h = hes(tip, ek), kim = tip + ' ' + JSON.stringify(ek); assert.ok(!h.hata, kim + ' ' + h.ayrinti);
    assert.ok(h.u.beton > 0 && h.u.kalip > 0, kim); assert.ok(h.liste.length > 5, kim);
    for (const c of h.liste) if ('deger' in c) assert.ok(!Number.isNaN(c.deger) && !Number.isNaN(c.sinir), kim + ' ' + c.ad);
    const K = h.u.govde, ic = (x, y, z) => K.some(k => k.tip === 'silindir' ? Math.hypot(x - (k.x || 0), y - (k.y || 0)) <= k.r + 0.01 && z >= k.z - 0.01 && z <= k.z + k.dz + 0.01 : x >= k.x - 0.01 && x <= k.x + k.dx + 0.01 && y >= k.y - 0.01 && y <= k.y + k.dy + 0.01 && z >= k.z - 0.01 && z <= k.z + k.dz + 0.01);
    for (const t of h.u.takimlar) {
      const L = kesimBoyu(t, S) / 10; n += t.yer.length;
      for (const v of t.varyant) { const y = v.reduce((s, p) => s + yolBoyu(p), 0); assert.ok(Math.abs(L - y) <= 1.3, `${kim} ${t.ad}: ${L} ${y}`); }
      if (t.hayalet) continue;
      for (const [x, y, z, k] of t.yer) for (const p of t.varyant[k || 0]) for (const q of p) {
        const a = [x + q[0], y + q[1], z + q[2]]; assert.ok(a.every(Number.isFinite), kim + ' ' + t.ad);
        const uzanan = (tip === 'kolon' || tip === 'perde' || tip === 'kperde') && (t.rol === 'boyuna' || t.rol === 'govde' || t.rol === 'filiz' || t.rol === 'yatay') || tip === 'kiris' && ['boyuna', 'ilave', 'montaj', 'govde'].includes(t.rol) || tip === 'doseme';
        if (!uzanan) assert.ok(ic(...a), `${kim} ${t.ad} betonun dışında: ${a.map(q => q.toFixed(1))}`);
      }
    }
  }
  console.log('   denetlenen çubuk: ' + n);
});

/* T, I ve kutu kesitli perdeler */
const lif = (o, m, teta, N) => { // bağımsız lif çözümü: 1 cm'lik kareler
  const nx = Math.cos(teta), ny = Math.sin(teta), L = []; const ic = (p, x, y) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  for (let x = 0.5; x < 400; x++) for (let y = 0.5; y < 400; y++) if (ic(o.P, x, y) && !(o.bosluk || []).some(b => ic(b, x, y))) L.push([x * 10, y * 10]);
  const xo = L.reduce((t, p) => t + p[0], 0) / L.length, yo = L.reduce((t, p) => t + p[1], 0) / L.length, ust = Math.max(...o.P.map(p => p[0] * 10 * nx + p[1] * 10 * ny)); let a = 1, b = 1e5, M = 0;
  const f = c => { let n = 0; M = 0; for (const [x, y] of L) { const s = ust - x * nx - y * ny; const w = Math.min(1, Math.max(0, (m.k1 * c - s) / 10 + 0.5)); if (w) { const F = m.sb * 100 * w; n += F; M += F * ((x - xo) * nx + (y - yo) * ny); } } for (const q of o.cubuk) { const s = ust - q.x * 10 * nx - q.y * 10 * ny, e = Math.max(-m.fyd, Math.min(m.fyd, 600 * (c - s) / c)) - (s <= m.k1 * c ? m.sb : 0), F = alan(q.cap) * Math.max(-m.fyd, e); n += F; M += F * ((q.x * 10 - xo) * nx + (q.y * 10 - yo) * ny); } return n / 1e3; };
  for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (f(c) < N) a = c; else b = c; } f(a); return M / 1e6;
};
test('T, I ve kutu perde: alan, çubuk sayısı ve taşıma gücü bağımsız lif çözümüyle aynı', () => {
  const A = { T: 200 * 25 + 235 * 25, I: 2 * 200 * 25 + 210 * 25, kutu: 260 * 200 - 210 * 150 }, kalip = { T: 2 * (260 + 200), I: 2 * 260 + 4 * 200 - 2 * 25, kutu: 2 * (260 + 200) + 2 * (210 + 150) };
  for (const sekil of ['T', 'I', 'kutu']) {
    const h = hes('kperde', { sekil }), m = malzeme(S), o = h.u.ozet, k = h.kapasite.kesit; yakin(h.u.beton, A[sekil] * 300 / 1e6, 1e-9); yakin(k.Ac, A[sekil] * 100, 1e-6); yakin(h.u.kalip, kalip[sekil] * (300 - 14) / 1e4, 1e-6);
    for (const t of [0, Math.PI, Math.PI / 2]) yakin(mr(k, t, 3000).Mr, lif(o, m, t, 3000), 0.005);
    for (let i = 0; i < o.cubuk.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(o.cubuk[i].x - o.cubuk[j].x, o.cubuk[i].y - o.cubuk[j].y) > 2.5, sekil + ' çubukları üst üste');
  }
  const kisa = hes('kperde', { sekil: 'T', Lk: 120 }); assert.equal(kisa.u.ozet.K[1].blg[0].tip, 'tam'); assert.ok(!kisa.hata);
  // kesme: x yönünde kutu kesitin iki gövdesi, y yönünde iki kolu çalışır
  const b = hes('kperde', { sekil: 'kutu' }), m = malzeme(S), ro = 2 * alan(12) / (250 * 200), Vr = A => A * (0.65 * m.fctd + ro * m.fywd) / 1e3; yakin(satir(b, /^Kesme dayanımı, x/).sinir, Vr(2 * 2600 * 250), 1e-6); yakin(satir(b, /^Kesme dayanımı, y/).sinir, Vr(2 * 2000 * 250), 1e-6);
  const t = hes('kperde', { sekil: 'T' }); yakin(satir(t, /^Kesme dayanımı, x/).sinir, Vr(2600 * 250), 1e-6); yakin(satir(t, /^Kesme dayanımı, y/).sinir, Vr(2000 * 250), 1e-6);
  yakin(satir(t, /^Yatay donatının başlıkta/).sinir, 0.12 * m.fyd / m.fctd * 1.2, 1e-6); assert.equal(satir(t, /^Yatay donatının başlıkta/).durum, 'uygun');
});

test('kiriş kapasite kesmesi elle: Ve = Vdy + (Mpi + Mpj)/ℓn', () => {
  const h = hes('kiris'), c = h.liste.find(x => x.ad === 'Kesme, sarılma bölgesi'), k = h.kapasite, m1 = 1.4 * (k.solN.Mr + k.sagP.Mr), m2 = 1.4 * (k.solP.Mr + k.sagN.Mr); yakin(c.deger, 32 * 5 / 2 + Math.max(m1, m2) / 5, 0.01);
});

/* Bütün bina denemesinde bulunan eksikler */
const satir = (h, re) => h.liste.find(x => re.test(x.ad));
test('kesme: mafsallı uçta Ve, çözümlemedeki Vd değerinin altına inmez (TBDY 7.3.7.5)', () => {
  const h = hes('kiris', { ln: 250, Vd: 400, pd: 10 }); yakin(satir(h, /^Kesme, sarılma/).deger, 400, 1e-9);
  const k = hes('kolon', { yukler: [{ ad: 'G+Q', N: 1500, Mbu: 5, Mba: 5, Mhu: 5, Mha: 5, Vb: 900, Vh: 0, E: false }] }); yakin(satir(k, /^Kesme, sarılma bölgesi, b/).deger, 900, 1e-9);
});
test('kirişe oturan uç: kancalı kenetlenme TS 500 9.1.2 ile elle', () => {
  const g = { bw: 25, h: 45, ln: 300, sol: 'kiris', sag: 'kiris', ms: 25, md: 25, pp: 2.5, nu: 4, cu: 12, na: 4, ca: 12, nis: 0, nid: 0, ce: 8, Msol: 1, Msag: 1, Mac: 10, Msolp: 0, Msagp: 0, Vd: 20 }, h = hes('kiris', g), x = satir(h, /^Sol üst donatı kancalı/);
  const lb = 1.4 * 0.12 * (420 / 1.15) / (0.35 * Math.sqrt(30) / 1.5) * 1.2; // cm, Konum I
  yakin(x.deger, 25 - 2.5 - 0.8, 1e-9); yakin(x.sinir, 0.75 * Math.max(0.5 * lb, 24), 1e-6); assert.equal(x.durum, 'uygun');
  const u = h.u.takimlar.find(t => t.ad === 'üst sürekli'); yakin(u.a, 300 + 2 * 21.7, 0.01); assert.ok(u.b >= 1.2 * 12);
});
test('üst sürekli çubuğun ek yeri: uzatılan, içeride biten ve eksiz geçen çubuk', () => {
  const g = { bw: 25, h: 45, ln: 420, ms: 30, md: 30, sol: 'orta', sag: 'orta', nu: 4, cu: 12, nis: 0, nid: 0 }, ust = h => h.u.takimlar.find(t => t.ad === 'üst sürekli');
  const a = hes('kiris', { ...g, usSol: 230, usSag: 530 }); yakin(ust(a).a, 420 + 230 + 530, 0.002); assert.equal(satir(a, /sola uzanması/).durum, 'uygun');
  assert.equal(satir(hes('kiris', { ...g, usSol: 150, usSag: 530 }), /sola uzanması/).durum, 'uygunsuz');
  const b = hes('kiris', { ...g, ln: 370, sol: 'kenar', usSag: -90 }); assert.equal(satir(b, /^Üst donatı eki .*sağ$/).durum, 'uygun'); assert.ok(ust(b).a < 370);
  assert.equal(satir(hes('kiris', { ...g, ln: 370, sol: 'kenar', usSag: -60 }), /^Üst donatı eki .*sağ$/).durum, 'uygunsuz');
  const c = hes('kiris', { ...g, ekyok: true }); assert.equal(ust(c), undefined); assert.ok(c.u.takimlar.some(t => t.hayalet && /geçen/.test(t.ad)));
});
test('üst kat perdesi: Mr/Md tabandan (TBDY 7.6.6.3); çekme altında sürtünme ve ek (TS 500 8.1.7, 9.2.5)', () => {
  const t = { id: 'e1', tip: 'perde', ad: 'P1Z', benzer: 1, g: { ...yeniG('perde'), nu: 12, cu: 16 } }, ek = { nu: 6, cu: 14, kritik: false, cm2: 4, yukler: [{ ad: 'E', N: 2000, M: 1500, V: 300, E: true }] };
  const us = { id: 'e2', tip: 'perde', ad: 'P1U', benzer: 1, g: { ...yeniG('perde'), ...ek, taban: 'e1' } }, el = [t, us], Ht = hesapla(t, S, el), Hu = hesapla(us, S, el), ham = hesapla({ ...us, g: { ...us.g, taban: '' } }, S, el);
  const b = satir(Ht, /^Kesme dayanımı/), oran = b.deger / 480; yakin(satir(Hu, /^Kesme dayanımı/).deger, oran * 300, 1e-9); assert.ok(ham.liste.some(x => x.durum === 'uyari' && /taban/.test(x.ad))); assert.ok(!Hu.liste.some(x => x.durum === 'uyari'));
  const c = hes('perde', { yukler: [{ ad: '0,9G+E', N: -1000, M: 900, V: 400, E: true }] }), m = malzeme(S), As = 2 * 8 * alan(16) + c.u.ozet.gx.length * 2 * alan(10);
  const s = satir(c, /^Kesme sürtünmesi/); yakin(s.sinir, (m.fctd * 3000 * 250 + (As - 1000e3 / m.fyd) * m.fyd) / 1e3, 1e-6);
  const l0 = h => h.u.takimlar.find(x => x.ad === 'uç bölgesi düşey').a - 300; yakin(l0(c), Math.ceil(1.8 * kenet(16, S) / 5) * 5, 1e-9); yakin(l0(hes('perde')), Math.ceil(1.5 * kenet(16, S) / 5) * 5, 1e-9);
});
test('deprem: iki doğrultu ayrı periyotla; Y boşsa tek hesap', () => {
  const d = { ...varsayilanDeprem, katlar: varsayilanDeprem.katlar.map((k, i) => ({ ...k, d: 4 * i + 3, dy: 3 * i + 2 })), Tp: 0.829, TpY: 0.547 }, r = depremYon(d);
  yakin(r.x.Vt * 0.829, r.y.Vt * 0.547, 1e-6); assert.ok(r.liste.some(x => /X yönü$/.test(x.ad)) && r.liste.some(x => /Y yönü$/.test(x.ad)));
  assert.equal(depremYon(varsayilanDeprem).y, null); const o = P.yukle(JSON.stringify({ ...P.bos(), deprem: d })); assert.equal(o.deprem.TpY, 0.547); assert.equal(o.deprem.katlar[2].dy, 8);
});
test('perde kat konumu: temel filizi, temel içinde etriye (TBDY 7.6.5.2), son katta gönye', () => {
  const sayi = (h, ad) => h.u.takimlar.filter(t => t.ad === ad && !t.hayalet).reduce((s, t) => s + t.yer.length, 0), A = hes('perde'), T = hes('perde', { konum: 'temel', ht: 90 }), Q = hes('perde', { konum: 'son' }), f = T.u.takimlar.filter(t => t.rol === 'filiz');
  assert.equal(A.u.takimlar.filter(t => t.rol === 'filiz').length, 0); assert.equal(f.length, 2); assert.equal(f[0].yer.length, sayi(T, 'uç bölgesi düşey')); assert.equal(f[1].yer.length, sayi(T, 'gövde düşey'));
  yakin(f[0].a, 85 + T.u.ozet.l0u, .06); assert.equal(f[0].b, 30); const z = f[0].varyant.flat(2).map(p => p[2]); yakin(Math.min(...z), -85 + .8, .01);
  const e = T.u.takimlar.find(t => t.ad === 'uç bölgesi etriyesi').yer.filter(y => y[2] < 0), e0 = A.u.takimlar.find(t => t.ad === 'uç bölgesi etriyesi').yer; assert.equal(e.length, 2 * Math.ceil(30 / 8)); assert.ok(e0.every(y => y[2] > 0));
  assert.equal(satir(T, /^Uç etriyesinin temel/).durum, 'uygun'); assert.equal(satir(hes('perde', { konum: 'temel', ht: 30 }), /^Uç etriyesinin temel/).durum, 'uygunsuz'); assert.equal(satir(hes('perde', { konum: 'temel', ht: 40 }), /^Filizin temeldeki/).durum, 'uygunsuz');
  const son = Q.u.takimlar.find(t => t.ad === 'uç bölgesi düşey (son kat)'); yakin(son.a, 300 - 2.5, .01); yakin(son.b, 25.6, .01); assert.ok(Math.max(...son.varyant.flat(2).map(p => p[2])) <= 297.5 + 1e-6);
  assert.ok(Q.u.takimlar.find(t => t.ad === 'alt kat filizi').hayalet);
});
test('son kat kolonu: kirişteki kenetlenme a + b ≥ 1,5ℓb ve 40φ (TBDY 7.3.3.2); filiz kenetlenmesi', () => {
  for (const cb of [14, 20, 26]) { const h = hes('kolon', { konum: 'son', cb }), lb = kenet(cb, S), t = h.u.takimlar.find(x => x.ad === 'boyuna (son kat)'); assert.ok(50 - 3 + t.b >= Math.max(1.5 * lb, 4 * cb) - .05, 'Ø' + cb); assert.ok(t.b >= 1.2 * cb); assert.equal(satir(h, /^Son katta/).durum, 'uygun'); }
  assert.equal(satir(hes('kolon', { konum: 'temel', ht: 60 }), /^Filizin/).durum, 'uygun'); assert.equal(satir(hes('kolon', { konum: 'temel', ht: 40, cb: 26 }), /^Filizin/).durum, 'uygunsuz');
});
test('dosya okuma: perdenin taban bağı yeni kimliğe taşınır', () => {
  const D = { ...P.bos(), elemanlar: [{ id: 'bozuk', tip: 'perde', ad: 'A', g: {} }, { id: 'e7', tip: 'perde', ad: 'B', g: { taban: 'bozuk' } }, { id: 'e8', tip: 'perde', ad: 'C', g: { taban: 'yok' } }] }, o = P.yukle(JSON.stringify(D));
  assert.equal(o.elemanlar[1].g.taban, o.elemanlar[0].id); assert.equal(o.elemanlar[2].g.taban, '');
});

test('radye bölgesel ilave donatısı: dayanım, basınç donatısı oranı, yer ve eksik değer', () => {
  const b0 = { ad: 'B', yer: 'ay', c: 20, s: 15, boy: 400, gen: 300, x: 600, y: 500, M: 400 }, h = hes('radye', { bolge: [b0] }), m = malzeme(S), t = h.u.takimlar.find(x => x.ad === 'alt y ilave');
  const As = (alan(16) + alan(20)) / 0.15, d = 600 - 50 - 16 - 10, a = As * m.fyd / (0.85 * m.fcd * 1000); yakin(satir(h, /^Eğilme: B/).sinir, As * m.fyd * (d - a / 2) / 1e6, 0.002);
  yakin(satir(h, /^Basınç donatısı .*: B/).deger, alan(16) / (alan(16) + alan(20)), 1e-9);
  // çubuklar bölgenin içinde, iki hasır çubuğunun tam ortasında
  const has = h.u.takimlar.find(x => x.ad === 'alt y').yer.map(q => q[0]); assert.equal(t.a, 400);
  for (const [x] of t.yer) { assert.ok(x >= 449 && x <= 751); const u = has.map(q => Math.abs(q - x)).sort((p, q) => p - q); yakin(u[0], u[1], 1e-6); } assert.ok(t.yer.length >= 19 && t.yer.length <= 21);
  // karşı yüzdeki çakışan bölge basınç donatısına eklenir, başka yerdeki eklenmez
  const bas = y => satir(hes('radye', { bolge: [b0, { ...b0, ad: 'Ü', yer: 'uy', ...y }] }), /^Basınç donatısı .*: B/).deger; yakin(bas({}), 1, 1e-9); yakin(bas({ x: 1100 }), alan(16) / (alan(16) + alan(20)), 1e-9);
  assert.ok(satir(hes('radye', { bolge: [{ ...b0, M: '' }] }), /^Eğilme: B/).eksik); assert.equal(satir(hes('radye', { bolge: [{ ...b0, boy: 80 }] }), /^İlave çubuğun yarı boyu/).durum, 'uygunsuz');
  assert.equal(satir(hes('radye', { bolge: [{ ...b0, c: 32, s: 5 }] }), /^Çubuk net aralığı/).durum, 'uygunsuz');
});
test('radye ilave bölgeleri: çakışan uyarılır, bitişik bölgelerin ortak çubuğu bir kez konur', () => {
  const b0 = { ad: 'A', yer: 'ay', c: 20, s: 15, boy: 400, gen: 300, x: 300, y: 500, M: 400 }, cak = (...b) => hes('radye', { asy: 15, bolge: b }).liste.filter(x => /^Bölgeler çakışıyor/.test(x.ad));
  assert.equal(cak(b0, { ...b0, ad: 'B', x: 500 }).length, 1); assert.equal(cak(b0, { ...b0, ad: 'B', x: 500 })[0].durum, 'uyari');
  for (const b of [{ x: 600 }, { x: 500, y: 950 }, { x: 500, yer: 'ax' }, { x: 500, yer: 'uy' }]) assert.equal(cak(b0, { ...b0, ad: 'B', ...b }).length, 0);
  const kenar = hes('radye', { asy: 15, bolge: [b0] }).u.takimlar.find(x => x.ad === 'alt y').yer, x0 = (kenar[10][0] + kenar[11][0]) / 2, yer = hes('radye', { asy: 15, bolge: [{ ...b0, x: x0 - 150 }, { ...b0, ad: 'B', x: x0 + 150 }] }).u.takimlar.filter(x => x.ad === 'alt y ilave').flatMap(x => x.yer.map(q => q[0]));
  assert.equal(yer.filter(x => Math.abs(x - x0) < .01).length, 1); assert.equal(new Set(yer.map(x => x.toFixed(2))).size, yer.length);
});
test('radye: etriyesiz kesme 0,65·fctd·b·d (TS 500 8.1.4); değer yoksa eksik', () => {
  const m = malzeme(S), d = 600 - 50 - 16 - 8, s = satir(hes('radye'), /^Kesme \(etriyesiz\)/); yakin(s.sinir, 0.65 * m.fctd * d, 1e-9); assert.equal(s.durum, 'uygun');
  assert.equal(satir(hes('radye', { Vd: 900 }), /^Kesme \(etriyesiz\)/).durum, 'uygunsuz'); assert.ok(satir(hes('radye', { Vd: '' }), /^Kesme \(etriyesiz\)/).eksik);
});
test('dosya okuma: sonradan eklenen radye alanları eski dosyada örnek değer almaz', () => {
  const g = yeniG('radye'), { bolge, Vd, ...eski } = g, oku = q => P.yukle(JSON.stringify({ ...P.bos(), elemanlar: [{ id: 'e1', tip: 'radye', ad: 'R', g: q }] })).elemanlar[0].g;
  assert.deepEqual(oku(eski).bolge, []); assert.equal(oku(eski).Vd, ''); assert.deepEqual(oku(g).bolge, bolge); assert.equal(oku(g).Vd, Vd);
});
test('örnek projede uygunsuz denetim yok; donatı ve beton toplamı elemanların toplamıdır', () => {
  const D = P.ornek(), H = projeHesap(D); assert.equal(H.den.uygunsuz, 0); assert.equal(H.den.uyari, 0);
  yakin(H.metraj.netKg, H.elm.reduce((t, e) => t + e.kg, 0), 1e-9); yakin(H.beton, H.elm.reduce((t, e) => t + e.beton, 0), 1e-9);
  const el = D.elemanlar.find(e => e.ad === 'S101'); assert.equal(H.pozlar.filter(p => p.el === el.id && /boyuna/.test(p.not))[0].adet, 12);
});
test('aynı biçimdeki çubuk aynı pozu alır; kesilen adet düşülür; artan istem yeniden açılır', () => {
  const D = P.ornek(); let H = projeHesap(D); const g = {}; for (const p of H.pozlar) { const k = [p.cap, p.sekil, p.a, p.b, p.c].join(); assert.ok(!g[k] || g[k] === p.poz); g[k] = p.poz; }
  const kes = Object.fromEntries(H.pozlar.map(p => [p.id, { adet: p.top, ad: p.poz }])), D2 = { ...D, partiler: [{ no: 1, tarih: '', imalat: [], ozet: {}, sonuc: [], kul: [], ek: [], kesilen: kes }] };
  assert.equal(acikPozlar(projeHesap(D2)).length, 0);
  const D3 = { ...D2, elemanlar: D.elemanlar.map(e => e.ad === 'K101' ? { ...e, benzer: 10 } : e) }; H = projeHesap(D3); assert.ok(acikPozlar(H).every(p => /K101/.test(p.not))); assert.ok(acikPozlar(H).length >= 5); assert.equal(H.fazla.length, 0);
  assert.ok(projeHesap({ ...D2, elemanlar: D.elemanlar.slice(1) }).fazla.length > 0);
});
test('dosya okuma: v1 projesi açılır, bozuk ve zararlı alanlar ayıklanır', () => {
  const v1 = { v: 1, ayar: { proje: 'Eski', beton: 'C25', esik: '120' }, pozlar: [{ id: 1, poz: 'P1', cap: 16, sekil: 'DUZ', a: 320, adet: 10, benzer: 4, parti: 1 }, { id: 2, poz: 'P2', cap: 8, sekil: 'ETR', a: 25, b: 55, adet: '100' }], stok: [{ id: 'A1', cap: 16, boy: 200, adet: 3 }], partiler: [{ no: 1, tarih: '1.1.2027', imalat: ['Genel'], idler: [1], ozet: { giren: 1 }, sonuc: [], kul: [], ek: [] }], sayac: { id: 3, stok: 2, parti: 2 } };
  const D = P.yukle(v1), H = projeHesap(D); assert.equal(D.v, 2); assert.equal(D.ayar.beton, 'C25'); assert.equal(D.ayar.esik, 120); assert.equal(H.pozlar[0].kalan, 0); assert.equal(H.pozlar[1].kalan, 100);
  const k = P.yukle({ ayar: { beton: '<img>', kerf: '<b>' }, pozlar: [{ id: 'x', cap: 16, a: '<i>', sekil: 'toString', adet: 1 }], elemanlar: [{ id: '<x>', tip: 'kolon', ad: 5, g: { b: 'abc', yukler: 'x' } }, { tip: 'constructor' }] }); assert.equal(k.ayar.beton, 'C30'); assert.equal(k.ayar.kerf, ''); assert.equal(k.pozlar[0].a, ''); assert.equal(k.elemanlar.length, 1); assert.equal(k.elemanlar[0].g.b, ''); projeHesap(k);
  assert.throws(() => P.yukle({ a: 1 }), /AzFire/);
});

/* Kollu perde, kat geçişi, burulma */
test('kollu perde: U ve L kesit tek parça, köşe bölgesi ve yatay donatı elle', () => {
  const h = hes('kperde'), g = yeniG('kperde'), m = malzeme(S), k = h.kapasite.kesit, As = 40 * alan(16) + 30 * alan(10); assert.equal(h.sonuc.uygunsuz, 0);
  yakin(h.u.beton, (260 * 25 + 2 * 175 * 25) * 300 / 1e6, 1e-9); yakin(k.As, As, 1e-6); yakin(k.xo, 1300, 1e-6); yakin(k.yo, (6500 * 125 + 8750 * 1125) / 15250, 1e-6);
  yakin(satir(h, /^Köşe bölgesi alanı/).deger, 25 * 25 + 2 * 30 * 25, 1e-9); yakin(satir(h, /^Köşe düşey donatısı$/).deger, 12 * alan(16), 1e-6); yakin(satir(h, /^Köşe düşey donatısı$/).sinir, 0.002 * 2600 * 250, 1e-6);
  // U kesit x yönünde simetrik: iki işarette aynı dayanım; y yönünde kol uçları basınçtayken farklı
  const Vx = satir(h, /^Kesme dayanımı, x/), ry = 2 * alan(12) / (250 * 200); yakin(Vx.sinir, 260 * 25 * 100 * (0.65 * m.fctd + ry * m.fywd) / 1e3, 1e-6);
  const ters = hes('kperde', { yukler: g.yukler.map(y => ({ ...y, Mx: -y.Mx, My: -y.My })) }); yakin(ters.kapasite.enKotu.oran, h.kapasite.enKotu.oran, 1e-9);
  const L = hes('kperde', { sekil: 'L', Lg: 320 }); yakin(L.u.beton, (320 * 25 + 175 * 25) * 300 / 1e6, 1e-9); assert.ok(satir(L, /^Kalınlık, tutulmamış boya göre, gövde/));
  assert.equal(satir(hes('kperde', { ek: 20 }), /uzaması/).durum, 'uygunsuz'); assert.ok(hes('kperde', { Lk: 90 }).hata); assert.equal(satir(hes('kperde', { Lk: 145 }), /^Uzunluk \/ kalınlık, y/).durum, 'uygunsuz');
});
test('kollu perde: y yönü dayanımı, değişken genişlikli bağımsız şerit hesabıyla aynı', () => {
  const h = hes('kperde'), k = h.kapasite.kesit, m = k.m, n = 4000, dy = 2000 / n, yo = k.yo;
  for (const yon of [1, -1]) {
    const f = c => { let N = 0, M = 0; for (let i = 0; i < n; i++) { const y = (i + 0.5) * dy, d = yon > 0 ? 2000 - y : y; if (d <= m.k1 * c) { const F = 0.85 * m.fcd * (y < 250 ? 2600 : 500) * dy; N += F; M += F * (y - yo); } } for (const q of k.cubuk) { const d = yon > 0 ? 2000 - q.y : q.y, e = 0.003 * (c - d) / c, g = Math.max(-m.fyd, Math.min(m.fyd, e * 2e5)), F = q.As * (g - (d <= m.k1 * c && g > 0 ? 0.85 * m.fcd : 0)); N += F; M += F * (q.y - yo); } return [N / 1e3, yon * M / 1e6]; };
    let lo = 1, hi = 2e4; for (let i = 0; i < 70; i++) { const o = (lo + hi) / 2; f(o)[0] < 2400 ? lo = o : hi = o; }
    yakin(ikiEksenliOran(k, 2400, 0, yon, cevre(k, 2400)).Mr, f((lo + hi) / 2)[1], 0.004, 'yön ' + yon);
  }
});
test('kat geçişi: kat yüksekliği farklı kolonlarda çubuk boyu, eğim ve karşılığı olmayan çubuk', () => {
  const el = (id, ek) => ({ id, tip: 'kolon', ad: id, benzer: 1, g: { ...yeniG('kolon'), ...ek } }), boy = h => h.u.takimlar.find(t => t.rol === 'boyuna' && !t.hayalet).a;
  const a = el('e1', { H: 420, konum: 'temel' }), b = el('e2', { H: 280, alt: 'e1' }), l = [a, b], tek = hesapla({ ...a, g: { ...a.g } }, S, [a]), ha = hesapla(a, S, l), hb = hesapla(b, S, l);
  assert.ok(boy(ha) < boy(tek), 'alt kat çubuğu üst katın kısa kat ortasına göre kesilir'); assert.equal(satir(hb, /^Birleşimde çubuk eğimi/).durum, 'uygun');
  const kay = el('e3', { H: 280, alt: 'e1', kx: 15 }); assert.equal(satir(hesapla(kay, S, [a, kay]), /^Birleşimde çubuk eğimi/).durum, 'uyari');
  const cok = el('e4', { H: 280, alt: 'e1', nx: a.g.nx + 1 }); assert.equal(satir(hesapla(cok, S, [a, cok]), /^Alt katta karşılığı/).durum, 'uyari');
  const e = eslestir([{ x: 0, y: 0 }, { x: 10, y: 0 }], [{ x: 4, y: 0 }, { x: -6, y: 0 }], 0, 0, d => d <= 6.5); assert.equal(e.cift.length, 2); assert.equal(e.acik.length, 0);
});
test('kat geçişi: perdede uç bölgesi alttakiyle buluşmuyorsa uyarır', () => {
  const p = (id, ek) => ({ id, tip: 'perde', ad: id, benzer: 1, g: { ...yeniG('perde'), ...ek } }), a = p('e1'), b = p('e2', { alt: 'e1' }), c = p('e3', { alt: 'e1', kx: 60 }), d = p('e4', { alt: 'e1', cu: 20 });
  assert.ok(!hesapla(b, S, [a, b]).liste.some(x => x.durum === 'uyari')); assert.ok(hesapla(c, S, [a, c]).liste.some(x => x.durum === 'uyari' && /bindirme aralığı/.test(x.ad))); assert.ok(satir(hesapla(d, S, [a, d]), /^Uç bölgesi donatısı yukarıda/));
  const o = P.yukle(JSON.stringify({ ...P.bos(), elemanlar: [a, { ...b, g: { ...b.g, alt: 'yok' } }, { ...b, id: 'e9' }] })); assert.equal(o.elemanlar[1].g.alt, ''); assert.equal(o.elemanlar[2].g.alt, 'e1');
});
test('burulma (A1) ve komşu katlar arası rijitlik (B2) elle', () => {
  const kur = (f, ek = {}) => depremYon({ ...varsayilanDeprem, ...ek, katlar: varsayilanDeprem.katlar.map((k, i) => ({ ...k, d: 4 * (i + 1), d2: 4 * (i + 1) * f })) }), bul = (r, re) => r.liste.find(x => re.test(x.ad + x.madde));
  const a = kur(0.8), ka = a.x.kat.find(k => k.eta != null); yakin(ka.eta, 1 / 0.9, 1e-9); assert.ok(!a.liste.some(x => /Burulma|burulma/.test(x.ad) && x.durum !== 'uygun'));
  const b = kur(0.5), kb = b.x.kat.find(k => k.eta != null); yakin(kb.eta, 1 / 0.75, 1e-9); yakin(kb.Dbi, (1 / 0.75 / 1.2) ** 2, 1e-9); assert.ok(b.liste.some(x => /burulma/i.test(x.ad) && x.durum === 'uyari'));
  assert.ok(!kur(0.5, { dbi: true }).liste.some(x => /burulma/i.test(x.ad) && x.durum === 'uyari'));
  const o = P.yukle(JSON.stringify({ ...P.bos(), deprem: { ...varsayilanDeprem, dbi: true, katlar: varsayilanDeprem.katlar.map(k => ({ ...k, d: 3, d2: 2, dy2: 1 })) } })); assert.equal(o.deprem.dbi, true); assert.equal(o.deprem.katlar[0].d2, 2); assert.equal(o.deprem.katlar[0].dy2, 1);
});

test('deprem: S1 yazılırken sıfırken spektrumda tanımsız sayı çıkmaz', () => {
  const h = depremHesap({ ...varsayilanDeprem, ...P.ornek().deprem, S1: 0 });
  for (const T of [0, 0.01, 0.5, 2]) { assert.ok(Number.isFinite(h.Ra(T)), `Ra(${T})`); assert.ok(Number.isFinite(h.sp.Sae(T) / h.Ra(T)), `SaR(${T})`); }
});
