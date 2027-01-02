/* İstinat duvarında su basıncı, toptan göçme ve oturma: her hesap ikinci bir yoldan (sayısal toplam, kapalı çözüm, rastgele tarama) denetlenir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { yeniG, hesapla, projeHesap } from '../src/motor/eleman.js';
import { bos, yukle } from '../src/motor/proje.js';
import { GW, kAktif, depremAcisi, suDeprem, agirliklar, duvarDenge, govdeEtki, onEtki, arkaEtki } from '../src/motor/zemin.js';
import { daire, hazirla, enKritik, yuzey } from '../src/motor/kayma.js';
import { toptan, tabakalar, kesit } from '../src/motor/toptan.js';
import { seritYuk, oturma, duvarOturma } from '../src/motor/oturma.js';
import { duvar, hesap, varsayilan } from '../src/motor/tipler/istinat.js';
import { zeminCizim } from '../src/motor/zeminciz.js';
import { karsilasMetni } from '../src/cikti/metin.js';
import { dxf } from '../src/cikti/dxf.js';
const D = Math.PI / 180, KOD = ['tr', 'aci', 'ec'], DEP = { tr: { SDS: 0.6, dts: '2' }, aci: { SDS: 0.6, sdc: 'D' }, ec: { agS: 0.2 } }, SU = { dren: false, hwa: 300, hwo: 50 };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const R = t => { let s = t; return () => (s = (s * 48271) % 2147483647) / 2147483647; }, AY = k => ({ ...bos(k).ayar, ...DEP[k] });
const hes = (ek = {}, k = 'tr', ay = {}) => { const ayar = { ...AY(k), ...ay }, e = { id: 'e1', tip: 'istinat', ad: 'X', benzer: 1, g: { ...yeniG('istinat', ayar), kh: 0.12, ...ek } }; return { e, ayar, ...hesapla(e, ayar, [e]) }; };
const satir = (h, ad) => { const x = h.liste.find(c => c.ad === ad); assert.ok(x, ad + ' yok: ' + h.liste.map(c => c.ad).join(', ')); return x; };
const topla = (f, a, b, n = 4000) => { let t = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) t += f(a + (i + 0.5) * d) * d; return t; };
const rast = (r, ek = {}) => { const ar = (a, b) => a + r() * (b - a); return { ...varsayilan, Hs: ar(200, 600), tu: 25, ta: ar(25, 65), yuz: r() < 0.5 ? 'on' : 'arka', h: ar(35, 70), on: ar(40, 150), arka: ar(150, 380), beta: r() < 0.5 ? ar(3, 15) : 0, del: ar(0, 12), q: r() < 0.6 ? 10 : 0, fi: ar(28, 36), dren: false, hwa: ar(80, 500), hwo: ar(0, 160), gd: ar(19, 21), gec: r() < 0.5 ? 'az' : 'cok', Df: ar(40, 130), ona: r() < 0.7, ...ek }; };

test('su basıncı: sınır durumlar kapalı bağıntılara iner', () => {
  const g = { ...varsayilan, q: 0, ona: false, ta: 25, dren: false, hwa: 445, hwo: 0, gd: 20 }, w = duvar(g), a = agirliklar(w), K = Math.tan(29 * D) ** 2, H = 4.45, kh = 0.12, kv = 0.06;
  // Su tepede: efektif itki + suyun tam üçgeni; kaldırma arka uçta tam, ön uçta sıfır
  const r = duvarDenge(w, a, { phi: 32, del: 0 }, {}); yakin(r.ps, K * (20 - GW) * H * H / 2, 1e-9); yakin(r.Pw, GW * H * H / 2, 1e-9); yakin(r.U, GW * H * a.B / 2, 1e-9); yakin(r.V, r.ps + r.Pw, 1e-9);
  yakin(r.MO, (r.ps + r.Pw) * H / 3 + r.U * a.B * 2 / 3, 1e-9); yakin(r.N, a.W - r.U, 1e-9);
  // Deprem, su tepede: az geçirimli dolguda tanθ = γd/(γd − γsu)·kh/(1 − kv); çok geçirimlide γ/(γd − γsu) ve ayrıca 7/12·kh·γsu·H²
  const e = (gec, kv) => duvarDenge({ ...w, su: { ...w.su, gec } }, a, { phi: 32, del: 0 }, { E: 1, kh, kv });
  for (const v of [kv, -kv]) { yakin(Math.tan(e(false, v).th * D), 20 / (20 - GW) * kh / (1 - v), 1e-9); yakin(Math.tan(e(true, v).th * D), 18 / (20 - GW) * kh / (1 - v), 1e-9); }
  assert.equal(e(false, kv).Pd, 0); yakin(e(true, kv).Pd, 7 / 12 * kh * GW * H * H, 1e-9); const s = e(false, kv); yakin(s.ps + s.pd, kAktif(32, { th: s.th }) * (1 - kv) * (20 - GW) * H * H / 2, 1e-9);
  // Su yokken eski bağıntı; su azalarak sıfıra inerken sonuç kuru duvara yaklaşır
  const k = { ...w, su: null }, ak = agirliklar(k), kuru = duvarDenge(k, ak, { phi: 32, del: 0 }, { E: 1, kh, kv }), w0 = { ...w, su: { ...w.su, ha: 1e-5 } }, az = duvarDenge(w0, agirliklar(w0), { phi: 32, del: 0 }, { E: 1, kh, kv }); for (const c of ['V', 'N', 'MO', 'MR', 'th']) yakin(az[c], kuru[c], 1e-4, c); yakin(Math.tan(kuru.th * D), kh / (1 - kv), 1e-9);
  // Önde ve arkada aynı düzeyde su: itkiler birbirini götürür, kaldırma suyun altında kalan hacmin ağırlığıdır
  const es = { ...w, su: { ...w.su, ho: w.su.ha } }, q = duvarDenge(es, agirliklar(es), { phi: 32, del: 0 }, {}); yakin(q.Pw + 1, 1, 1e-9); yakin(q.U - q.Pf, GW * (a.B * 0.45 + (a.B - 0.8) * 4), 1e-9); // ön ampatmanın üstündeki su ayrıca bastırır
});

test('depremde suyun ek basıncı ve kısmen su altındaki dolgu: basınçların sayısal toplamıyla aynı', () => {
  const r = R(3);
  for (let i = 0; i < 40; i++) { const h = 1 + 5 * r(), d = h * (0.2 + 0.8 * r()), k = 0.3 * r(), p = z => 7 / 8 * k * GW * Math.sqrt(h * z), s = suDeprem(k, h, d); yakin(s.V, topla(p, 0, d), 1e-4); yakin(s.M, topla(z => p(z) * (d - z), 0, d), 1e-4); }
  for (let i = 0; i < 60; i++) {
    const g = rast(r), w = duvar(g), a = agirliklar(w), x = duvarDenge(w, a, { phi: g.fi, del: g.del }, {}), K = kAktif(g.fi, { beta: w.beta, del: g.del }), ca = Math.cos(g.del * D), H0 = w.h + w.Hs, ef = (H, ha) => y => { const s = Math.max(0, y - (H - ha)); return w.gz * (y - s) + (w.su.gd - GW) * s; };
    // Arka ampatmanın ucundaki düşey düzlem
    const s = ef(a.H, w.su.ha); yakin(x.ps, K * topla(s, 0, a.H), 1e-5, 'itki'); yakin(x.Pw, topla(z => GW * Math.max(0, w.su.ha - z) - GW * Math.max(0, w.su.ho - z), 0, w.su.ha), 1e-4, 'su'); yakin(x.U, topla(t => GW * (w.su.ho + (w.su.ha - w.su.ho) * t / a.B), 0, a.B), 1e-6, 'kaldırma');
    // Gövde, temelin üstünden 0–1,5 m yukarıda
    const y = w.Hs - Math.min(1.5, w.Hs / 2) * r(), zk = H0 - y, sg = ef(H0, w.su.ha), p = t => K * ca * (sg(t) + w.q) + GW * Math.max(0, t - (H0 - w.su.ha)) - GW * Math.max(0, t - (H0 - w.su.ho)), e = govdeEtki(w, x, y); assert.ok(zk > 0);
    yakin(e.V, topla(p, 0, y), 1e-4, 'gövde V'); yakin(e.M, topla(t => p(t) * (y - t), 0, y), 1e-4, 'gövde M');
  }
});

test('su kaldırması varken gövde, ön ve arka ampatman birlikte dengede', () => {
  const r = R(41), ar = (a, b) => a + r() * (b - a); let n = 0;
  for (let i = 0; i < 300; i++) {
    const g = rast(r), w = duvar(g), a = agirliklar(w), E = r() < 0.5 ? 1 : 0, W = ar(1, 1.5), x = duvarDenge(w, a, { phi: g.fi, del: g.del }, { G: ar(1, 1.4), H: ar(1, 1.6), Q: ar(1, 1.6), W, E, kh: 0.1, kv: E ? 0.05 : 0 }); if (x.t.dis || !(x.N > 0)) continue; n++;
    const on = onEtki(w, x), ark = arkaEtki(w, a, x), dik = x.t.on(w.on + w.ta)[0] - x.t.on(w.on)[0], u = t => GW * (w.su.ho + (w.su.ha - w.su.ho) * t / a.B), kal = W * (u(w.on) + u(w.on + w.ta)) / 2 * w.ta;
    const e = w.yuz === 'arka' ? w.ta - w.tu : 0, s = Math.max(0, w.su.ha - w.h), egik = w.gz * e * w.Hs / 2 + (w.su.gd - w.gz) * e * s * s / w.Hs / 2, govde = x.gv * (w.gc * ((w.tu + w.ta) / 2 * w.Hs + w.ta * w.h) + egik), sev = x.gv * w.gz * Math.tan(w.beta * D) * (a.Lh - w.arka) ** 2 / 2;
    assert.ok(Math.abs(on.V - ark.V + dik + kal - govde - sev) < 1e-6 * a.W, `${i}: ${on.V} ${ark.V} ${dik} ${kal} ${govde} ${sev}`);
  }
  assert.ok(n > 200, n);
});

test('su düzeyi yükseldikçe devrilme, kayma ve toptan göçme kötüleşir; suyun çekildiği durum da denetlenir', () => {
  for (const k of KOD) {
    const oran = hwa => { const h = hes({ ...SU, hwa, hwo: 0 }, k), he = h.u.ozet.he, en = l => Math.max(...l.map(x => x.o)); return [en(he.dev), en(he.kay), 1 / h.u.ozet.tg.sta.F]; }; let p = null;
    for (const v of [50, 150, 250, 350, 445]) { const o = oran(v); if (p) o.forEach((x, i) => assert.ok(x >= p[i] - 1e-6, `${k} ${v} ${i}: ${x} < ${p[i]}`)); p = o; }
    const a = AY(k), g = { ...yeniG('istinat', a), kh: 0.12 }, kuru = hesap(g, a), su = hesap({ ...g, ...SU, hwa: 60, hwo: 60 }, a); assert.equal(su.hal.length, 2); for (const l of ['dev', 'kay', 'zem']) { assert.equal(su[l].length, 2 * kuru[l].length); assert.ok(Math.max(...su[l].map(x => x.o)) >= Math.max(...kuru[l].map(x => x.o)) - 1e-9, `${k} ${l}`); } // kuru durumdan iyi çıkamaz
  }
  const h = hes({ ...SU, hwa: 900 }); assert.equal(satir(h, 'Su düzeyi').durum, 'uyari'); yakin(h.u.ozet.he.w.su.ha, 4.45, 1e-9);
});

test('toptan göçme: φ = 0 iken kapalı çözüm, Bishop dilimleri', () => {
  // Kohezyonlu yamaç: F = cu·R·yay / ΣW·x; kayan kütlenin momenti ayrıca sayısal toplanır
  const S = { kat: [{ ust: [[-40, 0], [0, 0], [10, 5], [50, 5]], g: 18, fi: 0, c: 30 }], a: [-10, 0], b: [10, 30], dip: -20 }, H = hazirla(S);
  for (const [xo, zo, R_] of [[3, 9, 12], [2, 12, 14], [5, 8, 11]]) {
    const on = xo - Math.sqrt(R_ * R_ - zo * zo), ar = xo + Math.sqrt(R_ * R_ - (zo - 5) ** 2), c = { xo, zo, R: R_ }, alt = x => zo - Math.sqrt(R_ * R_ - (x - xo) ** 2), M = topla(x => 18 * (yuzey(H, x) - alt(x)) * (x - xo), on, ar, 20000), yay = R_ * (Math.asin((ar - xo) / R_) - Math.asin((on - xo) / R_));
    yakin(daire(H, c, on, ar, { n: 400 }).F, 30 * R_ * yay / M, 1e-3, `${xo}`);
    // Deprem: kh·ΣW·kol eklenir, kv ağırlığı ölçekler
    const Mk = topla(x => { const u = yuzey(H, x), b = alt(x); return 18 * (u - b) * (zo - (u + b) / 2); }, on, ar, 20000), kh = 0.15, kv = 0.075; yakin(daire(H, c, on, ar, { n: 400, kh, kv }).F, 30 * R_ * yay / (M * (1 - kv) + kh * Mk), 1e-3, 'deprem');
  }
  // Kohezyonsuz kuru yamaçta en elverişsiz yüzey yüzeye paralele yaklaşır: F → tanφ/tanβ
  const e = enKritik({ kat: [{ ust: [[-40, 0], [0, 0], [20, 10], [60, 10]], g: 18, fi: 35, c: 0.01 }], a: [-5, 15], b: [15, 30], dip: -20 }, { na: 15, nb: 15, ns: 9 }); yakin(e.F, Math.tan(35 * D) / 0.5, 0.03); assert.ok(e.F >= Math.tan(35 * D) / 0.5 - 1e-3);
});

test('toptan göçme: en elverişsiz daire, rastgele denenen binlerce daireden kötü; duvarı kesmez', () => {
  const r = R(91); let n = 0;
  for (let i = 0; i < 8; i++) {
    const g = rast(r, { dren: i % 2 === 0, bo: i % 4 === 3 ? 12 : 0, bh: 250, dis: i % 3 === 0, fb: 26 + 8 * r(), cb: 6 * r(), Df: 100, ona: true }), w = duvar(g), a = agirliklar(w), S = hazirla(kesit(w, a, tabakalar(g), {})), e = enKritik(S); assert.ok(e, 'daire yok');
    for (const [x, z] of S.ic) assert.ok(Math.hypot(x - e.xo, z - e.zo) <= e.R * 1.001, 'temelin köşesi dairenin içinde');
    let en = Infinity; for (let j = 0; j < 4000; j++) { const xo = a.B * (-1 + 3 * r()), zo = a.H * (0.6 + 2.5 * r()), R_ = a.H * (0.7 + 3 * r()), ys = x => yuzey(S, x), d = x => Math.hypot(x - xo, ys(x) - zo) - R_;
      if (!S.ic.every(([x, z]) => Math.hypot(x - xo, z - zo) <= R_)) continue; const bul = (p, q) => { if (d(p) * d(q) > 0) return null; for (let t = 0; t < 50; t++) { const m = (p + q) / 2; if (d(p) * d(m) <= 0) q = m; else p = m; } return (p + q) / 2; }, xa = bul(S.a[0], S.a[1]), xb = bul(S.b[0], S.b[1]); if (xa == null || xb == null || zo < ys(xb)) continue;
      const F = daire(S, { xo, zo, R: R_ }, xa, xb, { n: 60 }); if (F && isFinite(F.F)) { n++; en = Math.min(en, F.F); } }
    assert.ok(e.F <= en * 1.004, `${i}: aranan ${e.F}, rastgele ${en}`);
  }
  assert.ok(n > 2000, 'denenen daire ' + n);
});

test('toptan göçme: duvarın ve suyun olduğu kesitte aynı daire, noktalar tek tek malzemeye ayrılarak çözülünce aynı güvenlik', () => {
  const r = R(23);
  for (let i = 0; i < 6; i++) {
    const g = rast(r, { dren: i % 2 === 1, dw: 60, Df: 100, fb: 24 + 10 * r(), cb: 8 * r(), q: 10 }), w = duvar(g), a = agirliklar(w), t = toptan(g, AY('tr'), [{ w, a, ad: '' }], { kh: 0.1 }, 1), H0 = w.h + w.Hs, eg = w.ta - w.tu, tb = Math.tan(w.beta * D);
    const yer = (x, z) => { if (z < 0) return 'temel'; if (x >= 0 && x <= a.B && z <= w.h) return 'beton'; const f = eg * (z - w.h) / w.Hs, x0 = w.on + (w.yuz === 'on' ? f : 0), x1 = w.on + w.ta - (w.yuz === 'arka' ? f : 0); if (z >= w.h && z <= H0 && x >= x0 && x <= x1) return 'beton'; if (x > (z >= w.h ? x1 - 1e-9 : a.B)) return z <= H0 + Math.max(0, x - a.xt) * tb ? 'arka' : ''; return z <= w.Df ? 'on' : w.su && z <= w.su.ho ? 'su' : ''; };
    for (const d of [t.sta, t.dep]) {
      const kh = d.kh || 0, kv = d.kv || 0, n = 500, b = (d.xb - d.xa) / n, ust = H0 + (d.xb - a.xt) * tb + 0.2, dl = []; let S = 0;
      for (let c = 0; c < n; c++) {
        const x = d.xa + (c + 0.5) * b, si = (x - d.xo) / d.R, co = Math.sqrt(1 - si * si), z = d.zo - d.R * co, m = 500, dz = (ust - z) / m; let W = 0, Wd = 0, Mz = 0, ys = z;
        for (let k = 0; k < m; k++) { const zz = z + (k + 0.5) * dz, y = yer(x, zz); if (!y) continue; ys = zz; const gm = y === 'beton' ? 25 : y === 'su' ? GW : y === 'arka' ? w.su && zz < w.su.ha ? w.su.gd : w.gz : w.gb; W += gm * dz * b; if (y !== 'su') { Wd += gm * dz * b; Mz += gm * dz * b * zz; } }
        if (x > a.xt) { W += 10 * b; Wd += 10 * b; Mz += 10 * b * ys; } const y = yer(x, z + 1e-9), arka = y === 'arka', fi = arka ? w.fi : y === 'su' ? 0 : g.fb, u = GW * Math.max(0, (w.su ? w.su.ho + (w.su.ha - w.su.ho) * Math.min(1, Math.max(0, x / a.B)) : -0.6) - z), V = W * (1 - kv), tf = Math.tan(fi * D);
        S += V * si + kh * (Wd * d.zo - Mz) / d.R; dl.push([(y === 'temel' ? g.cb * b : 0) + (V - u * b) * tf, co, si, tf]);
      }
      let F = 1; for (let k = 0; k < 100; k++) F = dl.reduce((s, [p, co, si, tf]) => s + Math.max(0, p / (co + si * tf / F)), 0) / S; yakin(d.F, F, 0.01, `${i} ${kh ? 'deprem' : 'statik'}`);
    }
  }
});

test('toptan göçme: dolgu ve zemin dayanımı, öndeki şev, deprem ve yönetmeliğin katsayıları sonuca yansır', () => {
  const F = (ek = {}, k = 'tr', ay = {}) => hes(ek, k, ay).u.ozet.tg, t = F();
  assert.ok(F({ fi: 26 }).sta.F < F({ fi: 38 }).sta.F - 0.02, 'dolgu φ′'); assert.ok(F({ fb: 24 }).sta.F < t.sta.F && F({ cb: 10 }).sta.F > t.sta.F); assert.ok(F({ bo: 20, bh: 400 }).sta.F < t.sta.F - 0.05, 'öndeki şev'); assert.ok(F({ q: 40 }).sta.F < t.sta.F); assert.ok(F({ dw: 0 }).sta.F < t.sta.F, 'yeraltı suyu');
  assert.equal(t.sta.lim, 1.1); assert.equal(t.dep.lim, 1.1); yakin(t.dep.kh, 0.2 * 0.6, 1e-9); yakin(Math.abs(t.dep.kv), 0.06, 1e-9); assert.ok(t.dep.F < t.sta.F); assert.equal(F({ FSg: 1.5 }).sta.lim, 1.5); assert.equal(F({ FSg: 1.5 }).dep.lim, 1.1);
  const c = F({}, 'aci'); assert.deepEqual([c.sta.lim, c.dep.lim, c.dep.kh, c.dep.kv], [1.5, 1.1, 0.12, 0]); const e = F({}, 'ec'); assert.equal(e.sta.lim, 1); yakin(e.dep.kh, 0.1, 1e-9); yakin(F({ yak: 'da2' }, 'ec').sta.lim, 1.485, 1e-9);
  // DA1-2: tanφ′ ve c′ 1,25'e bölünmüş; ek yük yokken katsayısız güvenliğin 1/1,25'i
  const x = { q: 0, cb: 4 }; yakin(F(x, 'ec').sta.F * 1.25, F(x, 'tr').sta.F, 2e-3);
  // cu verilirse kısa süreli durum ayrıca çözülür, en elverişsizi alınır
  const k = F({ cuz: 25 }); assert.match(k.sta.ad, /cu ile/); assert.ok(k.sta.F < t.sta.F); assert.ok(F({ cuz: 400 }).sta.F <= t.sta.F + 1e-9); assert.match(F({ cuz: 400 }).sta.ad, /φ′/);
  // Yumuşak ara tabaka tek tabakalı sonucu düşürür
  const kat = [{ ad: 'kum', t: 1, g: 18, fi: 30, c: 0, cu: '', Es: 35, cr: '' }, { ad: 'yumuşak kil', t: 3, g: 17, fi: 20, c: 2, cu: '', Es: 5, cr: '' }, { ad: 'çakıl', t: 5, g: 20, fi: 38, c: 0, cu: '', Es: 80, cr: '' }]; assert.ok(F({ kt: true, kat }).sta.F < t.sta.F - 0.02);
});

test('oturma: kapalı çözümler ve çizgi yüklerin toplamı', () => {
  const genis = [[-1e4, 1e4, 100]]; yakin(oturma({ B: 2, yuk: genis, L: [{ t: 5, g: 18, Es: 10 }], zk: 5 }).ort, 0.05, 1e-3); yakin(oturma({ B: 2, yuk: genis, L: [{ t: 2, g: 18, Es: 10 }, { t: 9, g: 18, Es: 40 }], zk: 6 }).ort, 0.02 + 0.01, 1e-3); // Δσ·H/Es
  const cc = oturma({ B: 2, yuk: genis, L: [{ t: 4, g: 18, cr: 0.15 }], zk: 4, su: 1, s0: 20 }).ort; yakin(cc, topla(z => { const s = 20 + 18 * z - GW * Math.max(0, z - 1); return 0.15 * Math.log10((s + 100) / s); }, 0, 4), 2e-3);
  const r = R(13); for (let i = 0; i < 60; i++) { const x = 8 * r() - 4, z = 0.3 + 5 * r(), b = 0.5 + 3 * r(); yakin(seritYuk(80, -b, b, x, z), topla(t => 2 * 80 / Math.PI * z ** 3 / ((x - t) ** 2 + z * z) ** 2, -b, b), 1e-4, 'Boussinesq'); } yakin(seritYuk(80, -1, 1, 0, 1), 80 * 0.8183, 1e-3);
  // Önde büyük basınç duvarı öne döndürür; bakışık yükte dönme yok; iki kat Es yarı oturma
  const u = oturma({ B: 3, yuk: [[0, 1, 200], [1, 2, 120], [2, 3, 40]], L: [{ t: 9, g: 18, Es: 20 }], zk: 6 }), d = oturma({ B: 3, yuk: [[0, 3, 120]], L: [{ t: 9, g: 18, Es: 20 }], zk: 6 }); assert.ok(u.on > u.arka * 1.3); yakin(d.on, d.arka, 1e-9);
  const w = duvar(varsayilan), a = agirliklar(w), x = duvarDenge(w, a, { phi: 32, del: 0 }, { q: 1 }), o = (Es, y = {}) => duvarOturma(w, a, x, [{ t: 9, g: 18, Es }], { zk: 6, ...y }); yakin(o(20).ort, 2 * o(40).ort, 1e-9); assert.ok(o(20, { yd: false }).arka < o(20).arka); // yeni dolgu arka ucu oturtur
});

test('oturma ve toptan göçmede eksik veri uygun sayılmaz, boş tabaka tablosu çökertmez', () => {
  for (const k of KOD) {
    assert.equal(hes({}, k).sonuc.eksik, 0, k); for (const s of ['Toptan göçme, statik', 'Toptan göçme, deprem', 'Oturma', 'Duvarın dönmesi']) assert.ok(satir(hes({}, k), s), k);
    for (const [ek, ad] of [[{ Es: '' }, 'Oturma'], [{ fb: '', cb: '' }, 'Toptan göçme'], [{ gb: '' }, 'Toptan göçme'], [{ kt: true, kat: [] }, 'Toptan göçme'], [{ kt: true, kat: [] }, 'Oturma'], [{ kt: true, kat: [{ ad: '', t: 3, g: 18, fi: 30 }] }, 'Oturma'], [{ ...SU, hwa: '' }, 'Su basıncı'], [{ ...SU, gd: '' }, 'Su basıncı']]) {
      const h = hes(ek, k); assert.ok(!h.hata, h.ayrinti); assert.ok(satir(h, ad).eksik, `${k} ${ad} ${JSON.stringify(ek)}`); assert.notEqual(h.sonuc.sonuc, 'uygun'); assert.ok(!/NaN|undefined/.test(JSON.stringify(h.liste)), k); zeminCizim(h.u.zk); }
    const s = satir(hes({ Es: 3 }, k), 'Oturma'); assert.equal(s.durum, 'uygunsuz'); assert.ok(s.deger > 50);
  }
});

test('3.5.1 ile kaydedilmiş duvar açılır: yeni zemin bilgileri boş gelir, eski hesabı değişmez', () => {
  const D0 = bos('tr'), g = { ...yeniG('istinat', D0.ayar) }; for (const k of ['hwa', 'hwo', 'gd', 'gec', 'dw', 'kt', 'kat', 'cuz', 'Es', 'zk', 'bo', 'bh', 'yd', 'otl', 'FSg']) delete g[k];
  D0.ayar = { ...D0.ayar, ...DEP.tr }; D0.elemanlar.push({ id: 'e1', tip: 'istinat', ad: 'D1', imalat: '', benzer: 1, g }); const P = yukle(JSON.stringify(D0)), e = (P.D || P).elemanlar[0]; assert.equal(e.g.Es, ''); assert.deepEqual(e.g.kat, []); assert.equal(e.g.dren, true);
  const h = hesapla(e, D0.ayar, [e]), y = hes({ kh: '' }); assert.ok(satir(h, 'Oturma').eksik); for (const s of ['Devrilme, statik', 'Devrilme, deprem', 'Kayma, statik', 'Kayma, deprem', 'Zemin gerilmesi, statik', 'Gövde dibi']) { assert.equal(satir(h, s).deger, satir(y, s).deger, s); assert.equal(satir(h, s).sinir, satir(y, s).sinir, s); }
});

test('zemin kesiti: su öndeki yüzü aşmaz, çizim ve DXF tam; sağlanmayan satırda iki sayı ayrı görünür', () => {
  const h = hes({ bo: 20, bh: 300, dw: 0 }), q = zeminCizim(h.u.zk), yer = (l, x) => { for (let i = 1; i < l.length; i++) if (l[i][0] >= x && l[i][0] > l[i - 1][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l.at(-1)[1]; };
  assert.ok(q.su.length); for (const [x, z] of q.su[0]) if (x < 0) assert.ok(z <= yer(q.on, x) + 1e-6, `x ${x}: su ${z}, yüz ${yer(q.on, x)}`); assert.equal(q.D.length, 2); for (const d of q.D) for (const [x, z] of d.l) assert.ok(isFinite(x + z) && x >= q.kutu[0] - 1e-9 && x <= q.kutu[2] + 1e-9 && z >= q.kutu[1] - 1e-9);
  for (const k of KOD) { const P = { ...bos(k), ayar: AY(k) }; P.elemanlar.push(hes(SU, k).e); const s = Buffer.from(dxf(P, projeHesap(P))).toString('latin1').split(/\r?\n/); assert.ok(!/NaN|undefined|Infinity/.test(s.join(' '))); for (const b of ['ZEMIN', 'SU', 'KAYMA']) assert.ok(s.filter((x, i) => x === b && s[i - 1].trim() === '8').length > 3, `${k} ${b}`); }
  assert.equal(karsilasMetni({ deger: 1.4962, sinir: 1.5, yon: '<' }).replace('.', ','), '1,496 < 1,5'); assert.equal(karsilasMetni({ deger: 1.62, sinir: 1.5, yon: '≥' }), '1,62 ≥ 1,5');
});
