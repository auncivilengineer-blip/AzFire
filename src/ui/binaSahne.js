/* Binanın üç boyutlu sahnesi: taşıyıcı sistem, kuvvet diyagramları, şekil değiştirme, mod şekilleri. Uzunluklar sahnede cm’dir */
import { Sahne, renkOku, T } from './sahne3b.js';
import { oku } from '../motor/tasiyici/analiz.js';
import { durumVek } from './binaAd.js';

const CM = 100, ADIM = 8, KARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const an = (x, y, z) => Math.round(x * 1000) + ',' + Math.round(y * 1000) + ',' + Math.round(z * 1000);

export class BinaSahne extends Sahne {
  constructor(kap, o = {}) { super(kap, { yon: [-.8, -1.6, .72], pay: 1.08, ...o }); this.r.localClippingEnabled = false; this.cam.fov = 28; }
  /* v: { G: geometri, s: çözüm, tur, hal, kat: null | no, olcek, doseme, sec: Set, renk(tip, k, e) } */
  kur(v, sig = true) {
    this.v = v; this.rk = {}; this.temizle(); this.yazilar([]); this.anim = null; const { G, tur, kat } = v, K = kat == null ? G.kat : G.kat.filter(q => q.k === kat), z = G.z, sekil = tur === 'sekil' || tur === 'mod', kuvvet = 'MVN'.includes(tur), l = [];
    for (const { k, Kk, Pk, kirisler, Sk } of K) {
      const a = z[k], b = z[k + 1]; for (const e of Kk) l.push({ tip: 'kolon', k, e, o: [e.x, e.y, (a + b) / 2], d: [e.bx, e.by, b - a], f: 0 });
      for (const e of Pk) l.push({ tip: 'perde', k, e, o: [(e.x1 + e.x2) / 2, (e.y1 + e.y2) / 2, (a + b) / 2], d: [e.L, e.t, b - a], f: Math.atan2(e.s, e.c) });
      for (const o of kirisler) { const m = o.r.nk((o.s0 + o.s1) / 2); l.push({ tip: 'kiris', k, e: o.r, kir: o, o: [m[0], m[1], b - o.r.h / 2], d: [o.s1 - o.s0, o.r.bw, o.r.h], f: Math.atan2(o.r.s, o.r.c) }); }
      if (v.doseme) for (const e of Sk) l.push({ tip: 'doseme', k, e, o: [(e.x1 + e.x2) / 2, (e.y1 + e.y2) / 2, b - 0.006 - e.h / 2], d: [e.x2 - e.x1, e.y2 - e.y1, e.h], f: 0 });
    }
    this.liste = l; const R = { kolon: renkOku('--b3-kolon'), perde: renkOku('--b3-perde'), kiris: renkOku('--b3-kiris'), doseme: renkOku('--b3-doseme'), sec: renkOku('--mavi'), mrk: renkOku('--murekkep') }; this.R0 = R;
    const kutu = new T.Box3(new T.Vector3(1e9, 1e9, 1e9), new T.Vector3(-1e9, -1e9, -1e9)); for (const q of l) { const [x, y, h] = q.o.map(c => c * CM), c = Math.abs(Math.cos(q.f)), s = Math.abs(Math.sin(q.f)), dx = (q.d[0] * c + q.d[1] * s) * 50, dy = (q.d[0] * s + q.d[1] * c) * 50, dz = q.d[2] * 50; kutu.expandByPoint(new T.Vector3(x - dx, y - dy, h - dz)); kutu.expandByPoint(new T.Vector3(x + dx, y + dy, h + dz)); }
    if (!l.length) return; if (sekil) this.sekilKur(l, R); else { this.kutuKur(l, R, kuvvet); if (kuvvet) this.diyagramKur(l); }
    this.cevre(kutu, kutu.min.z); this.zemin.visible = !kuvvet; if (sig) this.sigdir(); this.iste();
  }
  kutuKur(l, R, hayalet) {
    const M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), ken = [], g0 = new T.BoxGeometry(1, 1, 1), ed = new T.EdgesGeometry(g0).getAttribute('position'), p = new T.Vector3();
    for (const tip of ['kolon', 'perde', 'kiris', 'doseme']) {
      const a = l.filter(q => q.tip === tip); if (!a.length) continue; const ds = tip === 'doseme', m = new T.MeshStandardMaterial({ roughness: .92, envMapIntensity: .55, transparent: hayalet || ds, opacity: hayalet ? .1 : ds ? .7 : 1, depthWrite: !hayalet, side: T.FrontSide }), im = new T.InstancedMesh(g0.clone(), m, a.length);
      a.forEach((q, i) => { M.compose(new T.Vector3(...q.o.map(c => c * CM)), Q.setFromAxisAngle(Z, q.f), new T.Vector3(...q.d.map(c => c * CM))); im.setMatrixAt(i, M); im.setColorAt(i, this.renkAl(q, R)); if (!ds) for (let j = 0; j < ed.count; j++) { p.fromBufferAttribute(ed, j).applyMatrix4(M); ken.push(p.x, p.y, p.z); } });
      im.castShadow = !hayalet && !ds; im.receiveShadow = !hayalet; im.renderOrder = ds ? 2 : 0; im.userData = { a }; im.computeBoundingSphere(); this.grup.add(im); this.kaplar.push(im);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ken, 3)); this.grup.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: R.mrk, transparent: true, opacity: hayalet ? .2 : .32 }))); g0.dispose();
  }
  renkAl(q, R) { if (this.v.sec?.has(q.e.no)) return R.sec; const d = this.v.tur === 'denetim' && q.tip !== 'doseme' ? this.v.renk?.(q.tip, q.k, q.e) : null; return d ? this.rk[d] ||= renkOku('--' + { uygun: 'iyi', uyari: 'dikkat', uygunsuz: 'kotu' }[d]) : R[q.tip]; }

  /* Kuvvet diyagramları: moment çekme yüzüne çizilir */
  diyagramKur(l) {
    const { s, tur, hal, olcek, G } = this.v, { v } = durumVek(s, hal); if (!v) return; const C1 = renkOku(tur === 'V' ? '--r-etriye' : '--r-boyuna'), C2 = renkOku('--r-etriye'), D = s.Dz, bul = (t, k, no) => D[t].find(q => q.k === k && q.no === no), ist = [];
    for (const q of l) {
      if (q.tip === 'doseme') continue; const r = bul(q.tip, q.k, q.e.no); if (!r) continue; const z0 = G.z[q.k], z1 = G.z[q.k + 1];
      if (q.tip === 'kiris') { if (tur === 'N') continue; const P = oku.kiris(v, r); ist.push({ q, sn: 'c', n: P.map(p => { const [x, y] = q.e.nk(p.s); return [x, y, z1]; }), d: P.map(() => [0, 0, tur === 'M' ? -1 : 1]), f: P.map(p => tur === 'M' ? p.M : p.V) }); }
      else if (q.tip === 'kolon') {
        const u = oku.kolon(v, r), zu = z1 - r.hb, n = [[q.e.x, q.e.y, z0], [q.e.x, q.e.y, zu]], e2 = q.e.don ? [1, 0, 0] : [0, 1, 0], e3 = q.e.don ? [0, 1, 0] : [-1, 0, 0], ek = (d, a, b) => ist.push({ q, sn: 'c', n, d: [d, d], f: [a, b] });
        if (tur === 'N') ist.push({ q, sn: 'n', n, d: [[1, 0, 0], [1, 0, 0]], f: [u.a.N, u.u.N], cift: 1 }, { q, sn: 'n', n, d: [[0, 1, 0], [0, 1, 0]], f: [u.a.N, u.u.N], cift: 1 }); else if (tur === 'M') { ek(e2.map(x => -x), u.a.Ma, u.u.Ma); ek(e3.map(x => -x), u.a.Mb, u.u.Mb); } else { ek(e2, u.a.Va, u.u.Va); ek(e3, u.a.Vb, u.u.Vb); }
      } else { const u = oku.perde(v, r), n = [[q.o[0], q.o[1], z0], [q.o[0], q.o[1], z1]], d = [q.e.c, q.e.s, 0], e = tur === 'M' ? d.map(x => -x) : d, a = tur; ist.push({ q, sn: tur === 'N' ? 'n' : 'p', n, d: [e, e], f: [u.a[a], u.u[a]], cift: tur === 'N' }); }
    }
    const en = { c: 0, p: 0, n: 0 }, boy = { c: 1.1, p: 1.9, n: .55 }; for (const i of ist) for (const f of i.f) en[i.sn] = Math.max(en[i.sn], Math.abs(f)); const yz = [], yc = [], ck = [], sec = new T.Color();
    for (const i of ist) {
      const k = boy[i.sn] * olcek / (en[i.sn] || 1), N = [], F = [], E = []; i.f.forEach((f, j) => { if (j && f * i.f[j - 1] < 0) { const t = i.f[j - 1] / (i.f[j - 1] - f); N.push(i.n[j].map((c, a) => i.n[j - 1][a] + (c - i.n[j - 1][a]) * t)); F.push(0); E.push(i.d[j]); } N.push(i.n[j]); F.push(f); E.push(i.d[j]); });
      const uc = N.map((n, j) => n.map((c, a) => (c + E[j][a] * F[j] * k) * CM)), alt = N.map((n, j) => n.map((c, a) => (c - (i.cift ? E[j][a] * F[j] * k : 0)) * CM));
      for (let j = 1; j < N.length; j++) { sec.copy(tur === 'N' && F[j - 1] + F[j] < 0 ? C2 : C1); yz.push(...alt[j - 1], ...uc[j - 1], ...uc[j], ...alt[j - 1], ...uc[j], ...alt[j]); for (let a = 0; a < 6; a++) yc.push(sec.r, sec.g, sec.b); ck.push(...uc[j - 1], ...uc[j]); if (i.cift) ck.push(...alt[j - 1], ...alt[j]); }
      ck.push(...alt[0], ...uc[0], ...alt.at(-1), ...uc.at(-1)); i.uc = uc;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(yz, 3)); g.setAttribute('color', new T.Float32BufferAttribute(yc, 3)); const me = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .62, depthWrite: false, toneMapped: false })); me.renderOrder = 3; this.grup.add(me);
    const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(ck, 3)); const ln = new T.LineSegments(c, new T.LineBasicMaterial({ color: C1.clone().lerp(renkOku('--murekkep'), .35), toneMapped: false })); ln.renderOrder = 4; this.grup.add(ln); this.enDiy = en;
    // Her türün görünen en büyük değeri yazıyla gösterilir
    const etk = []; for (const t of ['kiris', 'kolon', 'perde']) { let m = null; for (const i of ist) if (i.q.tip === t) i.f.forEach((f, j) => { if (!m || Math.abs(f) > Math.abs(m.f)) m = { f, p: i.uc ? i.uc[Math.min(i.uc.length - 1, i.f.length === i.uc.length ? j : j ? i.uc.length - 1 : 0)] : null, q: i.q }; }); if (m && Math.abs(m.f) > 0.5) { const el = document.createElement('span'); el.className = 'olcu3'; el.textContent = `${m.q.e.p} ${this.o.yaz(Math.abs(m.f))} ${tur === 'M' ? 'kNm' : 'kN'}`; etk.push({ p: m.p, el }); } } this.yazilar(etk);
  }

  /* Şekil değiştirmiş taşıyıcı sistem: her elemanın kesiti eksen boyunca taşınır; ölçek ve canlandırma ekran kartında yapılır */
  sekilKur(l, R) {
    const { s, tur, hal, G } = this.v, pos = [], dep = [], ix = [], ref = [], kat = s.Dz.kat, ekle = (q, n, kes, u) => {
      const b = pos.length / 3; for (let j = 0; j < n.length; j++) { const [e, f] = kes(j), d = u(j); for (const [a, c] of KARE) { pos.push(...[0, 1, 2].map(i => (n[j][i] + a * e[i] + c * f[i]) * CM)); dep.push(...d); } }
      for (let j = 1; j < n.length; j++) for (let a = 0; a < 4; a++) { const p = b + 4 * (j - 1) + a, r = b + 4 * (j - 1) + (a + 1) % 4; ix.push(p, r, p + 4, r, r + 4, p + 4); ref.push(q, q); } const t = b + 4 * (n.length - 1); ix.push(b, b + 2, b + 1, b, b + 3, b + 2, t, t + 1, t + 2, t, t + 2, t + 3); ref.push(q, q, q, q);
    };
    let uk; if (tur === 'mod') { const m = s.mod[+hal]; if (!m) return; uk = k => k < 0 ? [0, 0, 0] : [m.fi[3 * k], m.fi[3 * k + 1], m.fi[3 * k + 2]]; } const d = tur === 'sekil' ? durumVek(s, hal) : null; if (d && !d.yer) return; if (d) uk = k => { if (k < 0) return [0, 0, 0]; const o = oku.kat(d.v, kat[k]); return [o.ux, o.uy, o.rz]; };
    const dia = (k, x, y) => { const [a, b, r] = uk(k), c = s.kutle[Math.max(0, k)]; return [a - r * (y - c.ym), b + r * (x - c.xm), 0]; }, dm = new Map(); if (d) s.dug.forEach((p, i) => dm.set(an(...p), i)); const dug = (x, y, z) => { const i = dm.get(an(x, y, z)); return i === undefined ? null : d.yer.subarray ? d.yer.subarray(6 * i, 6 * i + 6) : d.yer.slice(6 * i, 6 * i + 6); };
    for (const q of l) {
      const { e, k } = q, z0 = G.z[k], z1 = G.z[k + 1];
      if (q.tip === 'kolon') {
        const L = z1 - z0, i = d && dug(e.nx, e.ny, z0), j = d && dug(e.nx, e.ny, z1), a = dia(k - 1, e.x, e.y), b = dia(k, e.x, e.y), n = [], U = [], ri = i ? [i[4], -i[3]] : [0, 0], rj = j ? [j[4], -j[3]] : [0, 0]; for (let c = 0; c <= ADIM; c++) { const t = c / ADIM, h1 = 1 - 3 * t * t + 2 * t ** 3, h2 = L * (t - 2 * t * t + t ** 3), h3 = 3 * t * t - 2 * t ** 3, h4 = L * (t ** 3 - t * t); n.push([e.x, e.y, z0 + L * t]); U.push([0, 1].map(x => h1 * a[x] + h2 * ri[x] + h3 * b[x] + h4 * rj[x]).concat((i ? i[2] : 0) * (1 - t) + (j ? j[2] : 0) * t)); }
        ekle(q, n, () => [[e.bx / 2, 0, 0], [0, e.by / 2, 0]], c => U[c]);
      } else if (q.tip === 'perde') {
        const nk = e.nok, N = nk.length, al = (x, y, f, kk) => { const g = d && dug(x, y, f), h = dia(kk, x, y); return [h[0], h[1], g ? g[2] : 0]; }, A = nk.map(p => al(...p, z0, k - 1)), B = nk.map(p => al(...p, z1, k)); // düşey şeritler boyunca iki kat hizası arasında doğrusal
        for (let c = 0; c < N - 1; c++) { const p = nk[c], r = nk[c + 1], m = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], w = Math.hypot(r[0] - p[0], r[1] - p[1]) / 2, o = (X, t) => [0, 1, 2].map(x => (X[c][x] + X[c + 1][x]) / 2); ekle(q, [[...m, z0], [...m, (z0 + z1) / 2], [...m, z1]], () => [[e.c * w, e.s * w, 0], [-e.s * e.t / 2, e.c * e.t / 2, 0]], j => { const a = o(A), b = o(B), t = j / 2; return a.map((x, i) => x * (1 - t) + b[i] * t); }); }
      } else if (q.tip === 'kiris') {
        const r = d && s.Dz.kiris.find(x => x.k === k && x.no === e.no), P = r ? oku.kiris(d.v, r) : [{ s: q.kir.s0, w: 0 }, { s: (q.kir.s0 + q.kir.s1) / 2, w: 0 }, { s: q.kir.s1, w: 0 }], n = P.map(p => [...e.nk(p.s), z1 - e.h / 2]); ekle(q, n, () => [[-e.s * e.bw / 2, e.c * e.bw / 2, 0], [0, 0, e.h / 2]], j => { const h = dia(k, n[j][0], n[j][1]); return [h[0], h[1], P[j].w]; });
      } else { const n = [[e.x1, (e.y1 + e.y2) / 2, q.o[2]], [e.x2, (e.y1 + e.y2) / 2, q.o[2]]]; ekle(q, n, () => [[0, (e.y2 - e.y1) / 2, 0], [0, 0, e.h / 2]], j => dia(k, n[j][0], n[j][1])); }
    }
    let en = 0; for (let i = 0; i < dep.length; i += 3) en = Math.max(en, Math.hypot(dep[i], dep[i + 1], dep[i + 2])); this.enSehim = en; if (!en) en = 1; const H = Math.max(G.z.at(-1), 6), kt = .07 * H * CM / en, c0 = R.kiris, c1 = renkOku('--r-boyuna'), yeni = [], yd = [], yr = [], yy = [];
    // Yüz başına ayrı köşe: düz gölgeleme ve eleman bulma
    for (let i = 0; i < ix.length; i++) { const a = ix[i], u = Math.hypot(dep[3 * a], dep[3 * a + 1], dep[3 * a + 2]) / en, c = c0.clone().lerp(c1, u); yeni.push(pos[3 * a], pos[3 * a + 1], pos[3 * a + 2]); yd.push(dep[3 * a] * kt, dep[3 * a + 1] * kt, dep[3 * a + 2] * kt); yr.push(c.r, c.g, c.b); } for (const q of ref) yy.push(q);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(yeni, 3)); g.setAttribute('color', new T.Float32BufferAttribute(yr, 3)); g.morphAttributes.position = [new T.Float32BufferAttribute(yd, 3)]; g.morphTargetsRelative = true; g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, envMapIntensity: .6, flatShading: true, side: T.DoubleSide })); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData = { yuz: yy }; m.updateMorphTargets(); this.grup.add(m); this.kaplar.push(m); this.anim = m; this.kutuGolge(l, R); this.olcekle(this.v.olcek);
  }
  /* Şekil değiştirmeden önceki yerler: soluk çizgi */
  kutuGolge(l, R) { const p = []; for (const q of l) if (q.tip !== 'doseme') { const [x, y, z] = q.o, c = Math.cos(q.f) * q.d[0] / 2, s = Math.sin(q.f) * q.d[0] / 2; q.tip === 'kiris' ? p.push(x - c, y - s, z, x + c, y + s, z) : p.push(x, y, z - q.d[2] / 2, x, y, z + q.d[2] / 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.map(x => x * CM), 3)); this.grup.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: R.mrk, transparent: true, opacity: .3 }))); }
  olcekle(o) { this.v.olcek = o; if (this.anim) { this.anim.morphTargetInfluences[0] = o; this.iste(); } }
  oynat(a) { this.oyn = a; this.t0 = null; if (!a) this.olcekle(this.v.olcek); this.adim = a ? t => { if (!this.anim) return false; this.t0 ??= t; const f = (t - this.t0) / 1000 * Math.PI; this.anim.morphTargetInfluences[0] = this.v.olcek * (this.v.tur === 'mod' ? Math.sin(f) : (1 - Math.cos(f)) / 2); this.kirli = true; return true; } : null; this.iste(); }
  sec(x, y) {
    const b = this.r.domElement.getBoundingClientRect(), rc = this.rc ||= new T.Raycaster(); rc.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam); const h = rc.intersectObjects(this.kaplar, false); if (!h.length) return null; const al = q => q.object.userData.a ? q.object.userData.a[q.instanceId] : q.object.userData.yuz[q.faceIndex];
    return al(h.find(q => al(q).tip !== 'doseme') || h[0]);
  }
  vurgula() {}
}
