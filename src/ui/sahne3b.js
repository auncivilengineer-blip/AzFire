/* 3B donatı sahnesi. Eleman modülünün ürettiği yolları (cm) olduğu gibi boruya çevirir; çizim ile metraj aynı veriden gelir. */
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const ROLLER = { boyuna: 'Boyuna', filiz: 'Filiz', ilave: 'İlave', govde: 'Gövde', etriye: 'Etriye', ciroz: 'Çiroz', yatay: 'Yatay', montaj: 'Montaj' };
export const renkOku = ad => { const s = document.createElement('span'); s.style.color = `var(${ad})`; s.style.display = 'none'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); const m = c.match(/[\d.]+/g) || [0, 0, 0]; return c.startsWith('color(srgb') ? new T.Color(+m[0], +m[1], +m[2]).convertSRGBToLinear() : new T.Color(`rgb(${m[0]},${m[1]},${m[2]})`); };

/* Boru: noktalar arasında paralel taşınan çerçeve, uçlarda kapak */
export function boru(P, r, n = 9) {
  const N = P.length, pos = [], nor = [], uv = [], ix = [], t = [], v3 = a => new T.Vector3(a[0], a[1], a[2] || 0), p = P.map(v3);
  for (let i = 0; i < N; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(N - 1, i + 1)]; t.push(b.clone().sub(a).normalize()); }
  let u = new T.Vector3(0, 0, 1); if (Math.abs(t[0].dot(u)) > .9) u.set(1, 0, 0); u.sub(t[0].clone().multiplyScalar(u.dot(t[0]))).normalize(); let boy = 0;
  for (let i = 0; i < N; i++) {
    if (i) { boy += p[i].distanceTo(p[i - 1]); u.sub(t[i].clone().multiplyScalar(u.dot(t[i]))).normalize(); }
    const w = t[i].clone().cross(u), kes = i && i < N - 1 ? 1 / Math.max(.5, Math.sqrt((1 + p[i].clone().sub(p[i - 1]).normalize().dot(p[i + 1].clone().sub(p[i]).normalize())) / 2)) : 1;
    for (let k = 0; k <= n; k++) { const f = k / n * Math.PI * 2, c = Math.cos(f), s = Math.sin(f), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; pos.push(p[i].x + nx * r * kes, p[i].y + ny * r * kes, p[i].z + nz * r * kes); nor.push(nx, ny, nz); uv.push(k / n, boy / (r * 3.2)); }
  }
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const a = i * (n + 1) + k, b = a + n + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [i, yon] of [[0, -1], [N - 1, 1]]) { const o = pos.length / 3, d = t[i].clone().multiplyScalar(yon); pos.push(p[i].x, p[i].y, p[i].z); nor.push(d.x, d.y, d.z); uv.push(0, 0); for (let k = 0; k <= n; k++) { const j = (i * (n + 1) + k) * 3; pos.push(pos[j], pos[j + 1], pos[j + 2]); nor.push(d.x, d.y, d.z); uv.push(0, 0); } for (let k = 1; k <= n; k++) yon > 0 ? ix.push(o, o + k, o + k + 1) : ix.push(o, o + k + 1, o + k); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
/* Nervür kabartması */
let nervur; function nervurDoku() {
  if (nervur) return nervur; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#555'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 9;
  for (const [a, b] of [[8, 54], [72, 118]]) for (const y of [-32, 0, 32, 64]) { x.beginPath(); x.moveTo(a, y + 20); x.lineTo(b, y); x.stroke(); } x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 64); x.fillRect(62, 0, 5, 64);
  nervur = new T.CanvasTexture(c); nervur.wrapS = nervur.wrapT = T.RepeatWrapping; nervur.anisotropy = 8; return nervur;
}

