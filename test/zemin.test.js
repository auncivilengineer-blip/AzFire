/* İstinat duvarı ve kazıklı temel: itki katsayıları kama dengesiyle, duvar ve kazık grubu elle, geometri, eksik veri, çizim. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VARSAYILAN, kesimBoyu, dogrula, satirdanPoz, haritaOner } from '../src/motor/cekirdek.js';
import { yolBoyu } from '../src/motor/yol.js';
import { yeniG, hesapla, projeHesap } from '../src/motor/eleman.js';
import { bos } from '../src/motor/proje.js';
import { kAktif, kPasif, taban, tasimaKats, agirliklar, duvarDenge, govdeEtki, onEtki, arkaEtki } from '../src/motor/zemin.js';
import { duvar, yeterArka, hesap } from '../src/motor/tipler/istinat.js';
import { kazikYer, kazikYuk, yatayKazik, kazikCevre, kafes, yanKazik } from '../src/motor/kazik.js';
import { sistem, yeterBoy, yukler, zeminDirenci, spiral } from '../src/motor/tipler/kazikli.js';
import { dxf } from '../src/cikti/dxf.js';
const D = Math.PI / 180, KOD = ['tr', 'aci', 'ec'], DEP = { tr: { SDS: 0.6, dts: '2' }, aci: { SDS: 0.6, sdc: 'D' }, ec: { agS: 0.2 } };
const yakin = (x, y, oran, ad = '') => assert.ok(Math.abs(x - y) <= Math.abs(y) * oran + 1e-9, `${ad} ${x} ≈ ${y}`);
const R = t => { let s = t; return () => (s = (s * 48271) % 2147483647) / 2147483647; }, AY = k => bos(k).ayar;
const hes = (tip, ek = {}, k = 'tr', ay = {}) => { const ayar = { ...AY(k), ...ay }, e = { id: 'e1', tip, ad: 'X', benzer: 1, g: { ...yeniG(tip, ayar), ...ek } }; return { e, ayar, ...hesapla(e, ayar, [e]) }; };
const satir = (h, ad) => { const x = h.liste.find(c => c.ad === ad); assert.ok(x, ad + ' yok: ' + h.liste.map(c => c.ad).join(', ')); return x; };

test('hazır değerlerle iki eleman üç yönetmelikte ve bütün süneklik düzeylerinde uygun', () => {
  for (const k of KOD) for (const suneklik of ['yuksek', 'sinirli', 'normal']) for (const t of ['istinat', 'kazikli']) { const h = hes(t, {}, k, { suneklik }); assert.ok(!h.hata, t + ' ' + h.ayrinti); assert.deepEqual(h.liste.filter(x => x.durum === 'uygunsuz').map(x => x.ad), [], `${k} ${suneklik} ${t}`); }
});

test('etkin ve pasif itki katsayıları, kayma düzlemi taranarak bulunan kama dengesiyle aynı', () => {
  const r = R(7);
  for (let i = 0; i < 150; i++) {
    const f = 25 + 15 * r(), th = r() < 0.4 ? 0 : 12 * r(), b = Math.max(0, (f - th - 3) * 0.8 * r()), de = f * 2 / 3 * r(); let en = 0, az = Infinity;
    // Kama: 1 m yüksekliğinde düşey arka yüz, γ = 1. Ağırlık düşeyden th kadar eğik; düzlemdeki tepki normalden φ kadar sapar
    for (let a = b + 0.02; a < 90; a += 0.02) { const s = (a - f) * D, W = 0.5 * Math.cos(a * D) * Math.cos(b * D) / Math.sin((a - b) * D) / Math.cos(th * D), P = W * Math.sin(s + th * D) / Math.cos(s - de * D); if (Math.cos(s - de * D) > 0.01 && P > en) en = P; }
    yakin(kAktif(f, { beta: b, del: de, th }), 2 * en, 2e-4, `Ka φ=${f} β=${b} δ=${de} θ=${th}`);
    for (let a = 1; a < 89 - f; a += 0.02) { const s = (a + f) * D, W = 0.5 / Math.tan(a * D) / Math.cos(th * D), P = W * Math.sin(s - th * D) / Math.cos(s); if (P > 0 && P < az) az = P; }
    yakin(kPasif(f, { th }), 2 * az, 2e-4, `Kp φ=${f} θ=${th}`);
  }
  yakin(kAktif(30), 1 / 3, 1e-9); yakin(kPasif(30), 3, 1e-9); const k = tasimaKats(30); yakin(k.Nq, 18.4, 2e-3); yakin(k.Nc, 30.14, 1e-3); yakin(k.Ng, 20.1, 2e-3);
});

test('taban basıncı: toplamı N, ağırlık merkezi bileşkenin altında; tabandan kopmada da', () => {
  const r = R(11);
  for (let i = 0; i < 200; i++) { const B = 1 + 5 * r(), N = 50 + 400 * r(), x = B * (0.04 + 0.92 * r()), t = taban(B, N, x), n = 4000; let V = 0, M = 0; for (let j = 0; j < n; j++) { const s = (j + 0.5) * B / n, q = t.q(s) * B / n; V += q; M += q * s; } yakin(V, N, 2e-3, 'N'); yakin(M / V, x, 2e-3, 'x'); const a = B * r(), [Va, Ma] = t.on(a); let v = 0, m = 0; for (let j = 0; j < n; j++) { const s = (j + 0.5) * a / n, q = t.q(s) * a / n; v += q; m += q * (a - s); } assert.ok(Math.abs(Va - v) < N * 2e-3 && Math.abs(Ma - m) < N * B * 2e-3, `${B} ${x} ${a}`); }
});

test('istinat duvarı: devrilme, kayma ve gövde momenti elle (düz dolgu, δ = 0)', () => {
  const h = hes('istinat', { yuz: 'on', tu: 25, ta: 45, q: 10, ona: false }), Ka = Math.tan(29 * D) ** 2, H = 4.45, Hs = 4, B = 3.6;
  const Pg = Ka * 18 * H * H / 2, Pq = Ka * 10 * H, MO = Pg * H / 3 + Pq * H / 2;
  const W = [[25 * 0.25 * Hs, 1.0 + 0.125], [25 * 0.2 * Hs / 2, 0.8 + 0.4 / 3], [25 * B * 0.45, B / 2], [18 * 2.35 * Hs, B - 2.35 / 2]], N = W.reduce((t, p) => t + p[0], 0), MR = W.reduce((t, p) => t + p[0] * p[1], 0);
  const s = satir(h, 'Devrilme, statik'); yakin(s.deger, 1.6 * MO, 1e-3); yakin(s.sinir, 0.9 * MR, 1e-3);
  const k = satir(h, 'Kayma, statik'); yakin(k.deger, 1.6 * (Pg + Pq), 1e-3); yakin(k.sinir, 0.9 * N * 0.55 / 1.1, 1e-3);
  yakin(satir(h, 'Gövde dibi').deger, 1.6 * (Ka * 18 * Hs ** 3 / 6 + Ka * 10 * Hs * Hs / 2), 1e-3);
});

test('istinat duvarı: gövde, ön ve arka ampatman birleşim bölgesinde dengede', () => {
  const r = R(31), ar = (a, b) => a + r() * (b - a);
  for (let i = 0; i < 200; i++) {
    const g = { ...yeniG('istinat', AY('tr')), Hs: ar(200, 600), tu: 25, ta: ar(25, 60), h: ar(35, 70), on: ar(40, 150), arka: ar(150, 400), beta: ar(0, 15), del: ar(0, 15), yuz: r() < 0.5 ? 'on' : 'arka', q: ar(0, 20), dis: false }, w = duvar(g), a = agirliklar(w), e = r() < 0.5 ? 1 : 0;
    const x = duvarDenge(w, a, { phi: 32, del: g.del }, { G: ar(0.9, 1.4), H: ar(1, 1.6), Q: ar(1, 1.6), E: e, kh: 0.15, kv: e ? 0.075 : 0 }); if (x.t.dis || x.x < 0.02) continue;
    // Düşey denge: taban tepkisi = ağırlıklar + itkinin düşeyi; ampatman kesmeleri ve gövdenin altındaki parça
    const on = onEtki(w, x), ark = arkaEtki(w, a, x), [V1] = x.t.on(w.on), [V2] = x.t.on(w.on + w.ta), dik = V2 - V1;
    const egik = w.yuz === 'arka' ? w.gz * (w.ta - w.tu) * w.Hs / 2 : 0, govde = x.gv * (w.gc * ((w.tu + w.ta) / 2 * w.Hs + w.ta * w.h) + egik), sev = x.gv * w.gz * Math.tan(w.beta * D) * (a.Lh ** 2 - w.arka ** 2 - 2 * (a.Lh - w.arka) * w.arka) / 2;
    assert.ok(Math.abs(on.V - ark.V + dik - govde - sev) < 1e-6 * x.N + 1e-6, `düşey ${on.V} ${ark.V} ${dik} ${govde} ${sev}`);
    const k = govdeEtki(w, x, w.Hs); assert.ok(k.V > 0 && k.M > 0 && k.V < x.V + 1e-9);
  }
});

test('istinat duvarı: önerilen arka ampatman yeter, 5 cm kısası yetmez; deprem ve eksik veri', () => {
  for (const k of KOD) { const g = { ...yeniG('istinat', AY(k)), arka: 60 }, a = AY(k), y = yeterArka(g, a), ok = x => { const h = hesap({ ...g, arka: x }, a); return [...h.dev, ...h.kay, ...h.zem].every(s => s.o <= 1); }; assert.ok(y > 60, k); assert.ok(ok(y) && !ok(y - 5), `${k} ${y}`); const h = hes('istinat', { arka: 60 }, k); assert.ok(h.liste.some(s => s.durum === 'uygunsuz' && /\d+ cm/.test(s.not || '')), k); }
  for (const k of KOD) {
    const s = hes('istinat', { kh: 0.2 }, k, DEP[k]); assert.ok(satir(s, 'Devrilme, deprem') && satir(s, 'Kayma, deprem')); assert.equal(s.sonuc.eksik, 0, k);
    assert.ok(hes('istinat', { kh: '' }, k, { ...DEP[k], SDS: '', agS: '' }).sonuc.eksik > 0, k + ' deprem verisi yok');
    for (const [ek, ad] of [[{ q: '' }, 'Ek yük'], [{ dren: false }, 'Su basıncı'], [{ qt: '' }, 'Zemin gerilmesi']]) { const h = hes('istinat', { kh: 0.2, ...ek }, k, DEP[k]); assert.ok(satir(h, ad).eksik, k + ad); assert.notEqual(h.sonuc.sonuc, 'uygun'); }
  }
  assert.equal(satir(hes('istinat', { beta: 35 }), 'Dolgu eğimi').durum, 'uygunsuz');
});

test('kazık grubu: kuvvet ve moment dengesi, çubuk–bağ modeli ve kolon yüzündeki etkiler', () => {
  const r = R(5);
  for (let i = 0; i < 200; i++) {
    const nx = 2 + Math.floor(r() * 3), ny = 1 + Math.floor(r() * 4), y = kazikYer({ nx, ny, sx: 1.5 + r(), sy: 1.5 + r(), orta: r() < 0.5 }), N = 3000 * r(), Mx = 500 * r(), My = ny > 1 ? 400 * r() : 0, k = kazikYuk(y, N, Mx, My), T = f => k.R.reduce((t, q, j) => t + q * f(y[j]), 0);
    yakin(T(() => 1), N, 1e-9); yakin(T(p => p[0]), Mx, 1e-6); if (ny > 1) yakin(T(p => p[1]), My, 1e-6); assert.equal(k.bosY, ny === 1);
  }
  const y = kazikYer({ nx: 2, ny: 2, sx: 2, sy: 2 }), q = kafes(y, [1000, 1000, 1000, 1000], 0.9); yakin(q.Tx, 2000 / 0.9, 1e-9); yakin(q.aci, Math.atan(0.9 / Math.SQRT2) / D, 1e-9);
  const m = yanKazik(y, [1000, 900, 1000, 900], 0, 0.3); yakin(m.V, 2000, 1e-9); yakin(m.M, 2000 * 0.7, 1e-9);
  yakin(kazikCevre({ D: 0.6, a: 0.4, ax: 9, ay: 9 }), 2 * Math.PI * 0.7, 1e-9); yakin(kazikCevre({ D: 0.6, a: 0.4, ax: 0.5, ay: 0.5 }), Math.PI / 2 * 0.7 + 1, 1e-9);
});

test('yatay yüklü kazık: sonlu farkla çözülen kirişin baş momenti ve ötelenmesi', () => {
  // EI·y'''' + k(z)·y = 0; başta dönme yok ve kesme H, uçta moment ve kesme yok
  const coz = (EI, L, kf, H) => {
    const n = 400, h = L / n, N = n + 5, A = Array.from({ length: N }, () => new Float64Array(6)), b = new Float64Array(N), M = Array.from({ length: N }, () => new Map());
    const ek = (i, j, v) => M[i].set(j, (M[i].get(j) || 0) + v); let s = 0; // j: düğüm + 2
    ek(s, 1, -1); ek(s++, 3, 1); [[0, -1], [1, 2], [3, -2], [4, 1]].forEach(([j, v]) => ek(s, j, v)); b[s++] = H * 2 * h ** 3 / EI;
    for (let i = 0; i <= n; i++) { [1, -4, 6, -4, 1].forEach((v, j) => ek(s, i + j, v)); ek(s, i + 2, kf(i * h) * h ** 4 / EI); s++; }
    [1, -2, 1].forEach((v, j) => ek(s, n + 1 + j, v)); s++; [[0, -1], [1, 2], [3, -2], [4, 1]].forEach(([j, v]) => ek(s, n + j, v));
    const x = new Float64Array(N); // satır değiştirmeli Gauss; matris bantlı
    for (let c = 0; c < N; c++) { let p = -1, en = 0; for (let i = c; i < Math.min(N, c + 8); i++) { const v = Math.abs(M[i].get(c) || 0); if (v > en) { en = v; p = i; } } [M[c], M[p]] = [M[p], M[c]]; [b[c], b[p]] = [b[p], b[c]]; for (let i = c + 1; i < Math.min(N, c + 8); i++) { const v = M[i].get(c); if (!v) continue; const f = v / M[c].get(c); for (const [j, w] of M[c]) ek(i, j, -f * w); M[i].delete(c); b[i] -= f * b[c]; } }
    for (let i = N - 1; i >= 0; i--) { let t = b[i]; for (const [j, v] of M[i]) if (j > i) t -= v * x[j]; x[i] = t / M[i].get(i); }
    return { y: Math.abs(x[2]), M: Math.abs(EI * (x[1] - 2 * x[2] + x[3]) / h ** 2) };
  };
  const EI = 3e7 * Math.PI * 0.65 ** 4 / 64, a = yatayKazik({ H: 60, EI, L: 15, nh: 5000 }), s = coz(EI, 15, z => 5000 * z, 60); yakin(a.M, s.M, 0.02, 'M nh'); yakin(a.y, s.y, 0.02, 'y nh'); assert.ok(a.uzun);
  const c = yatayKazik({ H: 60, EI, L: 20, ks: 20000 }), t = coz(EI, 20, () => 20000, 60); yakin(c.M, t.M, 0.02, 'M k'); yakin(c.y, t.y, 0.02, 'y k'); assert.ok(c.uzun && !yatayKazik({ H: 60, EI, L: 4, ks: 20000 }).uzun);
});

test('kazık taşıma gücü elle: tabakalar, negatif sürtünme, güvenlik katsayıları', () => {
  const z = [{ ad: 'a', t: 4, qs: -20 }, { ad: 'b', t: 6, qs: 45 }, { ad: 'c', t: 8, qs: 65 }], ek = { zemin: z, qb: 3500, D: 65, Lp: 1500 }, c = Math.PI * 0.65, Qs = c * (6 * 45 + 5 * 65), Qb = c * 0.65 / 4 * 3500, Qn = c * 80;
  const d = (k, e2 = {}, kg = 1) => { const a = AY(k), g = { ...yeniG('kazikli', a), ...ek, ...e2 }; return zeminDirenci(g, a, sistem(g)).al(kg).tek; };
  yakin(d('tr'), Qb / 2 + Qs / 1.5 - Qn, 1e-9); yakin(d('tr', { yt: true }), Qb / 1.5 + Qs / 1.3 - Qn, 1e-9); yakin(d('aci'), (Qb + Qs) / 3 - Qn, 1e-9); yakin(d('aci', { yt: true }), (Qb + Qs) / 2 - Qn, 1e-9);
  yakin(d('ec', { ksi: 1.4, yap: 'fore' }, 1.35), (Qb / 1.25 + Qs) / 1.4 - 1.35 * Qn, 1e-9); yakin(d('ec', { ksi: 1.4, yap: 'fore' }, 1), (Qb / 1.6 + Qs / 1.3) / 1.4 - Qn, 1e-9); yakin(d('ec', { ksi: 1.4, yak: 'da2' }, 1.35), (Qb + Qs) / 1.1 / 1.4 - 1.35 * Qn, 1e-9);
  for (const k of KOD) { const a = AY(k), g = { ...yeniG('kazikli', a), Lp: 700 }, y = yeterBoy(g, a), ok = Lp => { const q = { ...g, Lp }, s = sistem(q), Z = zeminDirenci(q, a, s); return yukler(q, s).filter(x => x.ze).every(x => x.T.max <= Z.al(x.kg).tek); }; assert.ok(y > 700 && ok(y) && !ok(y - 50), `${k} ${y}`); assert.ok(satir(hes('kazikli', { Lp: 700 }, k), 'En yüklü kazık').not.includes('cm')); }
});

test('kazıklı temel: eksik veri uygun sayılmaz, sığmayan yerleşim uyarılır', () => {
  for (const k of KOD) {
    assert.equal(hes('kazikli', {}, k).sonuc.eksik, 0, k);
    for (const [ek, ad] of [[{ qb: '', zemin: [] }, 'En yüklü kazık'], [{ Qty: '' }, 'Kazık başına yatay yük'], [{ nh: '' }, 'Kazık başı momenti'], [{ yukler: [] }, 'Başlıkta eğilme, kesme, zımbalama']]) { const h = hes('kazikli', ek, k); assert.ok(!h.hata, h.ayrinti); assert.ok(satir(h, ad).eksik, k + ' ' + ad); assert.notEqual(h.sonuc.sonuc, 'uygun'); }
    const kisa = hes('kazikli', { Lp: 2000 }, k); assert.ok(kisa.liste.some(x => x.ad === 'Zemin tabakaları' && x.durum === 'uyari'), k);
    assert.ok(hes('kazikli', { Bx: 240, By: 240 }, k).liste.some(x => /başlık kenarına/.test(x.ad) && x.durum === 'uygunsuz'), k); assert.ok(hes('kazikli', { sx: 60, sy: 60 }, k).liste.some(x => x.ad === 'Kazık aralığı' && x.durum === 'uygunsuz'), k);
  }
});

test('240 rastgele duvar ve kazıklı temelde çubuk boyu kesim boyuna eşit, çubuklar betonun içinde', () => {
  const r = R(77), ar = (a, b, k = 5) => Math.round((a + r() * (b - a)) / k) * k, sec = l => l[Math.floor(r() * l.length)];
  const u = {
    istinat: () => { const tu = ar(20, 40); return { Hs: ar(150, 700), tu, ta: tu + ar(0, 50), yuz: sec(['on', 'arka']), h: ar(35, 90), on: ar(30, 180), arka: ar(100, 450), L: ar(300, 1100), pp: ar(3, 6, 1), pt: ar(5, 8, 1), dis: r() < 0.4, dk: ar(30, 60), dg: ar(35, 60), dyer: sec(['govde', 'topuk']), beta: ar(0, 20), cv: sec([12, 14, 16, 20, 25]), sv: ar(10, 25), ek: sec(['filiz', 'filiz', 'tek']), cf: sec([10, 12]), ch: sec([8, 10, 12]), cax: sec([12, 16, 20]), cux: sec([12, 16, 20, 25]), gon: sec([0, 20, 30]), cd: sec([10, 12]) }; },
    kazikli: () => { const D = ar(30, 120), nx = ar(1, 3, 1), ny = ar(nx === 1 ? 2 : 1, 3, 1), s = D * (2.5 + r()), B = n => (n - 1) * s + D + ar(30, 80); return { D, nx, ny, sx: s, sy: s, Bx: B(nx), By: B(ny), orta: r() < 0.3, h: ar(60, 160), cx: 40, cy: 50, Lp: ar(600, 2200), gm: ar(5, 10, 1), pt: ar(10, 12, 1), cax: sec([14, 16, 20, 25]), cay: sec([14, 16, 20, 25]), sax: ar(10, 25), gon: sec([0, 25, 40]), ustVar: r() < 0.7, np: ar(6, 16, 1), cp: sec([12, 14, 16, 20]), cs: sec([8, 10]), ss: ar(6, 12, 1), sn: ar(15, 25, 1), Ls: ar(60, 400), pk: ar(5, 8, 1) }; }
  };
  const icte = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j], L = Math.hypot(d - a, e - b) || 1, s = Math.max(0, Math.min(1, ((x - a) * (d - a) + (z - b) * (e - b)) / L / L)); if (Math.hypot(x - a - s * (d - a), z - b - s * (e - b)) < 0.3) return true; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
  let n = 0;
  for (const tip of ['istinat', 'kazikli']) for (let i = 0; i < 120; i++) {
    const ek = u[tip](), k = KOD[i % 3], h = hes(tip, ek, k, i % 2 ? DEP[k] : {}), kim = `${tip} ${k} ${JSON.stringify(ek)}`; assert.ok(!h.hata, kim + ' ' + h.ayrinti);
    assert.ok(h.u.beton > 0 && h.u.kalip > 0 && h.liste.length > 8, kim);
    for (const c of h.liste) if ('deger' in c) assert.ok(!Number.isNaN(c.deger) && !Number.isNaN(c.sinir) && !/NaN|undefined/.test(`${c.hesap || ''}${c.not || ''}`), `${kim} ${c.ad} ${c.deger} ${c.sinir} ${c.hesap}`); else assert.ok(!/NaN|undefined/.test(c.metin), `${kim} ${c.ad} ${c.metin}`);
    const ic = (x, y, z) => h.u.govde.some(g => !g.komsu && (g.tip === 'silindir' ? Math.hypot(x - (g.x || 0), y - (g.y || 0)) <= g.r + 0.3 && z >= g.z - 0.3 && z <= g.z + g.dz + 0.3 : x >= g.x - 0.3 && x <= g.x + g.dx + 0.3 && y >= g.y - 0.3 && y <= g.y + g.dy + 0.3 && z >= g.z - 0.3 && z <= g.z + g.dz + 0.3 && (!g.poly || icte(g.poly, x, z))));
    for (const t of h.u.takimlar) {
      const L = kesimBoyu(t, h.ayar) / 10; n += t.yer.length;
      for (const v of t.varyant) { const y = v.reduce((s, p) => s + yolBoyu(p), 0); assert.ok(Math.abs(L - y) <= (t.sekil === 'SPIRAL' ? 1.5 + L * 2e-4 : 1.3), `${kim} ${t.ad}: ${L} ${y}`); }
      for (const [x, y, z, v] of t.yer) for (const p of t.varyant[v || 0]) for (const q of p) assert.ok(ic(x + q[0], y + q[1], z + q[2]), `${kim} ${t.ad}: ${[x + q[0], y + q[1], z + q[2]].map(a => a.toFixed(1))}`);
    }
  }
  console.log('   denetlenen çubuk: ' + n);
});

test('spiral: helisin tam boyu, kesim boyu ve Excel satırından okuma', () => {
  const q = spiral(50, 10, 10, 0, 103), n = 100 / 10, el = (n * Math.hypot(Math.PI * 49, 10) + 3 * Math.hypot(Math.PI * 49, 1)); yakin(q.boy, el, 1e-9); yakin(yolBoyu(q.yol), el, 1e-3); assert.ok(Math.max(...q.yol.map(p => p[2])) <= 103.01);
  const p = { cap: 10, sekil: 'SPIRAL', a: 50, b: 10, c: 2000, adet: 4 }; assert.ok(Math.abs(kesimBoyu(p, VARSAYILAN) - 20000) <= 10); assert.deepEqual(dogrula(p), []);
  const t = [['Poz', 'Şekil', 'Çap (mm)', 'a (cm)', 'b (cm)', 'c (cm)', 'Adet'], ['5', 'Spiral', '10', '50', '10', '2000', '4']], o = haritaOner(t), s = satirdanPoz(t, o.harita, o.baslik, 'sutun'); assert.deepEqual(s.pozlar.map(x => [x.sekil, x.a, x.b, x.c, x.adet]), [['SPIRAL', 50, 10, 2000, 4]]);
});

test('dxf: duvar ve kazıklı temel üç yönetmelikte çizilir, bütün pozlar çizimde', () => {
  for (const k of KOD) {
    const P = bos(k); ['istinat', 'kazikli'].forEach((t, i) => P.elemanlar.push({ id: 'e' + i, tip: t, ad: 'X' + i, imalat: '', benzer: 1, g: { ...yeniG(t, P.ayar), ...(i ? {} : { dis: true }) } })); const H = projeHesap(P);
    for (const e of P.elemanlar) { const b = Buffer.from(dxf(P, H, [e.id])).toString('latin1'), s = b.split(/\r?\n/); assert.ok(!/NaN|undefined|Infinity/.test(b), k + ' ' + e.tip); assert.equal(s.filter(x => x === 'POLYLINE').length, s.filter(x => x === 'SEQEND').length); for (const p of H.pozlar.filter(p => p.el === e.id)) assert.ok(s.includes(p.poz), `${k} ${e.tip} ${p.poz}`); }
  }
});
