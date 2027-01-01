/* Giriş sayfasındaki sahne: motorun ürettiği temel, kolon, kiriş ve döşeme donatısı bir çerçeve olarak yan yana konur ve iş sırasıyla kurulur. */
import { Sahne, T } from './sahne3b.js';

const yum = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - (1 - x) ** 3, SURE = .55;
/* Her takımın başlama anı (s) ve geldiği yön; aynı takımın çubukları eksen boyunca sırayla gelir */
const SIRA = {
  temel: { '*': [0, .5, [0, 0, 60]] },
  kolon: { filiz: [.45, .3, [0, 0, 160]], boyuna: [.85, .35, [0, 0, 240]], '*': [1.15, 1.1, [0, 0, 300]] },
  kiris: { boyuna: [1.9, .4, [-90, 0, 30]], ilave: [2.2, .4, [0, 0, 90]], '*': [2, .8, [70, 0, 0]] },
  doseme: { '*': [2.7, .7, [0, 0, 70]] }
};

export class Kahraman {
  /* parcalar: [{tip, u, yer, don}], yazilar: [{p, el}] */
  constructor(kap, parcalar, yazilar, { az, koptu }) {
    const S = this.S = new Sahne(kap, { hero: true, beton: 0, pay: 1, koptu }); this.p = parcalar.map(p => ({ ...p, komsuYok: true, u: { ...p.u, takimlar: p.u.takimlar.filter(t => !t.hayalet && !t.ornek) } })); this.az = az; this.kap = kap; this.t0 = 0; this.bitti = az; this.hx = this.hy = this.x = this.y = this.kay = this.k0 = 0;
    S.yerles = () => this.kamera(); S.adim = t => this.adim(t); this.kur(); S.yazilar(yazilar);
    this.im = e => { if (e.pointerType === 'touch') return; this.hx = e.clientX / innerWidth - .5; this.hy = e.clientY / innerHeight - .5; S.iste(); };
    this.kd = () => { this.kay = Math.min(1, scrollY / innerHeight); if (this.kay < 1) S.iste(); };
    if (!az) { addEventListener('pointermove', this.im, { passive: true }); addEventListener('scroll', this.kd, { passive: true }); }
    this.yenile = () => { this.kur(); }; this.mq = matchMedia('(prefers-color-scheme: dark)'); this.mq.addEventListener('change', this.yenile);
  }
  kur() {
    const S = this.S; S.kur(this.p); S.zemin.material.opacity = .26; S.isik.shadow.radius = 1.6; S.isik.shadow.camera.left = S.isik.shadow.camera.bottom = -S.R * 1.35; S.isik.shadow.camera.right = S.isik.shadow.camera.top = S.R * 1.35; S.isik.shadow.camera.updateProjectionMatrix();
    this.grup = S.kaplar.map(m => { const pr = this.p[S.grup.children.indexOf(m.parent)], s = SIRA[pr.tip], [bas, yay, yon] = s[m.userData.t.rol] || s['*'], ek = m.userData.u.eksen === 'z' ? 2 : 0, y = m.userData.y, d = y.map(q => pr.tip === 'temel' || pr.tip === 'doseme' ? q[0] + q[1] : q[ek]), a = Math.min(...d), b = Math.max(...d) - a || 1; return { m, y, yon, bas: d.map(v => bas + (pr.gec || 0) + (v - a) / b * yay), son: false }; });
    this.beton = []; S.grup.traverse(o => { if (o.userData.beton) this.beton.push([o, .13]); else if (o.userData.kenar) this.beton.push([o, .42]); });
    this.sure = Math.max(...this.grup.flatMap(g => g.bas)) + SURE; this.koy(this.bitti ? 99 : 0);
  }
  koy(t) {
    const M = new T.Matrix4(), hic = new T.Matrix4().makeScale(0, 0, 0);
    for (const g of this.grup) { if (g.son && t < 90) continue; let hepsi = true; g.y.forEach((q, i) => { const o = (t - g.bas[i]) / SURE; if (o < 1) hepsi = false; if (o <= 0) return g.m.setMatrixAt(i, hic); const k = 1 - yum(o); g.m.setMatrixAt(i, M.makeTranslation(q[0] + g.yon[0] * k, q[1] + g.yon[1] * k, q[2] + g.yon[2] * k)); }); g.son = hepsi; g.m.instanceMatrix.needsUpdate = true; }
    const b = yum((t - this.sure + .5) / .9); for (const [o, v] of this.beton) { o.material.opacity = v * b; o.visible = b > .01; } this.S.etk.style.opacity = b;
  }
  adim(t) {
    let surer = false; if (!this.bitti) { if (!this.t0) this.t0 = t; const s = (t - this.t0) / 1000; this.koy(s); this.S.kirli = true; if (s > this.sure + .5) { this.bitti = true; this.koy(99); this.S.r.shadowMap.autoUpdate = false; } surer = true; } else if (this.S.r.shadowMap.autoUpdate) { this.S.r.shadowMap.autoUpdate = false; this.S.r.shadowMap.needsUpdate = true; }
    const dx = this.hx - this.x, dy = this.hy - this.y, dk = this.kay - this.k0; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dk) > .0006) { this.x += dx * .07; this.y += dy * .07; this.k0 += dk * .12; this.kamera(); surer = true; } return surer;
  }
  kamera() {
    const S = this.S, dar = innerWidth <= 860, a = (dar ? -122 : -124) * Math.PI / 180 + (this.x * 11 + this.k0 * 24) * Math.PI / 180, e = (dar ? 14 : 12) * Math.PI / 180 - this.y * .09 + this.k0 * .1, o = dar ? [250, 215, 165] : [250, 215, 170], c = S.cam;
    const tg = Math.tan(c.fov * Math.PI / 360), uz = dar ? Math.max(680, 800 / c.aspect) / 2 / tg : Math.max(780, 1300 / c.aspect) / 2 / tg;
    c.position.set(o[0] + Math.cos(a) * Math.cos(e) * uz, o[1] + Math.sin(a) * Math.cos(e) * uz, o[2] + Math.sin(e) * uz); c.lookAt(...o); c.near = 60; c.far = uz * 5;
    dar ? c.clearViewOffset() : c.setViewOffset(S.w, S.h, -S.w * .225, S.h * -.03, S.w, S.h); c.updateProjectionMatrix(); S.kirli = true;
  }
  kapat() { removeEventListener('pointermove', this.im); removeEventListener('scroll', this.kd); this.mq.removeEventListener('change', this.yenile); this.S.kapat(); }
}
