import test from 'node:test';
import assert from 'node:assert/strict';
import { Sahne } from '../src/ui/sahne3b.js';

/* Döndürürken OrbitControls, don() içindeyken 'change' yayar ve iste() çağrılır. Her karede tek çizim kalmalı */
test('3B görünüm: döndürürken ve hareket oynarken karede bir kez çizilir', () => {
  const eski = globalThis.requestAnimationFrame; let sira = [], no = 0; globalThis.requestAnimationFrame = f => { sira.push(f); return ++no; };
  try {
    let cizim = 0, donme = 0; const s = Object.assign(Object.create(Sahne.prototype), { gorunur: true, kirli: false, raf: 0, r: { render: () => cizim++ }, etiketYaz() {}, adim: () => true });
    s.don = s.don.bind(s); s.k = { update: () => donme-- > 0 && (s.iste(), true) };
    const kare = () => { const l = sira; sira = []; cizim = 0; l.forEach(f => f(0)); return cizim; };
    s.iste(); for (let i = 0; i < 40; i++) { if (i === 5) donme = 20; assert.equal(kare(), 1, `${i}. kare`); }
    s.adim = null; kare(); assert.equal(kare(), 0, 'hareket durunca döngü de durur'); assert.equal(sira.length, 0);
    donme = 6; s.iste(); let t = 0; for (let i = 0; i < 12; i++) { const c = kare(); assert.ok(c <= 1); t += c; } assert.equal(t, 6); assert.equal(sira.length, 0);
  } finally { globalThis.requestAnimationFrame = eski; }
});