export class Sahne {
  constructor(kap, o = {}) {
    this.kap = kap; this.o = o; this.don = this.don.bind(this); this.gorunur = true; this.r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    const r = this.r; r.setPixelRatio(Math.min(devicePixelRatio, o.hero ? 1.75 : 2)); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.localClippingEnabled = true;
    kap.append(r.domElement); r.domElement.style.cssText = 'display:block;width:100%;height:100%;' + (o.hero ? '' : 'touch-action:none');
    this.s = new T.Scene(); const pm = new T.PMREMGenerator(r); this.ortam = pm.fromScene(new RoomEnvironment(), .03).texture; this.s.environment = this.ortam; pm.dispose();
    this.cam = new T.PerspectiveCamera(o.hero ? 26 : 30, 1, 5, 9000); this.cam.up.set(0, 0, 1);
    this.isik = new T.DirectionalLight(0xffffff, 1.7); this.isik.castShadow = true; this.isik.shadow.mapSize.setScalar(o.hero ? 4096 : 2048); this.isik.shadow.radius = 5; this.isik.shadow.bias = -.0004; this.isik.shadow.normalBias = .6; this.s.add(this.isik, this.isik.target);
    this.grup = new T.Group(); this.s.add(this.grup); this.zemin = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: .2 })); this.zemin.receiveShadow = true; this.s.add(this.zemin);
    this.duzlem = new T.Plane(new T.Vector3(0, 0, -1), 1e6); this.kaplar = []; this.olculer = []; this.kirli = true;
    if (!o.hero) { this.k = new OrbitControls(this.cam, r.domElement); this.k.enableDamping = true; this.k.dampingFactor = .12; this.k.screenSpacePanning = true; this.k.addEventListener('change', () => this.iste()); }
    this.etk = document.createElement('div'); this.etk.className = 'etk3'; kap.append(this.etk);
    this.ro = new ResizeObserver(() => this.boyut()); this.ro.observe(kap); this.boyut();
    this.io = new IntersectionObserver(e => { this.gorunur = e.at(-1).isIntersecting; if (this.gorunur) this.iste(); }); this.io.observe(kap);
    r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); r.domElement.style.display = this.etk.style.display = 'none'; o.koptu?.(); });
  }
  boyut() { const w = this.kap.clientWidth, h = this.kap.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; if (this.kutu && !this.elle) this.yerles(); this.iste(); }
  iste() { this.kirli = true; if (!this.raf && this.gorunur !== false) this.raf = requestAnimationFrame(this.don); }
  don(t) {
    this.raf = 0; if (this.yok) return; let surer = false; if (this.k) surer = this.k.update(); if (this.adim) surer = this.adim(t) || surer;
    if (this.kirli || surer) { this.kirli = false; this.r.render(this.s, this.cam); this.etiketYaz(); }
    if (surer && this.gorunur && !this.raf) this.raf = requestAnimationFrame(this.don); // k.update() içinde iste() sıraya koymuş olabilir; ikinci kez koyulursa döngü her karede katlanır
  }
  temizle() { this.grup.traverse(o => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); this.grup.clear(); this.kaplar = []; }
  malzeme(rol, hayalet) {
    const c = this.o.celik ? new T.Color('#8b857d') : renkOku('--r-' + rol), m = new T.MeshStandardMaterial({ color: c, metalness: this.o.celik ? .82 : .35, roughness: this.o.celik ? .46 : .5, bumpMap: nervurDoku(), bumpScale: 1.6, envMapIntensity: this.o.celik ? 1 : .75, clippingPlanes: [this.duzlem] });
    if (hayalet) { m.transparent = true; m.opacity = .28; m.depthWrite = false; } return m;
  }
  /* parcalar: [{u, yer:[x,y,z], don:açı(rad), gizle, komsuYok}] */
  kur(parcalar, sig = true) {
    this.temizle(); this.parcalar = parcalar; const kutu = new T.Box3(), mrk = renkOku('--murekkep'), bet = renkOku('--beton');
    for (const { u, yer = [0, 0, 0], don = 0, komsuYok, kendi } of parcalar) {
      const g = new T.Group(); g.position.set(...yer); g.rotation.z = don; this.grup.add(g);
      u.takimlar.forEach((t, ti) => {
        if (!t.yer.length) return; const m = this.malzeme(t.rol, t.hayalet), geos = t.varyant.map(v => v.map(p => boru(p, t.cap / 20, this.o.hero ? 10 : 8)));
        geos.forEach((l, vi) => { const y = t.yer.filter(q => (q[3] || 0) === vi); if (!y.length) return l.forEach(x => x.dispose()); for (const geo of l) { const im = new T.InstancedMesh(geo, m, y.length), M = new T.Matrix4(); y.forEach((q, i) => im.setMatrixAt(i, M.makeTranslation(q[0], q[1], q[2]))); im.castShadow = !t.hayalet; im.receiveShadow = true; im.userData = { t, u, ti, y }; im.computeBoundingSphere(); g.add(im); this.kaplar.push(im); } });
      });
      for (const b of u.govde) {
        if (b.komsu && komsuYok) continue; const s = b.tip === 'silindir', pz = b.tip === 'prizma', geo = s ? new T.CylinderGeometry(b.r, b.r, b.dz, 64).rotateX(Math.PI / 2) : pz ? new T.ExtrudeGeometry(new T.Shape(b.poly.map(p => new T.Vector2(...p))), { depth: b.dy, bevelEnabled: false }).rotateX(Math.PI / 2) : new T.BoxGeometry(b.dx, b.dy, b.dz), or = s ? [b.x || 0, b.y || 0, b.z + b.dz / 2] : pz ? [0, b.y + b.dy, 0] : [b.x + b.dx / 2, b.y + b.dy / 2, b.z + b.dz / 2];
        const a = b.komsu ? .3 : 1, me = new T.Mesh(geo, new T.MeshStandardMaterial({ color: bet, transparent: true, opacity: 0, roughness: .95, depthWrite: false, side: T.DoubleSide, clippingPlanes: [this.duzlem], envMapIntensity: .6 })); me.position.set(...or); me.renderOrder = 2; me.userData = { beton: a }; g.add(me);
        const ed = new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: mrk, transparent: true, opacity: b.komsu ? .16 : .5, clippingPlanes: [this.duzlem] })); ed.position.copy(me.position); ed.renderOrder = 3; ed.userData = { kenar: 1 }; g.add(ed);
        if (!b.komsu || kendi) { const B = new T.Box3().setFromObject(me); kutu.union(B); }
      }
    }
    this.grup.updateMatrixWorld(true); for (const m of this.kaplar) if (!m.userData.t.hayalet) { m.geometry.computeBoundingBox(); const B = m.geometry.boundingBox, V = new T.Box3(), Q = new T.Vector3(); for (const q of m.userData.y) { V.copy(B).translate(Q.set(q[0], q[1], q[2])).applyMatrix4(m.parent.matrixWorld); kutu.union(V); } }
    this.beton(this.o.beton ?? .18); this.cevre(kutu, Math.min(kutu.min.z, ...this.parcalar.flatMap(p => p.u.govde.filter(x => !p.komsuYok || !x.komsu).map(x => x.z + (p.yer?.[2] || 0)))));
    if (this.kesOran != null) this.kes(this.kesOran); if (sig) this.sigdir(); this.iste();
  }
  /* Kadraj kutusu, zemin ve gölge ışığı */
  cevre(kutu, zAlt) {
    this.kutu = kutu; const c = kutu.getCenter(new T.Vector3()), R = kutu.getSize(new T.Vector3()).length() / 2; this.R = R; this.orta = c; this.zemin.position.set(c.x, c.y, zAlt - .5); this.zemin.scale.set(R * 14, R * 14, 1);
    const L = this.isik; L.position.set(c.x + R * 1.1, c.y - R * 1.5, c.z + R * 2.4); L.target.position.copy(c); const q = L.shadow.camera; q.left = q.bottom = -R * 1.9; q.right = q.top = R * 1.9; q.near = 1; q.far = R * 7; q.updateProjectionMatrix();
  }
  beton(v) { this.o.beton = v; this.grup.traverse(o => { if (o.userData.beton) { o.material.opacity = v * o.userData.beton * (o.userData.beton < 1 ? 1 : 1); o.visible = v > .005; } }); this.iste(); }
  gizle(set) { for (const m of this.kaplar) m.visible = !set.has(m.userData.t.rol); this.iste(); }
  /* Kesme düzlemi: 0…1, elemanın ekseni boyunca */
  kes(o) { this.kesOran = o; const u = this.parcalar[0]?.u; if (!u || !this.kutu) return; const x = u.eksen === 'x', a = x ? this.kutu.min.x : this.kutu.min.z, b = x ? this.kutu.max.x : this.kutu.max.z; this.duzlem.normal.set(x ? -1 : 0, 0, x ? 0 : -1); this.duzlem.constant = o >= .999 ? 1e6 : a + (b - a) * Math.max(.02, o); this.iste(); }
  sigdir(yon) { this.elle = false; this.yon = yon || this.o.yon; this.yerles(); this.iste(); }
  /* Kutunun sekiz köşesini perspektifte ortalayıp kadraja en yakın mesafeden sığdırır */
  yerles() {
    const k = this.kutu, by = k.getSize(new T.Vector3()), uzun = by.x > 4 * Math.max(by.y, by.z);
    const d = new T.Vector3(...(this.yon || (uzun ? [.62, -1.6, .6] : [1.05, -1.6, .75]))).normalize(), f = this.cam.fov * Math.PI / 360, c = this.orta.clone(); this.cam.position.copy(c).addScaledVector(d, 1000); this.cam.lookAt(c); this.cam.updateMatrixWorld();
    const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(); this.cam.matrixWorld.extractBasis(X, Y, Z); const tY = Math.tan(f), tX = tY * this.cam.aspect, m = [-1e9, -1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) { const p = new T.Vector3(i & 1 ? k.max.x : k.min.x, i & 2 ? k.max.y : k.min.y, i & 4 ? k.max.z : k.min.z).sub(c), z = p.dot(Z), x = p.dot(X) / tX, y = p.dot(Y) / tY; m[0] = Math.max(m[0], z + x); m[1] = Math.max(m[1], z - x); m[2] = Math.max(m[2], z + y); m[3] = Math.max(m[3], z - y); }
    const u = Math.max(m[0] + m[1], m[2] + m[3]) / 2; c.addScaledVector(X, tX * (m[0] - m[1]) / 2).addScaledVector(Y, tY * (m[2] - m[3]) / 2);
    this.cam.position.copy(c).addScaledVector(d, u * (this.o.pay || 1.14)); this.cam.near = Math.max(2, u / 60); this.cam.far = u * 12; this.cam.updateProjectionMatrix(); if (this.k) { this.k.target.copy(c); this.k.minDistance = u * .08; this.k.maxDistance = u * 4; this.k.update(); this.elleBagla(); }
  }
  elleBagla() { if (this.bagli) return; this.bagli = true; this.k.addEventListener('start', () => { this.elle = true; }); }
  /* Gösterilen çubuk takımı */
  sec(x, y) {
    const b = this.r.domElement.getBoundingClientRect(), rc = this.rc || (this.rc = new T.Raycaster()); rc.setFromCamera(new T.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), this.cam);
    const v = rc.intersectObjects(this.kaplar.filter(m => m.visible), false).filter(h => this.duzlem.distanceToPoint(h.point) >= 0)[0]; this.vurgula(v?.object.userData.t); return v ? v.object.userData.t : null;
  }
  vurgula(t) { if (t === this.vur) return; this.vur = t; for (const m of this.kaplar) { m.material.emissive.set(0); const s = t && m.userData.t === t; m.material.emissive.copy(m.material.color).multiplyScalar(s ? .55 : 0); if (!m.userData.t.hayalet) { m.material.transparent = !!t && !s; m.material.opacity = t && !s ? .35 : 1; m.material.needsUpdate = true; } } this.iste(); }
  /* Ekranda duran ölçü ve açıklama yazıları: [{p:[x,y,z], el:düğüm}] */
  yazilar(l) { this.etk.replaceChildren(...l.map(e => e.el)); this.olculer = l; this.iste(); }
  etiketYaz() { const v = new T.Vector3(); for (const o of this.olculer) { v.set(...o.p); if (o.grup) v.applyMatrix4(o.grup.matrixWorld); v.project(this.cam); const x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h; if (o.yaz) o.yaz(x, y, v.z < 1); else { o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; o.el.style.visibility = v.z < 1 ? '' : 'hidden'; } } }
  olcuCiz(l) { this.olc?.removeFromParent(); if (!l.length) return; const p = l.flat(2), g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)); this.olc = new T.LineSegments(g, new T.LineBasicMaterial({ color: renkOku('--mavi') })); this.grup.add(this.olc); this.iste(); }
  resim() { this.r.render(this.s, this.cam); return this.r.domElement.toDataURL('image/png'); }
  kapat() { this.yok = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.temizle(); this.k?.dispose(); this.ortam.dispose(); this.r.dispose(); this.r.domElement.remove(); this.etk.remove(); }
}
/* Ölçü çizgileri: iki uçta kısa çentik */
export function olcuCizgisi(a, b, kay, cen = 3) { const A = a.map((x, i) => x + kay[i]), B = b.map((x, i) => x + kay[i]), k = kay.map(x => x / (Math.hypot(...kay) || 1)); const u = (p, s) => p.map((x, i) => x + k[i] * s); return { cizgi: [[A, B], [u(A, -cen), u(A, cen)], [u(B, -cen), u(B, cen)], [a.map((x, i) => x + k[i] * 2), u(A, -cen)], [b.map((x, i) => x + k[i] * 2), u(B, -cen)]], orta: A.map((x, i) => (x + B[i]) / 2) }; }
export { T };
